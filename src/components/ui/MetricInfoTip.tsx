import { Info } from 'lucide-react';

interface MetricInfoTipProps {
  text: string;
  align?: 'center' | 'right';
}

export function MetricInfoTip({ text, align = 'center' }: MetricInfoTipProps) {
  const posClass = align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2';

  return (
    <span className="group relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-label={text}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus:outline-none"
      >
        <Info className="h-3 w-3" />
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none invisible absolute bottom-full ${posClass} z-40 mb-1.5 w-56 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-normal leading-snug text-[var(--text-primary)] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100`}
      >
        {text}
      </span>
    </span>
  );
}
