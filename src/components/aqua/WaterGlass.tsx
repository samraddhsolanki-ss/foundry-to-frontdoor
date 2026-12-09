import { motion } from "framer-motion";
export function WaterGlass({ amount, max = 1000 }: { amount: number; max?: number }) {
  const fill = Math.max(0, Math.min(1, amount / max));
  const top = 20 + (1 - fill) * 150;
  return (
    <svg viewBox="0 0 140 190" className="h-56 w-auto" aria-label={`Glass showing ${amount} ml`}>
      <defs>
        <clipPath id="glassclip"><path d="M18 14 L122 14 L108 178 Q106 184 100 184 L40 184 Q34 184 32 178 Z" /></clipPath>
        <linearGradient id="waterg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--cyan)" /><stop offset="1" stopColor="var(--primary)" />
        </linearGradient>
      </defs>
      <g clipPath="url(#glassclip)">
        <motion.g animate={{ y: top }} initial={{ y: 170 }} transition={{ type: "spring", stiffness: 60, damping: 14 }}>
          <g className="animate-wave">
            <path d="M0 6 Q17.5 0 35 6 T70 6 T105 6 T140 6 T175 6 T210 6 T245 6 T280 6 V200 H0 Z" fill="url(#waterg)" opacity=".85" />
          </g>
        </motion.g>
      </g>
      <path d="M18 14 L122 14 L108 178 Q106 184 100 184 L40 184 Q34 184 32 178 Z" fill="none" stroke="var(--ring)" strokeWidth="3" />
      <path d="M30 30 L40 160" stroke="white" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
