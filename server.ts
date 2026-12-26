import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import OpenAI from 'openai';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const CEREBRAS_BASE_URL = 'https://api.cerebras.ai/v1';
const PREFERRED_MODELS = [
  'gpt-oss-120b',
  'qwen-3.8-27b',
  'llama-3.3-70b',
  'llama3.1-8b',
  'inkling-2-small',
];
const REQUEST_TIMEOUT_MS = 9000;
const MODELS_CACHE_TTL_MS = 5 * 60_000;
const STATUS_CACHE_TTL_MS = 45_000;

type AiConnectionState = 'connected' | 'unconfigured' | 'fallback' | 'error';

interface AiStatusSnapshot {
  status: AiConnectionState;
  cerebrasConfigured: boolean;
  activeModel: string | null;
  availableModels: string[];
  latencyMs: number | null;
  checkedAt: string | null;
  reason: string | null;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '16kb' }));

// Lightweight per-IP rate limiting for AI routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 60;

function checkRateLimit(req: Request, res: Response): boolean {
  const ip = req.ip || 'local';
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_LIMIT_MAX) {
    res.status(429).json({ error: 'Too many requests. Wait a moment before retrying.' });
    return false;
  }
  bucket.count += 1;
  return true;
}

function sanitizeText(value: unknown, maxLen = 280): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeStringArray(value: unknown, maxItems = 12, maxItemLen = 140): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map((item) => sanitizeText(item, maxItemLen))
    .filter(Boolean);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function extractJsonObject<T>(raw: string): T | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

let cachedClient: OpenAI | null = null;
let cachedKey = '';
let cachedModels: { ids: string[]; expiresAt: number } | null = null;
let lastStatus: AiStatusSnapshot = {
  status: 'unconfigured',
  cerebrasConfigured: false,
  activeModel: null,
  availableModels: [],
  latencyMs: null,
  checkedAt: null,
  reason: 'CEREBRAS_API_KEY is not configured in server secrets.',
};
let lastVerifyTime = 0;

function getApiKey(): string | null {
  const apiKey = process.env.CEREBRAS_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_CEREBRAS_API_KEY') return null;
  return apiKey;
}

function getCerebrasClient(): OpenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) {
    cachedClient = null;
    cachedKey = '';
    cachedModels = null;
    return null;
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new OpenAI({
      baseURL: CEREBRAS_BASE_URL,
      apiKey,
      timeout: REQUEST_TIMEOUT_MS,
      maxRetries: 0,
    });
    cachedKey = apiKey;
    cachedModels = null;
  }
  return cachedClient;
}

function updateAiStatus(partial: Partial<AiStatusSnapshot>): AiStatusSnapshot {
  const configured = Boolean(getApiKey());
  lastStatus = {
    ...lastStatus,
    ...partial,
    cerebrasConfigured: configured,
    checkedAt: new Date().toISOString(),
  };
  return lastStatus;
}

function classifyApiError(err: unknown): { status: number; reason: string } {
  if (typeof err === 'object' && err !== null) {
    const status = 'status' in err ? Number((err as { status?: unknown }).status) : 0;
    const name = 'name' in err ? String((err as { name?: unknown }).name) : '';
    if (name === 'AbortError' || name === 'APIConnectionTimeoutError') {
      return { status: 408, reason: 'Cerebras request timed out.' };
    }
    if (status === 401 || status === 403) {
      return { status, reason: 'Cerebras rejected the API key (check CEREBRAS_API_KEY).' };
    }
    if (status === 429) {
      return { status, reason: 'Cerebras rate limit reached — using fallback mode briefly.' };
    }
    if (status === 404) {
      return { status, reason: 'Requested Cerebras model is unavailable on this account.' };
    }
    if (status >= 500) {
      return { status, reason: 'Cerebras service is temporarily unavailable.' };
    }
  }
  return { status: 0, reason: 'Unable to reach Cerebras API — using fallback mode.' };
}

async function resolveCandidateModels(client: OpenAI): Promise<string[]> {
  const now = Date.now();
  if (cachedModels && now < cachedModels.expiresAt && cachedModels.ids.length > 0) {
    return cachedModels.ids;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const list = await client.models.list({ signal: controller.signal });
    clearTimeout(timer);

    const fetchedIds = (list.data ?? [])
      .map((m) => (typeof m.id === 'string' ? m.id.trim() : ''))
      .filter(Boolean);

    if (fetchedIds.length > 0) {
      const ordered = [
        ...PREFERRED_MODELS.filter((m) => fetchedIds.includes(m)),
        ...fetchedIds.filter((m) => !PREFERRED_MODELS.includes(m)),
      ];
      cachedModels = { ids: ordered, expiresAt: now + MODELS_CACHE_TTL_MS };
      updateAiStatus({ availableModels: fetchedIds.slice(0, 12) });
      return ordered;
    }
  } catch {
    // Fall through to static preference list if /models is unreachable or restricted
  }

  return [...PREFERRED_MODELS];
}

