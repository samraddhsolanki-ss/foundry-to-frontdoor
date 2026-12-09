import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { DropIcon } from "./Logo";

const quotes = [
  "Small sips add up to big habits.",
  "Keep a glass within reach — easy wins count.",
  "Pair a drink with something you already do, like a break.",
  "Your goal, your pace. Every glass is progress.",
  "Consistency beats perfection. Keep the streak flowing!",
];

export function Motivation() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setI((x) => (x + 1) % quotes.length), 6000);
    return () => clearInterval(id);
  }, [paused]);
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4">
      <DropIcon className="h-14 w-14 drop-glow" />
      <div className="min-w-0">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Daily motivation</div>
        <p key={i} className="mt-1 animate-in fade-in font-medium" aria-live="polite">{quotes[i]}</p>
      </div>
      <button onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play messages" : "Pause messages"}
        className="rounded-lg border p-2 text-muted-foreground hover:bg-accent">
        {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
      </button>
    </div>
  );
}
