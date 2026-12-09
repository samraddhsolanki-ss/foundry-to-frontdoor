import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Camera, LogOut } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { GlassCard, Page, brandBtn } from "@/components/aqua/ui";
import { Avatar } from "@/components/aqua/AppShell";
import { useHydration } from "@/lib/hydration-store";
import { validateGoal } from "@/lib/hydration";
import { useAuth } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { errMsg } from "@/lib/errors";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile · AquaMind" },
      { name: "description", content: "Your profile, hydration goal and preferences." },
      { property: "og:title", content: "Profile · AquaMind" },
      { property: "og:description", content: "Your profile, hydration goal and preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Profile,
});

function Profile() {
  const h = useHydration();
  const { user, signOut } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(h.profile);
  const [goal, setGoal] = useState(String(h.goal));
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => { setForm(h.profile); setGoal(String(h.goal)); }, [h.profile, h.goal]);

  const onPhoto = async (f?: File) => {
    if (!f || !user) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) { toast.error("Please pick a PNG, JPG, WebP or GIF image."); return; }
    if (f.size > 1_000_000) { toast.error("Please pick an image under 1 MB."); return; }
    setUploading(true);
    try {
      const ext = f.type.split("/")[1]!.replace("jpeg", "jpg");
      const path = `${user.id}/avatar-${Date.now()}.${ext}`; // own folder only (storage RLS)
      const db = getSupabase();
      const { error } = await db.storage.from("avatars").upload(path, f, { contentType: f.type, upsert: true });
      if (error) throw new Error(error.message);
      const { data: signed, error: serr } = await db.storage.from("avatars").createSignedUrl(path, 60 * 60 * 24 * 365);
      if (serr || !signed) throw serr ?? new Error("Upload failed");
      const data = { publicUrl: signed.signedUrl };
      setForm((p) => ({ ...p, avatar: data.publicUrl }));
      toast.success("Photo uploaded. Press Save profile to keep it.");
    } catch (e) {
      toast.error("Couldn't upload photo", { description: errMsg(e) });
    } finally {
      setUploading(false);
    }
  };
  const save = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e["name"] = "Name is required.";
    const g = validateGoal(goal);
    if (!g.ok) e["goal"] = g.error;
    setErrors(e);
    if (Object.keys(e).length || !g.ok) return;
    h.setProfile({ ...form, name: form.name.trim() }); h.setGoal(g.value);
    toast.success("Profile saved");
  };

  return (
    <Page title="Profile" subtitle="Manage your account and preferences">
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <GlassCard className="space-y-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              {form.avatar ? <img src={form.avatar} alt="" className="h-20 w-20 rounded-full object-cover ring-2 ring-primary/50" /> : <Avatar size="h-20 w-20 text-2xl" />}
              <label className="absolute -bottom-1 -right-1 cursor-pointer rounded-full bg-brand p-2 text-primary-foreground shadow-glow" aria-label="Change profile picture">
                <Camera className="h-3.5 w-3.5" /><input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => void onPhoto(e.target.files?.[0])} />
              </label>
            </div>
            <div className="min-w-0"><div className="truncate font-display text-xl font-bold">{h.profile.name}</div><div className="truncate text-sm text-muted-foreground">{h.profile.email}</div></div>
          </div>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <Field id="name" label="Name" err={errors["name"]}><Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field id="email" label="Email (from your account)" err={errors["email"]}><Input id="email" type="email" value={form.email} readOnly disabled /></Field>
            <Field id="goal" label="Personal daily goal (ml)" err={errors["goal"]}><Input id="goal" type="number" value={goal} onChange={(e) => setGoal(e.target.value)} /></Field>
            <Button type="submit" className={brandBtn}>Save profile</Button>
          </form>
        </GlassCard>
        <div className="space-y-6">
          <GlassCard className="space-y-4">
            <h2 className="font-display font-semibold">Preferences</h2>
            <div className="flex items-center justify-between"><Label htmlFor="dark">Dark theme</Label>
              <Switch id="dark" checked={h.prefs.theme === "dark"} onCheckedChange={(v) => h.setPrefs({ theme: v ? "dark" : "light" })} /></div>
            <div className="flex items-center justify-between"><Label htmlFor="notif">Reminder notifications</Label>
              <Switch id="notif" checked={h.prefs.notifications} onCheckedChange={(v) => { h.setPrefs({ notifications: v }); toast.success(v ? "Notifications on" : "Notifications off"); }} /></div>
          </GlassCard>
          <GlassCard>
            <h2 className="font-display font-semibold">Account</h2>
            <p className="mt-1 text-xs text-muted-foreground">Logging out keeps all your data saved to your account.</p>
            <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="outline" className="mt-4 w-full border-destructive/50 text-destructive"><LogOut className="h-4 w-4" /> Log out</Button></AlertDialogTrigger>
              <AlertDialogContent className="glass">
                <AlertDialogHeader><AlertDialogTitle>Log out?</AlertDialogTitle>
                  <AlertDialogDescription>Your drinks, goal and settings stay saved. Log in again any time to see them.</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={async () => { const r = await signOut(); if (r.error) toast.error(r.error); else toast.success("Logged out"); }}>Log out</AlertDialogAction></AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </GlassCard>
        </div>
      </div>
    </Page>
  );
}
function Field({ id, label, err, children }: { id: string; label: string; err?: string | undefined; children: React.ReactNode }) {
  return <div><Label htmlFor={id}>{label}</Label><div className="mt-2">{children}</div>{err && <p className="mt-1 text-xs text-destructive">{err}</p>}</div>;
}