function isReasoningModel(modelId: string): boolean {
  return modelId.startsWith('gpt-oss');
}

interface CerebrasJsonResult<T> {
  data: T | null;
  modelUsed: string | null;
  latencyMs: number | null;
  aiStatus: AiConnectionState;
}

async function callCerebrasJson<T>(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 260,
): Promise<CerebrasJsonResult<T>> {
  const client = getCerebrasClient();
  if (!client) {
    updateAiStatus({
      status: 'unconfigured',
      activeModel: null,
      latencyMs: null,
      reason: 'CEREBRAS_API_KEY is not configured in server secrets.',
    });
    return { data: null, modelUsed: null, latencyMs: null, aiStatus: 'unconfigured' };
  }

  const candidates = await resolveCandidateModels(client);
  let lastErrorReason = 'No supported Cerebras model returned valid JSON.';

  for (const model of candidates.slice(0, 4)) {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      // Reasoning models (e.g. gpt-oss-120b) count thinking tokens inside max_completion_tokens
      const params: Record<string, unknown> = {
        model,
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: `${systemPrompt} Always respond with a single valid JSON object only, with no markdown fences or extra text.`,
          },
          { role: 'user', content: userPrompt },
        ],
      };

      if (isReasoningModel(model)) {
        params.reasoning_effort = 'low';
        params.max_completion_tokens = Math.max(768, maxTokens * 3);
      } else {
        params.max_tokens = maxTokens;
      }

      const completion = await client.chat.completions.create(
        params as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
        { signal: controller.signal },
      );

      const latencyMs = Date.now() - started;
      const content = completion.choices?.[0]?.message?.content ?? '';
      const parsed = extractJsonObject<T>(content);

      if (parsed) {
        updateAiStatus({
          status: 'connected',
          activeModel: model,
          latencyMs,
          reason: null,
        });
        return { data: parsed, modelUsed: model, latencyMs, aiStatus: 'connected' };
      }

      lastErrorReason = `Model ${model} returned an empty or non-JSON response.`;
    } catch (err: unknown) {
      const classified = classifyApiError(err);
      lastErrorReason = classified.reason;

      // Retry next candidate model only on model availability / parameter errors
      if (classified.status === 404 || classified.status === 400) {
        continue;
      }

      updateAiStatus({
        status: classified.status === 401 || classified.status === 403 ? 'error' : 'fallback',
        activeModel: null,
        latencyMs: Date.now() - started,
        reason: classified.reason,
      });
      return {
        data: null,
        modelUsed: null,
        latencyMs: Date.now() - started,
        aiStatus: classified.status === 401 || classified.status === 403 ? 'error' : 'fallback',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  updateAiStatus({
    status: 'fallback',
    activeModel: null,
    latencyMs: null,
    reason: lastErrorReason,
  });
  return { data: null, modelUsed: null, latencyMs: null, aiStatus: 'fallback' };
}

async function verifyCerebrasConnection(force = false): Promise<AiStatusSnapshot> {
  const client = getCerebrasClient();
  if (!client) {
    return updateAiStatus({
      status: 'unconfigured',
      activeModel: null,
      availableModels: [],
      latencyMs: null,
      reason: 'CEREBRAS_API_KEY is not configured in server secrets.',
    });
  }

  const now = Date.now();
  if (!force && now - lastVerifyTime < STATUS_CACHE_TTL_MS && lastStatus.status === 'connected') {
    return lastStatus;
  }
  lastVerifyTime = now;

  const probe = await callCerebrasJson<{ ok?: boolean; status?: string }>(
    'You are a health check responder.',
    'Return JSON: {"ok": true, "status": "ready"}',
    40,
  );

  if (probe.data && probe.modelUsed) {
    return lastStatus;
  }

  return lastStatus;
}

// ---------- Fallback Narratives (Guaranteed Playable Mode) ----------

interface MissionPayload {
  title: string;
  briefing: string;
  transmission: string;
  anomalyModifier: string;
}

const FALLBACK_MISSIONS: Record<number, MissionPayload> = {
  1: {
    title: 'Echoes at Meridian Transit',
    briefing:
      'Rain still falls over 2089 Meridian Plaza, yet centuries ahead its concrete is split by floating violet crystal. Restore power in the Past to read the Future hologram and unlock the transit override.',
    transmission:
      'Intercepted beacon: "Platform 7 departed on time... why are the clocks running backward?"',
    anomalyModifier: 'Temporal drift detected: every shift drains 10 reserve energy.',
  },
  2: {
    title: 'Fracture in Aegis Relay',
    briefing:
      'The subterranean quantum relay hums beneath a collapsed future dome. Inspect the engineering schematic in 2089, reroute the physical coolant anchor, then match the stabilized future frequencies.',
    transmission:
      'Intercepted log: "Do not let Solar and Quantum converge without cryo dampening—the core remembers."',
    anomalyModifier: 'Causal coupling active: hardware toggled in the Past rewrites Future diagnostics.',
  },
  3: {
    title: 'Collapse of Chronos Spire',
    briefing:
      'You have reached the heart of the city where four final protocols tore time in half. Piece together the exact causal sequence across both eras before the breach swallows the skyline.',
    transmission:
      'Intercepted voice: "The Paradox was not summoned—it was compiled from our final four commands."',
    anomalyModifier: 'High chronometric pressure: incorrect submissions destabilize your neural shield.',
  },
  4: {
    title: 'Confronting The Paradox',
    briefing:
      'Inside the obsidian cathedral, The Paradox weaves every timeline you altered into a weapon. Shift between Past and Future and deploy the three key fragments you uncovered to shatter its singularity.',
    transmission:
      'THE PARADOX: "You think changing the past saves tomorrow. I am everything you erased."',
    anomalyModifier: 'Final convergence: align the right era with the matching clue to breach each ring.',
  },
};

const FALLBACK_EVENTS: Record<
  number,
  {
    title: string;
    description: string;
    choices: Array<{ id: 'a' | 'b'; label: string; risk: string }>;
  }
> = {
  1: {
    title: 'Ghost Train Surge',
    description:
      'A translucent maglev phantom rockets down Platform 7, bleeding violet static into your chrono-suit. You can siphon its slipstream into your battery or brace behind a blast pillar.',
    choices: [
      { id: 'a', label: 'Siphon slipstream charge', risk: 'High Risk · Energy & Score' },
      { id: 'b', label: 'Brace behind blast pillar', risk: 'Low Risk · Protect Health' },
    ],
  },
  2: {
    title: 'Cryo Conduit Rupture',
    description:
      'A timeline echo cracks a coolant manifold spanning both centuries, flooding the floor with shimmering vapor. Rerouting the surge could stabilize the chamber—or scorch your suit.',
    choices: [
      { id: 'a', label: 'Overclock emergency vent', risk: 'High Risk · Bonus Score & Time' },
      { id: 'b', label: 'Seal bulkhead cautiously', risk: 'Low Risk · Steady Recovery' },
    ],
  },
  3: {
    title: 'Memory Echo Intercept',
    description:
      'The Spire broadcasts a distorted recording of your own voice from ten minutes in the future warning you to abort. Synchronizing with the echo risks temporal feedback.',
    choices: [
      { id: 'a', label: 'Sync with future echo', risk: 'High Risk · Major Energy & Intel' },
      { id: 'b', label: 'Purge feedback channel', risk: 'Low Risk · Preserve Stability' },
    ],
  },
};

// ---------- API Routes ----------

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    cerebrasConfigured: Boolean(getApiKey()),
    aiStatus: lastStatus.status,
    activeModel: lastStatus.activeModel,
  });
});

