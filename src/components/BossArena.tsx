import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Repeat, Shield, Zap, BatteryCharging, Sparkles, Flame } from 'lucide-react';
import { ASSETS, BOSS_PHASES, LEVELS, SHIFT_ENERGY_COST } from '../data/gameData';
import type { EndingType, ParadoxMood, Timeline } from '../types/game';
import { ParticleField } from './ParticleField';

interface BossArenaProps {
  timeline: Timeline;
  bossPhase: 1 | 2 | 3;
  ringsRemaining: number;
  paradoxTaunt: string;
  bossNarrative: string;
  paradoxMood?: ParadoxMood;
  observedTrait?: string;
  bossFx?: 'idle' | 'hit' | 'backlash';
  bossHits?: number;
  bossMisses?: number;
  energy: number;
  isBusy: boolean;
  onShiftTimeline: () => void;
  onRechargeEnergy: () => void;
  onDeployKeyFragment: (keyFragmentId: string, keyFragmentName: string) => void;
  onChooseFinalFate: (ending: EndingType, choiceSummary: string) => void;
}

const MOOD_LABELS: Record<ParadoxMood, { label: string; className: string }> = {
  mocking: { label: 'Mocking', className: 'text-amber-300' },
  calculating: { label: 'Calculating', className: 'text-cyan-300' },
  intrigued: { label: 'Intrigued', className: 'text-emerald-300' },
  desperate: { label: 'Desperate', className: 'text-rose-300' },
  enraged: { label: 'Enraged', className: 'text-rose-400' },
};

