import { useI18n } from '@/lib/i18n';
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useStore } from "@/lib/store";
import { ProfileEditor } from '@/components/profile-editor';
import { supabase } from '@/integrations/supabase/client';
import { Activity, AlertTriangle, Boxes, Building2, ChevronRight, CircleHelp, Code2, CreditCard, FileText, Gem, LogOut, Moon, Pencil, ShieldCheck, Sun, Users } from "lucide-react";
const adminSections = [
    { to: "/admin", label: "Overview", icon: Activity },
    { to: "/admin/users", label: "Collectors", icon: Users },
    { to: "/admin/museums", label: "Museums", icon: Building2 },
    { to: "/admin/objects", label: "Objects", icon: Boxes },
    { to: "/admin/billing", label: "Billing", icon: CreditCard },
    { to: "/admin/errors", label: "Diagnostics", icon: AlertTriangle },
    { to: "/admin/dev", label: "Dev", icon: Code2 },
] as const;
const rowClass = "flex min-h-12 items-center gap-3 rounded-md border border-border px-4 py-3 text-sm transition-colors hover:bg-muted";
export const Route = createFileRoute("/_authenticated/dashboard/settings")({
    validateSearch: (s: Record<string, unknown>): { tab?: string | undefined } => ({ tab: typeof s['tab'] === 'string' ? s['tab'] : undefined }),
    head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Your profile — Moon Collector" }, { name: "description", content: "Your collector profile, language, theme and privacy." }, { property: "og:title", content: "Your profile — Moon Collector" }, { property: "og:description", content: "Your collector profile, language, theme and privacy." }, { name: "robots", content: "noindex" }] }),
    component: DashboardSettings,
});
function DashboardSettings() {
    const { t } = useI18n();
    const { locale, setLocale } = useI18n();
    const { currentUser, theme, toggleTheme, isAdmin, logout } = useStore();
    const search = Route.useSearch();
    const [editing, setEditing] = useState(false);
    const [oldPassword, setOldPassword] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [savingPassword, setSavingPassword] = useState(false);
    const changePassword = async (e: React.FormEvent) => { e.preventDefault(); if (password.length < 8 || password !== confirmPassword) {
        toast.error(t("Use at least 8 characters and matching passwords"));
        return;
    } setSavingPassword(true); try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user?.email)
            throw new Error('Sign in again to change your password');
        const verified = await supabase.auth.signInWithPassword({ email: user.email, password: oldPassword });
        if (verified.error)
            throw new Error('Current password is incorrect');
        const { error } = await supabase.auth.updateUser({ password });
        if (error)
            throw error;
        setOldPassword('');
        setPassword('');
        setConfirmPassword('');
        toast.success(t("Password changed"));
    }
    catch (e) {
        toast.error(e instanceof Error ? e.message : 'Unable to change password');
    }
    finally {
        setSavingPassword(false);
    } };
    if (!currentUser)
        return null;
    const tabs = [
        { id: 'profile', label: 'Profile' },
        { id: 'appearance', label: 'Language and theme' },
        { id: 'privacy', label: 'Privacy' },
        ...(isAdmin ? [{ id: 'admin', label: 'Administrator' }] : []),
    ];
    const tab = tabs.some(x => x.id === search.tab) ? search.tab : 'profile';
    return (<div className="space-y-6">
      <h2 className="font-display text-3xl">{t("Profile")}</h2>
      <nav aria-label={t("Profile sections")} className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 sm:flex">
        {tabs.map(x => (<Link key={x.id} to="/dashboard/settings" search={x.id === 'profile' ? {} : { tab: x.id }} replace aria-current={tab === x.id ? 'page' : undefined} className={`flex min-h-11 items-center justify-center rounded-md px-3 text-center text-sm transition-colors sm:min-h-9 ${tab === x.id ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}>{t(x.label)}</Link>))}
      </nav>

      {tab === 'profile' && <>
      <Card className="overflow-hidden">
        {currentUser.cover && (<div className="aspect-[3/1] max-h-48 w-full overflow-hidden bg-muted">
            <img src={currentUser.cover} alt="" className="size-full object-cover"/>
          </div>)}
        <CardContent className="space-y-4 p-4 sm:p-6">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
            <Avatar className={`size-16 shrink-0 ${currentUser.cover ? "-mt-10 ring-4 ring-background" : ""}`}>
              <AvatarImage src={currentUser.avatar} alt=""/>
              <AvatarFallback>{currentUser.name.slice(0, 2)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-display text-xl">{currentUser.name || t("Unnamed collector")}</p>
              <p className="truncate text-xs text-muted-foreground">{t("@")}{currentUser.username}{currentUser.location ? ` · ${currentUser.location}` : ""}</p>
            </div>
          </div>
          {currentUser.bio && <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{currentUser.bio}</p>}
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button className="h-11 md:h-9" onClick={() => setEditing(true)}><Pencil className="size-4"/>{t("Edit profile")}</Button>
            <Button asChild variant="outline" className="h-11 md:h-9">
              <Link to="/u/$username" params={{ username: currentUser.username }}>{t("View public profile")}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
      <ProfileEditor open={editing} onOpenChange={setEditing}/>
      <Link to="/dashboard/plans" className={rowClass}><Gem className="size-4 text-primary"/><span className="min-w-0 flex-1">{t("Plans and billing")}</span><ChevronRight className="size-4 text-muted-foreground"/></Link>
      </>}

      {tab === 'appearance' && <div className="max-w-md space-y-8">
        <section><h3 className="font-display text-2xl">{t("Language")}</h3>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant={locale === "en" ? "secondary" : "outline"} className="h-11" aria-pressed={locale === "en"} onClick={() => setLocale("en")}>English</Button>
            <Button variant={locale === "es" ? "secondary" : "outline"} className="h-11" aria-pressed={locale === "es"} onClick={() => setLocale("es")}>Español</Button>
          </div>
        </section>
        <section><h3 className="font-display text-2xl">{t("Theme")}</h3>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant={theme === "light" ? "secondary" : "outline"} className="h-11" aria-pressed={theme === "light"} onClick={() => { if (theme !== "light") toggleTheme(); }}><Sun className="size-4"/>{t("Light mode")}</Button>
            <Button variant={theme === "dark" ? "secondary" : "outline"} className="h-11" aria-pressed={theme === "dark"} onClick={() => { if (theme !== "dark") toggleTheme(); }}><Moon className="size-4"/>{t("Dark mode")}</Button>
          </div>
        </section>
      </div>}

      {tab === 'privacy' && <div className="max-w-md space-y-8">
        <section><h3 className="font-display text-2xl">{t("Change password")}</h3><form className="mt-4 max-w-md space-y-4" onSubmit={e => void changePassword(e)}><div className="space-y-2"><Label htmlFor="old-password">{t("Current password")}</Label><Input id="old-password" type="password" required autoComplete="current-password" value={oldPassword} onChange={e => setOldPassword(e.target.value)}/></div><div className="space-y-2"><Label htmlFor="new-password">{t("New password")}</Label><Input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}/></div><div className="space-y-2"><Label htmlFor="confirm-password">{t("Confirm new password")}</Label><Input id="confirm-password" type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}/></div><Button type="submit" disabled={savingPassword}>{savingPassword ? t("Saving\u2026") : t("Change password")}</Button></form></section>
        <section className="space-y-2">
          <Link to="/privacy" className={rowClass}><ShieldCheck className="size-4 text-primary"/><span className="min-w-0 flex-1">{t("Privacy policy")}</span><ChevronRight className="size-4 text-muted-foreground"/></Link>
          <Link to="/terms" className={rowClass}><FileText className="size-4 text-primary"/><span className="min-w-0 flex-1">{t("Terms of use")}</span><ChevronRight className="size-4 text-muted-foreground"/></Link>
          <Link to="/help" className={rowClass}><CircleHelp className="size-4 text-primary"/><span className="min-w-0 flex-1">{t("Help")}</span><ChevronRight className="size-4 text-muted-foreground"/></Link>
        </section>
        <Button variant="outline" className="h-11 w-full" onClick={() => void logout()}><LogOut className="size-4"/>{t("Sign out")}</Button>
      </div>}

      {tab === 'admin' && <section>
        <h3 className="font-display text-2xl">{t("Platform administration")}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{t("Only you and other administrators see this tab.")}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {adminSections.map(({ to, label, icon: Icon }) => (<Link key={to} to={to} className={rowClass}><Icon className="size-4 text-primary"/><span className="min-w-0 flex-1">{t(label)}</span><ChevronRight className="size-4 text-muted-foreground"/></Link>))}
        </div>
      </section>}
    </div>);
}