app.get('/api/ai/status', async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  const forceVerify = req.query?.verify === '1' || req.query?.verify === 'true';
  if (!getApiKey()) {
    const status = updateAiStatus({
      status: 'unconfigured',
      activeModel: null,
      availableModels: [],
      latencyMs: null,
      reason: 'CEREBRAS_API_KEY is not configured in server secrets.',
    });
    res.json(status);
    return;
  }
  if (forceVerify || !lastStatus.checkedAt) {
    const verified = await verifyCerebrasConnection(forceVerify);
    res.json(verified);
    return;
  }
  res.json({ ...lastStatus, cerebrasConfigured: true });
});

function sanitizeSessionMemory(raw: unknown) {
  const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    mistakes: clampNumber(obj.mistakes, 0, 50, 0),
    hintsUsed: clampNumber(obj.hintsUsed, 0, 50, 0),
    shiftsCount: clampNumber(obj.shiftsCount, 0, 200, 0),
    puzzlesSolved: clampNumber(obj.puzzlesSolved, 0, 4, 0),
    riskyChoices: clampNumber(obj.riskyChoices, 0, 20, 0),
    safeChoices: clampNumber(obj.safeChoices, 0, 20, 0),
    causalActions: sanitizeStringArray(obj.causalActions, 6, 80),
    recentMistakes: sanitizeStringArray(obj.recentMistakes, 5, 90),
    solvedPuzzles: sanitizeStringArray(obj.solvedPuzzles, 4, 80),
    recentDecisions: sanitizeStringArray(obj.recentDecisions, 6, 95),
    bossHits: clampNumber(obj.bossHits, 0, 10, 0),
    bossMisses: clampNumber(obj.bossMisses, 0, 20, 0),
    paradoxSeenLines: sanitizeStringArray(obj.paradoxSeenLines, 5, 110),
  };
}

