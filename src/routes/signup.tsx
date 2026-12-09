import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { brandBtn } from "@/components/aqua/ui";
import { AuthLayout } from "@/components/aqua/AuthLayout";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Sign up · AquaMind" }, { name: "description", content: "Create your AquaMind account." }] }),
  component: Signup,
});

function Signup() {
  const { signUp, user } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => { if (user) void nav({ to: "/" }); }, [user, nav]);

  const submit = async () => {
    if (!name.trim()) { setErr("Name is required."); return; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { setErr("Enter a valid email."); return; }
    if (password.length < 8) { setErr("Password must be at least 8 characters."); return; }
    setErr(""); setBusy(true);
    const r = await signUp(name.trim(), email.trim(), password);
    setBusy(false);
    if (r.error) setErr(r.error);
    else if (r.needsVerification) setSent(true);
  };

  if (sent)
    return (
      <AuthLayout title="Check your email" subtitle={`We sent a verification link to ${email}. Open it, then log in.`}
        footer={<Link to="/login" className="text-primary underline">Back to log in</Link>}>
        <p className="text-sm text-muted-foreground">Didn't get it? Check spam, or try signing up again in a minute.</p>
      </AuthLayout>
    );

  return (
    <AuthLayout title="Create your account" subtitle="Your goal, your data, saved to your account."
      footer={<>Already have an account? <Link to="/login" className="text-primary underline">Log in</Link></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <div><Label htmlFor="name">Name</Label><Input id="name" autoComplete="name" className="mt-2" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" className="mt-2" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><Label htmlFor="pw">Password (8+ characters)</Label><Input id="pw" type="password" autoComplete="new-password" className="mt-2" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <Button type="submit" disabled={busy} className={`${brandBtn} w-full`}>{busy ? "Creating…" : "Sign up"}</Button>
      </form>
    </AuthLayout>
  );
}
