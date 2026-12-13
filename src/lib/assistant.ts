import { getAssistantLanguage, type AssistantLanguage } from "./assistant-languages";
import { currentStreak, lastNDays, type Drink } from "./hydration";
import { askAssistant } from "./assistant.functions";
import { getSupabase, supabaseConfigured } from "./supabase";

/**
 * Offline demo responder, used ONLY when the real AI is unavailable (and then labelled as demo in the UI).
 * Original note: Replace with a call to a real model (e.g. a server function using the AI gateway)
 * that receives the same context; the chat UI only depends on this signature.
 */
async function demoReply(question: string, ctx: { drinks: Drink[]; goal: number; todayTotal: number }): Promise<string> {
  await new Promise((r) => setTimeout(r, 900));
  const q = question.toLowerCase();
  const week = lastNDays(ctx.drinks, 7);
  const weekTotal = week.reduce((a, d) => a + d.total, 0);
  const met = week.filter((d) => d.total >= ctx.goal).length;
  const streak = currentStreak(ctx.drinks, ctx.goal);
  if (/(medical|disease|kidney|pregnan|diagnos|how much should i|doctor|sick)/.test(q))
    return "I can't give medical advice or tell you how much water you need. For health questions, please speak with a doctor. I'm happy to help you track the goal you've chosen and build a steady routine.";
  if (/summar|today|intake/.test(q))
    return `Today you've logged ${ctx.todayTotal.toLocaleString()} ml of your ${ctx.goal.toLocaleString()} ml goal (${Math.round((ctx.todayTotal / ctx.goal) * 100) || 0}%). ${ctx.todayTotal >= ctx.goal ? "Goal reached — nice work!" : `About ${(ctx.goal - ctx.todayTotal).toLocaleString()} ml to go.`}`;
  if (/week|report/.test(q))
    return `Last 7 days: ${(weekTotal / 1000).toFixed(1)} L total, averaging ${Math.round(weekTotal / 7).toLocaleString()} ml a day. You hit your goal on ${met} of 7 days. Best day: ${week.reduce((b, d) => (d.total > b.total ? d : b), week[0]!).label}.`;
  if (/consisten|streak|goal/.test(q))
    return `You met your goal on ${met} of the last 7 days, and your current streak is ${streak} day${streak === 1 ? "" : "s"}. ${met >= 5 ? "That's very consistent!" : "Try linking drinks to daily anchors like meals to boost consistency."}`;
  if (/routine|habit|tip/.test(q))
    return "A few habit ideas:\n• Drink a glass when you wake up.\n• Keep a bottle on your desk.\n• Pair a drink with each meal or study break.\n• Set 3–4 reminders spread through the day.\n• Log right after drinking so your progress stays accurate.";
  return "I can summarize your intake, show your weekly report, check your goal consistency, or share habit tips. Try one of the suggestions below!";
}

export type AssistantResult = { text: string; mode: "ai" | "demo" | "error" };

/** Real server-side AI first; falls back to the labelled demo responder. Never claims AI when it isn't. */
export async function getAssistantResult(
  question: string,
  ctx: { drinks: Drink[]; goal: number; todayTotal: number },
  language: AssistantLanguage = "en-IN",
): Promise<AssistantResult> {
  try {
    if (supabaseConfigured) {
      const { data } = await getSupabase().auth.getSession();
      const token = data.session?.access_token;
      if (token) {
        const r = await askAssistant({ data: { question: question.slice(0, 500), accessToken: token, language } });
        if (r.ok) return { text: r.text, mode: "ai" };
        if (r.userMessage) return { text: language === "en-IN" ? r.userMessage : getAssistantLanguage(language).unavailable, mode: "error" }; // e.g. rate limited: honest message, not demo
      }
    }
  } catch {
    /* fall through to demo */
  }
  if (language !== "en-IN") return { text: getAssistantLanguage(language).unavailable, mode: "error" };
  return { text: await demoReply(question, ctx), mode: "demo" };
}

/** Kept so existing callers still compile. */
export async function getAssistantReply(question: string, ctx: { drinks: Drink[]; goal: number; todayTotal: number }): Promise<string> {
  return (await getAssistantResult(question, ctx)).text;
}

