import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, Bot, ChartColumn, Trophy, LayoutDashboard, Moon, PlusCircle, Sun, User } from "lucide-react";
import { useHydration } from "@/lib/hydration-store";
import { Logo } from "./Logo";
import { Particles } from "./Particles";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/add", label: "Add Drink", icon: PlusCircle },
  { to: "/history", label: "History & Analytics", short: "History", icon: ChartColumn },
  { to: "/reminders", label: "Reminders", icon: Bell },
  { to: "/friends", label: "Friend Challenge", short: "Friends", icon: Trophy },
  { to: "/assistant", label: "AI Assistant", short: "AI", icon: Bot },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function Avatar({ size = "h-10 w-10" }: { size?: string }) {
  const { profile } = useHydration();
  return profile.avatar ? (
    <img src={profile.avatar} alt={profile.name} className={cn(size, "rounded-full object-cover ring-2 ring-primary/50")} />
  ) : (
    <span className={cn(size, "flex items-center justify-center rounded-full bg-brand font-semibold text-primary-foreground ring-2 ring-primary/40")}>
      {profile.name.slice(0, 1).toUpperCase() || "?"}
    </span>
  );
}

function ThemeToggle({ full = false }: { full?: boolean }) {
  const { prefs, setPrefs } = useHydration();
  const dark = prefs.theme === "dark";
  return (
    <button onClick={() => setPrefs({ theme: dark ? "light" : "dark" })} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className={cn("flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition hover:bg-accent", full && "w-full")}>
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {full && <span>{dark ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { profile, reminders } = useHydration();
  const now = new Date();
  const hour = now.getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="flex min-h-screen w-full">
      <Particles />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar p-5 backdrop-blur-xl lg:flex">
        <Logo />
        <nav className="mt-10 flex flex-1 flex-col gap-1.5">
          {nav.map((n) => {
            const active = path === n.to;
            return (
              <Link key={n.to} to={n.to}
                className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active ? "bg-brand text-primary-foreground shadow-glow" : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground")}>
                <n.icon className="h-[18px] w-[18px]" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <ThemeToggle full />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b bg-background/40 backdrop-blur-xl">
          <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="lg:hidden"><Logo compact /></span>
              <div className="min-w-0">
                <div className="truncate font-display font-semibold">{greet}, {profile.name || "there"} 👋</div>
                <div className="truncate text-xs text-muted-foreground">{now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="lg:hidden"><ThemeToggle /></span>
              <Link to="/reminders" aria-label="Reminders" className="relative rounded-xl border p-2.5 transition hover:bg-accent">
                <Bell className="h-4 w-4" />
                {reminders.enabled && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-cyan" />}
              </Link>
              <Link to="/profile" aria-label="Profile"><Avatar /></Link>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-2 bottom-2 z-30 grid grid-cols-6 rounded-2xl border bg-sidebar p-1.5 backdrop-blur-xl lg:hidden">
        {nav.map((n) => {
          const active = path === n.to;
          return (
            <Link key={n.to} to={n.to} aria-label={n.label}
              className={cn("flex flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-medium",
                active ? "bg-brand text-primary-foreground" : "text-muted-foreground")}>
              <n.icon className="h-5 w-5" /><span className="truncate">{"short" in n ? n.short : n.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
