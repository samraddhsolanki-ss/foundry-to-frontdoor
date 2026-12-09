import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { brandBtn } from "@/components/aqua/ui";
import { AuthLayout } from "@/components/aqua/AuthLayout";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Log in · AquaMind" }, { name: "description", content: "Log in to AquaMind." }] }),
  component: Login,
});

function Login() {
  const { signIn, user } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (user) void nav({ to: "/" }); }, [user, nav]);

  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) { setErr("Enter a valid email."); return; }
    if (!password) { setErr("Enter your password."); return; }
    setErr(""); setBusy(true);
    const r = await signIn(email.trim(), password);
    setBusy(false);
    if (r.error) setErr(r.error);
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue tracking your water."
      footer={<>New here? <Link to="/signup" className="text-primary underline">Create an account</Link></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <div><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" className="mt-2" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><Label htmlFor="pw">Password</Label><Input id="pw" type="password" autoComplete="current-password" className="mt-2" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <Button type="submit" disabled={busy} className={`${brandBtn} w-full`}>{busy ? "Logging in…" : "Log in"}</Button>
        <div className="text-right text-xs"><Link to="/forgot-password" className="text-primary underline">Forgot password?</Link></div>
      </form>
    </AuthLayout>
  );
}
