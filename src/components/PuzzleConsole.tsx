import React, { useState, useEffect } from 'react';
import { Lightbulb, Send, Delete, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { DifficultyProfile, LevelConfig } from '../types/game';
import { HINT_ENERGY_COST } from '../data/gameData';

interface PuzzleConsoleProps {
  level: LevelConfig;
  causalFlags: string[];
  energy: number;
  isRequestingHint: boolean;
  difficultyProfile?: DifficultyProfile;
  feedback: { type: 'error' | 'success' | 'info'; message: string } | null;
  onRequestHint: () => void;
  onSubmitCode: (code: string) => void;
  onSubmitConduits: (conduits: { solar: number; cryo: number; quantum: number }) => void;
  onSubmitSequence: (sequence: string[]) => void;
}

const FREQUENCIES = [30, 60, 90];

export const PuzzleConsole: React.FC<PuzzleConsoleProps> = ({
  level,
  causalFlags,
  energy,
  isRequestingHint,
  difficultyProfile,
  feedback,
  onRequestHint,
  onSubmitCode,
  onSubmitConduits,
  onSubmitSequence,
}) => {
  const [code, setCode] = useState('');
  const [conduits, setConduits] = useState({ solar: 30, cryo: 30, quantum: 30 });
  const [sequence, setSequence] = useState<string[]>([]);

  // Reset local puzzle inputs cleanly whenever advancing levels
  useEffect(() => {
    setCode('');
    setConduits({ solar: 30, cryo: 30, quantum: 30 });
    setSequence([]);
  }, [level.id]);

  const pastAnchorReady = causalFlags.includes(level.requiredCausalFlag);
  const activeHintCost = difficultyProfile?.hintEnergyCost ?? HINT_ENERGY_COST;
  const difficultyLabel =
    difficultyProfile?.tier === 'forgiving'
      ? 'Adaptive · Forgiving'
      : difficultyProfile?.tier === 'intense'
        ? 'Adaptive · Intense'
        : 'Adaptive · Calibrated';

  const handleDigit = (digit: string) => {
    if (code.length < 4) {
      setCode((prev) => prev + digit);
    }
  };

  const handleToggleProtocol = (protocolId: string) => {
    setSequence((prev) => {
      if (prev.includes(protocolId)) {
        return prev.filter((item) => item !== protocolId);
      }
      if (prev.length >= 4) return prev;
      return [...prev, protocolId];
    });
  };

  return (
    <section
      aria-label="Sector Puzzle Console"
      className="glass-panel rounded-2xl p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <p className="text-xs font-medium text-cyan-300">
            Level {level.id} Puzzle · {level.sectorName}
            <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
            <span
              className={
                difficultyProfile?.tier === 'intense'
                  ? 'text-rose-300'
                  : difficultyProfile?.tier === 'forgiving'
                    ? 'text-emerald-300'
                    : 'text-slate-400'
              }
              title={difficultyProfile?.reason}
            >
              {difficultyLabel}
            </span>
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-white">{level.puzzleTitle}</h2>
        </div>

        <button
          type="button"
          onClick={onRequestHint}
          disabled={isRequestingHint || energy < activeHintCost}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/40 bg-violet-500/15 px-3 py-2 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          <span>{isRequestingHint ? 'Analyzing...' : `AI Hint (-${activeHintCost} Energy)`}</span>
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-300">{level.puzzlePrompt}</p>

      {/* Past-to-Future Causal Anchor Reminder */}
      <div
        className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
          pastAnchorReady
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
            : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
        }`}
      >
        {pastAnchorReady ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
        ) : (
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
        )}
        <span>
          {pastAnchorReady
            ? 'Past hardware anchor confirmed — Future data unlocked.'
            : level.requiredCausalFlagHint}
        </span>
      </div>

      {/* LEVEL 1: 4-Digit Frequency Lock */}
      {level.puzzleType === 'CODE_LOCK' && (
        <div className="mt-4">
          <div className="grid grid-cols-4 gap-2.5">
            {[0, 1, 2, 3].map((slot) => (
              <div
                key={slot}
                className={`flex h-13 items-center justify-center rounded-xl border font-mono text-2xl font-bold tabular-nums ${
                  code[slot]
                    ? 'border-cyan-400/60 bg-cyan-950/40 text-cyan-200'
                    : 'border-slate-800 bg-slate-950/80 text-slate-600'
                }`}
              >
                {code[slot] ?? '·'}
              </div>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-5 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="flex h-11 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/80 font-mono text-base font-semibold text-white transition-colors hover:border-cyan-400/60 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {digit}
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCode((prev) => prev.slice(0, -1))}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/70 px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              <Delete className="h-3.5 w-3.5" />
              <span>Erase</span>
            </button>
            <button
              type="button"
              onClick={() => setCode('')}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/70 px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              disabled={code.length < 4}
              onClick={() => onSubmitCode(code)}
              className="ml-auto inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              <span>Submit Code</span>
            </button>
          </div>
        </div>
      )}

      {/* LEVEL 2: Quantum Conduit Calibration */}
      {level.puzzleType === 'CONDUIT_CALIBRATION' && (
        <div className="mt-4 space-y-3">
          {(
            [
              { key: 'solar', label: 'Solar Conduit', accent: 'text-amber-300' },
              { key: 'cryo', label: 'Cryo Conduit', accent: 'text-cyan-300' },
              { key: 'quantum', label: 'Quantum Conduit', accent: 'text-violet-300' },
            ] as const
          ).map(({ key, label, accent }) => (
            <div
              key={key}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/65 px-3.5 py-2.5"
            >
              <span className={`text-xs font-semibold ${accent}`}>{label}</span>
              <div className="flex items-center gap-1.5">
                {FREQUENCIES.map((hz) => {
                  const active = conduits[key] === hz;
                  return (
                    <button
                      key={hz}
                      type="button"
                      onClick={() => setConduits((prev) => ({ ...prev, [key]: hz }))}
                      className={`h-9 rounded-lg px-3 font-mono text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        active
                          ? 'bg-cyan-400 text-slate-950'
                          : 'border border-slate-700/80 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      {hz} Hz
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              Solar + Cryo = {conduits.solar + conduits.cryo} Hz
            </span>
            <button
              type="button"
              onClick={() => onSubmitConduits(conduits)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              <span>Align Conduits</span>
            </button>
          </div>
        </div>
      )}

      {/* LEVEL 3: Causal Sequence Reconstruction */}
      {level.puzzleType === 'CAUSAL_SEQUENCE' && level.sequenceOptions && (
        <div className="mt-4 space-y-3">
          {/* Selected Sequence Slots */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => {
              const chosenId = sequence[idx];
              const chosenObj = level.sequenceOptions?.find((opt) => opt.id === chosenId);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!chosenObj}
                  onClick={() => chosenId && handleToggleProtocol(chosenId)}
                  className={`flex min-h-[60px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                    chosenObj
                      ? 'border-cyan-400/60 bg-cyan-950/35 text-white hover:border-rose-400/60'
                      : 'border-dashed border-slate-700 bg-slate-950/50 text-slate-500'
                  }`}
                >
                  <span className="font-mono text-[11px] text-slate-400">Step {idx + 1}</span>
                  <span className="mt-0.5 text-xs font-semibold truncate w-full">
                    {chosenObj ? chosenObj.label : 'Select'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Available Protocol Cards */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {level.sequenceOptions.map((option) => {
              const position = sequence.indexOf(option.id);
              const isPicked = position !== -1;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleToggleProtocol(option.id)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    isPicked
                      ? 'border-violet-400/60 bg-violet-950/35 text-white'
                      : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-600'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{option.label}</span>
                    {isPicked && (
                      <span className="font-mono text-xs font-semibold text-violet-300">
                        #{position + 1}
                      </span>
                    )}
                  </div>
                  <span className="mt-1 text-xs text-slate-400">{option.detail}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSequence([])}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3.5 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Order</span>
            </button>
            <button
              type="button"
              disabled={sequence.length < 4}
              onClick={() => onSubmitSequence(sequence)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              <span>Stabilize Timeline</span>
            </button>
          </div>
        </div>
      )}

      {/* Immediate Puzzle Submission Feedback */}
      {feedback && (
        <div
          role="status"
          className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
            feedback.type === 'error'
              ? 'border-rose-500/40 bg-rose-500/12 text-rose-200'
              : feedback.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200'
                : 'border-cyan-500/35 bg-cyan-500/10 text-cyan-100'
          }`}
        >
          {feedback.message}
        </div>
      )}
    </section>
  );
};
