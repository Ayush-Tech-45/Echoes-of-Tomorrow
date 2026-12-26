import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Repeat, Compass, Zap, ShieldAlert } from 'lucide-react';

interface InstructionsModalProps {
  open: boolean;
  onClose: () => void;
}

export const InstructionsModal: React.FC<InstructionsModalProps> = ({ open, onClose }) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070f]/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="instructions-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-2xl rounded-2xl p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
              <div>
                <p className="text-xs font-medium tracking-wider text-cyan-300">Field Briefing</p>
                <h2 id="instructions-title" className="mt-1 text-2xl font-bold text-white">
                  How to Survive the Rift
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close instructions"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/70 text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
                <div className="flex items-center gap-2.5 text-cyan-300">
                  <Repeat className="h-4 w-4 shrink-0" />
                  <h3 className="text-sm font-semibold text-white">Shift Between Eras</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Use Reality Shift (or press Space) to jump between Past (2089) and Future (2247).
                  Each timeline holds half of every puzzle, and actions taken in 2089 physically alter 2247.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
                <div className="flex items-center gap-2.5 text-violet-300">
                  <Compass className="h-4 w-4 shrink-0" />
                  <h3 className="text-sm font-semibold text-white">Inspect & Deduce</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Click interactive markers across the abandoned city to uncover clues and trigger
                  causal hardware switches. Combine both eras to solve all three sector puzzles.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
                <div className="flex items-center gap-2.5 text-amber-300">
                  <Zap className="h-4 w-4 shrink-0" />
                  <h3 className="text-sm font-semibold text-white">Manage Energy & Time</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Reality Shifts cost 10 Energy and AI Hints cost 8 Energy. Discovering clues restores
                  charge, or trade 15 seconds on the clock to recharge your suit capacitor.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
                <div className="flex items-center gap-2.5 text-rose-300">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <h3 className="text-sm font-semibold text-white">Defeat The Paradox</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Each solved sector awards a Key Fragment. In the final cathedral encounter, shift to
                  the vulnerable era and deploy the matching fragment to shatter The Paradox.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-5">
              <p className="text-xs text-slate-400">
                Shortcut: Press Space to shift timelines · Wrong puzzle inputs reduce Health
              </p>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap shrink-0"
              >
                Got It
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