function formatMemorySummary(mem: ReturnType<typeof sanitizeSessionMemory>): string {
  const style =
    mem.riskyChoices > mem.safeChoices
      ? 'bold risk-taker'
      : mem.safeChoices > mem.riskyChoices
        ? 'cautious tactician'
        : 'balanced analyst';
  const parts = [
    `Playstyle: ${style}`,
    `Solved: ${mem.puzzlesSolved}/3`,
    `Mistakes: ${mem.mistakes}`,
    `Hints: ${mem.hintsUsed}`,
    `Shifts: ${mem.shiftsCount}`,
  ];
  if (mem.causalActions.length) parts.push(`Past changes: ${mem.causalActions.join(', ')}`);
  if (mem.recentMistakes.length) parts.push(`Recent mistakes: ${mem.recentMistakes.join('; ')}`);
  if (mem.recentDecisions.length) parts.push(`Decisions: ${mem.recentDecisions.join('; ')}`);
  return parts.join(' | ');
}

function computeBaselineDifficulty(
  mem: ReturnType<typeof sanitizeSessionMemory>,
  health: number,
  levelId: number,
): 'forgiving' | 'standard' | 'intense' {
  if (mem.mistakes >= 2 || health <= 45 || mem.hintsUsed >= 2) {
    return 'forgiving';
  }
  if (levelId >= 2 && mem.mistakes === 0 && mem.hintsUsed === 0 && health >= 80) {
    return 'intense';
  }
  return 'standard';
}

app.post('/api/ai/mission', async (req, res) => {
  if (!checkRateLimit(req, res)) return;

  const levelId = clampNumber(req.body?.levelId, 1, 4, 1);
  const levelName = sanitizeText(req.body?.levelName, 80) || `Sector ${levelId}`;
  const objective = sanitizeText(req.body?.objective, 180) || 'Solve the cross-timeline puzzle.';
  const timeline = req.body?.timeline === 'FUTURE' ? 'FUTURE' : 'PAST';
  const previousDecisions = sanitizeStringArray(req.body?.previousDecisions, 6, 90);
  const score = clampNumber(req.body?.score, 0, 99999, 0);
  const health = clampNumber(req.body?.health, 0, 100, 100);
  const memory = sanitizeSessionMemory(req.body?.sessionMemory);
  const baselineDifficulty = computeBaselineDifficulty(memory, health, levelId);
  const memoryText = formatMemorySummary(memory);

  const systemPrompt =
    'You are the concise, atmospheric, memory-aware AI Game Master for ECHOES OF TOMORROW, a dark sci-fi time-manipulation puzzle adventure set in an abandoned city split between Past (2089) and Future (2247). Reference the player’s actual history when relevant and calibrate difficulty to their performance. Keep every field crisp and short.';

  const userPrompt = `Generate a mission briefing for Level ${levelId}: "${levelName}".
Current timeline: ${timeline}. Player health: ${health}/100, score: ${score}.
Objective: ${objective}.
Player session memory: ${memoryText}.
Recent player choices: ${previousDecisions.length ? previousDecisions.join('; ') : 'Just arrived in the abandoned city.'}
Suggested adaptive difficulty baseline: ${baselineDifficulty}.
Return JSON with keys:
- "title": 3-5 word evocative title
- "briefing": 2 concise sentences setting the scene, linking Past actions to Future consequences, and subtly acknowledging player history
- "transmission": 1 short intercepted quote (under 18 words)
- "anomalyModifier": 1 short tactical warning (under 14 words)
- "recommendedDifficulty": "forgiving" | "standard" | "intense"
- "difficultyReason": 1 short phrase (under 12 words) explaining why difficulty tuned this way
- "timerDeltaSeconds": integer between -15 and 25 (positive if player needs breathing room, negative/0 if thriving)`;

  const result = await callCerebrasJson<
    MissionPayload & {
      recommendedDifficulty?: string;
      difficultyReason?: string;
      timerDeltaSeconds?: number;
    }
  >(systemPrompt, userPrompt, 260);
  const fallback = FALLBACK_MISSIONS[levelId] ?? FALLBACK_MISSIONS[1];

  const validDifficulties = new Set(['forgiving', 'standard', 'intense']);
  const recommendedDifficulty =
    typeof result.data?.recommendedDifficulty === 'string' &&
    validDifficulties.has(result.data.recommendedDifficulty)
      ? (result.data.recommendedDifficulty as 'forgiving' | 'standard' | 'intense')
      : baselineDifficulty;

  const fallbackDiffReason =
    recommendedDifficulty === 'forgiving'
      ? 'Stabilizing rift pressure after recent anomalies.'
      : recommendedDifficulty === 'intense'
        ? 'Flawless run detected — raising temporal stakes.'
        : 'Balanced timeline pressure calibrated to your pace.';

  const payload: MissionPayload = {
    title: sanitizeText(result.data?.title, 70) || fallback.title,
    briefing: sanitizeText(result.data?.briefing, 320) || fallback.briefing,
    transmission: sanitizeText(result.data?.transmission, 180) || fallback.transmission,
    anomalyModifier: sanitizeText(result.data?.anomalyModifier, 140) || fallback.anomalyModifier,
  };

  res.json({
    ...payload,
    recommendedDifficulty,
    difficultyReason: sanitizeText(result.data?.difficultyReason, 100) || fallbackDiffReason,
    timerDeltaSeconds: clampNumber(
      result.data?.timerDeltaSeconds,
      -15,
      25,
      recommendedDifficulty === 'forgiving' ? 15 : recommendedDifficulty === 'intense' ? -10 : 0,
    ),
    aiPowered: Boolean(result.modelUsed),
    modelUsed: result.modelUsed ?? 'fallback-engine',
    latencyMs: result.latencyMs,
    aiStatus: result.aiStatus,
  });
});

