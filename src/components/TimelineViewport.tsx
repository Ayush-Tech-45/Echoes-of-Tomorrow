import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Lock, Repeat, Sparkles, BatteryCharging, Eye } from 'lucide-react';
import type { HotspotClue, LevelConfig, Timeline } from '../types/game';
import { SHIFT_ENERGY_COST } from '../data/gameData';
import { ParticleField } from './ParticleField';

interface TimelineViewportProps {
  level: LevelConfig;
  timeline: Timeline;
  discoveredClueIds: string[];
  causalFlags: string[];
  activeHotspot: HotspotClue | null;
  activeHotspotMessage: string | null;
  energy: number;
  isShifting: boolean;
  onSelectHotspot: (hotspot: HotspotClue) => void;
  onShiftTimeline: () => void;
  onRechargeEnergy: () => void;
}

export const TimelineViewport: React.FC<TimelineViewportProps> = ({
  level,
  timeline,
  discoveredClueIds,
  causalFlags,
  activeHotspot,
  activeHotspotMessage,
  energy,
  isShifting,
  onSelectHotspot,
  onShiftTimeline,
  onRechargeEnergy,
}) => {
  const isPast = timeline === 'PAST';
  const sceneImage = isPast ? level.pastImage : level.futureImage;
  const visibleHotspots = level.hotspots.filter((h) => h.timeline === timeline);
  const discoveredInTimeline = visibleHotspots.filter((h) => discoveredClueIds.includes(h.id)).length;
  const causalUnlocked = causalFlags.includes(level.requiredCausalFlag);

  // Subtle visual grading distinction so Level 2's vault clearly differentiates Past vs Future
  const imageFilterClass =
    level.id === 2
      ? isPast
        ? 'brightness-95 saturate-95 hue-rotate-[-8deg]'
        : 'brightness-90 contrast-115 saturate-125 hue-rotate-[38deg]'
      : level.id === 3
        ? isPast
          ? 'brightness-90 contrast-105 hue-rotate-[12deg]'
          : 'brightness-95 contrast-110 saturate-115'
        : 'brightness-95';

  return (
    <section
      aria-label="Abandoned City Timeline Viewport"
      className={`relative flex flex-col overflow-hidden rounded-2xl border transition-colors duration-300 ${
        isPast ? 'border-cyan-500/30 bg-[#071020]' : 'border-violet-500/35 bg-[#0e0920]'
      }`}
    >
      {/* Top Scene Context Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 bg-slate-950/75 px-5 py-3">
        <div className="flex items-center gap-3 text-sm">
          <span
            className={`font-display font-bold tracking-wide ${
              isPast ? 'text-cyan-300' : 'text-violet-300'
            }`}
          >
            {isPast ? 'Past Timeline · 2089' : 'Future Timeline · 2247'}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-xs text-slate-400">{level.subtitle}</span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-300">
          <span className="tabular-nums">
            Era Clues: <strong className="text-white">{discoveredInTimeline}/{visibleHotspots.length}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className={causalUnlocked ? 'text-emerald-300 font-medium' : 'text-slate-400'}>
            {causalUnlocked ? 'Past Anchor Active' : 'Past Anchor Pending'}
          </span>
        </div>
      </div>

      {/* Main Panoramic Interactive Stage */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950 sm:aspect-[16/9]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${level.id}-${timeline}`}
            initial={{ opacity: 0.15, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.15, scale: 0.98 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <img
              src={sceneImage}
              alt={`${level.sectorName} in the ${isPast ? 'Past (2089)' : 'Future (2247)'}`}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover transition-all duration-500 ${imageFilterClass}`}
            />

            {/* Measured dark gradient scrim for marker & caption legibility */}
            <div
              className={`absolute inset-0 ${
                isPast
                  ? 'bg-gradient-to-t from-[#060d1c]/90 via-cyan-950/15 to-[#060913]/45'
                  : 'bg-gradient-to-t from-[#0e071f]/90 via-violet-950/25 to-[#060913]/50'
              }`}
            />
          </motion.div>
        </AnimatePresence>

        {/* Dynamic Past-to-Future Consequence Aura */}
        {!isPast && causalUnlocked && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(circle_at_52%_44%,rgba(34,211,238,0.28),rgba(139,92,246,0.12)_42%,transparent_72%)]"
          />
        )}

        {/* Subtle Temporal Scanline Sweep */}
        <div
          aria-hidden="true"
          className={`temporal-scanline pointer-events-none absolute inset-x-0 top-0 z-[6] h-20 opacity-20 ${
            isPast
              ? 'bg-gradient-to-b from-transparent via-cyan-400/50 to-transparent'
              : 'bg-gradient-to-b from-transparent via-violet-400/50 to-transparent'
          }`}
        />

        {/* Reality Shift Ripple & Flash Overlay */}
        <AnimatePresence>
          {isShifting && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 0.72, scale: 1.04 }}
              exit={{ opacity: 0, scale: 1.08 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-none absolute inset-0 z-20 ${
                isPast
                  ? 'bg-gradient-to-r from-cyan-400/40 via-white/25 to-violet-500/40'
                  : 'bg-gradient-to-r from-violet-500/40 via-white/25 to-cyan-400/40'
              }`}
            />
          )}
        </AnimatePresence>

        {/* Live Past-to-Future Consequence Banner */}
        <AnimatePresence>
          {!isPast && causalUnlocked && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-lg border border-cyan-400/40 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-cyan-200 backdrop-blur-md"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
              <span>
                {level.id === 1
                  ? 'Past Echo: Spire Powered by 2089 Breaker'
                  : level.id === 2
                    ? 'Past Echo: Prism Stabilized by 2089 Cryo Valve'
                    : 'Past Echo: Black Box Preserved by 2089 Mirror'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Atmospheric Particle Layer */}
        <ParticleField mode={timeline} />

        {/* Interactive Environmental Hotspots */}
        <div className="absolute inset-0 z-10">
          {visibleHotspots.map((hotspot) => {
            const isFound = discoveredClueIds.includes(hotspot.id);
            const isLocked =
              Boolean(hotspot.requiresCausalFlag) &&
              !causalFlags.includes(hotspot.requiresCausalFlag as string);
            const isSelected = activeHotspot?.id === hotspot.id;
            const isCausalSwitch = Boolean(hotspot.setsCausalFlag);

            return (
              <motion.button
                key={hotspot.id}
                type="button"
                onClick={() => onSelectHotspot(hotspot)}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium shadow-lg backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isSelected
                    ? isPast
                      ? 'border-cyan-300 bg-cyan-950/90 text-white shadow-[0_0_24px_rgba(34,211,238,0.45)]'
                      : 'border-violet-300 bg-violet-950/90 text-white shadow-[0_0_24px_rgba(167,139,250,0.45)]'
                    : isFound
                      ? 'border-emerald-400/50 bg-slate-950/85 text-emerald-100 hover:border-emerald-300'
                      : isLocked
                        ? 'border-amber-400/45 bg-slate-950/85 text-amber-200 hover:border-amber-300'
                        : isPast
                          ? 'border-cyan-400/55 bg-slate-950/85 text-cyan-50 hover:border-cyan-300 hover:bg-cyan-950/80'
                          : 'border-violet-400/55 bg-slate-950/85 text-violet-50 hover:border-violet-300 hover:bg-violet-950/80'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                    isFound
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : isLocked
                        ? 'bg-amber-500/20 text-amber-300'
                        : isCausalSwitch
                          ? 'bg-cyan-400/20 text-cyan-200'
                          : isPast
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-violet-500/20 text-violet-300'
                  }`}
                >
                  {isFound ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : isLocked ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : isCausalSwitch ? (
                    <Sparkles className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </span>
                <span className="whitespace-nowrap">{hotspot.label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Active Inspection Overlay Card (Bottom of scene, non-blocking) */}
        <AnimatePresence mode="wait">
          {activeHotspot && activeHotspotMessage && (
            <motion.div
              key={`${activeHotspot.id}-${activeHotspotMessage.slice(0, 16)}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-4 bottom-4 z-20 rounded-xl border border-slate-700/80 bg-[#060a16]/92 p-4 backdrop-blur-lg sm:inset-x-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">
                  {activeHotspot.label} — {activeHotspot.clueTitle}
                </h3>
                <span className="text-xs text-slate-400">
                  {activeHotspot.timeline === 'PAST' ? 'Past · 2089' : 'Future · 2247'}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{activeHotspotMessage}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Reality Shift Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 bg-slate-950/90 px-5 py-4">
        <div className="text-xs text-slate-300">
          <p className="font-medium text-white">
            {isPast
              ? 'Inspect 2089 markers to find baselines and alter machinery for the Future.'
              : 'Inspect 2247 markers to observe how your Past actions reshaped the Future.'}
          </p>
          <p className="mt-0.5 text-slate-400">
            Shortcut: Press Space to shift timelines (-{SHIFT_ENERGY_COST} Energy)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {energy < SHIFT_ENERGY_COST && (
            <button
              type="button"
              onClick={onRechargeEnergy}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap shrink-0"
            >
              <BatteryCharging className="h-4 w-4" />
              <span>Recharge +25 Energy (-15s)</span>
            </button>
          )}

          <button
            type="button"
            onClick={onShiftTimeline}
            disabled={energy < SHIFT_ENERGY_COST}
            className={`inline-flex items-center gap-2.5 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 ${
              isPast
                ? 'bg-violet-500 text-white shadow-[0_0_24px_rgba(139,92,246,0.35)] hover:bg-violet-400 focus-visible:ring-violet-300'
                : 'bg-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.35)] hover:bg-cyan-300 focus-visible:ring-cyan-300'
            }`}
          >
            <Repeat className="h-4 w-4" />
            <span>{isPast ? 'Reality Shift → Future (2247)' : 'Reality Shift → Past (2089)'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
