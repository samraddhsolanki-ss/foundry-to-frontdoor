import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, CalendarDays, Droplets, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GlassCard, Page, StatCard } from "@/components/aqua/ui";
import { DrinkList } from "@/components/aqua/DrinkList";
import { useHydration } from "@/lib/hydration-store";
import { dayKey, demoSeries, lastNDays } from "@/lib/hydration";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "History & Analytics · AquaMind" },
      { name: "description", content: "Weekly and monthly water intake charts and history." },
      { property: "og:title", content: "History & Analytics · AquaMind" },
      { property: "og:description", content: "Weekly and monthly water intake charts and history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: History,
});

const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" } };

function History() {
  const { drinks, goal } = useHydration();
  const [range, setRange] = useState<"week" | "month">("week");
  const [date, setDate] = useState("");
  const n = range === "week" ? 7 : 30;
  const isDemo = drinks.length === 0;
  const series = useMemo(() => (isDemo ? demoSeries(n, goal) : lastNDays(drinks, n)), [drinks, n, goal, isDemo]);
  const total = series.reduce((a, d) => a + d.total, 0);
  const avg = Math.round(total / n);
  const met = series.filter((d) => d.total >= goal).length;
  const best = series.reduce((b, d) => (d.total > b.total ? d : b), series[0] ?? { label: "—", total: 0, key: "" });

  const filtered = useMemo(() => {
    const list = [...drinks].sort((a, b) => b.timestamp - a.timestamp);
    if (date) return list.filter((d) => dayKey(d.timestamp) === date);
    const from = Date.now() - n * 86400000;
    return list.filter((d) => d.timestamp >= from);
  }, [drinks, date, n]);

  return (
    <Page title="History & Analytics" subtitle="Understand your hydration patterns"
      action={<Tabs value={range} onValueChange={(v) => setRange(v as "week" | "month")}><TabsList><TabsTrigger value="week">Weekly</TabsTrigger><TabsTrigger value="month">Monthly</TabsTrigger></TabsList></Tabs>}>
      {isDemo && <Badge variant="outline" className="border-violet/50 bg-violet/10">Demo data — log a drink to see your real analytics</Badge>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Droplets className="h-5 w-5" />} label={`Total (${range === "week" ? "7" : "30"} days)`} value={`${(total / 1000).toFixed(1)} L`} />
        <StatCard icon={<CalendarDays className="h-5 w-5" />} label="Daily average" value={`${avg.toLocaleString()} ml`} />
        <StatCard icon={<Target className="h-5 w-5" />} label="Goal achievement" value={`${Math.round((met / n) * 100)}%`} hint={`${met} of ${n} days`} />
        <StatCard icon={<Award className="h-5 w-5" />} label="Best day" value={best.total ? `${best.total.toLocaleString()} ml` : "—"} {...(best.total ? { hint: best.label } : {})} />
      </div>
      <GlassCard>
        <h2 className="mb-4 font-display font-semibold">{range === "week" ? "Weekly intake" : "Monthly trend"}</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            {range === "week" ? (
              <BarChart data={series}>
                <defs><linearGradient id="barg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--cyan)" /><stop offset="1" stopColor="var(--violet)" /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} width={45} />
                <Tooltip {...tip} cursor={{ fill: "var(--accent)" }} formatter={(v) => [`${v} ml`, "Intake"]} />
                <ReferenceLine y={goal} stroke="var(--cyan)" strokeDasharray="4 4" label={{ value: "Goal", fill: "var(--muted-foreground)", fontSize: 11 }} />
                <Bar dataKey="total" fill="url(#barg)" radius={[8, 8, 0, 0]} />
              </BarChart>
            ) : (
              <AreaChart data={series}>
                <defs><linearGradient id="areag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--primary)" stopOpacity={0.6} /><stop offset="1" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} interval={4} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} width={45} />
                <Tooltip {...tip} formatter={(v) => [`${v} ml`, "Intake"]} />
                <ReferenceLine y={goal} stroke="var(--cyan)" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="total" stroke="var(--cyan)" strokeWidth={2} fill="url(#areag)" />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </GlassCard>
      <GlassCard>
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 className="truncate font-display font-semibold">Drink history</h2>
          <div className="flex items-center gap-2">
            <Input type="date" aria-label="Filter by date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />
            {date && <button className="text-xs text-primary" onClick={() => setDate("")}>Clear</button>}
          </div>
        </div>
        <DrinkList drinks={filtered} showDate empty={date ? "No drinks on this date." : "No drinks recorded in this range yet."} />
      </GlassCard>
    </Page>
  );
}