app.post('/api/ai/response', async (req, res) => {
  if (!checkRateLimit(req, res)) return;

  const allowedTypes = new Set(['reaction', 'hint', 'event', 'event_choice', 'boss_turn']);
  const actionType =
    typeof req.body?.actionType === 'string' && allowedTypes.has(req.body.actionType)
      ? req.body.actionType
      : 'reaction';

  const levelId = clampNumber(req.body?.levelId, 1, 4, 1);
  const timeline = req.body?.timeline === 'FUTURE' ? 'FUTURE' : 'PAST';
  const detail = sanitizeText(req.body?.detail, 240);
  const success = typeof req.body?.success === 'boolean' ? req.body.success : undefined;
  const discoveredClues = sanitizeStringArray(req.body?.discoveredClues, 10, 140);
  const missingClueHints = sanitizeStringArray(req.body?.missingClueHints, 6, 120);
  const puzzlePrompt = sanitizeText(req.body?.puzzlePrompt, 220);
  const health = clampNumber(req.body?.health, 0, 100, 100);
  const energy = clampNumber(req.body?.energy, 0, 100, 100);
  const score = clampNumber(req.body?.score, 0, 99999, 0);
  const bossPhase = clampNumber(req.body?.bossPhase, 1, 3, 1);
  const memory = sanitizeSessionMemory(req.body?.sessionMemory);
  const memorySummary = formatMemorySummary(memory);

  const baseSystem =
    'You are the concise, memory-aware AI Game Master for ECHOES OF TOMORROW (Past 2089 vs Future 2247). Keep outputs sharp, atmospheric, under 35 words per text field, unpredictable, and grounded in the player’s actual history.';

  if (actionType === 'hint') {
    const userPrompt = `Player requests a contextual hint on Level ${levelId} while in ${timeline}.
Puzzle goal: ${puzzlePrompt}
Clues already discovered: ${discoveredClues.length ? discoveredClues.join(' | ') : 'None yet'}
Unfound leads: ${missingClueHints.length ? missingClueHints.join(' | ') : 'All clues collected — ready to synthesize solution.'}
Player memory: ${memorySummary}.
Give ONE sharp, non-spoiling deduction hint adapted to how many mistakes (${memory.mistakes}) and hints (${memory.hintsUsed}) they have used.
Return JSON: { "message": string, "focusTimeline": "PAST" | "FUTURE" }`;

    const result = await callCerebrasJson<{ message?: string; focusTimeline?: string }>(
      baseSystem,
      userPrompt,
      160,
    );

    const fallbackMsg =
      missingClueHints.length > 0
        ? `Shift focus carefully: ${missingClueHints[0]}`
        : 'You hold every piece of evidence. Cross-reference your Past baseline against the Future distortion in the Evidence Log.';

    const focusTimeline =
      result.data?.focusTimeline === 'PAST' || result.data?.focusTimeline === 'FUTURE'
        ? result.data.focusTimeline
        : timeline === 'PAST'
          ? 'FUTURE'
          : 'PAST';

    res.json({
      message: sanitizeText(result.data?.message, 260) || fallbackMsg,
      focusTimeline,
      aiPowered: Boolean(result.modelUsed),
      modelUsed: result.modelUsed ?? 'fallback-engine',
      latencyMs: result.latencyMs,
      aiStatus: result.aiStatus,
    });
    return;
  }

  if (actionType === 'event') {
    const userPrompt = `Trigger an unexpected temporal story anomaly on Level ${levelId} in the ${timeline} timeline.
Player status: Health ${health}, Energy ${energy}, Score ${score}. Context: ${detail || 'Exploring sector'}.
Session memory: ${memorySummary}.
Create a tense micro-dilemma with 2 distinct tactical choices (one riskier/higher upside, one safer).
Return JSON:
{
  "title": "2-4 words",
  "description": "2 concise atmospheric sentences (under 36 words total)",
  "choices": [
    { "id": "a", "label": "3-5 word action", "risk": "High Risk · ..." },
    { "id": "b", "label": "3-5 word action", "risk": "Low Risk · ..." }
  ]
}`;

    const result = await callCerebrasJson<{
      title?: string;
      description?: string;
      choices?: Array<{ id?: string; label?: string; risk?: string }>;
    }>(baseSystem, userPrompt, 220);

    const fallbackEvent = FALLBACK_EVENTS[levelId] ?? FALLBACK_EVENTS[1];
    const parsedChoices =
      Array.isArray(result.data?.choices) && result.data.choices.length >= 2
        ? [
            {
              id: 'a' as const,
              label: sanitizeText(result.data.choices[0]?.label, 52) || fallbackEvent.choices[0].label,
              risk: sanitizeText(result.data.choices[0]?.risk, 40) || fallbackEvent.choices[0].risk,
            },
            {
              id: 'b' as const,
              label: sanitizeText(result.data.choices[1]?.label, 52) || fallbackEvent.choices[1].label,
              risk: sanitizeText(result.data.choices[1]?.risk, 40) || fallbackEvent.choices[1].risk,
            },
          ]
        : fallbackEvent.choices;

    res.json({
      title: sanitizeText(result.data?.title, 60) || fallbackEvent.title,
      description: sanitizeText(result.data?.description, 260) || fallbackEvent.description,
      choices: parsedChoices,
      aiPowered: Boolean(result.modelUsed),
      modelUsed: result.modelUsed ?? 'fallback-engine',
      latencyMs: result.latencyMs,
      aiStatus: result.aiStatus,
    });
    return;
  }

  if (actionType === 'event_choice') {
    const isRisky = detail.toLowerCase().includes('[choice:a]');
    const userPrompt = `The player resolved a temporal anomaly on Level ${levelId} (${timeline}): ${detail}.
Current Health ${health}, Energy ${energy}. Session memory: ${memorySummary}.
Decide the dramatic narrative outcome and balanced numeric deltas.
Return JSON:
{
  "outcome": "1-2 dramatic sentences describing what happened",
  "healthDelta": integer between -16 and 12,
  "energyDelta": integer between -10 and 22,
  "scoreDelta": integer between -40 and 220,
  "timeDelta": integer between -15 and 20,
  "consequenceTag": "2-3 word summary like 'Energy Siphoned' or 'Temporal Burn'"
}`;

    const result = await callCerebrasJson<{
      outcome?: string;
      healthDelta?: number;
      energyDelta?: number;
      scoreDelta?: number;
      timeDelta?: number;
      consequenceTag?: string;
    }>(baseSystem, userPrompt, 190);

    const luckyRoll = (score + energy + levelId) % 3 !== 0;
    const fallbackOutcome = isRisky
      ? luckyRoll
        ? {
            outcome:
              'You ride the violet surge cleanly, channeling raw chronometric charge directly into your suit reserves.',
            healthDelta: -5,
            energyDelta: 20,
            scoreDelta: 160,
            timeDelta: 10,
            consequenceTag: 'Surge Harvested',
          }
        : {
            outcome:
              'The anomaly snaps back violently, scorching your visor before you can sever the link—yet a fragment of data survives.',
            healthDelta: -14,
            energyDelta: 10,
            scoreDelta: 80,
            timeDelta: -8,
            consequenceTag: 'Temporal Backlash',
          }
      : {
          outcome:
            'You seal the breach methodically. The distortion passes harmlessly, stabilizing your suit integrity.',
          healthDelta: 8,
          energyDelta: 10,
          scoreDelta: 75,
          timeDelta: 0,
          consequenceTag: 'Breach Contained',
        };

    res.json({
      outcome: sanitizeText(result.data?.outcome, 240) || fallbackOutcome.outcome,
      healthDelta: clampNumber(result.data?.healthDelta, -16, 12, fallbackOutcome.healthDelta),
      energyDelta: clampNumber(result.data?.energyDelta, -10, 22, fallbackOutcome.energyDelta),
      scoreDelta: clampNumber(result.data?.scoreDelta, -40, 220, fallbackOutcome.scoreDelta),
      timeDelta: clampNumber(result.data?.timeDelta, -15, 20, fallbackOutcome.timeDelta),
      consequenceTag: sanitizeText(result.data?.consequenceTag, 40) || fallbackOutcome.consequenceTag,
      aiPowered: Boolean(result.modelUsed),
      modelUsed: result.modelUsed ?? 'fallback-engine',
      latencyMs: result.latencyMs,
      aiStatus: result.aiStatus,
    });
    return;
  }

  if (actionType === 'boss_turn') {
    const recentDecisions = sanitizeStringArray(req.body?.recentDecisions, 5, 90);
    const avoidedLines = memory.paradoxSeenLines.join(' | ');
    const userPrompt = `You are voicing THE PARADOX, an enigmatic, memory-aware cosmic AI entity inside the obsidian quantum cathedral (Phase ${bossPhase}/3, current era: ${timeline}).
Player action: ${detail}. Hit landed: ${success ? 'YES, shattered a Paradox ring' : 'NO, triggered temporal backlash'}.
Player Health: ${health}/100, Energy: ${energy}/100, Boss Hits: ${memory.bossHits}, Boss Misses: ${memory.bossMisses}.
Complete player session memory: ${memorySummary}.
Specific recent decisions: ${recentDecisions.length ? recentDecisions.join('; ') : 'Entered the cathedral directly.'}
Avoid repeating these previous taunts: ${avoidedLines || 'None yet'}.
Choose THE PARADOX's emotional/tactical stance based on player behavior (e.g., if zero mistakes -> intrigued or desperate; if multiple mistakes -> mocking or calculating; if last ring -> enraged or desperate).
Return JSON:
{
  "message": "1-2 vivid cinematic sentences describing the clash inside the quantum cathedral",
  "paradoxTaunt": "1 chilling, mysterious, unpredictable sentence spoken directly by THE PARADOX referencing something SPECIFIC the player did earlier (under 20 words)",
  "paradoxMood": "mocking" | "calculating" | "intrigued" | "desperate" | "enraged",
  "observedTrait": "3-5 word phrase describing what THE PARADOX noticed about the player (e.g. 'Relentless precision', 'Reckless under pressure')"
}`;

    const result = await callCerebrasJson<{
      message?: string;
      paradoxTaunt?: string;
      paradoxMood?: string;
      observedTrait?: string;
    }>(baseSystem, userPrompt, 230);

    const validMoods = new Set(['mocking', 'calculating', 'intrigued', 'desperate', 'enraged']);
    const fallbackMood =
      bossPhase >= 3 && success
        ? 'desperate'
        : success
          ? memory.mistakes === 0
            ? 'intrigued'
            : 'enraged'
          : memory.bossMisses >= 1
            ? 'mocking'
            : 'calculating';

    const paradoxMood =
      typeof result.data?.paradoxMood === 'string' && validMoods.has(result.data.paradoxMood)
        ? result.data.paradoxMood
        : fallbackMood;

    const fallbackBoss = success
      ? {
          message:
            'Your cross-timeline evidence tears through the singularity ring, showering the obsidian floor in violet sparks.',
          paradoxTaunt:
            memory.mistakes === 0
              ? '"Flawless so far... fascinating. How long before tomorrow breaks your nerve?"'
              : '"Impossible—you still carry the switches you flipped in 2089."',
          observedTrait: memory.mistakes === 0 ? 'Unbroken temporal precision' : 'Resilient after setbacks',
        }
      : {
          message:
            'The Paradox bends your countermeasure backward through time, slamming your suit with a wave of fracture energy.',
          paradoxTaunt:
            memory.mistakes > 0
              ? '"Another mistake added to your archive. You hesitate just like the architects did."'
              : '"Wrong era, wrong memory. Every fracture feeds my loop."',
          observedTrait: memory.riskyChoices > memory.safeChoices ? 'Gambling with causality' : 'Mistimed era shift',
        };

    res.json({
      message: sanitizeText(result.data?.message, 250) || fallbackBoss.message,
      paradoxTaunt: sanitizeText(result.data?.paradoxTaunt, 175) || fallbackBoss.paradoxTaunt,
      paradoxMood,
      observedTrait: sanitizeText(result.data?.observedTrait, 60) || fallbackBoss.observedTrait,
      aiPowered: Boolean(result.modelUsed),
      modelUsed: result.modelUsed ?? 'fallback-engine',
      latencyMs: result.latencyMs,
      aiStatus: result.aiStatus,
    });
    return;
  }

  // Default: 'reaction'
  const userPrompt = `React in 1-2 short atmospheric sentences to this player action on Level ${levelId} (${timeline}):
Action: ${detail}. Outcome: ${success === true ? 'Success' : success === false ? 'Failure/Consequence' : 'Discovery'}.
Health: ${health}, Energy: ${energy}. Session memory: ${memorySummary}.
Return JSON: { "message": string, "tone": "positive" | "warning" | "neutral" | "paradox" }`;

  const result = await callCerebrasJson<{ message?: string; tone?: string }>(
    baseSystem,
    userPrompt,
    140,
  );

  const fallbackMessage =
    success === true
      ? 'The timeline locks into resonance—what you altered in the Past now echoes cleanly across the Future.'
      : success === false
        ? 'A jagged temporal tremor rejects your input, draining stability from the surrounding district.'
        : 'New temporal evidence logged. Compare this fragment against the opposite century to uncover the truth.';

  const validTones = new Set(['positive', 'warning', 'neutral', 'paradox']);
  const tone =
    typeof result.data?.tone === 'string' && validTones.has(result.data.tone)
      ? result.data.tone
      : success === true
        ? 'positive'
        : success === false
          ? 'warning'
          : 'neutral';

  res.json({
    message: sanitizeText(result.data?.message, 240) || fallbackMessage,
    tone,
    aiPowered: Boolean(result.modelUsed),
    modelUsed: result.modelUsed ?? 'fallback-engine',
    latencyMs: result.latencyMs,
    aiStatus: result.aiStatus,
  });
});

