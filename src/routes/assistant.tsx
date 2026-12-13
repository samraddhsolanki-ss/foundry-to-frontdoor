import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Mic, Send, Sparkles, Square, Volume2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard, Page, brandBtn } from "@/components/aqua/ui";
import { Avatar } from "@/components/aqua/AppShell";
import { useHydration } from "@/lib/hydration-store";
import { getAssistantResult } from "@/lib/assistant";
import { cn } from "@/lib/utils";
import { assistantLanguages, type AssistantLanguage } from "@/lib/assistant-languages";
import { useAssistantVoice } from "@/hooks/use-assistant-voice";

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
type Msg = { role: "user" | "bot"; text: string; language: AssistantLanguage };

function Assistant() {
  const { drinks, goal, todayTotal } = useHydration();
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "bot", text: "Hi! I'm Aqua, your hydration buddy. Ask me about your progress or habits. 💧", language: "en-IN" }]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [mode, setMode] = useState<"ai" | "demo" | "error" | null>(null);
  const [language, setLanguage] = useState<AssistantLanguage>("en-IN");
  const voice = useAssistantVoice(setInput);
  const sending = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, typing]);

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || sending.current) return;
    sending.current = true;
    voice.cancelListening(); voice.stopSpeaking();
    setInput(""); setMsgs((m) => [...m, { role: "user", text: t, language }]); setTyping(true);
    try {
      const r = await getAssistantResult(t, { drinks, goal, todayTotal }, language);
      setMode(r.mode); setMsgs((m) => [...m, { role: "bot", text: r.text, language: r.mode === "demo" ? "en-IN" : language }]);
    } finally { sending.current = false; setTyping(false); }
  };

  return (
    <Page title="AI Assistant" subtitle="Insights on your habits — not medical advice"
      action={<Badge variant="outline" className="border-violet/50 bg-violet/10">{mode === "ai" ? "AI assistant" : mode === "demo" ? "Demo response · AI unavailable" : mode === "error" ? "Assistant unavailable" : "Text & multilingual voice"}</Badge>}>
      <GlassCard className="flex h-[calc(100dvh-22rem)] min-h-[520px] flex-col p-0 lg:h-[calc(100dvh-16rem)]">
        <div className="border-b p-4">
          <label htmlFor="assistant-language" className="mb-2 block text-sm font-medium">Conversation language</label>
          <select id="assistant-language" value={language} disabled={typing || voice.listening} onChange={(e) => {
            const chosen = assistantLanguages.find((item) => item.code === e.target.value);
            if (chosen) { voice.cancelListening(); voice.stopSpeaking(); setLanguage(chosen.code); }
          }} className="w-full rounded-xl border bg-background px-3 py-2 text-sm sm:w-auto">
            {assistantLanguages.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
          <p className="mt-2 text-xs text-muted-foreground">Choose a language, tap the microphone, then review your message before sending. Use the speaker beside a reply to listen.</p>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <AnimatePresence initial={false}>
            {msgs.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("flex items-end gap-2", m.role === "user" && "flex-row-reverse")}>
                {m.role === "bot" ? <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-primary-foreground shadow-glow"><Bot className="h-4 w-4" /></span> : <Avatar size="h-9 w-9" />}
                <div lang={m.language} className={cn("max-w-[80%] whitespace-pre-line break-words rounded-2xl px-4 py-2.5 text-sm", m.role === "user" ? "rounded-br-sm bg-brand text-primary-foreground" : "rounded-bl-sm border bg-secondary/60")}>
                  {m.text}
                  {m.role === "bot" && <button type="button" disabled={!voice.canSpeak} aria-label={voice.speaking === i ? `Stop reply ${i + 1}` : `Listen to reply ${i + 1}`} onClick={() => voice.speaking === i ? voice.stopSpeaking() : voice.speak(m.text, m.language, i)} className="mt-2 flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs disabled:opacity-50">
                    {voice.speaking === i ? <Square className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}{voice.speaking === i ? "Stop audio" : "Listen"}
                  </button>}
                </div>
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
          <p role="status" className="mb-2 text-xs text-muted-foreground">{voice.listening ? "Listening… Tap Stop microphone when finished." : voice.notice || (!voice.canListen ? "Voice input is unavailable in this browser. You can still type." : "Microphone permission is required. Your browser’s speech service may process your audio. Voice and language support varies by device.")}</p>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
            <Input placeholder="Ask about your hydration…" aria-label="Message" maxLength={500} disabled={voice.listening} value={input} onChange={(e) => setInput(e.target.value)} />
            <Button type="button" variant="outline" aria-label={voice.listening ? "Stop microphone" : "Start microphone"} disabled={!voice.canListen || typing} onClick={() => voice.listening ? voice.finishListening() : voice.startListening(language, input)}>{voice.listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</Button>
            <Button type="submit" aria-label="Send" disabled={!input.trim() || typing || voice.listening} className={brandBtn}><Send className="h-4 w-4" /></Button>
          </form>
        </div>
      </GlassCard>
    </Page>
  );
}
