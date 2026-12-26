import type { BossPhaseConfig, LevelConfig } from '../types/game';

export const ASSETS = {
  introBackdrop: '/src/assets/images/city_intro_backdrop_1798288754164.jpg',
  pastCity: '/src/assets/images/sector_past_city_1798288754911.jpg',
  futureCity: '/src/assets/images/sector_future_city_1798288756866.jpg',
  vaultCore: '/src/assets/images/temporal_vault_core_1798288755830.jpg',
  bossArena: '/src/assets/images/boss_the_paradox_1798288758906.jpg',
} as const;

export const INITIAL_TIMER_SECONDS = 360; // 6 minutes
export const SHIFT_ENERGY_COST = 10;
export const HINT_ENERGY_COST = 8;

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    sectorName: 'Meridian Transit',
    subtitle: 'District 07 · Maglev Concourse',
    objective:
      'Restore auxiliary power in the Past (2089), scan the powered Future hologram (2247), and enter the shifted 4-digit override code.',
    puzzleType: 'CODE_LOCK',
    puzzleTitle: 'Temporal Gate Override',
    puzzlePrompt:
      'Combine the 2089 base dispatch code with the 2247 drift offsets to compute the 4-digit override code.',
    pastImage: ASSETS.pastCity,
    futureImage: ASSETS.futureCity,
    requiredCausalFlag: 'L1_BREAKER_ON',
    requiredCausalFlagHint:
      'Flip the Platform 7 Junction Breaker in the Past (2089) to power the dormant Future Holographic Spire.',
    keyFragmentId: 'KEY_TRANSIT_4624',
    keyFragmentName: 'Transit Override 4624',
    keyFragmentSummary: 'Resonates with 2089 Meridian Transit locks (Effective in PAST).',
    keyFragmentEra: 'PAST',
    solutionCode: '4624',
    hotspots: [
      {
        id: 'l1-p1',
        timeline: 'PAST',
        label: 'Dispatch Manifest',
        x: 22,
        y: 64,
        clueTitle: '2089 Base Sequence',
        clueText:
          'Intact transit log: Base Dispatch Code is 3 - 8 - 1 - 6. Temporal drift alters every digit over time.',
      },
      {
        id: 'l1-p2',
        timeline: 'PAST',
        label: 'Platform 7 Breaker',
        x: 50,
        y: 52,
        clueTitle: 'Auxiliary Power Restored',
        clueText:
          'You threw the heavy Platform 7 breaker in 2089. Power now feeds the Holographic Spire all the way into 2247.',
        setsCausalFlag: 'L1_BREAKER_ON',
        causalActionLabel: 'Power routed to Future Spire',
      },
      {
        id: 'l1-p3',
        timeline: 'PAST',
        label: 'Maglev Black Box',
        x: 78,
        y: 58,
        clueTitle: 'Odd-Position Drift',
        clueText:
          'Telemetry note: Chronometric surge adds +1 to the 1st and 3rd digits of the base code.',
      },
      {
        id: 'l1-f1',
        timeline: 'FUTURE',
        label: 'Shattered Plaque',
        x: 24,
        y: 68,
        clueTitle: 'Even-Position Decay',
        clueText:
          'Etched alloy warning: Two centuries of decay subtract -2 from the 2nd and 4th digits.',
      },
      {
        id: 'l1-f2',
        timeline: 'FUTURE',
        label: 'Holographic Spire',
        x: 52,
        y: 42,
        clueTitle: 'Restored Spire Formula',
        clueText:
          'Powered by your Past change! Hologram confirms: Start with [3, 8, 1, 6] → (+1, -2, +1, -2) to unlock the gate.',
        requiresCausalFlag: 'L1_BREAKER_ON',
        lockedMessage:
          'The Future Holographic Spire is dead. Shift to the Past (2089) and activate the Platform 7 Breaker first.',
      },
      {
        id: 'l1-f3',
        timeline: 'FUTURE',
        label: 'Violet Rift Shard',
        x: 79,
        y: 50,
        clueTitle: 'Paradox Echo I',
        clueText:
          'Resonant crystal whisper: Meridian’s override frequency shatters temporal locks anchored in the Past.',
        triggersEvent: true,
      },
    ],
  },
  {
    id: 2,
    sectorName: 'Aegis Relay',
    subtitle: 'Sub-Level 04 · Quantum Vault',
    objective:
      'Lock open the Manual Cryo Valve in 2089 to cool the 2247 prism, then align the Solar, Cryo, and Quantum conduits.',
    puzzleType: 'CONDUIT_CALIBRATION',
    puzzleTitle: 'Quantum Conduit Alignment',
    puzzlePrompt:
      'Calibrate Solar, Cryo, and Quantum frequencies (Hz) using engineering rules from 2089 and cooled telemetry from 2247.',
    pastImage: ASSETS.vaultCore,
    futureImage: ASSETS.vaultCore,
    requiredCausalFlag: 'L2_CRYO_OPEN',
    requiredCausalFlagHint:
      'Engage the Manual Cryo Valve in the Past (2089) so the Central Prism survives unmelted in the Future (2247).',
    keyFragmentId: 'KEY_CRYO_603090',
    keyFragmentName: 'Cryo Harmonic 60-30-90',
    keyFragmentSummary: 'Dampens 2247 thermal singularity shields (Effective in FUTURE).',
    keyFragmentEra: 'FUTURE',
    solutionConduits: { solar: 60, cryo: 30, quantum: 90 },
    hotspots: [
      {
        id: 'l2-p1',
        timeline: 'PAST',
        label: 'Relay Blueprint',
        x: 20,
        y: 56,
        clueTitle: 'Solar Safe Band',
        clueText:
          'Chief Engineer’s spec: When Cryo cooling is active, set Solar Conduit to exactly 60 Hz.',
      },
      {
        id: 'l2-p2',
        timeline: 'PAST',
        label: 'Manual Cryo Valve',
        x: 50,
        y: 66,
        clueTitle: 'Cryo Valve Locked Open',
        clueText:
          'Liquid nitrogen rushes through the vault pillars in 2089—preventing the Future prism from overheating.',
        setsCausalFlag: 'L2_CRYO_OPEN',
        causalActionLabel: 'Future prism cooled',
      },
      {
        id: 'l2-p3',
        timeline: 'PAST',
        label: 'Harmonic Gauge',
        x: 78,
        y: 46,
        clueTitle: 'Quantum Sum Rule',
        clueText:
          'Calibration plaque: Quantum Conduit must always equal Solar + Cryo Hz to prevent phase collapse.',
      },
      {
        id: 'l2-f1',
        timeline: 'FUTURE',
        label: 'Crystallized Console',
        x: 24,
        y: 52,
        clueTitle: '2247 Cryo Baseline',
        clueText:
          'Recovered future readout: Cryo Conduit stabilizes cleanly at 30 Hz.',
      },
      {
        id: 'l2-f2',
        timeline: 'FUTURE',
        label: 'Chronometric Prism',
        x: 50,
        y: 44,
        clueTitle: 'Cooled Prism Telemetry',
        clueText:
          'Your Past Cryo Valve worked! Prism shines steady: Lock Solar = 60 Hz, Cryo = 30 Hz, Quantum = 90 Hz.',
        requiresCausalFlag: 'L2_CRYO_OPEN',
        lockedMessage:
          'The Future Prism is superheated and unreadable! Shift to the Past (2089) and lock open the Manual Cryo Valve.',
      },
      {
        id: 'l2-f3',
        timeline: 'FUTURE',
        label: 'Fractured Conduit',
        x: 77,
        y: 64,
        clueTitle: 'Paradox Echo II',
        clueText:
          'Data trace: The 60-30-90 cryo harmonic neutralizes entropy shields drawn from the Future.',
        triggersEvent: true,
      },
    ],
  },
  {
    id: 3,
    sectorName: 'Chronos Spire',
    subtitle: 'Apex Sector · Breach Epicenter',
    objective:
      'Mirror the Archive Switch in 2089 to recover the 2247 Black Box, then reconstruct the exact 4-step protocol order.',
    puzzleType: 'CAUSAL_SEQUENCE',
    puzzleTitle: 'Causal Protocol Sequence',
    puzzlePrompt:
      'Arrange the four city protocols in the exact chronological order they fired before time split.',
    pastImage: ASSETS.pastCity,
    futureImage: ASSETS.futureCity,
    requiredCausalFlag: 'L3_ARCHIVE_MIRROR',
    requiredCausalFlagHint:
      'Flip the Chronos Archive Switch in the Past (2089) to preserve the Future Black Box transcript.',
    keyFragmentId: 'KEY_ORIGIN_SEQ',
    keyFragmentName: 'Origin Protocol Sequence',
    keyFragmentSummary: 'Rewrites The Paradox origin command in 2089 (Effective in PAST).',
    keyFragmentEra: 'PAST',
    solutionSequence: ['shield', 'purge', 'lock', 'anchor'],
    sequenceOptions: [
      { id: 'purge', label: 'Core Purge', detail: 'Flushed unstable chronometric plasma' },
      { id: 'anchor', label: 'Time Anchor', detail: 'Sealed the city between centuries' },
      { id: 'shield', label: 'Signal Shield', detail: 'Isolated district communications' },
      { id: 'lock', label: 'Memory Lock', detail: 'Froze civic AI neural weights' },
    ],
    hotspots: [
      {
        id: 'l3-p1',
        timeline: 'PAST',
        label: 'Evacuation Log',
        x: 24,
        y: 52,
        clueTitle: 'Protocol Step 1',
        clueText:
          'Command timestamp: "Signal Shield" executed FIRST to isolate Meridian before any shutdown.',
      },
      {
        id: 'l3-p2',
        timeline: 'PAST',
        label: 'Archive Mirror Switch',
        x: 52,
        y: 62,
        clueTitle: 'Titanium Archive Mirrored',
        clueText:
          'You backed up the Spire command log onto radiation-hardened titanium. It will survive intact into 2247.',
        setsCausalFlag: 'L3_ARCHIVE_MIRROR',
        causalActionLabel: 'Future Black Box preserved',
      },
      {
        id: 'l3-p3',
        timeline: 'PAST',
        label: 'Engineer Recorder',
        x: 77,
        y: 46,
        clueTitle: 'Protocol Step 2',
        clueText:
          'Final audio log: "Core Purge fired immediately after Signal Shield—second in sequence."',
      },
      {
        id: 'l3-f1',
        timeline: 'FUTURE',
        label: 'Memorial Obelisk',
        x: 24,
        y: 48,
        clueTitle: 'Protocol Step 4',
        clueText:
          'Chiseled glass inscription: "Time Anchor was triggered LAST, trapping tomorrow in ash."',
      },
      {
        id: 'l3-f2',
        timeline: 'FUTURE',
        label: 'Spire Black Box',
        x: 52,
        y: 56,
        clueTitle: 'Protocol Step 3 Recovered',
        clueText:
          'Preserved by your Past archive mirror! Record shows: "Memory Lock ran THIRD—right before Time Anchor."',
        requiresCausalFlag: 'L3_ARCHIVE_MIRROR',
        lockedMessage:
          'The Future Black Box data decayed to static. Shift to the Past (2089) and flip the Archive Mirror Switch.',
      },
      {
        id: 'l3-f3',
        timeline: 'FUTURE',
        label: 'Singularity Tear',
        x: 78,
        y: 54,
        clueTitle: 'Paradox Echo III',
        clueText:
          'Resonance warning: The Origin Sequence strikes The Paradox’s core when deployed from the Past.',
        triggersEvent: true,
      },
    ],
  },
];

