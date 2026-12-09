import { useId } from "react";
export function DropIcon({ className = "h-8 w-8" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--cyan)" />
          <stop offset="0.55" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--violet)" />
        </linearGradient>
      </defs>
      <path d="M16 2.5C16 2.5 5.5 14 5.5 20.5a10.5 10.5 0 0 0 21 0C26.5 14 16 2.5 16 2.5Z" fill={`url(#${id})`} />
      <path d="M11 20.5a5 5 0 0 0 5 5" stroke="white" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <DropIcon className="h-9 w-9 shrink-0 drop-glow" />
      {!compact && (
        <div className="min-w-0">
          <div className="font-display text-lg font-bold leading-tight text-brand">AquaMind</div>
          <div className="text-[11px] text-muted-foreground">Drink Smart. Live Better.</div>
        </div>
      )}
    </div>
  );
}
