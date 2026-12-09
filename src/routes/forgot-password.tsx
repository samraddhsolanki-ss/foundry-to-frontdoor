import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { brandBtn } from "@/components/aqua/ui";
import { AuthLayout } from "@/components/aqua/AuthLayout";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset password · AquaMind" }, { name: "description", content: "Reset your AquaMind password." }] }),
  component: Forgot,
});

function Forgot() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) { setErr("Enter a valid email."); return; }
    setErr(""); setBusy(true);
    const r = await resetPassword(email.trim());
    setBusy(false);
    if (r.error) setErr(r.error); else setDone(true);
  };

  return (
    <AuthLayout title="Reset your password" subtitle="We'll email you a link to choose a new one."
      footer={<Link to="/login" className="text-primary underline">Back to log in</Link>}>
      {done ? (
        <p className="text-sm">If an account exists for {email}, a reset link is on its way.</p>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <div><Label htmlFor="email">Email</Label><Input id="email" type="email" className="mt-2" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          <Button type="submit" disabled={busy} className={`${brandBtn} w-full`}>{busy ? "Sending…" : "Send reset link"}</Button>
        </form>
      )}
    </AuthLayout>
  );
}
