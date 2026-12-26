import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, AlertCircle, BookMarked, MessageSquare } from 'lucide-react';
import type {
  AiStatusInfo,
  HotspotClue,
  MissionBriefing,
  NarrativeEntry,
  StoryEvent,
  StoryEventChoice,
} from '../types/game';

interface AiGameMasterPanelProps {
  mission: MissionBriefing | null;
  isLoadingMission: boolean;
  narrativeLog: NarrativeEntry[];
  activeEvent: StoryEvent | null;
  isResolvingEvent: boolean;
  discoveredClues: HotspotClue[];
  unlockedKeyNames: string[];
  aiStatus?: AiStatusInfo;
  onResolveEventChoice: (choice: StoryEventChoice) => void;
}

export const AiGameMasterPanel: React.FC<AiGameMasterPanelProps> = ({
  mission,
  isLoadingMission,
  narrativeLog,
  activeEvent,
  isResolvingEvent,
  discoveredClues,
  unlockedKeyNames,
  aiStatus,
  onResolveEventChoice,
}) => {
  const [activeTab, setActiveTab] = useState<'feed' | 'clues'>('feed');

  return (
    <section
      aria-label="AI Game Master and Evidence Log"
      className="glass-panel flex flex-col rounded-2xl p-5"
    >
      {/* Mission Briefing Header */}
      <div className="border-b border-slate-800/80 pb-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="font-semibold text-violet-300">AI Game Master</span>
          <span
            className={
              mission?.aiPowered || aiStatus?.status === 'connected'
                ? 'text-emerald-300 font-medium'
                : 'text-amber-300/90'
            }
          >
            {mission
              ? mission.aiPowered
                ? `Cerebras · ${mission.modelUsed}`
                : aiStatus?.status === 'unconfigured'
                  ? 'Fallback · API key not set'
                  : 'Fallback Mode'
              : aiStatus?.status === 'connected'
                ? `Cerebras · ${aiStatus.activeModel ?? 'Ready'}`
                : 'Syncing...'}
          </span>
        </div>

        {isLoadingMission && !mission ? (
          <div className="mt-3 space-y-2 animate-pulse">
            <div className="h-4 w-2/3 rounded bg-slate-800" />
            <div className="h-3 w-full rounded bg-slate-800/80" />
            <div className="h-3 w-5/6 rounded bg-slate-800/70" />
          </div>
        ) : mission ? (
          <div className="mt-2.5">
            <h2 className="text-base font-bold text-white">{mission.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{mission.briefing}</p>
            <p className="mt-2 text-xs italic text-cyan-200/90">{mission.transmission}</p>
          </div>
        ) : null}
      </div>

      {/* Unexpected Temporal Story Event (Interactive Dilemma) */}
      <AnimatePresence>
        {activeEvent && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mt-4 rounded-xl border border-violet-400/45 bg-violet-950/40 p-4"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-200">
              <AlertCircle className="h-4 w-4 text-violet-300 shrink-0" />
              <span>Unexpected Event · {activeEvent.title}</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-100">{activeEvent.description}</p>

            <div className="mt-3.5 grid grid-cols-1 gap-2">
              {activeEvent.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  disabled={isResolvingEvent}
                  onClick={() => onResolveEventChoice(choice)}
                  className="flex flex-col items-start rounded-lg border border-slate-700/80 bg-slate-950/75 px-3.5 py-2.5 text-left transition-colors hover:border-cyan-400/60 hover:bg-slate-900 disabled:opacity-50"
                >
                  <span className="text-sm font-semibold text-white">{choice.label}</span>
                  <span className="mt-0.5 text-xs text-slate-400">{choice.risk}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Segmented Control: Narrative Feed vs Evidence Log */}
      <div className="mt-4 flex items-center gap-1 rounded-xl bg-slate-950/80 p-1">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'feed'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Chronicle ({narrativeLog.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('clues')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'clues'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookMarked className="h-3.5 w-3.5" />
          <span>Evidence Log ({discoveredClues.length})</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-3 max-h-[270px] space-y-2.5 overflow-y-auto pr-1">
        {activeTab === 'feed' ? (
          narrativeLog.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Inspect markers in the city to begin logging temporal reactions.
            </p>
          ) : (
            narrativeLog.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-xl border p-3 text-xs leading-relaxed ${
                  entry.tone === 'positive'
                    ? 'border-emerald-500/25 bg-emerald-950/20 text-emerald-100'
                    : entry.tone === 'warning'
                      ? 'border-rose-500/25 bg-rose-950/20 text-rose-100'
                      : entry.tone === 'paradox'
                        ? 'border-violet-500/30 bg-violet-950/25 text-violet-100'
                        : 'border-slate-800/80 bg-slate-950/60 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-300">{entry.source}</span>
                  <span className="font-mono tabular-nums">{entry.timestamp}</span>
                </div>
                <p className="mt-1">{entry.text}</p>
              </div>
            ))
          )
        ) : discoveredClues.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No clues scanned in this sector yet. Click environmental markers across Past and Future.
          </p>
        ) : (
          discoveredClues.map((clue) => (
            <div
              key={clue.id}
              className="rounded-xl border border-slate-800/80 bg-slate-950/65 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white">{clue.clueTitle}</span>
                <span
                  className={`font-medium ${
                    clue.timeline === 'PAST' ? 'text-cyan-300' : 'text-violet-300'
                  }`}
                >
                  {clue.timeline === 'PAST' ? 'Past · 2089' : 'Future · 2247'}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-300">{clue.clueText}</p>
            </div>
          ))
        )}
      </div>

      {/* Paradox Key Fragments Strip */}
      {unlockedKeyNames.length > 0 && (
        <div className="mt-4 border-t border-slate-800/80 pt-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            <span>Paradox Key Fragments Collected ({unlockedKeyNames.length}/3)</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">{unlockedKeyNames.join(' · ')}</p>
        </div>
      )}
    </section>
  );
};
