import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  BOSS_PHASES,
  HINT_ENERGY_COST,
  INITIAL_TIMER_SECONDS,
  LEVELS,
  SHIFT_ENERGY_COST,
} from './data/gameData';
import type {
  AiStatusInfo,
  DecisionRecord,
  EndingReport,
  EndingType,
  GameScreen,
  HotspotClue,
  MissionBriefing,
  NarrativeEntry,
  StoryEvent,
  StoryEventChoice,
  Timeline,
} from './types/game';
import {
  fetchAiHint,
  fetchAiReaction,
  fetchAiStatus,
  fetchBossReaction,
  fetchEndingNarrative,
  fetchMissionBriefing,
  fetchStoryEvent,
  resolveStoryEventChoice,
  subscribeAiStatus,
} from './services/aiClient';
import { audioEngine } from './utils/audio';
import { IntroScreen } from './components/IntroScreen';
import { InstructionsModal } from './components/InstructionsModal';
import { GameHud } from './components/GameHud';
import { TimelineViewport } from './components/TimelineViewport';
import { PuzzleConsole } from './components/PuzzleConsole';
import { AiGameMasterPanel } from './components/AiGameMasterPanel';
import { BossArena } from './components/BossArena';
import { ResultsScreen } from './components/ResultsScreen';

