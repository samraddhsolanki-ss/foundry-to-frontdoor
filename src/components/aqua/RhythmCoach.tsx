import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, Clock3, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useHydration } from "@/lib/hydration-store";
import { hydrationRhythm } from "@/lib/rhythm";
import { cn } from "@/lib/utils";
import { GlassCard } from "./ui";

const suggestions = {
  start: { title: "Start with a small moment", text: "No drinks logged today yet. Keep a glass within reach and log your next drink when you're ready." },
  gap: { title: "Make room for a little break", text: "It's been a couple of hours since your last logged drink. If it suits you, pair your next drink with a screen break." },
  recent: { title: "Let your habit flow", text: "You've logged a drink recently. Keep water nearby and pair your next drink with a meal or a natural break." },
  complete: { title: "Your daily goal is complete", text: "Nice work reaching the goal you chose. There's no need to chase extra numbers—follow your own needs." },
};

export function RhythmCoach() {
  const { drinks, goal, ready, loadError } = useHydration();
  const [now, setNow] = useState(() => new Date());
  const [selected, setSelected] = useState<number | null>(null);
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(id); }, []);
  const clock = new Date(Math.max(now.getTime(), Date.now()));
  const rhythm = hydrationRhythm(drinks, goal, clock);
  const current = Math.floor(clock.getHours() / 6);
  const period = rhythm.periods[selected ?? current];
  const suggestion = suggestions[rhythm.state];
  const max = Math.max(1, ...rhythm.periods.map((p) => p.total));

  return (
    <GlassCard className="rhythm-coach overflow-hidden">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-primary/10 text-cyan"><Activity className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">Your personal pattern</p>
          <h2 className="mt-1 font-display text-xl font-semibold">Hydration Rhythm Coach</h2>
          <p className="mt-1 text-sm text-muted-foreground">Small moments. A rhythm that's yours.</p>
        </div>
      </div>
      {!ready || loadError ? <p role="status" className="mt-6 text-sm text-muted-foreground">{loadError ? "Your coach will be ready once your drink history loads." : "Reading your drink history…"}</p> : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs"><span className="font-medium">Today's rhythm</span><span className="text-muted-foreground">Your local time</span></div>
            <div role="group" aria-label="Explore today's drinking periods" className="mt-4 grid grid-cols-4 gap-2">
              {rhythm.periods.map((p, i) => (
                <button key={p.name} type="button" aria-pressed={(selected ?? current) === i} aria-label={`${p.name}: ${p.total} ml`} onClick={() => setSelected(i)}
                  className={cn("rounded-xl border p-2 text-left transition focus-visible:outline-2 focus-visible:outline-ring", (selected ?? current) === i ? "border-primary bg-primary/10" : "bg-secondary/30 hover:bg-accent")}>
                  <div className="flex h-20 items-end border-b border-border pb-1">
                    <div className={cn("w-full rounded-t-md transition-all duration-500 motion-reduce:transition-none", p.total ? "bg-brand" : "bg-muted")} style={{ height: `${p.total ? Math.max(12, p.total / max * 100) : 4}%` }} />
                  </div>
                  <div className="mt-2 text-[10px] font-medium sm:text-xs">{p.name}</div>
                  <div className="mt-1 text-[10px] text-muted-foreground">{p.total.toLocaleString()} ml</div>
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-xl border bg-background/40 p-3" aria-live="polite">
              <p className="text-xs font-medium">{period?.name} <span className="font-normal text-muted-foreground">· {period?.caption}</span></p>
              <p className="mt-1 text-xs text-muted-foreground">{period?.logs.length ? `${period.logs.length} drink${period.logs.length === 1 ? "" : "s"} logged · ${period.logs.map((d) => new Date(d.timestamp).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })).join(", ")}` : "No drinks logged in this window."}</p>
            </div>
            <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground"><Sparkles className="h-4 w-4 shrink-0 text-primary" /><p>{rhythm.peak ? <>Your strongest window is <strong className="text-foreground">{rhythm.peak.name.toLowerCase()}</strong>, by volume across {rhythm.historyDays} logged days in the previous 7 days.</> : <>Learning your rhythm: log drinks on at least 3 days to reveal your strongest window. {rhythm.historyDays}/3 days in the previous 7 days.</>}</p></div>
          </div>
          <div className="flex flex-col rounded-2xl border bg-secondary/40 p-5">
            <div className="flex items-center gap-2 text-xs text-cyan"><Clock3 className="h-4 w-4" />{rhythm.minutesSinceLast === null ? "A fresh start today" : rhythm.minutesSinceLast < 1 ? "Last logged just now" : `Last logged ${rhythm.minutesSinceLast >= 60 ? `${Math.floor(rhythm.minutesSinceLast / 60)}h ${rhythm.minutesSinceLast % 60}m` : `${rhythm.minutesSinceLast}m`} ago`}</div>
            <h3 className="mt-4 font-display text-lg font-semibold">{suggestion.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{suggestion.text}</p>
            <Link to="/add" className="mt-5 inline-flex items-center gap-2 self-start rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-primary-foreground">Log a drink <ArrowUpRight className="h-4 w-4" /></Link>
            <p className="mt-4 text-[10px] leading-relaxed text-muted-foreground">Based on logged drinks, not a measure of hydration. Habit guidance only—not medical advice.</p>
          </div>
        </div>
      )}
    </GlassCard>
  );
}