export const BossArena: React.FC<BossArenaProps> = ({
  timeline,
  bossPhase,
  ringsRemaining,
  paradoxTaunt,
  bossNarrative,
  paradoxMood = 'calculating',
  observedTrait,
  bossFx = 'idle',
  bossHits = 0,
  bossMisses = 0,
  energy,
  isBusy,
  onShiftTimeline,
  onRechargeEnergy,
  onDeployKeyFragment,
  onChooseFinalFate,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isPast = timeline === 'PAST';
  const currentPhase = BOSS_PHASES[bossPhase - 1] ?? BOSS_PHASES[0];
  const bossDefeated = ringsRemaining <= 0;
  const moodMeta = MOOD_LABELS[paradoxMood] ?? MOOD_LABELS.calculating;

  const ringSpecs = [
    { id: 1, radius: 74, dash: '18 10', duration: 16, dir: 1, stroke: 'rgba(192,132,252,0.72)' },
    { id: 2, radius: 108, dash: '32 14', duration: 24, dir: -1, stroke: 'rgba(34,211,238,0.62)' },
    { id: 3, radius: 142, dash: '10 12 40 12', duration: 34, dir: 1, stroke: 'rgba(167,139,250,0.52)' },
  ];

  return (
    <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
      {/* Left/Center: Colossal Quantum Cathedral Arena */}
      <motion.section
        animate={
          prefersReducedMotion || bossFx === 'idle'
            ? { x: 0 }
            : bossFx === 'hit'
              ? { x: [0, -6, 6, -4, 3, 0] }
              : { x: [0, -10, 10, -7, 5, 0] }
        }
        transition={{ duration: 0.36 }}
        className={`relative flex flex-col overflow-hidden rounded-2xl border bg-[#090616] transition-colors duration-300 lg:col-span-7 ${
          bossFx === 'hit'
            ? 'border-cyan-300/80'
            : bossFx === 'backlash'
              ? 'border-rose-500/80'
              : 'border-violet-500/35'
        }`}
      >
        {/* Boss Integrity Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 bg-slate-950/85 px-5 py-3.5">
          <div>
            <p className="text-xs font-medium text-violet-300">
              Final Encounter · Quantum Cathedral
              {(bossHits > 0 || bossMisses > 0) && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {bossHits} Hits / {bossMisses} Backlash
                  </span>
                </>
              )}
            </p>
            <h1 className="text-xl font-bold text-white">The Paradox</h1>
          </div>

          <div className="min-w-[180px]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Singularity Integrity</span>
              <span className="font-mono font-semibold text-violet-200 tabular-nums">
                {ringsRemaining} / 3 Rings
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((ring) => (
                <div
                  key={ring}
                  className={`h-2 rounded-full transition-colors duration-300 ${
                    ring <= ringsRemaining ? 'bg-violet-400' : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Visual Arena Stage */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
          <img
            src={ASSETS.bossArena}
            alt="The Paradox manifesting as concentric obsidian and violet rings inside a dark quantum cathedral"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover transition-all duration-500 ${
              isPast ? 'hue-rotate-[-18deg] brightness-95' : 'hue-rotate-[12deg] brightness-100 saturate-125'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070512] via-[#070512]/40 to-[#070512]/35" />

          {/* Concentric Rotating Singularity Rings synced to ringsRemaining */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center pb-14"
          >
            <svg viewBox="-180 -180 360 360" className="h-72 w-72 sm:h-80 sm:w-80 overflow-visible">
              {/* Exposed Singularity Core Glow */}
              <motion.circle
                cx="0"
                cy="0"
                r={bossDefeated ? 34 : 20}
                fill={
                  bossDefeated
                    ? 'rgba(34,211,238,0.32)'
                    : bossFx === 'backlash'
                      ? 'rgba(244,63,94,0.45)'
                      : 'rgba(139,92,246,0.34)'
                }
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: bossDefeated ? [1, 1.18, 1] : [1, 1.08, 1], opacity: [0.65, 1, 0.65] }
                }
                transition={{ duration: bossDefeated ? 1.8 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
              />
              {ringSpecs.map((ring) => {
                const active = ring.id <= ringsRemaining;
                return (
                  <motion.g
                    key={ring.id}
                    initial={false}
                    animate={{
                      opacity: active ? 1 : 0,
                      scale: active ? 1 : 1.28,
                      rotate: prefersReducedMotion ? 0 : active ? ring.dir * 360 : 0,
                    }}
                    transition={{
                      opacity: { duration: 0.45 },
                      scale: { duration: 0.45 },
                      rotate: prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: ring.duration, repeat: Infinity, ease: 'linear' },
                    }}
                    style={{ transformOrigin: '0px 0px' }}
                  >
                    <circle
                      cx="0"
                      cy="0"
                      r={ring.radius}
                      fill="none"
                      stroke={bossFx === 'backlash' ? 'rgba(251,113,133,0.75)' : ring.stroke}
                      strokeWidth={active ? 2.5 : 1}
                      strokeDasharray={ring.dash}
                    />
                    <circle
                      cx={ring.radius}
                      cy="0"
                      r="3.5"
                      fill={isPast ? '#67e8f9' : '#c4b5fd'}
                    />
                  </motion.g>
                );
              })}
            </svg>
          </div>

          <ParticleField mode="BOSS" />

          {/* Hit Shockwave / Backlash Fracture Flash */}
          <AnimatePresence>
            {bossFx === 'hit' && (
              <motion.div
                key="fx-hit"
                initial={{ opacity: 0.85, scale: 0.5 }}
                animate={{ opacity: 0, scale: 1.75 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.75),rgba(34,211,238,0.45)_34%,transparent_68%)]"
              />
            )}
            {bossFx === 'backlash' && (
              <motion.div
                key="fx-backlash"
                initial={{ opacity: 0.72, scale: 0.96 }}
                animate={{ opacity: 0, scale: 1.08 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.42, ease: 'easeOut' }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_50%_42%,rgba(244,63,94,0.6),rgba(139,92,246,0.38)_45%,transparent_75%)]"
              />
            )}
          </AnimatePresence>

          {/* Current Era Indicator Overlay */}
          <div className="absolute left-5 top-5 z-10 rounded-xl border border-slate-700/70 bg-slate-950/80 px-4 py-2 backdrop-blur-md">
            <span
              className={`font-display text-sm font-bold ${
                isPast ? 'text-cyan-300' : 'text-violet-300'
              }`}
            >
              Active Era: {isPast ? 'Past · 2089' : 'Future · 2247'}
            </span>
          </div>

          {/* Live Paradox Dialogue Box */}
          <AnimatePresence mode="wait">
            <motion.div
              key={paradoxTaunt}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-x-5 bottom-5 z-10 rounded-xl border border-violet-400/35 bg-[#080614]/92 p-4 backdrop-blur-lg"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-violet-300">The Paradox</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className={`font-medium ${moodMeta.className}`}>{moodMeta.label}</span>
                {observedTrait && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-slate-400">Observed: {observedTrait}</span>
                  </>
                )}
              </div>
              <p className="mt-1 text-base font-medium text-white">{paradoxTaunt}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{bossNarrative}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Era Shift Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 bg-slate-950/90 px-5 py-4">
          <p className="text-xs text-slate-300">
            Align your timeline with the vulnerable era before deploying a Key Fragment.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {energy < SHIFT_ENERGY_COST && !bossDefeated && (
              <button
                type="button"
                onClick={onRechargeEnergy}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 whitespace-nowrap shrink-0"
              >
                <BatteryCharging className="h-4 w-4" />
                <span>Recharge +25 Energy (-15s)</span>
              </button>
            )}

            {!bossDefeated && (
              <button
                type="button"
                onClick={onShiftTimeline}
                disabled={energy < SHIFT_ENERGY_COST || isBusy}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-45 whitespace-nowrap shrink-0 ${
                  isPast
                    ? 'bg-violet-500 text-white hover:bg-violet-400'
                    : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                }`}
              >
                <Repeat className="h-4 w-4" />
                <span>{isPast ? 'Reality Shift → Future (2247)' : 'Reality Shift → Past (2089)'}</span>
              </button>
            )}
          </div>
        </div>
      </motion.section>

      {/* Right: Tactical Countermeasures OR Final Fate Decision */}
      <section className="glass-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
        {!bossDefeated ? (
          <div>
            <div className="border-b border-slate-800/80 pb-4">
              <p className="text-xs font-semibold text-rose-300">
                Phase {currentPhase.phase} of 3 · {currentPhase.ringName}
              </p>
              <h2 className="mt-1 text-xl font-bold text-white">{currentPhase.attackTitle}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {currentPhase.attackDescription}
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-cyan-500/25 bg-cyan-950/20 p-3.5 text-xs leading-relaxed text-cyan-100">
              <span className="font-semibold text-cyan-300">Tactical Analysis: </span>
              {currentPhase.weaknessHint}
            </div>

            <div className="mt-5">
              <h3 className="text-sm font-semibold text-white">
                Deploy Previously Discovered Clues
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Select the Key Fragment matching The Paradox’s current attack while standing in the
                correct era. Wrong strikes trigger -20 Health backlash.
              </p>

              <div className="mt-4 space-y-3">
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl.keyFragmentId}
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDeployKeyFragment(lvl.keyFragmentId, lvl.keyFragmentName)}
                    className="group flex w-full flex-col items-start rounded-xl border border-slate-700/80 bg-slate-950/75 p-4 text-left transition-all hover:border-cyan-400/65 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50"
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Zap className="h-4 w-4 text-cyan-300 shrink-0" />
                        <span>{lvl.keyFragmentName}</span>
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          lvl.keyFragmentEra === 'PAST' ? 'text-cyan-300' : 'text-violet-300'
                        }`}
                      >
                        {lvl.keyFragmentEra === 'PAST' ? 'Past · 2089' : 'Future · 2247'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">{lvl.keyFragmentSummary}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-300">Singularity Rings Shattered</p>
              <h2 className="mt-1 text-2xl font-bold text-white">Decide the Fate of Tomorrow</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                The Paradox’s core hangs exposed above the obsidian floor. Both 2089 and 2247 await
                your final directive. Your choice will permanently seal the ending of Echoes of
                Tomorrow.
              </p>

              <div className="mt-6 space-y-3.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    onChooseFinalFate(
                      'Timeline Restored',
                      'Severed the singularity core and restored natural chronology',
                    )
                  }
                  className="flex w-full flex-col items-start rounded-xl border border-cyan-400/50 bg-cyan-950/35 p-4 text-left transition-colors hover:border-cyan-300 hover:bg-cyan-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <div className="flex items-center gap-2 text-base font-bold text-cyan-200">
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>Restore the Timeline</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    Dismantle The Paradox completely and let 2089 flow naturally into a healed 2247.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    onChooseFinalFate(
                      'Eternal Paradox',
                      'Bound personal frequency to the quantum rings, preserving an eternal loop',
                    )
                  }
                  className="flex w-full flex-col items-start rounded-xl border border-violet-400/50 bg-violet-950/35 p-4 text-left transition-colors hover:border-violet-300 hover:bg-violet-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
                >
                  <div className="flex items-center gap-2 text-base font-bold text-violet-200">
                    <Flame className="h-4 w-4 shrink-0" />
                    <span>Merge with The Paradox</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    Assume control of the quantum cathedral and lock both centuries inside an eternal,
                    unchanging loop.
                  </p>
                </button>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
              <Shield className="h-4 w-4 text-slate-500 shrink-0" />
              <span>Cerebras AI will generate a bespoke epilogue from your complete run.</span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
