import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, Droplets, Flame, Pencil, Plus, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassCard, Page, StatCard, brandBtn } from "@/components/aqua/ui";
import { HydrationProgress } from "@/components/aqua/HydrationProgress";
import { DrinkList } from "@/components/aqua/DrinkList";
import { Motivation } from "@/components/aqua/Motivation";
import { RhythmCoach } from "@/components/aqua/RhythmCoach";
import { AquaGarden } from "@/components/aqua/AquaGarden";
import { useHydration } from "@/lib/hydration-store";
import { bestDay, currentStreak, validateAmount } from "@/lib/hydration";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · AquaMind" },
      { name: "description", content: "Today's hydration progress, personal rhythm coach, quick add and drink log." },
      { property: "og:title", content: "Dashboard · AquaMind" },
      { property: "og:description", content: "Today's hydration progress, personal rhythm coach, quick add and drink log." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const h = useHydration();
  const [custom, setCustom] = useState("");
  const [editing, setEditing] = useState(false);
  const [goalDraft, setGoalDraft] = useState("");
  const [err, setErr] = useState("");

  const add = (amt: number) => { h.addDrink(amt); toast.success(`+${amt} ml logged 💧`); };
  const addCustom = () => {
    const v = validateAmount(custom);
    if (!v.ok) { setErr(v.error); return; }
    setErr(""); setCustom(""); add(v.value);
  };
  const saveGoal = () => {
    const v = validateAmount(goalDraft);
    if (!v.ok || v.value < 250) { toast.error("Goal must be at least 250 ml."); return; }
    h.setGoal(v.value); setEditing(false); toast.success("Daily goal updated");
  };
  const best = bestDay(h.drinks);

  return (
    <Page title="Today" subtitle="Your hydration at a glance">
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <GlassCard className="flex flex-col items-center gap-4 py-8">
          {h.ready ? <HydrationProgress value={h.todayTotal} goal={h.goal} /> : <Skeleton className="h-60 w-60 rounded-full" />}
          <div className="text-sm text-muted-foreground">{h.today.length} drink{h.today.length === 1 ? "" : "s"} today</div>
        </GlassCard>

        <div className="space-y-6">
          <GlassCard>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Target className="h-5 w-5 shrink-0 text-cyan" />
                <div className="min-w-0"><div className="text-xs text-muted-foreground">Daily goal</div>
                  <div className="font-display text-2xl font-bold">{h.goal.toLocaleString()} ml</div></div>
              </div>
              {!editing && <Button variant="outline" size="sm" onClick={() => { setGoalDraft(String(h.goal)); setEditing(true); }}><Pencil className="h-3.5 w-3.5" /> Edit</Button>}
            </div>
            {editing && (
              <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); saveGoal(); }}>
                <Input type="number" aria-label="New daily goal in ml" value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} />
                <Button type="submit" className={brandBtn}>Save</Button>
                <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
              </form>
            )}
            <p className="mt-3 text-xs text-muted-foreground">You choose your goal — AquaMind doesn't prescribe medical intake.</p>
          </GlassCard>

          <GlassCard>
            <h2 className="font-display font-semibold">Quick add</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[100, 250, 500].map((a) => (
                <button key={a} onClick={() => add(a)}
                  className="rounded-xl border bg-secondary/50 py-3 font-semibold transition hover:-translate-y-0.5 hover:border-primary hover:shadow-glow">
                  <Droplets className="mx-auto mb-1 h-4 w-4 text-cyan" />{a} ml
                </button>
              ))}
            </div>
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); addCustom(); }}>
              <Input type="number" placeholder="Custom ml" aria-label="Custom amount in ml" value={custom} onChange={(e) => setCustom(e.target.value)} />
              <Button type="submit" className={brandBtn}><Plus className="h-4 w-4" /> Add Drink</Button>
            </form>
            {err && <p className="mt-2 text-xs text-destructive">{err}</p>}
          </GlassCard>
        </div>
      </div>

      <AquaGarden />

      <RhythmCoach />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={<Flame className="h-5 w-5" />} label="Current streak" value={`${currentStreak(h.drinks, h.goal)} days`} hint="Days meeting your goal" />
        <StatCard icon={<Award className="h-5 w-5" />} label="Best daily record" value={best ? `${best.total.toLocaleString()} ml` : "—"} hint={best ? new Date(best.day).toLocaleDateString() : "No records yet"} />
        <StatCard icon={<Droplets className="h-5 w-5" />} label="Total drinks logged" value={h.drinks.length} hint="All time" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <GlassCard>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display font-semibold">Today's drink log</h2>
            <Link to="/history" className="text-xs text-primary hover:underline">View history</Link>
          </div>
          <DrinkList drinks={h.today} />
        </GlassCard>
        <GlassCard><Motivation /></GlassCard>
      </div>
    </Page>
  );
}
