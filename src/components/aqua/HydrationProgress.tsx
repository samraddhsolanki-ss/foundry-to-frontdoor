import { motion } from "framer-motion";

export function HydrationProgress({ value, goal, size = 240 }: { value: number; goal: number; size?: number }) {
  const pct = goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0;
  const r = 44, c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size, maxWidth: "100%" }} role="img" aria-label={`${value} of ${goal} ml, ${pct}%`}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90 overflow-visible drop-glow">
        <defs>
          <linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--cyan)" /><stop offset="1" stopColor="var(--violet)" />
          </linearGradient>
          <clipPath id="inner"><circle cx="50" cy="50" r="37" /></clipPath>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="7" />
        <motion.circle cx="50" cy="50" r={r} fill="none" stroke="url(#ringg)" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (pct / 100) * c }}
          transition={{ duration: 1.1, ease: "easeOut" }} />
        <g clipPath="url(#inner)" className="rotate-90 origin-center">
          <motion.rect x="0" width="100" height="100" fill="var(--primary)" fillOpacity=".18"
            initial={{ y: 87 }} animate={{ y: 87 - (pct / 100) * 74 }} transition={{ duration: 1.1, ease: "easeOut" }} />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <motion.span key={pct} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          className="font-display text-4xl font-bold sm:text-5xl text-brand">{pct}%</motion.span>
        <span className="mt-1 text-sm font-medium">{value.toLocaleString()} / {goal.toLocaleString()} ml</span>
        <span className="text-xs text-muted-foreground">{value >= goal ? "Goal reached 🎉" : `${(goal - value).toLocaleString()} ml to go`}</span>
      </div>
    </div>
  );
}
