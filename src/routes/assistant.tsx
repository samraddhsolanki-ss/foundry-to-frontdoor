import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Send, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard, Page, brandBtn } from "@/components/aqua/ui";
import { Avatar } from "@/components/aqua/AppShell";
import { useHydration } from "@/lib/hydration-store";
import { getAssistantResult } from "@/lib/assistant";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant · AquaMind" },
      { name: "description", content: "Ask about your hydration habits and get routine tips." },
      { property: "og:title", content: "AI Assistant · AquaMind" },
      { property: "og:description", content: "Ask about your hydration habits and get routine tips." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Assistant,
});

const suggestions = ["Summarize my water intake.", "Show my weekly report.", "How consistent am I with my goal?", "Give me hydration habit tips.", "Help me build a better hydration routine."];
type Msg = { role: "user" | "bot"; text: string };

function Assistant() {
  const { drinks, goal, todayTotal } = useHydration();
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "bot", text: "Hi! I'm Aqua, your hydration buddy. Ask me about your progress or habits. 💧" }]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [mode, setMode] = useState<"ai" | "demo" | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, typing]);

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || typing) return;
    setInput(""); setMsgs((m) => [...m, { role: "user", text: t }]); setTyping(true);
    const r = await getAssistantResult(t, { drinks, goal, todayTotal });
    setMode(r.mode); setTyping(false); setMsgs((m) => [...m, { role: "bot", text: r.text }]);
  };

  return (
    <Page title="AI Assistant" subtitle="Insights on your habits — not medical advice"
      action={<Badge variant="outline" className="border-violet/50 bg-violet/10">{mode === "ai" ? "AI assistant" : "Demo responses · no AI model connected"}</Badge>}>
      <GlassCard className="flex h-[calc(100vh-16rem)] min-h-[420px] flex-col p-0">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <AnimatePresence initial={false}>
            {msgs.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("flex items-end gap-2", m.role === "user" && "flex-row-reverse")}>
                {m.role === "bot" ? <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-primary-foreground shadow-glow"><Bot className="h-4 w-4" /></span> : <Avatar size="h-9 w-9" />}
                <div className={cn("max-w-[80%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm", m.role === "user" ? "rounded-br-sm bg-brand text-primary-foreground" : "rounded-bl-sm border bg-secondary/60")}>{m.text}</div>
              </motion.div>
            ))}
          </AnimatePresence>
          {typing && (
            <div className="flex items-end gap-2" aria-label="Assistant is typing">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-primary-foreground"><Bot className="h-4 w-4" /></span>
              <div className="flex gap-1 rounded-2xl border bg-secondary/60 px-4 py-3">
                {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-primary" style={{ animationDelay: `${i * 0.15}s` }} />)}
              </div>
            </div>
          )}
          <div ref={end} />
        </div>
        <div className="border-t p-4">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {suggestions.map((s) => (
              <button key={s} onClick={() => send(s)} disabled={typing} className="flex shrink-0 items-center gap-1.5 rounded-full border bg-secondary/50 px-3 py-1.5 text-xs transition hover:border-primary disabled:opacity-50">
                <Sparkles className="h-3 w-3 text-cyan" />{s}
              </button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
            <Input placeholder="Ask about your hydration…" aria-label="Message" value={input} onChange={(e) => setInput(e.target.value)} />
            <Button type="submit" aria-label="Send" disabled={!input.trim() || typing} className={brandBtn}><Send className="h-4 w-4" /></Button>
          </form>
        </div>
      </GlassCard>
    </Page>
  );
}
