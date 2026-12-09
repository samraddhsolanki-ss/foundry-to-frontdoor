import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard, Page, brandBtn } from "@/components/aqua/ui";
import { WaterGlass } from "@/components/aqua/WaterGlass";
import { useHydration } from "@/lib/hydration-store";
import { validateAmount } from "@/lib/hydration";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/add")({
  head: () => ({
    meta: [
      { title: "Add Drink · AquaMind" },
      { name: "description", content: "Log a drink with a preset or custom amount." },
      { property: "og:title", content: "Add Drink · AquaMind" },
      { property: "og:description", content: "Log a drink with a preset or custom amount." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AddDrink,
});

function AddDrink() {
  const { addDrink, todayTotal, goal } = useHydration();
  const [amount, setAmount] = useState("250");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState<number | null>(null);
  const num = Number(amount) || 0;

  const save = () => {
    const v = validateAmount(amount);
    if (!v.ok) { setErr(v.error); return; }
    setErr("");
    addDrink(v.value, note.trim() || undefined);
    setSaved(v.value); setNote("");
    toast.success(`${v.value} ml saved`, { description: `Today: ${(todayTotal + v.value).toLocaleString()} / ${goal.toLocaleString()} ml` });
  };

  return (
    <Page title="Add Drink" subtitle="Log what you just drank">
      <div className="grid gap-6 md:grid-cols-2">
        <GlassCard className="flex flex-col items-center justify-center gap-3 py-10">
          <WaterGlass amount={num} />
          <div className="font-display text-3xl font-bold text-brand">{num > 0 ? num : 0} ml</div>
          {saved !== null && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/10 px-4 py-1.5 text-sm">
              <CheckCircle2 className="h-4 w-4 text-cyan" /> Last saved: {saved} ml
            </motion.div>
          )}
        </GlassCard>
        <GlassCard>
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <div>
              <Label>Choose an amount</Label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[100, 250, 500].map((a) => (
                  <button type="button" key={a} onClick={() => { setAmount(String(a)); setErr(""); }}
                    className={cn("rounded-xl border py-3 font-semibold transition", amount === String(a) ? "bg-brand text-primary-foreground shadow-glow" : "bg-secondary/50 hover:border-primary")}>
                    {a} ml
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="amt">Custom amount (ml)</Label>
              <Input id="amt" type="number" className="mt-2" value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={!!err} />
              {err && <p className="mt-1.5 text-xs text-destructive">{err}</p>}
            </div>
            <div>
              <Label htmlFor="note">Notes (optional)</Label>
              <Textarea id="note" className="mt-2" maxLength={120} placeholder="e.g. after workout" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <Button type="submit" className={cn(brandBtn, "h-11 w-full")}>Save Drink</Button>
          </form>
        </GlassCard>
      </div>
    </Page>
  );
}