function makeTimestamp(): string {
  const now = new Date();
  return `${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
}

export function App() {
  const [screen, setScreen] = useState<GameScreen>('INTRO');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [instructionsOpen, setInstructionsOpen] = useState(false);

  // Core Gameplay State
  const [levelIndex, setLevelIndex] = useState(0);
  const [timeline, setTimeline] = useState<Timeline>('PAST');
  const [isShifting, setIsShifting] = useState(false);

  const [health, setHealth] = useState(100);
  const [energy, setEnergy] = useState(100);
  const [score, setScore] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(INITIAL_TIMER_SECONDS);
  const [timeSurvived, setTimeSurvived] = useState(0);
  const [puzzlesSolved, setPuzzlesSolved] = useState(0);

  // Exploration & Cross-Timeline Causality
  const [discoveredClueIds, setDiscoveredClueIds] = useState<string[]>([]);
  const [causalFlags, setCausalFlags] = useState<string[]>([]);
  const [unlockedKeyIds, setUnlockedKeyIds] = useState<string[]>([]);
  const [triggeredEventLevels, setTriggeredEventLevels] = useState<number[]>([]);
  const [decisions, setDecisions] = useState<DecisionRecord[]>([]);

  const [activeHotspot, setActiveHotspot] = useState<HotspotClue | null>(null);
  const [activeHotspotMessage, setActiveHotspotMessage] = useState<string | null>(null);
  const [puzzleFeedback, setPuzzleFeedback] = useState<{
    type: 'error' | 'success' | 'info';
    message: string;
  } | null>(null);

  // AI Game Master State
  const [mission, setMission] = useState<MissionBriefing | null>(null);
  const [isLoadingMission, setIsLoadingMission] = useState(false);
  const [narrativeLog, setNarrativeLog] = useState<NarrativeEntry[]>([]);
  const [activeEvent, setActiveEvent] = useState<StoryEvent | null>(null);
  const [isResolvingEvent, setIsResolvingEvent] = useState(false);
  const [isRequestingHint, setIsRequestingHint] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiStatusInfo>({
    status: 'checking',
    cerebrasConfigured: false,
    activeModel: null,
    availableModels: [],
    latencyMs: null,
    checkedAt: null,
    reason: null,
  });
  const [isCheckingAi, setIsCheckingAi] = useState(false);

  // Final Boss State
  const [bossPhase, setBossPhase] = useState<1 | 2 | 3>(1);
  const [bossRingsRemaining, setBossRingsRemaining] = useState(3);
  const [paradoxTaunt, setParadoxTaunt] = useState(
    '“You fractured time to reach this cathedral. Let us see what you remember.”',
  );
  const [bossNarrative, setBossNarrative] = useState(
    'Three obsidian rings orbit The Paradox. Match the vulnerable timeline and deploy your recovered Key Fragments.',
  );
  const [isBossBusy, setIsBossBusy] = useState(false);
  const [bossDefeated, setBossDefeated] = useState(false);

  // Ending State
  const [endingReport, setEndingReport] = useState<EndingReport | null>(null);
  const [isLoadingEnding, setIsLoadingEnding] = useState(false);

  // Guards against stale async responses after restart or ending transition
  const runIdRef = useRef(0);
  const endingTriggeredRef = useRef(false);

  const currentLevel = LEVELS[levelIndex] ?? LEVELS[0];

  const handleVerifyAi = useCallback(async (force = true) => {
    setIsCheckingAi(true);
    const result = await fetchAiStatus(force);
    setAiStatus(result);
    setIsCheckingAi(false);
  }, []);

  // Check Cerebras backend connectivity on startup & sync status from every AI request
  useEffect(() => {
    const unsubscribe = subscribeAiStatus((partial) => {
      setAiStatus((prev) => ({ ...prev, ...partial }));
    });
    handleVerifyAi(false);
    return unsubscribe;
  }, [handleVerifyAi]);

  const appendNarrative = useCallback(
    (source: NarrativeEntry['source'], text: string, tone: NarrativeEntry['tone'] = 'neutral') => {
      setNarrativeLog((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          source,
          text,
          tone,
          timestamp: makeTimestamp(),
        },
        ...prev.slice(0, 14),
      ]);
    },
    [],
  );

  const recordDecision = useCallback((levelLabel: string, summary: string, impact: string) => {
    setDecisions((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        levelLabel,
        summary,
        impact,
      },
    ]);
  }, []);

  const triggerEnding = useCallback(
    async (
      endingType: EndingType,
      snapshot: {
        score: number;
        timeSurvived: number;
        puzzlesSolved: number;
        decisions: DecisionRecord[];
        discoveredCluesCount: number;
        health: number;
        bossDefeated: boolean;
      },
    ) => {
      if (endingTriggeredRef.current) return;
      endingTriggeredRef.current = true;

      const activeRunId = runIdRef.current;
      setScreen('RESULTS');
      setBossDefeated(snapshot.bossDefeated);
      setEndingReport(null);
      setIsLoadingEnding(true);

      if (endingType === 'Reality Destroyed') {
        audioEngine.playError();
      } else {
        audioEngine.playSuccess();
      }

      const report = await fetchEndingNarrative({
        endingType,
        score: snapshot.score,
        timeSurvived: snapshot.timeSurvived,
        puzzlesSolved: snapshot.puzzlesSolved,
        decisions: snapshot.decisions.map((d) => `${d.levelLabel}: ${d.summary}`),
        discoveredCluesCount: snapshot.discoveredCluesCount,
        health: snapshot.health,
      });

      if (runIdRef.current !== activeRunId) return;
      setEndingReport(report);
      setIsLoadingEnding(false);
    },
    [],
  );

  const loadMissionForStage = useCallback(
    async (
      levelId: 1 | 2 | 3 | 4,
      levelName: string,
      objective: string,
      currentTimeline: Timeline,
      currentDecisions: DecisionRecord[],
      currentScore: number,
      currentHealth: number,
    ) => {
      const activeRunId = runIdRef.current;
      setIsLoadingMission(true);
      const data = await fetchMissionBriefing({
        levelId,
        levelName,
        objective,
        timeline: currentTimeline,
        previousDecisions: currentDecisions.slice(-4).map((d) => d.summary),
        score: currentScore,
        health: currentHealth,
      });
      if (runIdRef.current !== activeRunId) return;
      setMission(data);
      setIsLoadingMission(false);
      appendNarrative('AI Game Master', data.briefing, 'neutral');
    },
    [appendNarrative],
  );

  // Start / Restart a complete run cleanly
  const startNewRun = useCallback(() => {
    runIdRef.current += 1;
    endingTriggeredRef.current = false;

    audioEngine.startAmbient();
    audioEngine.playClick();

    setLevelIndex(0);
    setTimeline('PAST');
    setIsShifting(false);
    setHealth(100);
    setEnergy(100);
    setScore(0);
    setTimeRemaining(INITIAL_TIMER_SECONDS);
    setTimeSurvived(0);
    setPuzzlesSolved(0);
    setDiscoveredClueIds([]);
    setCausalFlags([]);
    setUnlockedKeyIds([]);
    setTriggeredEventLevels([]);
    setDecisions([]);
    setActiveHotspot(null);
    setActiveHotspotMessage(null);
    setPuzzleFeedback(null);
    setMission(null);
    setNarrativeLog([]);
    setActiveEvent(null);
    setIsResolvingEvent(false);
    setIsRequestingHint(false);
    setBossPhase(1);
    setBossRingsRemaining(3);
    setBossDefeated(false);
    setIsBossBusy(false);
    setParadoxTaunt('“You fractured time to reach this cathedral. Let us see what you remember.”');
    setBossNarrative(
      'Three obsidian rings orbit The Paradox. Match the vulnerable timeline and deploy your recovered Key Fragments.',
    );
    setEndingReport(null);
    setIsLoadingEnding(false);

    setScreen('PLAYING');

    const firstLevel = LEVELS[0];
    loadMissionForStage(1, firstLevel.sectorName, firstLevel.objective, 'PAST', [], 0, 100);
  }, [loadMissionForStage]);

  // Countdown Timer during active gameplay & boss encounter
  useEffect(() => {
    if ((screen !== 'PLAYING' && screen !== 'BOSS') || instructionsOpen) return;

    const interval = window.setInterval(() => {
      setTimeSurvived((prev) => prev + 1);
      setTimeRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [screen, instructionsOpen]);

  // Trigger Reality Destroyed automatically if Health or Timer reaches 0
  useEffect(() => {
    if (screen !== 'PLAYING' && screen !== 'BOSS') return;
    if (health <= 0 || timeRemaining <= 0) {
      triggerEnding('Reality Destroyed', {
        score,
        timeSurvived,
        puzzlesSolved,
        decisions,
        discoveredCluesCount: discoveredClueIds.length,
        health: Math.max(0, health),
        bossDefeated: false,
      });
    }
  }, [
    health,
    timeRemaining,
    screen,
    score,
    timeSurvived,
    puzzlesSolved,
    decisions,
    discoveredClueIds.length,
    triggerEnding,
  ]);

  // Toggle Sound
  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      audioEngine.setEnabled(next);
      if (next) audioEngine.playClick();
      return next;
    });
  }, []);

  // Reality Shift (Past <-> Future)
  const handleShiftTimeline = useCallback(() => {
    if (screen !== 'PLAYING' && screen !== 'BOSS') return;
    if (energy < SHIFT_ENERGY_COST || isShifting) return;

    const nextTimeline: Timeline = timeline === 'PAST' ? 'FUTURE' : 'PAST';
    audioEngine.playShift(nextTimeline === 'FUTURE');

    setIsShifting(true);
    setEnergy((prev) => Math.max(0, prev - SHIFT_ENERGY_COST));
    setTimeline(nextTimeline);
    setActiveHotspot(null);
    setActiveHotspotMessage(null);

    window.setTimeout(() => setIsShifting(false), 260);
  }, [screen, energy, isShifting, timeline]);

  // Emergency Recharge (prevents energy soft-locks cleanly by trading 15s of timer)
  const handleRechargeEnergy = useCallback(() => {
    audioEngine.playScan();
    setEnergy((prev) => Math.min(100, prev + 25));
    setTimeRemaining((prev) => Math.max(1, prev - 15));
    appendNarrative(
      'Field Log',
      'Diverted chronometric clock stability to recharge suit capacitor (+25 Energy, -15s Timer).',
      'neutral',
    );
  }, [appendNarrative]);

  // Keyboard shortcut: Spacebar shifts timeline
  useEffect(() => {
    if ((screen !== 'PLAYING' && screen !== 'BOSS') || instructionsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA') return;
      event.preventDefault();
      handleShiftTimeline();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, instructionsOpen, handleShiftTimeline]);

  // Inspecting an Environmental Hotspot
  const handleSelectHotspot = useCallback(
    async (hotspot: HotspotClue) => {
      setActiveHotspot(hotspot);

      // Check if this Future hotspot is locked by a Past causal action
      if (hotspot.requiresCausalFlag && !causalFlags.includes(hotspot.requiresCausalFlag)) {
        audioEngine.playError();
        const lockedText =
          hotspot.lockedMessage ?? 'This future artifact requires an action in the Past (2089) first.';
        setActiveHotspotMessage(lockedText);
        appendNarrative('Field Log', lockedText, 'warning');
        return;
      }

      audioEngine.playScan();
      setActiveHotspotMessage(hotspot.clueText);

      const isNewClue = !discoveredClueIds.includes(hotspot.id);
      if (!isNewClue) return;

      setDiscoveredClueIds((prev) => [...prev, hotspot.id]);
      setScore((prev) => prev + 60);
      setEnergy((prev) => Math.min(100, prev + 8));

      // Causal hardware switch in PAST alters the FUTURE!
      if (hotspot.setsCausalFlag && !causalFlags.includes(hotspot.setsCausalFlag)) {
        setCausalFlags((prev) => [...prev, hotspot.setsCausalFlag as string]);
        setScore((prev) => prev + 100);
        recordDecision(
          `Level ${currentLevel.id}`,
          `Activated ${hotspot.label} in Past (2089)`,
          hotspot.causalActionLabel ?? 'Altered Future',
        );
      }

      const activeRunId = runIdRef.current;

      // Trigger unexpected Cerebras story event once per level on the resonance shard
      if (hotspot.triggersEvent && !triggeredEventLevels.includes(currentLevel.id) && !activeEvent) {
        setTriggeredEventLevels((prev) => [...prev, currentLevel.id]);
        audioEngine.playEventAlert();
        const eventData = await fetchStoryEvent({
          levelId: currentLevel.id,
          timeline,
          detail: `Scanned ${hotspot.label}: ${hotspot.clueTitle}`,
          health,
          energy: Math.min(100, energy + 8),
          score: score + 60,
        });
        if (runIdRef.current !== activeRunId) return;
        setActiveEvent(eventData);
        appendNarrative('AI Game Master', `Anomaly detected: ${eventData.title}`, 'paradox');
        return;
      }

      // Cerebras dynamic reaction to clue discovery
      const reaction = await fetchAiReaction({
        levelId: currentLevel.id,
        timeline,
        detail: `Discovered "${hotspot.clueTitle}" at ${hotspot.label}`,
        health,
        energy: Math.min(100, energy + 8),
        score: score + 60,
      });
      if (runIdRef.current !== activeRunId) return;
      appendNarrative('AI Game Master', reaction.message, reaction.tone);
    },
    [
      causalFlags,
      discoveredClueIds,
      currentLevel.id,
      triggeredEventLevels,
      activeEvent,
      timeline,
      health,
      energy,
      score,
      appendNarrative,
      recordDecision,
    ],
  );

  // Resolve Cerebras Unexpected Story Event Choice
  const handleResolveEventChoice = useCallback(
    async (choice: StoryEventChoice) => {
      if (!activeEvent || isResolvingEvent) return;
      audioEngine.playClick();
      setIsResolvingEvent(true);

      const activeRunId = runIdRef.current;
      const result = await resolveStoryEventChoice({
        levelId: currentLevel.id,
        timeline,
        eventTitle: activeEvent.title,
        choiceId: choice.id,
        choiceLabel: choice.label,
        health,
        energy,
        score,
      });

      if (runIdRef.current !== activeRunId) return;

      setHealth((prev) => Math.max(0, Math.min(100, prev + result.healthDelta)));
      setEnergy((prev) => Math.max(0, Math.min(100, prev + result.energyDelta)));
      setScore((prev) => Math.max(0, prev + result.scoreDelta));
      setTimeRemaining((prev) => Math.max(0, prev + result.timeDelta));

      if (result.healthDelta < 0) {
        audioEngine.playError();
      } else {
        audioEngine.playSuccess();
      }

      const deltaSummary = [
        result.healthDelta !== 0 ? `${result.healthDelta > 0 ? '+' : ''}${result.healthDelta} HP` : null,
        result.energyDelta !== 0 ? `${result.energyDelta > 0 ? '+' : ''}${result.energyDelta} EN` : null,
        result.scoreDelta !== 0 ? `${result.scoreDelta > 0 ? '+' : ''}${result.scoreDelta} PTS` : null,
      ]
        .filter(Boolean)
        .join(' · ');

      recordDecision(
        `Level ${currentLevel.id}`,
        `${activeEvent.title}: ${choice.label}`,
        deltaSummary || result.consequenceTag,
      );

      appendNarrative(
        'AI Game Master',
        `${result.outcome} (${deltaSummary || result.consequenceTag})`,
        result.healthDelta < 0 ? 'warning' : 'positive',
      );

      setActiveEvent(null);
      setIsResolvingEvent(false);
    },
    [
      activeEvent,
      isResolvingEvent,
      currentLevel.id,
      timeline,
      health,
      energy,
      score,
      recordDecision,
      appendNarrative,
    ],
  );

  // Request Contextual AI Hint from Cerebras
  const handleRequestHint = useCallback(async () => {
    if (isRequestingHint || energy < HINT_ENERGY_COST) return;
    audioEngine.playScan();
    setIsRequestingHint(true);
    setEnergy((prev) => Math.max(0, prev - HINT_ENERGY_COST));

    const levelClues = currentLevel.hotspots.filter((h) => discoveredClueIds.includes(h.id));
    const missingClues = currentLevel.hotspots
      .filter((h) => !discoveredClueIds.includes(h.id))
      .map((h) => `Inspect "${h.label}" in ${h.timeline}`);

    const activeRunId = runIdRef.current;
    const hint = await fetchAiHint({
      levelId: currentLevel.id,
      timeline,
      puzzlePrompt: currentLevel.puzzlePrompt,
      discoveredClues: levelClues.map((c) => `[${c.timeline}] ${c.clueTitle}: ${c.clueText}`),
      missingClueHints: missingClues,
      health,
      energy: Math.max(0, energy - HINT_ENERGY_COST),
      score,
    });

    if (runIdRef.current !== activeRunId) return;

    setPuzzleFeedback({
      type: 'info',
      message: `AI Hint (Focus ${hint.focusTimeline}): ${hint.message}`,
    });
    appendNarrative('AI Game Master', `Hint: ${hint.message}`, 'paradox');
    setIsRequestingHint(false);
  }, [
    isRequestingHint,
    energy,
    currentLevel,
    discoveredClueIds,
    timeline,
    health,
    score,
    appendNarrative,
  ]);

  // Advance after solving a level puzzle
  const handlePuzzleSolved = useCallback(
    async (solutionSummary: string) => {
      audioEngine.playSuccess();
      const bonusScore = 300 + Math.round(energy * 1.5);
      const nextScore = score + bonusScore;
      const nextEnergy = Math.min(100, energy + 35);
      const nextHealth = Math.min(100, health + 10);
      const nextPuzzlesSolved = puzzlesSolved + 1;

      setScore(nextScore);
      setEnergy(nextEnergy);
      setHealth(nextHealth);
      setPuzzlesSolved(nextPuzzlesSolved);
      setUnlockedKeyIds((prev) =>
        prev.includes(currentLevel.keyFragmentId) ? prev : [...prev, currentLevel.keyFragmentId],
      );

      const newDecision: DecisionRecord = {
        id: `${Date.now()}-solve`,
        levelLabel: `Level ${currentLevel.id}`,
        summary: `Solved ${currentLevel.puzzleTitle} (${solutionSummary})`,
        impact: `+${bonusScore} PTS · Key Acquired`,
      };
      const updatedDecisions = [...decisions, newDecision];
      setDecisions(updatedDecisions);

      setPuzzleFeedback({
        type: 'success',
        message: `${currentLevel.sectorName} stabilized! Key Fragment acquired: ${currentLevel.keyFragmentName}.`,
      });
      setActiveEvent(null);

      // Advance to next level or Final Boss
      const activeRunId = runIdRef.current;
      window.setTimeout(() => {
        if (runIdRef.current !== activeRunId || endingTriggeredRef.current) return;

        if (levelIndex < LEVELS.length - 1) {
          const nextIdx = levelIndex + 1;
          const nextLvl = LEVELS[nextIdx];
          setLevelIndex(nextIdx);
          setTimeline('PAST');
          setActiveHotspot(null);
          setActiveHotspotMessage(null);
          setPuzzleFeedback(null);
          loadMissionForStage(
            nextLvl.id,
            nextLvl.sectorName,
            nextLvl.objective,
            'PAST',
            updatedDecisions,
            nextScore,
            nextHealth,
          );
        } else {
          // Enter Final Boss Arena: THE PARADOX
          setScreen('BOSS');
          setTimeline('PAST');
          setActiveHotspot(null);
          setActiveHotspotMessage(null);
          setPuzzleFeedback(null);
          loadMissionForStage(
            4,
            'The Paradox Cathedral',
            'Use your three collected Key Fragments across Past and Future to shatter The Paradox.',
            'PAST',
            updatedDecisions,
            nextScore,
            nextHealth,
          );
        }
      }, 950);
    },
    [
      energy,
      score,
      health,
      puzzlesSolved,
      currentLevel,
      decisions,
      levelIndex,
      loadMissionForStage,
    ],
  );

  // Wrong Puzzle Attempt -> Real Consequences + AI Reaction
  const handleWrongPuzzleAttempt = useCallback(
    async (attemptLabel: string) => {
      audioEngine.playError();
      const nextHealth = Math.max(0, health - 15);
      const nextScore = Math.max(0, score - 50);
      setHealth(nextHealth);
      setScore(nextScore);
      setTimeRemaining((prev) => Math.max(0, prev - 10));

      recordDecision(
        `Level ${currentLevel.id}`,
        `Failed ${currentLevel.puzzleTitle} (${attemptLabel})`,
        '-15 HP · -10s · -50 PTS',
      );

      setPuzzleFeedback({
        type: 'error',
        message: 'Temporal rejection! Wrong solution (-15 Health, -10s). Check both Past and Future clues.',
      });

      const activeRunId = runIdRef.current;
      const reaction = await fetchAiReaction({
        levelId: currentLevel.id,
        timeline,
        detail: `Submitted incorrect solution (${attemptLabel}) on ${currentLevel.puzzleTitle}`,
        success: false,
        health: nextHealth,
        energy,
        score: nextScore,
      });
      if (runIdRef.current !== activeRunId) return;
      appendNarrative('AI Game Master', reaction.message, 'warning');
    },
    [health, score, currentLevel, timeline, energy, recordDecision, appendNarrative],
  );

  const handleSubmitCode = useCallback(
    (code: string) => {
      if (code === currentLevel.solutionCode) {
        handlePuzzleSolved(code);
      } else {
        handleWrongPuzzleAttempt(code);
      }
    },
    [currentLevel.solutionCode, handlePuzzleSolved, handleWrongPuzzleAttempt],
  );

  const handleSubmitConduits = useCallback(
    (conduits: { solar: number; cryo: number; quantum: number }) => {
      if (!causalFlags.includes(currentLevel.requiredCausalFlag)) {
        audioEngine.playError();
        setPuzzleFeedback({
          type: 'error',
          message:
            'Vault overheated! Shift to the Past (2089) and lock open the Manual Cryo Valve before aligning conduits.',
        });
        return;
      }
      const target = currentLevel.solutionConduits;
      if (
        target &&
        conduits.solar === target.solar &&
        conduits.cryo === target.cryo &&
        conduits.quantum === target.quantum
      ) {
        handlePuzzleSolved(`${conduits.solar}-${conduits.cryo}-${conduits.quantum} Hz`);
      } else {
        handleWrongPuzzleAttempt(`${conduits.solar}-${conduits.cryo}-${conduits.quantum} Hz`);
      }
    },
    [causalFlags, currentLevel, handlePuzzleSolved, handleWrongPuzzleAttempt],
  );

  const handleSubmitSequence = useCallback(
    (sequence: string[]) => {
      const target = currentLevel.solutionSequence ?? [];
      const matches =
        sequence.length === target.length && sequence.every((id, idx) => id === target[idx]);
      if (matches) {
        handlePuzzleSolved('Shield → Purge → Lock → Anchor');
      } else {
        handleWrongPuzzleAttempt(sequence.join(' → '));
      }
    },
    [currentLevel.solutionSequence, handlePuzzleSolved, handleWrongPuzzleAttempt],
  );

  // Final Boss: Deploy a previously discovered Key Fragment
  const handleDeployKeyFragment = useCallback(
    async (keyFragmentId: string, keyFragmentName: string) => {
      if (isBossBusy || bossRingsRemaining <= 0) return;

      const phaseSpec = BOSS_PHASES[bossPhase - 1];
      if (!phaseSpec) return;

      setIsBossBusy(true);
      const isCorrectTimeline = timeline === phaseSpec.requiredTimeline;
      const isCorrectKey = keyFragmentId === phaseSpec.requiredKeyId;
      const hit = isCorrectTimeline && isCorrectKey;

      const activeRunId = runIdRef.current;

      if (hit) {
        audioEngine.playSuccess();
        const nextRings = bossRingsRemaining - 1;
        const nextScore = score + 350;
        const nextEnergy = Math.min(100, energy + 20);
        setBossRingsRemaining(nextRings);
        setScore(nextScore);
        setEnergy(nextEnergy);

        recordDecision(
          'The Paradox',
          `Shattered ${phaseSpec.ringName} with ${keyFragmentName} in ${timeline}`,
          '+350 PTS · +20 EN',
        );

        const aiReply = await fetchBossReaction({
          bossPhase,
          timeline,
          detail: `Deployed ${keyFragmentName} in ${timeline} to counter ${phaseSpec.attackTitle}`,
          success: true,
          health,
          energy: nextEnergy,
          score: nextScore,
          recentDecisions: decisions.slice(-4).map((d) => `${d.levelLabel}: ${d.summary}`),
        });

        if (runIdRef.current !== activeRunId) return;
        setBossNarrative(aiReply.message);
        setParadoxTaunt(aiReply.paradoxTaunt);

        if (nextRings > 0) {
          setBossPhase((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : 3));
        } else {
          setBossDefeated(true);
        }
      } else {
        audioEngine.playError();
        const nextHealth = Math.max(0, health - 20);
        const nextScore = Math.max(0, score - 75);
        setHealth(nextHealth);
        setScore(nextScore);

        const reason = !isCorrectKey
          ? `${keyFragmentName} did not match ${phaseSpec.attackTitle}`
          : `Right clue, but deployed in ${timeline} instead of ${phaseSpec.requiredTimeline}`;

        recordDecision('The Paradox', `Counter failed (${reason})`, '-20 HP · -75 PTS');

        const aiReply = await fetchBossReaction({
          bossPhase,
          timeline,
          detail: `Failed strike: ${reason}`,
          success: false,
          health: nextHealth,
          energy,
          score: nextScore,
          recentDecisions: decisions.slice(-4).map((d) => `${d.levelLabel}: ${d.summary}`),
        });

        if (runIdRef.current !== activeRunId) return;
        setBossNarrative(`${aiReply.message} (${reason}.)`);
        setParadoxTaunt(aiReply.paradoxTaunt);
      }

      setIsBossBusy(false);
    },
    [
      isBossBusy,
      bossRingsRemaining,
      bossPhase,
      timeline,
      score,
      energy,
      health,
      decisions,
      recordDecision,
    ],
  );

  // Final Climax Ending Choice after shattering all 3 Paradox Rings
  const handleChooseFinalFate = useCallback(
    (endingType: EndingType, choiceSummary: string) => {
      const bonus = endingType === 'Timeline Restored' ? 500 : 400;
      const finalScore = score + bonus;
      const finalDecision: DecisionRecord = {
        id: `${Date.now()}-final`,
        levelLabel: 'Final Choice',
        summary: choiceSummary,
        impact: endingType,
      };
      const allDecisions = [...decisions, finalDecision];
      setScore(finalScore);
      setDecisions(allDecisions);

      triggerEnding(endingType, {
        score: finalScore,
        timeSurvived,
        puzzlesSolved,
        decisions: allDecisions,
        discoveredCluesCount: discoveredClueIds.length,
        health,
        bossDefeated: true,
      });
    },
    [score, decisions, timeSurvived, puzzlesSolved, discoveredClueIds.length, health, triggerEnding],
  );

  // Discovered clues for current level
  const currentLevelClues = currentLevel.hotspots.filter((h) => discoveredClueIds.includes(h.id));
  const unlockedKeyNames = LEVELS.filter((lvl) => unlockedKeyIds.includes(lvl.keyFragmentId)).map(
    (lvl) => lvl.keyFragmentName,
  );

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100">
      {screen === 'INTRO' && (
        <IntroScreen
          soundEnabled={soundEnabled}
          aiStatus={aiStatus}
          isCheckingAi={isCheckingAi}
          onVerifyAi={() => handleVerifyAi(true)}
          onToggleSound={handleToggleSound}
          onStartGame={startNewRun}
          onOpenInstructions={() => setInstructionsOpen(true)}
        />
      )}

      {(screen === 'PLAYING' || screen === 'BOSS') && (
        <div className="flex min-h-screen flex-col">
          <GameHud
            stageLabel={screen === 'BOSS' ? 'Final Encounter' : `Level ${currentLevel.id} of 3`}
            sectorName={screen === 'BOSS' ? 'The Paradox' : currentLevel.sectorName}
            timeline={timeline}
            health={health}
            energy={energy}
            score={score}
            timeRemaining={timeRemaining}
            soundEnabled={soundEnabled}
            aiStatus={aiStatus}
            isCheckingAi={isCheckingAi}
            onVerifyAi={() => handleVerifyAi(true)}
            onToggleSound={handleToggleSound}
            onOpenInstructions={() => setInstructionsOpen(true)}
            onRestart={startNewRun}
          />

          {screen === 'PLAYING' ? (
            <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-6 px-4 py-5 sm:px-6 lg:grid-cols-12">
              <div className="lg:col-span-7 xl:col-span-8">
                <TimelineViewport
                  level={currentLevel}
                  timeline={timeline}
                  discoveredClueIds={discoveredClueIds}
                  causalFlags={causalFlags}
                  activeHotspot={activeHotspot}
                  activeHotspotMessage={activeHotspotMessage}
                  energy={energy}
                  isShifting={isShifting}
                  onSelectHotspot={handleSelectHotspot}
                  onShiftTimeline={handleShiftTimeline}
                  onRechargeEnergy={handleRechargeEnergy}
                />
              </div>

              <div className="flex flex-col gap-5 lg:col-span-5 xl:col-span-4">
                <PuzzleConsole
                  level={currentLevel}
                  causalFlags={causalFlags}
                  energy={energy}
                  isRequestingHint={isRequestingHint}
                  feedback={puzzleFeedback}
                  onRequestHint={handleRequestHint}
                  onSubmitCode={handleSubmitCode}
                  onSubmitConduits={handleSubmitConduits}
                  onSubmitSequence={handleSubmitSequence}
                />

                <AiGameMasterPanel
                  mission={mission}
                  isLoadingMission={isLoadingMission}
                  narrativeLog={narrativeLog}
                  activeEvent={activeEvent}
                  isResolvingEvent={isResolvingEvent}
                  discoveredClues={currentLevelClues}
                  unlockedKeyNames={unlockedKeyNames}
                  aiStatus={aiStatus}
                  onResolveEventChoice={handleResolveEventChoice}
                />
              </div>
            </main>
          ) : (
            <main className="flex-1">
              <BossArena
                timeline={timeline}
                bossPhase={bossPhase}
                ringsRemaining={bossRingsRemaining}
                paradoxTaunt={paradoxTaunt}
                bossNarrative={bossNarrative}
                energy={energy}
                isBusy={isBossBusy}
                onShiftTimeline={handleShiftTimeline}
                onRechargeEnergy={handleRechargeEnergy}
                onDeployKeyFragment={handleDeployKeyFragment}
                onChooseFinalFate={handleChooseFinalFate}
              />
            </main>
          )}
        </div>
      )}

      {screen === 'RESULTS' && (
        <ResultsScreen
          ending={endingReport}
          isLoadingEnding={isLoadingEnding}
          score={score}
          timeSurvived={timeSurvived}
          puzzlesSolved={puzzlesSolved}
          bossDefeated={bossDefeated}
          decisions={decisions}
          onPlayAgain={startNewRun}
        />
      )}

      <InstructionsModal open={instructionsOpen} onClose={() => setInstructionsOpen(false)} />
    </div>
  );
}

export default App;
