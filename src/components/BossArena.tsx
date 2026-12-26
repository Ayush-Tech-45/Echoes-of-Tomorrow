import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Repeat, Shield, Zap, BatteryCharging, Sparkles, Flame } from 'lucide-react';
import { ASSETS, BOSS_PHASES, LEVELS, SHIFT_ENERGY_COST } from '../data/gameData';
import type { EndingType, Timeline } from '../types/game';
import { ParticleField } from './ParticleField';

interface BossArenaProps {
  timeline: Timeline;
  bossPhase: 1 | 2 | 3;
  ringsRemaining: number;
  paradoxTaunt: string;
  bossNarrative: string;
  energy: number;
  isBusy: boolean;
  onShiftTimeline: () => void;
  onRechargeEnergy: () => void;
  onDeployKeyFragment: (keyFragmentId: string, keyFragmentName: string) => void;
  onChooseFinalFate: (ending: EndingType, choiceSummary: string) => void;
}

export const BossArena: React.FC<BossArenaProps> = ({
  timeline,
  bossPhase,
  ringsRemaining,
  paradoxTaunt,
  bossNarrative,
  energy,
  isBusy,
  onShiftTimeline,
  onRechargeEnergy,
  onDeployKeyFragment,
  onChooseFinalFate,
}) => {
  const isPast = timeline === 'PAST';
  const currentPhase = BOSS_PHASES[bossPhase - 1] ?? BOSS_PHASES[0];
  const bossDefeated = ringsRemaining <= 0;

  return (
    <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
      {/* Left/Center: Colossal Quantum Cathedral Arena */}
      <section className="relative flex flex-col overflow-hidden rounded-2xl border border-violet-500/35 bg-[#090616] lg:col-span-7">
        {/* Boss Integrity Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 bg-slate-950/85 px-5 py-3.5">
          <div>
            <p className="text-xs font-medium text-violet-300">Final Encounter · Quantum Cathedral</p>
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
          <ParticleField mode="BOSS" />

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
              <p className="text-xs font-semibold text-violet-300">The Paradox</p>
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
      </section>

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
