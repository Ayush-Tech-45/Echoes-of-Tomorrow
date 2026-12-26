import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, Award, Clock, Puzzle, GitBranch } from 'lucide-react';
import { ASSETS } from '../data/gameData';
import type { AdaptiveDifficultyTier, DecisionRecord, EndingReport } from '../types/game';
import { ParticleField } from './ParticleField';

interface ResultsScreenProps {
  ending: EndingReport | null;
  isLoadingEnding: boolean;
  score: number;
  timeSurvived: number;
  puzzlesSolved: number;
  bossDefeated: boolean;
  decisions: DecisionRecord[];
  difficultyTier?: AdaptiveDifficultyTier;
  mistakesCount?: number;
  shiftsCount?: number;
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
  difficultyTier = 'standard',
  mistakesCount = 0,
  shiftsCount = 0,
  onPlayAgain,
}) => {
  const prefersReducedMotion = useReducedMotion();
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

  const difficultyLabel =
    difficultyTier === 'forgiving'
      ? 'Forgiving'
      : difficultyTier === 'intense'
        ? 'Intense'
        : 'Calibrated';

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

      {/* Distinct Cinematic Ending Atmosphere */}
      {endingType === 'Timeline Restored' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(34,211,238,0.22),rgba(16,185,129,0.1)_38%,transparent_72%)]" />
          <motion.div
            initial={{ scale: 0.75, opacity: 0.45 }}
            animate={
              prefersReducedMotion
                ? { scale: 1, opacity: 0.25 }
                : { scale: [0.85, 1.45, 0.85], opacity: [0.32, 0.08, 0.32] }
            }
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/35"
          />
        </div>
      )}

      {endingType === 'Eternal Paradox' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(139,92,246,0.24),transparent_68%)]" />
          <svg viewBox="-260 -260 520 520" className="h-[580px] w-[580px] opacity-35">
            <motion.g
              animate={prefersReducedMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '0px 0px' }}
            >
              <circle cx="0" cy="0" r="175" fill="none" stroke="rgba(167,139,250,0.6)" strokeWidth="1.5" strokeDasharray="28 16" />
            </motion.g>
            <motion.g
              animate={prefersReducedMotion ? undefined : { rotate: -360 }}
              transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '0px 0px' }}
            >
              <circle cx="0" cy="0" r="220" fill="none" stroke="rgba(34,211,238,0.45)" strokeWidth="1.2" strokeDasharray="10 14 48 14" />
            </motion.g>
          </svg>
        </div>
      )}

      {endingType === 'Reality Destroyed' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(244,63,94,0.2),rgba(88,28,135,0.22)_46%,rgba(6,9,19,0.75)_80%)]" />
          <motion.svg
            viewBox="0 0 1200 720"
            className="h-full w-full opacity-25"
            animate={prefersReducedMotion ? undefined : { opacity: [0.18, 0.32, 0.18] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            preserveAspectRatio="xMidYMid slice"
          >
            <path d="M260 0 L310 190 L285 330 L390 520 L355 720" fill="none" stroke="#fb7185" strokeWidth="2" />
            <path d="M890 0 L835 180 L905 360 L795 540 L840 720" fill="none" stroke="#c084fc" strokeWidth="1.6" />
          </motion.svg>
        </div>
      )}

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

        {/* Quiet Session Memory Summary Line */}
        <p className="mt-4 text-xs text-slate-400 tabular-nums">
          Adaptive Difficulty: <span className="text-slate-200">{difficultyLabel}</span>
          <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
          Mistakes: <span className="text-slate-200">{mistakesCount}</span>
          <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
          Reality Shifts: <span className="text-slate-200">{shiftsCount}</span>
        </p>

        {/* Decision Chronicle */}
        {decisions.length > 0 && (
          <div className="mt-6 border-t border-slate-800/80 pt-5">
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

