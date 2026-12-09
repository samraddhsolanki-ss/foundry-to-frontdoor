import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "./auth";
import { getSupabase } from "./supabase";
import { errMsg } from "./errors";
import {
  dayKey,
  validateAmount,
  validateGoal,
  type Drink,
  type Prefs,
  type Profile,
  type ReminderSettings,
} from "./hydration";

// Same public interface as the old localStorage store. Data now lives in Supabase and every row is
// protected by Row Level Security, so the signed-in user can only ever read/write their own rows.

type State = { drinks: Drink[]; goal: number; profile: Profile; prefs: Prefs; reminders: ReminderSettings };

const defaults: State = {
  drinks: [],
  goal: 2000,
  profile: { name: "", email: "", avatar: "" },
  prefs: { theme: "dark", notifications: true },
  reminders: {
    enabled: false,
    times: ["09:00", "13:00", "18:00"],
    message: "Time for a glass of water 💧",
    frequency: "daily",
    days: [0, 1, 2, 3, 4, 5, 6],
  },
};

type Ctx = State & {
  ready: boolean;
  loadError: string | null;
  today: Drink[];
  todayTotal: number;
  addDrink: (amount: number, note?: string) => void;
  deleteDrink: (id: string) => void;
  setGoal: (g: number) => void;
  setProfile: (p: Profile) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  setReminders: (r: ReminderSettings) => void;
  /** Kept for compatibility. Logging out no longer deletes data; use useAuth().signOut. */
  resetAll: () => void;
  reload: () => Promise<void>;
};

const HydrationContext = createContext<Ctx | null>(null);

const hhmm = (t: string) => t.slice(0, 5); // Postgres time "09:00:00" -> "09:00"

type DrinkRow = { id: string; millilitres: number; note: string | null; logged_at: string };
type ReminderRow = { local_time: string; enabled: boolean; message: string; frequency: string; days: number[] };

