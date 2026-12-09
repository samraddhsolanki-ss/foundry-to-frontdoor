import { motion } from "framer-motion";
import { Fish, Sparkles } from "lucide-react";
import { GlassCard } from "./ui";
import { useHydration } from "@/lib/hydration-store";
import { currentStreak } from "@/lib/hydration";
import { gardenStage } from "@/lib/garden";

const plantX = [10, 24, 38, 56, 72, 86];

export function AquaGarden() {
  const h = useHydration();
  const streak = currentStreak(h.drinks, h.goal);
  const g = gardenStage(h.todayTotal, h.goal, streak);
  const left = Math.max(0, h.goal - h.todayTotal);

  return (
    <GlassCard>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h2 className="font-display font-semibold">Aqua Garden</h2>
          <p className="truncate text-xs text-muted-foreground">Grows with every drink you log today</p>
        </div>
        <span className="shrink-0 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-primary-foreground">{g.name}</span>
      </div>

      <div className="relative mt-4 h-56 overflow-hidden rounded-2xl border bg-linear-to-b from-cyan/25 via-primary/20 to-primary/40" role="img"
        aria-label={`Aqua Garden: ${g.name}, ${g.plants} plants, ${g.fish} fish`}>
        {[15, 40, 65, 85].map((x, i) => (
          <motion.span key={x} className="absolute bottom-4 h-2 w-2 rounded-full border border-foreground/30" style={{ left: `${x}%` }}
            animate={{ y: [-0, -200], opacity: [0.8, 0] }} transition={{ duration: 5 + i, repeat: Infinity, delay: i * 1.3 }} />
        ))}
        {Array.from({ length: g.fish }).map((_, i) => (
          <motion.div key={i} className="absolute text-cyan" style={{ top: `${18 + i * 16}%` }}
            initial={{ x: "-10%" }} animate={{ x: ["-10%", "110%"] }} transition={{ duration: 9 + i * 2, repeat: Infinity, ease: "linear", delay: i }}>
            <Fish className="h-6 w-6" />
          </motion.div>
        ))}
        {plantX.slice(0, g.plants).map((x, i) => (
          <motion.div key={x} className="absolute bottom-6 w-3 origin-bottom rounded-t-full bg-linear-to-t from-primary to-cyan"
            style={{ left: `${x}%`, height: `${30 + ((i * 37) % 50) + g.level * 8}px` }}
            initial={{ scaleY: 0 }} animate={{ scaleY: 1, rotate: [-4, 4, -4] }}
            transition={{ scaleY: { duration: 0.8 }, rotate: { duration: 4 + i, repeat: Infinity } }} />
        ))}
        <div className="absolute inset-x-0 bottom-0 h-7 rounded-t-[50%] bg-secondary" />
        <div className="absolute bottom-1.5 left-3 flex gap-1" aria-hidden>
          {Array.from({ length: g.pearls }).map((_, i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-foreground/80 shadow-glow" />)}
        </div>
        {g.level === 0 && (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-muted-foreground">Log your first drink to plant a seed 🌱</p>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan" />
        <span>{left > 0 ? `${left.toLocaleString()} ml more until your garden becomes a thriving lagoon.` : "Your lagoon is thriving today!"} Pearls show your {streak}-day streak.</span>
      </div>
    </GlassCard>
  );
}
