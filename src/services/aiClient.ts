import type {
  AiConnectionState,
  AiStatusInfo,
  EndingReport,
  EndingType,
  MissionBriefing,
  ParadoxMood,
  SessionMemory,
  StoryEvent,
  Timeline,
} from '../types/game';

type AiResponseMeta = {
  aiPowered?: boolean;
  modelUsed?: string;
  latencyMs?: number | null;
  aiStatus?: AiConnectionState;
};

type StatusListener = (update: Partial<AiStatusInfo>) => void;
const statusListeners = new Set<StatusListener>();

export function subscribeAiStatus(listener: StatusListener): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

function notifyAiStatus(meta: AiResponseMeta): void {
  if (!meta.aiStatus && typeof meta.aiPowered !== 'boolean') return;
  const nextStatus: AiConnectionState =
    meta.aiStatus ?? (meta.aiPowered ? 'connected' : 'fallback');
  const update: Partial<AiStatusInfo> = {
    status: nextStatus,
    activeModel: meta.aiPowered ? (meta.modelUsed ?? null) : null,
    latencyMs: typeof meta.latencyMs === 'number' ? meta.latencyMs : null,
    checkedAt: new Date().toISOString(),
  };
  statusListeners.forEach((listener) => listener(update));
}

export async function fetchAiStatus(verify = false): Promise<AiStatusInfo> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 11000);
  try {
    const response = await fetch(`/api/ai/status${verify ? '?verify=1' : ''}`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const info = (await response.json()) as AiStatusInfo;
    statusListeners.forEach((listener) => listener(info));
    return info;
  } catch {
    const fallback: AiStatusInfo = {
      status: 'error',
      cerebrasConfigured: false,
      activeModel: null,
      availableModels: [],
      latencyMs: null,
      checkedAt: new Date().toISOString(),
      reason: 'Could not reach backend AI status endpoint.',
    };
    statusListeners.forEach((listener) => listener(fallback));
    return fallback;
  } finally {
    window.clearTimeout(timeout);
  }
}

