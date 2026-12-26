export type GameScreen = 'INTRO' | 'PLAYING' | 'BOSS' | 'RESULTS';

export type Timeline = 'PAST' | 'FUTURE';

export type EndingType = 'Timeline Restored' | 'Eternal Paradox' | 'Reality Destroyed';

export interface HotspotClue {
  id: string;
  timeline: Timeline;
  label: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  clueTitle: string;
  clueText: string;
  /** If set, clicking this hotspot in PAST flips a causal flag that changes the FUTURE */
  setsCausalFlag?: string;
  causalActionLabel?: string;
  /** If set, this hotspot requires a causal flag from PAST before revealing its full clue */
  requiresCausalFlag?: string;
  lockedMessage?: string;
  /** Whether discovering this clue triggers a Cerebras unexpected story event */
  triggersEvent?: boolean;
}

export type PuzzleType = 'CODE_LOCK' | 'CONDUIT_CALIBRATION' | 'CAUSAL_SEQUENCE';

export interface LevelConfig {
  id: 1 | 2 | 3;
  sectorName: string;
  subtitle: string;
  objective: string;
  puzzleType: PuzzleType;
  puzzleTitle: string;
  puzzlePrompt: string;
  pastImage: string;
  futureImage: string;
  hotspots: HotspotClue[];
  requiredCausalFlag: string;
  requiredCausalFlagHint: string;
  keyFragmentId: string;
  keyFragmentName: string;
  keyFragmentSummary: string;
  keyFragmentEra: Timeline;
  solutionCode?: string;
  solutionConduits?: { solar: number; cryo: number; quantum: number };
  solutionSequence?: string[];
  sequenceOptions?: Array<{ id: string; label: string; detail: string }>;
}

export interface BossPhaseConfig {
  phase: 1 | 2 | 3;
  ringName: string;
  attackTitle: string;
  attackDescription: string;
  requiredTimeline: Timeline;
  requiredKeyId: string;
  weaknessHint: string;
}

export interface MissionBriefing {
  title: string;
  briefing: string;
  transmission: string;
  anomalyModifier: string;
  recommendedDifficulty?: AdaptiveDifficultyTier;
  difficultyReason?: string;
  timerDeltaSeconds?: number;
  aiPowered: boolean;
  modelUsed: string;
}

export interface NarrativeEntry {
  id: string;
  source: 'AI Game Master' | 'The Paradox' | 'Field Log';
  text: string;
  tone: 'neutral' | 'positive' | 'warning' | 'paradox';
  timestamp: string;
}

export interface StoryEventChoice {
  id: 'a' | 'b';
  label: string;
  risk: string;
}

export interface StoryEvent {
  title: string;
  description: string;
  choices: StoryEventChoice[];
  aiPowered: boolean;
}

export interface EndingReport {
  endingType: EndingType;
  headline: string;
  epilogue: string;
  echoQuote: string;
  aiPowered: boolean;
  modelUsed: string;
}

export interface DecisionRecord {
  id: string;
  levelLabel: string;
  summary: string;
  impact: string;
}

export type AiConnectionState = 'checking' | 'connected' | 'unconfigured' | 'fallback' | 'error';

export interface AiStatusInfo {
  status: AiConnectionState;
  cerebrasConfigured: boolean;
  activeModel: string | null;
  availableModels: string[];
  latencyMs: number | null;
  checkedAt: string | null;
  reason: string | null;
}

export type AdaptiveDifficultyTier = 'forgiving' | 'standard' | 'intense';

export interface DifficultyProfile {
  tier: AdaptiveDifficultyTier;
  wrongAttemptDamage: number;
  hintEnergyCost: number;
  reason: string;
}

export type ParadoxMood = 'mocking' | 'calculating' | 'intrigued' | 'desperate' | 'enraged';

export interface SessionMemory {
  mistakes: number;
  hintsUsed: number;
  shiftsCount: number;
  puzzlesSolved: number;
  riskyChoices: number;
  safeChoices: number;
  causalActions: string[];
  recentMistakes: string[];
  solvedPuzzles: string[];
  recentDecisions: string[];
  bossHits: number;
  bossMisses: number;
  paradoxSeenLines: string[];
}