export const BOSS_PHASES: BossPhaseConfig[] = [
  {
    phase: 1,
    ringName: 'Outer Ring · Temporal Lock',
    attackTitle: 'Rewind Gate Surge',
    attackDescription:
      'The Paradox pulls Meridian Transit backward into 2089, locking your exit behind a phantom dispatch signal.',
    requiredTimeline: 'PAST',
    requiredKeyId: 'KEY_TRANSIT_4624',
    weaknessHint: 'Shift to the PAST (2089) and deploy the Transit Override code you decoded in Level 1.',
  },
  {
    phase: 2,
    ringName: 'Middle Ring · Entropy Shield',
    attackTitle: 'Thermal Future Cascade',
    attackDescription:
      'The Paradox channels 2247 crystalline heat into the cathedral, distorting reality with an entropy barrier.',
    requiredTimeline: 'FUTURE',
    requiredKeyId: 'KEY_CRYO_603090',
    weaknessHint: 'Shift to the FUTURE (2247) and counter with the Aegis Relay Cryo Harmonic from Level 2.',
  },
  {
    phase: 3,
    ringName: 'Inner Core · Origin Singularity',
    attackTitle: 'Causal Erasure Wave',
    attackDescription:
      'The Paradox rewrites Chronos Spire’s birth commands in 2089 to erase your existence from the timeline.',
    requiredTimeline: 'PAST',
    requiredKeyId: 'KEY_ORIGIN_SEQ',
    weaknessHint: 'Shift to the PAST (2089) and inject the Chronos Spire Origin Sequence from Level 3.',
  },
];
