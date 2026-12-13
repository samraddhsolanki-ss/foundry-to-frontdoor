import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { streamChatCompletion, GatewayError } from "@lovable.dev/ai-gateway";
import { languageCodes, languageInstruction } from "./assistant-languages";
import { currentStreak, lastNDays, dayKey, type Drink } from "./hydration";

type Reply = { ok: true; text: string } | { ok: false; userMessage?: string };

const SYSTEM = `You are Aqua, a friendly hydration-habit assistant inside the AquaMind app.
Rules:
- Use ONLY the user's data provided in the context message. Never invent numbers.
- You are not a medical professional. Never diagnose, never give medical advice, never tell the user how much water they personally need, and never suggest changing their goal for health reasons. For health questions, say you can't help with that and suggest speaking to a doctor.
- Talk about tracking, consistency, streaks and simple habit ideas. Keep replies under 120 words, warm and plain.`;

const DEFAULT_MODEL = "google/gemini-3.8-flash"; // Gateway replacement for the retired original model.

/**
 * Runs on the server only. Secrets (LOVABLE_API_KEY) are read from the server environment and never
 * reach the browser. Data is read with the caller's own access token, so Row Level Security limits it
 * to that user. The service-role key is never used.
 */
export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator(z.object({ question: z.string().trim().min(1).max(500), accessToken: z.string().min(20).max(4000), language: z.enum(languageCodes).default("en-IN") }))
  .handler(async ({ data }): Promise<Reply> => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return { ok: false }; // not configured: client shows the labelled demo

    const db = createClient(url, key, {
      global: { headers: { Authorization: `Bearer ${data.accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: u, error: uerr } = await db.auth.getUser(data.accessToken);
    if (uerr || !u.user) return { ok: false, userMessage: "Your session expired. Please log in again." };

    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const [g, d] = await Promise.all([
      db.from("goals").select("millilitres").eq("user_id", u.user.id).maybeSingle(),
      db.from("drink_logs").select("id,millilitres,logged_at").eq("user_id", u.user.id).gte("logged_at", since).limit(3000),
    ]);
    if (g.error || d.error) return { ok: false };

    const goal = g.data?.millilitres ?? 2000;
    const drinks: Drink[] = (d.data ?? []).map((x) => ({ id: x.id as string, amount: x.millilitres as number, timestamp: new Date(x.logged_at as string).getTime() }));
    const week = lastNDays(drinks, 7);
    const todayKey = dayKey(new Date());
    const todayTotal = drinks.filter((x) => dayKey(x.timestamp) === todayKey).reduce((a, x) => a + x.amount, 0);
    const context = {
      goal_ml: goal,
      today_ml: todayTotal,
      last_7_days_ml: week.map((w) => ({ day: w.key, total: w.total })),
      days_goal_met_of_7: week.filter((w) => w.total >= goal).length,
      current_streak_days: currentStreak(drinks, goal),
    };

    try {
      const stream = await streamChatCompletion({
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "system", content: languageInstruction(data.language) },
          { role: "system", content: `User data (JSON): ${JSON.stringify(context)}` },
          { role: "user", content: data.question },
        ],
      });
      let text = "";
      for await (const event of stream) {
        if ("choices" in event) text += event.choices[0]?.delta.content ?? "";
      }
      return text.trim() ? { ok: true, text: text.trim() } : { ok: false };
    } catch (error) {
      if (error instanceof GatewayError && error.httpStatus === 429)
        return { ok: false, userMessage: "The assistant is busy right now. Please try again in a minute." };
      if (error instanceof GatewayError && error.httpStatus === 402)
        return { ok: false, userMessage: "The AI assistant has run out of credits. Please try again later." };
      return { ok: false }; // never leak internals
    }
  });
