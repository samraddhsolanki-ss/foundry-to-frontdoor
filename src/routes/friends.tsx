import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Crown, Trophy, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard, Page, brandBtn } from "@/components/aqua/ui";
import { useAuth } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { errMsg } from "@/lib/errors";

export const Route = createFileRoute("/friends")({
  head: () => ({ meta: [{ title: "Friend Challenge · AquaMind" }, { name: "description", content: "Challenge friends and compare weekly hydration." }] }),
  component: Friends,
});

type Row = { user_id: string; name: string; is_me: boolean; week_total: number; goal_days: number };

function weekStart() {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

function Friends() {
  const { user } = useAuth();
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const db = getSupabase();
    const [p, lb] = await Promise.all([
      db.from("profiles").select("friend_code").eq("id", user.id).maybeSingle(),
      db.rpc("friend_leaderboard", { _week_start: weekStart().toISOString() }),
    ]);
    setCode(p.data?.friend_code ?? "");
    if (lb.error) toast.error("Couldn't load leaderboard", { description: lb.error.message });
    setRows((lb.data ?? []).map((r) => ({ ...r, week_total: Number(r.week_total), goal_days: Number(r.goal_days) })));
  }, [user]);
  useEffect(() => { void load(); }, [load]);

  const add = async () => {
    if (!input.trim()) return;
    setBusy(true);
    try {
      const { data, error } = await getSupabase().rpc("add_friend", { _code: input });
      if (error) throw new Error(error.message);
      toast.success(`${data || "Friend"} joined your challenge 🏆`); setInput(""); await load();
    } catch (e) { toast.error("Couldn't add friend", { description: errMsg(e) }); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    if (!user) return;
    const db = getSupabase();
    const { error } = await db.from("friendships").delete().or(`and(user_id.eq.${user.id},friend_id.eq.${id}),and(user_id.eq.${id},friend_id.eq.${user.id})`);
    if (error) toast.error(error.message); else { toast.success("Friend removed"); await load(); }
  };

  const max = Math.max(1, ...(rows ?? []).map((r) => r.week_total));
  return (
    <Page title="Friend Challenge" subtitle="Compete with friends on this week's hydration">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          <GlassCard>
            <h2 className="font-display font-semibold">Your friend code</h2>
            <p className="mt-1 text-xs text-muted-foreground">Share it so friends can join your challenge.</p>
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <div className="truncate rounded-xl border bg-secondary/40 px-4 py-3 font-display text-2xl font-bold tracking-[0.3em]">{code || "…"}</div>
              <Button variant="outline" aria-label="Copy friend code" disabled={!code} onClick={() => { void navigator.clipboard.writeText(code); toast.success("Code copied"); }}><Copy className="h-4 w-4" /></Button>
            </div>
          </GlassCard>
          <GlassCard>
            <h2 className="font-display font-semibold">Add a friend</h2>
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void add(); }}>
              <Input aria-label="Friend code" placeholder="e.g. 3FA9C21B" value={input} maxLength={8} onChange={(e) => setInput(e.target.value.toUpperCase())} />
              <Button type="submit" disabled={busy} className={brandBtn}><UserPlus className="h-4 w-4" /> Add</Button>
            </form>
            <p className="mt-3 text-xs text-muted-foreground">Friends see only your name, weekly total and goal days — never your individual drinks.</p>
          </GlassCard>
        </div>
        <GlassCard>
          <div className="flex items-center gap-2"><Trophy className="h-5 w-5 text-cyan" /><h2 className="font-display font-semibold">This week's leaderboard</h2></div>
          <p className="mt-1 text-xs text-muted-foreground">Since Monday · resets every week</p>
          {rows === null ? <p role="status" className="mt-6 text-sm text-muted-foreground">Loading…</p> : (
            <ol className="mt-5 space-y-3">
              {rows.map((r, i) => (
                <li key={r.user_id} className={`rounded-xl border p-3 ${r.is_me ? "border-primary bg-primary/10" : "bg-secondary/30"}`}>
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-primary-foreground">{i === 0 && r.week_total > 0 ? <Crown className="h-4 w-4" /> : i + 1}</span>
                    <div className="min-w-0">
                      <div className="truncate font-medium">{r.name}{r.is_me && " (you)"}</div>
                      <div className="text-xs text-muted-foreground">{r.week_total.toLocaleString()} ml · goal met {r.goal_days}/7 days</div>
                    </div>
                    {!r.is_me && <Button variant="ghost" size="sm" aria-label={`Remove ${r.name}`} onClick={() => void remove(r.user_id)}><UserMinus className="h-4 w-4" /></Button>}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(r.week_total / max) * 100}%` }} /></div>
                </li>
              ))}
              {rows.length <= 1 && <p className="text-sm text-muted-foreground">Add a friend with their code to start the challenge 🌊</p>}
            </ol>
          )}
        </GlassCard>
      </div>
    </Page>
  );
}
