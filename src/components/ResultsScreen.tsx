import React from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Award, Clock, Puzzle, GitBranch } from 'lucide-react';
import { ASSETS } from '../data/gameData';
import type { DecisionRecord, EndingReport } from '../types/game';
import { ParticleField } from './ParticleField';

interface ResultsScreenProps {
  ending: EndingReport | null;
  isLoadingEnding: boolean;
  score: number;
  timeSurvived: number;
  puzzlesSolved: number;
  bossDefeated: boolean;
  decisions: DecisionRecord[];
  onPlayAgain: () => void;
}

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  ending,
  isLoadingEnding,
  score,
  timeSurvived,
  puzzlesSolved,
  bossDefeated,
  decisions,
  onPlayAgain,
}) => {
  const endingType = ending?.endingType ?? 'Reality Destroyed';
  const accentColor =
    endingType === 'Timeline Restored'
      ? 'text-cyan-300'
      : endingType === 'Eternal Paradox'
        ? 'text-violet-300'
        : 'text-rose-400';

  const borderColor =
    endingType === 'Timeline Restored'
      ? 'border-cyan-400/35'
      : endingType === 'Eternal Paradox'
        ? 'border-violet-400/35'
        : 'border-rose-500/35';

  const backdrop =
    endingType === 'Timeline Restored' ? ASSETS.introBackdrop : ASSETS.bossArena;

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#060913] px-4 py-10 sm:px-8">
      <div className="absolute inset-0">
        <img
          src={backdrop}
          alt="Ending vista of Meridian city"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060913] via-[#060913]/80 to-[#060913]/65" />
      </div>

      <ParticleField mode={endingType === 'Timeline Restored' ? 'PAST' : 'FUTURE'} />

      <motion.main
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className={`glass-panel relative z-10 w-full max-w-4xl rounded-3xl border p-6 sm:p-10 shadow-2xl ${borderColor}`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-800/80 pb-6">
          <div>
            <p className={`text-sm font-semibold tracking-wide ${accentColor}`}>
              Ending Achieved · {endingType}
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold text-white sm:text-4xl">
              {isLoadingEnding && !ending ? 'Weaving Your Epilogue...' : ending?.headline ?? endingType}
            </h1>
          </div>
          {ending && (
            <span className="text-xs text-slate-400">
              {ending.aiPowered ? `Narrated by Cerebras · ${ending.modelUsed}` : 'Temporal Chronicle'}
            </span>
          )}
        </div>

        {/* AI-Generated Ending Epilogue */}
        <div className="mt-6">
          {isLoadingEnding && !ending ? (
            <div className="space-y-2.5 animate-pulse">
              <div className="h-4 w-full rounded bg-slate-800" />
              <div className="h-4 w-11/12 rounded bg-slate-800" />
              <div className="h-4 w-3/4 rounded bg-slate-800" />
            </div>
          ) : (
            <>
              <p className="text-base leading-relaxed text-slate-200">{ending?.epilogue}</p>
              {ending?.echoQuote && (
                <p className={`mt-4 text-sm font-medium italic ${accentColor}`}>
                  “{ending.echoQuote}”
                </p>
              )}
            </>
          )}
        </div>

        {/* Required 4-Stat Results Strip */}
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Award className="h-3.5 w-3.5 text-cyan-300" />
              <span>Final Score</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
              {score.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Clock className="h-3.5 w-3.5 text-violet-300" />
              <span>Time Survived</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
              {formatDuration(timeSurvived)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Puzzle className="h-3.5 w-3.5 text-emerald-300" />
              <span>Puzzles Solved</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
              {puzzlesSolved} / 3
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {bossDefeated ? 'The Paradox Defeated' : 'Paradox Unresolved'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <GitBranch className="h-3.5 w-3.5 text-amber-300" />
              <span>Decisions Made</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
              {decisions.length}
            </p>
          </div>
        </div>

        {/* Decision Chronicle */}
        {decisions.length > 0 && (
          <div className="mt-7 border-t border-slate-800/80 pt-5">
            <h2 className="text-sm font-semibold text-white">Timeline Decisions Chronicle</h2>
            <div className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1">
              {decisions.map((decision) => (
                <div
                  key={decision.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-slate-800/70 bg-slate-950/55 px-3.5 py-2.5 text-xs"
                >
                  <div className="text-slate-200">
                    <span className="font-semibold text-cyan-300">{decision.levelLabel}</span>
                    <span aria-hidden="true" className="mx-2 text-slate-600">
                      ·
                    </span>
                    <span>{decision.summary}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">{decision.impact}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Primary Play Again Action */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-6">
          <p className="text-xs text-slate-400">
            Every run generates fresh Cerebras AI briefings, events, and epilogues.
          </p>
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.3)] transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>
        </div>
      </motion.main>
    </div>
  );
};