app.post('/api/ai/ending', async (req, res) => {
  if (!checkRateLimit(req, res)) return;

  const allowedEndings = new Set(['Timeline Restored', 'Eternal Paradox', 'Reality Destroyed']);
  const endingType =
    typeof req.body?.endingType === 'string' && allowedEndings.has(req.body.endingType)
      ? req.body.endingType
      : 'Reality Destroyed';

  const score = clampNumber(req.body?.score, 0, 99999, 0);
  const timeSurvived = clampNumber(req.body?.timeSurvived, 0, 3600, 0);
  const puzzlesSolved = clampNumber(req.body?.puzzlesSolved, 0, 4, 0);
  const discoveredCluesCount = clampNumber(req.body?.discoveredCluesCount, 0, 30, 0);
  const health = clampNumber(req.body?.health, 0, 100, 0);
  const decisions = sanitizeStringArray(req.body?.decisions, 8, 100);
  const memory = sanitizeSessionMemory(req.body?.sessionMemory);

  const systemPrompt =
    'You are the cinematic narrator concluding ECHOES OF TOMORROW. Write an unforgettable, tight sci-fi ending reflecting the player’s actual journey, mistakes, courage, and choices.';

  const userPrompt = `Generate the closing epilogue for ending: "${endingType}".
Player metrics: Score ${score}, Time Survived ${timeSurvived}s, Puzzles Solved ${puzzlesSolved}/3, Clues Uncovered ${discoveredCluesCount}, Final Health ${health}/100.
Session memory: ${formatMemorySummary(memory)}.
Key choices made: ${decisions.length ? decisions.join('; ') : 'Navigated the fractured city.'}
Return JSON:
{
  "headline": "3-6 word cinematic ending subtitle",
  "epilogue": "3 vivid sentences tying their exact choices, mistakes or precision, and survival into the fate of 2089 and 2247.",
  "echoQuote": "One haunting closing aphorism under 16 words."
}`;

  const result = await callCerebrasJson<{
    headline?: string;
    epilogue?: string;
    echoQuote?: string;
  }>(systemPrompt, userPrompt, 260);

  const fallbackEndings: Record<
    string,
    { headline: string; epilogue: string; echoQuote: string }
  > = {
    'Timeline Restored': {
      headline: 'Dawn Over Meridian',
      epilogue:
        'As The Paradox shatters into harmless light, the violet rift above the abandoned city stitches itself closed. Across Meridian Transit and Chronos Spire, stagnant clocks tick forward in unison—carrying every mercy you anchored in 2089 into a living 2247. Tomorrow remembers your hand, and for the first time in centuries, the skyline breathes again.',
      echoQuote: 'The future is no longer a ruin—it is a promise kept.',
    },
    'Eternal Paradox': {
      headline: 'The Infinite Architecture',
      epilogue:
        'Instead of erasing The Paradox, you bind your own frequency to its obsidian rings, freezing both centuries in a luminous equilibrium. Rain hangs suspended over 2089 while crystalline spires hum endlessly in 2247, neither era destroyed nor free. You remain the silent warden of a loop that never ends and never forgets.',
      echoQuote: 'To hold tomorrow forever, you became the echo itself.',
    },
    'Reality Destroyed': {
      headline: 'Silence Between Seconds',
      epilogue:
        'Your chrono-suit fails as the breach tears open across both horizons, collapsing 2089 and 2247 into a single blinding fracture. Meridian’s towers dissolve into drifting static while The Paradox reclaims the final relay. Only a faint signal loops in the dark, waiting for another traveler to try again.',
      echoQuote: 'When the past breaks, tomorrow has nowhere left to stand.',
    },
  };

  const fallback = fallbackEndings[endingType] ?? fallbackEndings['Reality Destroyed'];

  res.json({
    endingType,
    headline: sanitizeText(result.data?.headline, 80) || fallback.headline,
    epilogue: sanitizeText(result.data?.epilogue, 520) || fallback.epilogue,
    echoQuote: sanitizeText(result.data?.echoQuote, 140) || fallback.echoQuote,
    aiPowered: Boolean(result.modelUsed),
    modelUsed: result.modelUsed ?? 'fallback-engine',
    latencyMs: result.latencyMs,
    aiStatus: result.aiStatus,
  });
});

// ---------- Vite Dev Middleware & Production Static Hosting ----------

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Echoes of Tomorrow server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