async function postJson<T extends AiResponseMeta>(
  url: string,
  body: Record<string, unknown>,
): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 11000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const json = (await response.json()) as T;
    notifyAiStatus(json);
    return json;
  } catch (err) {
    notifyAiStatus({ aiStatus: 'fallback', aiPowered: false, latencyMs: null });
    throw err;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function fetchMissionBriefing(params: {
  levelId: 1 | 2 | 3 | 4;
  levelName: string;
  objective: string;
  timeline: Timeline;
  previousDecisions: string[];
  score: number;
  health: number;
  sessionMemory?: SessionMemory;
}): Promise<MissionBriefing> {
  try {
    return await postJson<MissionBriefing>('/api/ai/mission', params);
  } catch {
    return {
      title: params.levelName,
      briefing: params.objective,
      transmission: 'Signal interference across the rift—explore both Past and Future to proceed.',
      anomalyModifier: 'Reality shifts consume 10 energy.',
      recommendedDifficulty: 'standard',
      difficultyReason: 'Standard timeline pressure active.',
      timerDeltaSeconds: 0,
      aiPowered: false,
      modelUsed: 'offline-fallback',
    };
  }
}

export async function fetchAiReaction(params: {
  levelId: 1 | 2 | 3 | 4;
  timeline: Timeline;
  detail: string;
  success?: boolean;
  health: number;
  energy: number;
  score: number;
  sessionMemory?: SessionMemory;
}): Promise<{ message: string; tone: 'neutral' | 'positive' | 'warning' | 'paradox'; aiPowered: boolean }> {
  try {
    return await postJson('/api/ai/response', {
      actionType: 'reaction',
      ...params,
    });
  } catch {
    return {
      message:
        params.success === false
          ? 'The timeline resists your input, sending a fracture pulse through your suit.'
          : 'Your change echoes across both centuries. Watch how the opposite era responds.',
      tone: params.success === false ? 'warning' : 'neutral',
      aiPowered: false,
    };
  }
}

export async function fetchAiHint(params: {
  levelId: 1 | 2 | 3 | 4;
  timeline: Timeline;
  puzzlePrompt: string;
  discoveredClues: string[];
  missingClueHints: string[];
  health: number;
  energy: number;
  score: number;
  sessionMemory?: SessionMemory;
}): Promise<{ message: string; focusTimeline: Timeline; aiPowered: boolean }> {
  try {
    return await postJson('/api/ai/response', {
      actionType: 'hint',
      ...params,
    });
  } catch {
    return {
      message:
        params.missingClueHints[0] ??
        'Review every clue in your Evidence Log and combine Past baselines with Future distortions.',
      focusTimeline: params.timeline === 'PAST' ? 'FUTURE' : 'PAST',
      aiPowered: false,
    };
  }
}

export async function fetchStoryEvent(params: {
  levelId: 1 | 2 | 3;
  timeline: Timeline;
  detail: string;
  health: number;
  energy: number;
  score: number;
  sessionMemory?: SessionMemory;
}): Promise<StoryEvent> {
  try {
    return await postJson<StoryEvent>('/api/ai/response', {
      actionType: 'event',
      ...params,
    });
  } catch {
    return {
      title: 'Temporal Echo Surge',
      description:
        'A sudden violet ripple fractures the air around you, pulling static from two centuries at once.',
      choices: [
        { id: 'a', label: 'Absorb raw surge energy', risk: 'High Risk · Energy & Score' },
        { id: 'b', label: 'Stabilize suit shield', risk: 'Low Risk · Protect Health' },
      ],
      aiPowered: false,
    };
  }
}

export async function resolveStoryEventChoice(params: {
  levelId: 1 | 2 | 3;
  timeline: Timeline;
  eventTitle: string;
  choiceId: 'a' | 'b';
  choiceLabel: string;
  health: number;
  energy: number;
  score: number;
  sessionMemory?: SessionMemory;
}): Promise<{
  outcome: string;
  healthDelta: number;
  energyDelta: number;
  scoreDelta: number;
  timeDelta: number;
  consequenceTag: string;
  aiPowered: boolean;
}> {
  try {
    return await postJson('/api/ai/response', {
      actionType: 'event_choice',
      levelId: params.levelId,
      timeline: params.timeline,
      detail: `Event "${params.eventTitle}" -> [choice:${params.choiceId}] ${params.choiceLabel}`,
      health: params.health,
      energy: params.energy,
      score: params.score,
      sessionMemory: params.sessionMemory,
    });
  } catch {
    return params.choiceId === 'a'
      ? {
          outcome: 'You harvest the surge cleanly, supercharging your temporal capacitor.',
          healthDelta: -6,
          energyDelta: 18,
          scoreDelta: 140,
          timeDelta: 8,
          consequenceTag: 'Surge Harvested',
          aiPowered: false,
        }
      : {
          outcome: 'You ride out the distortion behind cover, restoring suit stability.',
          healthDelta: 8,
          energyDelta: 10,
          scoreDelta: 75,
          timeDelta: 0,
          consequenceTag: 'Stability Held',
          aiPowered: false,
        };
  }
}

export async function fetchBossReaction(params: {
  bossPhase: 1 | 2 | 3;
  timeline: Timeline;
  detail: string;
  success: boolean;
  health: number;
  energy: number;
  score: number;
  recentDecisions?: string[];
  sessionMemory?: SessionMemory;
}): Promise<{
  message: string;
  paradoxTaunt: string;
  paradoxMood: ParadoxMood;
  observedTrait: string;
  aiPowered: boolean;
}> {
  try {
    return await postJson('/api/ai/response', {
      actionType: 'boss_turn',
      levelId: 4,
      ...params,
    });
  } catch {
    return params.success
      ? {
          message: 'A massive obsidian ring fractures, destabilizing The Paradox core.',
          paradoxTaunt: '"You carry fragments of a city that should not remember."',
          paradoxMood: 'intrigued',
          observedTrait: 'Cross-timeline recall',
          aiPowered: false,
        }
      : {
          message: 'The Paradox deflects your strike with a wave of temporal backlash.',
          paradoxTaunt: '"Wrong era. Wrong memory. Try again before time runs out."',
          paradoxMood: 'mocking',
          observedTrait: 'Mistimed countermeasure',
          aiPowered: false,
        };
  }
}

export async function fetchEndingNarrative(params: {
  endingType: EndingType;
  score: number;
  timeSurvived: number;
  puzzlesSolved: number;
  decisions: string[];
  discoveredCluesCount: number;
  health: number;
  sessionMemory?: SessionMemory;
}): Promise<EndingReport> {
  try {
    return await postJson<EndingReport>('/api/ai/ending', params);
  } catch {
    const fallbackHeadlines: Record<EndingType, string> = {
      'Timeline Restored': 'Dawn Over Meridian',
      'Eternal Paradox': 'The Infinite Loop',
      'Reality Destroyed': 'Silence Between Seconds',
    };
    return {
      endingType: params.endingType,
      headline: fallbackHeadlines[params.endingType],
      epilogue:
        params.endingType === 'Timeline Restored'
          ? 'The violet rift seals above Meridian as both centuries align in harmony. Every change you anchored in the Past blossoms into a living Future.'
          : params.endingType === 'Eternal Paradox'
            ? 'You bind yourself to the obsidian rings, preserving both 2089 and 2247 in a shimmering, timeless equilibrium.'
            : 'The chronometric breach consumes both horizons before the city can be stabilized. Only faint echoes remain.',
      echoQuote: 'The future remembers what you change in the past.',
      aiPowered: false,
      modelUsed: 'offline-fallback',
    };
  }
}
