import React from 'react';
import { Volume2, VolumeX, HelpCircle, RotateCcw } from 'lucide-react';
import type { AiStatusInfo, Timeline } from '../types/game';
import { AiStatusIndicator } from './AiStatusIndicator';

interface GameHudProps {
  stageLabel: string;
  sectorName: string;
  timeline: Timeline;
  health: number;
  energy: number;
  score: number;
  timeRemaining: number;
  soundEnabled: boolean;
  aiStatus: AiStatusInfo;
  isCheckingAi: boolean;
  onVerifyAi: () => void;
  onToggleSound: () => void;
  onOpenInstructions: () => void;
  onRestart: () => void;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  stageLabel,
  sectorName,
  timeline,
  health,
  energy,
  score,
  timeRemaining,
  soundEnabled,
  aiStatus,
  isCheckingAi,
  onVerifyAi,
  onToggleSound,
  onOpenInstructions,
  onRestart,
}) => {
  const healthStatus = health <= 30 ? 'Critical' : health <= 60 ? 'Strained' : 'Stable';
  const energyStatus = energy < 10 ? 'Depleted' : energy <= 30 ? 'Low' : 'Charged';
  const timerUrgent = timeRemaining <= 60;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060913]/90 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: Game Identity & Sector */}
        <div className="flex min-w-0 items-center gap-3">
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Echoes of Tomorrow
          </span>
          <span aria-hidden="true" className="text-slate-600">
            /
          </span>
          <div className="flex items-center gap-2 truncate text-xs text-slate-300">
            <span className="font-medium text-slate-400 whitespace-nowrap">{stageLabel}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span
              className={`truncate font-semibold ${
                timeline === 'PAST' ? 'text-cyan-300' : 'text-violet-300'
              }`}
            >
              {sectorName}
            </span>
          </div>
        </div>

        {/* Center: Core Survival & Score Telemetry */}
        <div className="flex flex-wrap items-center gap-5 sm:gap-7">
          {/* Health */}
          <div className="min-w-[116px]">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-slate-400">Health</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  health <= 30 ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                {health} · {healthStatus}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  health <= 30 ? 'bg-rose-500' : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, health))}%` }}
              />
            </div>
          </div>

          {/* Energy */}
          <div className="min-w-[116px]">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-slate-400">Energy</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  energy < 10 ? 'text-amber-400' : 'text-cyan-300'
                }`}
              >
                {energy} · {energyStatus}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  energy < 10 ? 'bg-amber-400' : 'bg-cyan-400'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, energy))}%` }}
              />
            </div>
          </div>

          {/* Score */}
          <div className="flex flex-col">
            <span className="text-xs text-slate-400">Score</span>
            <span className="font-mono text-sm font-semibold text-white tabular-nums">
              {score.toLocaleString()}
            </span>
          </div>

          {/* Countdown Timer */}
          <div className="flex flex-col">
            <span className="text-xs text-slate-400">Rift Timer</span>
            <span
              className={`font-mono text-sm font-semibold tabular-nums ${
                timerUrgent ? 'text-rose-400' : 'text-violet-200'
              }`}
            >
              {formatClock(timeRemaining)}
            </span>
          </div>
        </div>

        {/* Right: Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <AiStatusIndicator
            aiStatus={aiStatus}
            isChecking={isCheckingAi}
            onRecheck={onVerifyAi}
            compact
          />
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-cyan-300" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
            <span className="hidden md:inline">{soundEnabled ? 'Audio' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenInstructions}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0"
          >
            <HelpCircle className="h-3.5 w-3.5 text-slate-300" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-rose-500/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-300" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        </div>
      </div>
    </header>
  );
};
