import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { brandBtn } from "@/components/aqua/ui";
import { AuthLayout } from "@/components/aqua/AuthLayout";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "New password · AquaMind" }, { name: "description", content: "Choose a new AquaMind password." }] }),
  component: Reset,
});

// Supabase signs the user in from the emailed link (detectSessionInUrl), then we set the new password.
function Reset() {
  const { updatePassword, user, loading } = useAuth();
  const nav = useNavigate();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (pw.length < 8) { setErr("Password must be at least 8 characters."); return; }
    setErr(""); setBusy(true);
    const r = await updatePassword(pw);
    setBusy(false);
    if (r.error) { setErr(r.error); return; }
    toast.success("Password updated");
    void nav({ to: "/" });
  };

  return (
    <AuthLayout title="Choose a new password" footer={<Link to="/login" className="text-primary underline">Back to log in</Link>}>
      {!loading && !user ? (
        <p className="text-sm text-muted-foreground">This reset link is invalid or has expired. <Link to="/forgot-password" className="text-primary underline">Request a new one</Link>.</p>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <div><Label htmlFor="pw">New password (8+ characters)</Label><Input id="pw" type="password" autoComplete="new-password" className="mt-2" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          <Button type="submit" disabled={busy || loading} className={`${brandBtn} w-full`}>{busy ? "Saving…" : "Update password"}</Button>
        </form>
      )}
    </AuthLayout>
  );
}
