import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured } from "./supabase";
import { errMsg } from "./errors";

type Result = { error?: string; needsVerification?: boolean };

type AuthCtx = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<Result>;
  signUp: (name: string, email: string, password: string) => Promise<Result>;
  signOut: () => Promise<Result>;
  resetPassword: (email: string) => Promise<Result>;
  updatePassword: (password: string) => Promise<Result>;
};

const AuthContext = createContext<AuthCtx | null>(null);

function friendly(message: string): string {
  if (/invalid login credentials/i.test(message)) return "Incorrect email or password.";
  if (/email not confirmed/i.test(message)) return "Please verify your email first. Check your inbox.";
  if (/already registered|already been registered/i.test(message))
    return "An account with this email already exists.";
  if (/password should be at least/i.test(message)) return "Password must be at least 8 characters.";
  if (/rate limit|too many/i.test(message)) return "Too many attempts. Please wait a minute and try again.";
  return errMsg(message);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(supabaseConfigured);

  useEffect(() => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    const db = getSupabase();
    // Listener first, then getSession, so no event is missed.
    const { data: sub } = db.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "SIGNED_OUT") qc.clear(); // never keep another user's cache
      setLoading(false);
    });
    void db.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, [qc]);

  const value = useMemo<AuthCtx>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      async signIn(email, password) {
        try {
          const { error } = await getSupabase().auth.signInWithPassword({ email, password });
          return error ? { error: friendly(error.message) } : {};
        } catch (e) {
          return { error: errMsg(e) };
        }
      },
      async signUp(name, email, password) {
        try {
          const { data, error } = await getSupabase().auth.signUp({
            email,
            password,
            options: { data: { full_name: name }, emailRedirectTo: window.location.origin },
          });
          if (error) return { error: friendly(error.message) };
          // With email confirmation on, an existing address returns a user with no identities.
          if (data.user && data.user.identities?.length === 0)
            return { error: "An account with this email already exists." };
          return { needsVerification: !data.session };
        } catch (e) {
          return { error: errMsg(e) };
        }
      },
      async signOut() {
        try {
          const { error } = await getSupabase().auth.signOut();
          return error ? { error: friendly(error.message) } : {};
        } catch (e) {
          return { error: errMsg(e) };
        }
      },
      async resetPassword(email) {
        try {
          const { error } = await getSupabase().auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
          });
          return error ? { error: friendly(error.message) } : {};
        } catch (e) {
          return { error: errMsg(e) };
        }
      },
      async updatePassword(password) {
        try {
          const { error } = await getSupabase().auth.updateUser({ password });
          return error ? { error: friendly(error.message) } : {};
        } catch (e) {
          return { error: errMsg(e) };
        }
      },
    }),
    [session, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
