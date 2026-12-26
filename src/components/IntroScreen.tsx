import React from 'react';
import { motion } from 'framer-motion';
import { Play, BookOpen, Volume2, VolumeX } from 'lucide-react';
import { ASSETS } from '../data/gameData';
import type { AiStatusInfo } from '../types/game';
import { ParticleField } from './ParticleField';
import { AiStatusIndicator } from './AiStatusIndicator';

interface IntroScreenProps {
  soundEnabled: boolean;
  aiStatus: AiStatusInfo;
  isCheckingAi: boolean;
  onVerifyAi: () => void;
  onToggleSound: () => void;
  onStartGame: () => void;
  onOpenInstructions: () => void;
}

export const IntroScreen: React.FC<IntroScreenProps> = ({
  soundEnabled,
  aiStatus,
  isCheckingAi,
  onVerifyAi,
  onToggleSound,
  onStartGame,
  onOpenInstructions,
}) => {
  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#060913]">
      {/* Full-bleed atmospheric background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#071426] via-[#090d1f] to-[#1a0d2e]">
        <img
          src={ASSETS.introBackdrop}
          alt="Abandoned futuristic city split by a luminous cyan and violet temporal rift"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060913] via-[#060913]/55 to-[#060913]/45" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060913]/90 via-[#060913]/45 to-transparent" />
      </div>

      {/* Animated temporal particle layer */}
      <ParticleField mode="INTRO" />

      {/* Top minimal utility bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-6 py-6 sm:px-10">
        <span className="font-display text-base font-bold tracking-wide text-white whitespace-nowrap shrink-0">
          Echoes of Tomorrow
        </span>

        <div className="flex items-center gap-2.5 shrink-0">
          <AiStatusIndicator
            aiStatus={aiStatus}
            isChecking={isCheckingAi}
            onRecheck={onVerifyAi}
          />
          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-9 items-center gap-2 rounded-lg border border-slate-700/70 bg-slate-950/65 px-3.5 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-cyan-300" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
            <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
        </div>
      </header>

      {/* Main Hero Focal Anchor */}
      <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-12 sm:px-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          <p className="text-sm font-medium tracking-wide text-cyan-300">
            Meridian District 07 · Past 2089 / Future 2247
          </p>

          <h1
            className="mt-4 font-display font-extrabold tracking-tight text-white"
            style={{ fontSize: 'clamp(2.75rem, 6vw, 4.75rem)', lineHeight: 1.04 }}
          >
            Echoes of Tomorrow
          </h1>

          <p className="mt-5 text-xl font-medium text-violet-200 sm:text-2xl">
            “The future remembers what you change in the past.”
          </p>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
            Trapped inside an abandoned city fractured across two centuries, shift between 2089 and
            2247 to uncover linked clues, repair causal machinery, and dismantle the rogue entity
            known as The Paradox before the rift collapses.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartGame}
              className="group inline-flex items-center gap-2.5 rounded-xl bg-cyan-400 px-7 py-3.5 text-base font-semibold text-slate-950 shadow-[0_0_32px_rgba(34,211,238,0.32)] transition-all hover:bg-cyan-300 hover:shadow-[0_0_40px_rgba(34,211,238,0.48)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current transition-transform group-hover:translate-x-0.5" />
              <span>Start Game</span>
            </button>

            <button
              type="button"
              onClick={onOpenInstructions}
              className="inline-flex items-center gap-2.5 rounded-xl border border-slate-600/70 bg-slate-950/65 px-6 py-3.5 text-base font-medium text-slate-100 backdrop-blur-md transition-colors hover:border-violet-400/60 hover:bg-slate-900/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4 text-violet-300" />
              <span>Instructions</span>
            </button>
          </div>
        </motion.div>
      </main>

      {/* Quiet bottom metadata strip (unboxed text with clean separators) */}
      <footer className="relative z-10 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-slate-800/60 px-6 py-5 text-xs text-slate-400 sm:px-10">
        <div className="flex flex-wrap items-center gap-2.5">
          <span>3 Progressive Sectors</span>
          <span aria-hidden="true">·</span>
          <span>Cross-Timeline Puzzles</span>
          <span aria-hidden="true">·</span>
          <span>Dynamic AI Game Master</span>
          <span aria-hidden="true">·</span>
          <span>3 Distinct Endings</span>
        </div>
        <span className="text-slate-500">Press Start Game to enter Meridian Transit</span>
      </footer>
    </div>
  );
};
