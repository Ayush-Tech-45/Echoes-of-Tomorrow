import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { AiStatusInfo } from '../types/game';

interface AiStatusIndicatorProps {
  aiStatus: AiStatusInfo;
  isChecking: boolean;
  onRecheck: () => void;
  compact?: boolean;
}

export const AiStatusIndicator: React.FC<AiStatusIndicatorProps> = ({
  aiStatus,
  isChecking,
  onRecheck,
  compact = false,
}) => {
  const effectiveStatus = isChecking ? 'checking' : aiStatus.status;

  const dotClass =
    effectiveStatus === 'connected'
      ? 'bg-emerald-400'
      : effectiveStatus === 'checking'
        ? 'bg-cyan-300 animate-pulse'
        : effectiveStatus === 'error'
          ? 'bg-rose-400'
          : 'bg-amber-400';

  const textClass =
    effectiveStatus === 'connected'
      ? 'text-emerald-200'
      : effectiveStatus === 'checking'
        ? 'text-cyan-200'
        : effectiveStatus === 'error'
          ? 'text-rose-200'
          : 'text-amber-200';

  const borderClass =
    effectiveStatus === 'connected'
      ? 'border-emerald-500/35 hover:border-emerald-400/60'
      : effectiveStatus === 'error'
        ? 'border-rose-500/35 hover:border-rose-400/60'
        : effectiveStatus === 'checking'
          ? 'border-cyan-500/35'
          : 'border-amber-500/35 hover:border-amber-400/60';

  const label = (() => {
    if (effectiveStatus === 'checking') return 'AI Checking';
    if (effectiveStatus === 'connected') {
      if (compact) return 'AI Live';
      return aiStatus.activeModel ? `AI · ${aiStatus.activeModel}` : 'AI Live';
    }
    if (effectiveStatus === 'unconfigured') {
      return compact ? 'AI Offline' : 'AI · Key Missing';
    }
    if (effectiveStatus === 'error') {
      return compact ? 'AI Error' : 'AI · Auth Error';
    }
    return compact ? 'AI Fallback' : 'AI · Fallback';
  })();

  const tooltip = (() => {
    if (effectiveStatus === 'connected') {
      const model = aiStatus.activeModel ?? 'Cerebras';
      const latency = aiStatus.latencyMs ? ` (${aiStatus.latencyMs}ms)` : '';
      return `Cerebras AI connected via ${model}${latency}. Click to re-verify.`;
    }
    return `${aiStatus.reason ?? 'Using local fallback gameplay mode.'} Click to re-verify.`;
  })();

  return (
    <button
      type="button"
      onClick={onRecheck}
      disabled={isChecking}
      title={tooltip}
      aria-label={tooltip}
      className={`inline-flex h-9 items-center gap-2 rounded-lg border bg-slate-950/75 px-3 text-xs font-medium backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-75 whitespace-nowrap shrink-0 ${borderClass} ${textClass}`}
    >
      <span className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
      <span>{label}</span>
      {!compact && effectiveStatus === 'connected' && aiStatus.latencyMs !== null && (
        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
          {aiStatus.latencyMs}ms
        </span>
      )}
      <RefreshCw
        className={`h-3 w-3 text-slate-400 shrink-0 ${isChecking ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
    </button>
  );
};
