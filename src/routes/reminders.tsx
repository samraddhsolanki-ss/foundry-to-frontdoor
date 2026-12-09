import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BellRing, Info, Moon, Plus, Sun, Sunrise, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { GlassCard, Page, brandBtn } from "@/components/aqua/ui";
import { useHydration } from "@/lib/hydration-store";
import type { ReminderSettings } from "@/lib/hydration";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reminders")({
  head: () => ({
    meta: [
      { title: "Reminders · AquaMind" },
      { name: "description", content: "Set when AquaMind reminds you to drink water." },
      { property: "og:title", content: "Reminders · AquaMind" },
      { property: "og:description", content: "Set when AquaMind reminds you to drink water." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Reminders,
});

const shortcuts = [
  { label: "Morning", time: "08:00", icon: Sunrise },
  { label: "Afternoon", time: "14:00", icon: Sun },
  { label: "Evening", time: "19:00", icon: Moon },
];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Reminders() {
  const { reminders, setReminders } = useHydration();
  const [draft, setDraft] = useState<ReminderSettings>(reminders);
  const [newTime, setNewTime] = useState("10:00");
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("default");
  useEffect(() => { setDraft(reminders); }, [reminders]);
  useEffect(() => { setPerm("Notification" in window ? Notification.permission : "unsupported"); }, []);

  const addTime = (t: string) => setDraft((d) => (d.times.includes(t) ? d : { ...d, times: [...d.times, t].sort() }));
  const save = async () => {
    if (draft.enabled && draft.times.length === 0) { toast.error("Add at least one reminder time."); return; }
    if (!draft.message.trim()) { toast.error("Reminder message can't be empty."); return; }
    if (draft.frequency === "custom" && draft.days.length === 0) { toast.error("Pick at least one day."); return; }
    let p = perm;
    if (draft.enabled && p === "default") { p = await Notification.requestPermission(); setPerm(p); }
    setReminders(draft);
    toast.success("Reminder settings saved");
  };
  const test = async () => {
    if (perm === "unsupported") { toast.error("This browser doesn't support notifications."); return; }
    let p = perm;
    if (p === "default") { p = await Notification.requestPermission(); setPerm(p); }
    if (p !== "granted") { toast.error("Notifications are blocked, so no notification was sent."); return; }
    new Notification("AquaMind", { body: draft.message });
  };

  return (
    <Page title="Reminders" subtitle="Gentle nudges at times that suit you">
      {perm === "denied" && (
        <div className="flex gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          <Info className="h-5 w-5 shrink-0 text-destructive" />
          Browser notifications are blocked for this site. Reminders can't pop up until you allow notifications in your browser's site settings.
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <GlassCard className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div><Label htmlFor="en" className="text-base">Enable reminders</Label><p className="text-xs text-muted-foreground">Works while AquaMind is open in your browser.</p></div>
            <Switch id="en" checked={draft.enabled} onCheckedChange={(v) => setDraft({ ...draft, enabled: v })} />
          </div>
          <div>
            <Label>Quick times</Label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {shortcuts.map((s) => (
                <button key={s.label} type="button" onClick={() => addTime(s.time)} className="rounded-xl border bg-secondary/50 p-3 text-sm transition hover:border-primary">
                  <s.icon className="mx-auto mb-1 h-4 w-4 text-cyan" />{s.label}<div className="text-[11px] text-muted-foreground">{s.time}</div>
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label htmlFor="t">Reminder times</Label>
            <div className="mt-2 flex gap-2">
              <Input id="t" type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} className="w-36" />
              <Button type="button" variant="outline" onClick={() => newTime && addTime(newTime)}><Plus className="h-4 w-4" /> Add</Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {draft.times.length === 0 && <span className="text-xs text-muted-foreground">No times added.</span>}
              {draft.times.map((t) => (
                <span key={t} className="flex items-center gap-1 rounded-full border bg-accent px-3 py-1 text-sm">
                  {t}<button aria-label={`Remove ${t}`} onClick={() => setDraft({ ...draft, times: draft.times.filter((x) => x !== t) })}><X className="h-3.5 w-3.5" /></button>
                </span>
              ))}
            </div>
          </div>
          <div>
            <Label>Frequency</Label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["daily", "custom"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setDraft({ ...draft, frequency: f })}
                  className={cn("rounded-xl border py-2 text-sm capitalize", draft.frequency === f ? "bg-brand text-primary-foreground" : "bg-secondary/50")}>{f === "daily" ? "Every day" : "Custom days"}</button>
              ))}
            </div>
            {draft.frequency === "custom" && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {DAYS.map((d, i) => {
                  const on = draft.days.includes(i);
                  return <button key={d} type="button" aria-pressed={on} onClick={() => setDraft({ ...draft, days: on ? draft.days.filter((x) => x !== i) : [...draft.days, i] })}
                    className={cn("h-10 w-11 rounded-lg border text-xs", on ? "bg-primary text-primary-foreground" : "bg-secondary/40")}>{d}</button>;
                })}
              </div>
            )}
          </div>
          <div>
            <Label htmlFor="msg">Reminder message</Label>
            <Input id="msg" className="mt-2" maxLength={80} value={draft.message} onChange={(e) => setDraft({ ...draft, message: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={save} className={brandBtn}>Save Settings</Button>
            <Button variant="outline" onClick={test}><BellRing className="h-4 w-4" /> Send test</Button>
          </div>
        </GlassCard>
        <GlassCard className="h-fit">
          <h2 className="font-display font-semibold">Saved configuration</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row k="Status" v={reminders.enabled ? "On" : "Off"} />
            <Row k="Times" v={reminders.times.join(", ") || "—"} />
            <Row k="Frequency" v={reminders.frequency === "daily" ? "Every day" : reminders.days.slice().sort().map((i) => DAYS[i]).join(", ")} />
            <Row k="Message" v={reminders.message} />
            <Row k="Browser permission" v={perm === "unsupported" ? "Not supported" : perm} />
          </dl>
        </GlassCard>
      </div>
    </Page>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2"><dt className="text-muted-foreground">{k}</dt><dd className="break-words font-medium">{v}</dd></div>;
}