export function HydrationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const userEmail = user?.email ?? "";
  const [state, setState] = useState<State>(defaults);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const stateRef = useRef(state);
  stateRef.current = state;

  const load = useCallback(async () => {
    if (!userId) return;
    setLoadError(null);
    try {
      const db = getSupabase();
      const since = new Date(Date.now() - 400 * 86_400_000).toISOString();
      const [p, g, d, r, pr] = await Promise.all([
        db.from("profiles").select("full_name,email,avatar_url").eq("id", userId).maybeSingle(),
        db.from("goals").select("millilitres").eq("user_id", userId).maybeSingle(),
        db.from("drink_logs").select("id,millilitres,note,logged_at").eq("user_id", userId)
          .gte("logged_at", since).order("logged_at", { ascending: true }).limit(5000),
        db.from("reminders").select("local_time,enabled,message,frequency,days").eq("user_id", userId).order("local_time"),
        db.from("user_preferences").select("theme,notifications_enabled").eq("user_id", userId).maybeSingle(),
      ]);
      const failed = [p, g, d, r, pr].find((x) => x.error);
      if (failed?.error) throw new Error(failed.error.message);

      const rows = (r.data ?? []) as ReminderRow[];
      const first = rows[0];
      setState({
        profile: {
          name: p.data?.full_name ?? "",
          email: p.data?.email || userEmail,
          avatar: p.data?.avatar_url ?? "",
        },
        goal: g.data?.millilitres ?? defaults.goal,
        drinks: ((d.data ?? []) as DrinkRow[]).map((x) => ({
          id: x.id,
          amount: x.millilitres,
          timestamp: new Date(x.logged_at).getTime(),
          ...(x.note ? { note: x.note } : {}),
        })),
        prefs: {
          theme: pr.data?.theme === "light" ? "light" : "dark",
          notifications: pr.data?.notifications_enabled ?? true,
        },
        reminders: first
          ? {
              enabled: rows.some((x) => x.enabled),
              times: rows.map((x) => hhmm(x.local_time)),
              message: first.message,
              frequency: first.frequency === "custom" ? "custom" : "daily",
              days: first.days,
            }
          : defaults.reminders,
      });
    } catch (e) {
      setLoadError(errMsg(e, "Couldn't load your data."));
    } finally {
      setReady(true);
    }
  }, [userId, userEmail]);

  useEffect(() => {
    setReady(false);
    setState(defaults);
    void load();
  }, [load]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", state.prefs.theme === "dark");
  }, [state.prefs.theme]);

  // Tick each 30s so "today" rolls over and reminders fire (only while the app is open).
  const fired = useRef(new Set<string>());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const r = state.reminders;
    if (!ready || !r.enabled || !state.prefs.notifications) return;
    const d = new Date(now);
    if (r.frequency === "custom" && !r.days.includes(d.getDay())) return;
    const t = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    const tag = `${dayKey(d)}-${t}`;
    if (r.times.includes(t) && !fired.current.has(tag) && "Notification" in window && Notification.permission === "granted") {
      fired.current.add(tag);
      new Notification("AquaMind", { body: r.message });
    }
  }, [now, ready, state.reminders, state.prefs.notifications]);

  /** Optimistic update: apply now, run the server write, roll back and tell the user if it fails. */
  const optimistic = useCallback(
    async (apply: (s: State) => State, write: () => Promise<{ error: { message: string } | null }>, failMsg: string) => {
      const before = stateRef.current;
      setState(apply);
      try {
        const { error } = await write();
        if (error) throw new Error(error.message);
      } catch (e) {
        setState(before);
        toast.error(failMsg, { description: errMsg(e) });
      }
    },
    [],
  );

  const addDrink = useCallback(
    (amount: number, note?: string) => {
      if (!userId) return;
      const v = validateAmount(amount);
      if (!v.ok) { toast.error(v.error); return; }
      const id = crypto.randomUUID();
      const ts = Date.now();
      const clean = note?.trim().slice(0, 120);
      setNow(ts);
      void optimistic(
        (s) => ({ ...s, drinks: [...s.drinks, { id, amount: v.value, timestamp: ts, ...(clean ? { note: clean } : {}) }] }),
        async () => {
          const res = await getSupabase().from("drink_logs").insert({
            id, user_id: userId, millilitres: v.value, note: clean || null, logged_at: new Date(ts).toISOString(),
          });
          return res;
        },
        "Couldn't save your drink",
      );
    },
    [userId, optimistic],
  );

  const deleteDrink = useCallback(
    (id: string) => {
      if (!userId) return;
      void optimistic(
        (s) => ({ ...s, drinks: s.drinks.filter((d) => d.id !== id) }),
        async () => getSupabase().from("drink_logs").delete().eq("id", id).eq("user_id", userId),
        "Couldn't delete that drink",
      );
    },
    [userId, optimistic],
  );

  const setGoal = useCallback(
    (goal: number) => {
      if (!userId) return;
      const v = validateGoal(goal);
      if (!v.ok) { toast.error(v.error); return; }
      void optimistic(
        (s) => ({ ...s, goal: v.value }),
        async () => getSupabase().from("goals").upsert({ user_id: userId, millilitres: v.value }, { onConflict: "user_id" }),
        "Couldn't save your goal",
      );
    },
    [userId, optimistic],
  );

  const setProfile = useCallback(
    (profile: Profile) => {
      if (!userId) return;
      // Email is owned by the auth account (changing it needs verification), so it isn't written here.
      void optimistic(
        (s) => ({ ...s, profile: { ...profile, email: s.profile.email } }),
        async () =>
          getSupabase().from("profiles").update({ full_name: profile.name.trim(), avatar_url: profile.avatar || null }).eq("id", userId),
        "Couldn't save your profile",
      );
    },
    [userId, optimistic],
  );

  const setPrefs = useCallback(
    (p: Partial<Prefs>) => {
      if (!userId) return;
      const next = { ...stateRef.current.prefs, ...p };
      void optimistic(
        (s) => ({ ...s, prefs: next }),
        async () =>
          getSupabase().from("user_preferences").upsert(
            { user_id: userId, theme: next.theme, notifications_enabled: next.notifications },
            { onConflict: "user_id" },
          ),
        "Couldn't save your preferences",
      );
    },
    [userId, optimistic],
  );

  const setReminders = useCallback(
    (r: ReminderSettings) => {
      if (!userId) return;
      const times = [...new Set(r.times)].sort();
      const message = r.message.trim().slice(0, 80);
      const days = r.frequency === "custom" ? [...new Set(r.days)].sort() : [0, 1, 2, 3, 4, 5, 6];
      void optimistic(
        (s) => ({ ...s, reminders: { ...r, times, message, days } }),
        async () => {
          const db = getSupabase();
          // Replace the user's set. Only own rows are visible/deletable thanks to RLS.
          const del = await db.from("reminders").delete().eq("user_id", userId);
          if (del.error) return del;
          if (times.length === 0) return { error: null };
          return db.from("reminders").insert(
            times.map((t) => ({ user_id: userId, local_time: t, enabled: r.enabled, message, frequency: r.frequency, days })),
          );
        },
        "Couldn't save reminders",
      );
    },
    [userId, optimistic],
  );

  const resetAll = useCallback(() => {
    toast.info("Your data stays saved to your account. Use Log out to leave safely.");
  }, []);

  const value = useMemo<Ctx>(() => {
    const k = dayKey(now);
    const today = state.drinks.filter((d) => dayKey(d.timestamp) === k).sort((a, b) => b.timestamp - a.timestamp);
    return {
      ...state, ready, loadError, today, todayTotal: today.reduce((a, d) => a + d.amount, 0),
      addDrink, deleteDrink, setGoal, setProfile, setPrefs, setReminders, resetAll, reload: load,
    };
  }, [state, ready, loadError, now, addDrink, deleteDrink, setGoal, setProfile, setPrefs, setReminders, resetAll, load]);

  return <HydrationContext.Provider value={value}>{children}</HydrationContext.Provider>;
}

export function useHydration() {
  const c = useContext(HydrationContext);
  if (!c) throw new Error("useHydration must be used inside HydrationProvider");
  return c;
}
