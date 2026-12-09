import { useState } from "react";
import { Droplet, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useHydration } from "@/lib/hydration-store";
import type { Drink } from "@/lib/hydration";

export function DrinkList({ drinks, showDate = false, empty = "No drinks logged yet today." }: { drinks: Drink[]; showDate?: boolean; empty?: string }) {
  const { deleteDrink } = useHydration();
  const [pending, setPending] = useState<Drink | null>(null);
  if (drinks.length === 0)
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
        <Droplet className="h-8 w-8 text-primary/60" /> {empty}
      </div>
    );
  return (
    <>
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {drinks.map((d) => (
            <motion.li key={d.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-secondary/40 px-3 py-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-primary-foreground"><Droplet className="h-4 w-4" /></span>
              <div className="min-w-0">
                <div className="font-semibold">{d.amount} ml</div>
                <div className="truncate text-xs text-muted-foreground">
                  {new Date(d.timestamp).toLocaleString(undefined, showDate ? { dateStyle: "medium", timeStyle: "short" } : { timeStyle: "short" })}
                  {d.note ? ` · ${d.note}` : ""}
                </div>
              </div>
              <button onClick={() => setPending(d)} aria-label={`Delete ${d.amount} ml drink`}
                className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent className="glass">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this drink?</AlertDialogTitle>
            <AlertDialogDescription>{pending?.amount} ml will be removed from your totals. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (pending) { deleteDrink(pending.id); toast.success("Drink deleted"); } setPending(null); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
