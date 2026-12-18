import { useI18n } from '@/lib/i18n';
import { createFileRoute, Link, linkOptions, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MoonStar, Boxes, Eye, Gem, Plus, Sparkles, User2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { OnboardingChecklist } from "@/components/onboarding-checklist";
import { ProductTour } from "@/components/product-tour";
import { useOnboarding } from "@/lib/use-onboarding";
import { shouldSuggestUpgrade } from "@/lib/onboarding";
export const Route = createFileRoute("/_authenticated/dashboard/")({
    validateSearch: (s: Record<string, unknown>): { tour?: boolean } => (s['tour'] === true || s['tour'] === 'true' ? { tour: true } : {}),
    head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Your collection overview — Moon Collector" }, { name: "description", content: "Your collection overview." }, { property: "og:title", content: "Your collection overview — Moon Collector" }, { property: "og:description", content: "Your collection overview." }, { name: "robots", content: "noindex" }] }),
    component: DashboardOverview,
});
function DashboardOverview() {
    const { t } = useI18n();
    const { tour } = Route.useSearch();
    const navigate = useNavigate();
    const { currentUser, museumsOf, objectsOf } = useStore();
    const { state, loaded, update } = useOnboarding();
    const [tourOpen, setTourOpen] = useState(false);
    const myMuseums = currentUser ? museumsOf(currentUser.id) : [];
    useEffect(() => {
        if (!loaded || !state) return;
        if (!state.welcomed && !state.skipped && myMuseums.length === 0) { void navigate({ to: '/dashboard/welcome', replace: true }); return; }
        if (tour || (!state.tourDone && state.welcomed)) setTourOpen(true);
    }, [loaded, tour]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!currentUser)
        return null;
    const closeTour = () => { setTourOpen(false); void update({ tourDone: true }); if (tour) void navigate({ to: '/dashboard', replace: true }); };
    const myObjects = myMuseums.flatMap((m) => objectsOf(m.id));
    const publicCount = myMuseums.filter((m) => m.isPublic).length;
    const featured = myObjects.filter((o) => o.featured).length;
    const stats = [
        { label: "Museums", value: myMuseums.length, icon: MoonStar },
        { label: "Objects catalogued", value: myObjects.length, icon: Boxes },
        { label: "Public museums", value: publicCount, icon: Eye },
        { label: "Featured pieces", value: featured, icon: Sparkles },
    ];
    const quick = [
        { label: "New museum", icon: Plus, link: linkOptions({ to: "/dashboard/museums", search: { new: true } }) },
        { label: "Public profile", icon: User2, link: linkOptions({ to: "/u/$username", params: { username: currentUser.username } }) },
        { label: "Plans and billing", icon: Gem, link: linkOptions({ to: "/dashboard/plans" }) },
    ];
    return (<div className="space-y-4 md:space-y-8">
      <div data-tour="checklist">
        <OnboardingChecklist user={currentUser} museums={myMuseums.length} objects={myObjects.length} publicMuseums={publicCount} onStartTour={() => setTourOpen(true)}/>
      </div>
      {shouldSuggestUpgrade(myMuseums.length, myObjects.length) && (<div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3 sm:p-4">
          <p className="min-w-0 text-sm">{t("Your collection is growing. Pro and Studio plans are coming with more space and premium presentation.")}</p>
          <Button asChild size="sm" variant="outline"><Link to="/dashboard/plans">{t("See plans")}</Link></Button>
        </div>)}
      <dl className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        {stats.map((s) => (<div key={s.label} className="flex min-w-0 items-center gap-3 rounded-xl border border-border/80 bg-card p-3 sm:gap-4 sm:p-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/12 text-primary ring-1 ring-primary/25 sm:size-10">
              <s.icon className="size-4 sm:size-5"/>
            </span>
            <div className="flex min-w-0 flex-col-reverse">
              <dt className="mt-1 text-[11px] leading-tight text-muted-foreground sm:text-xs sm:uppercase sm:tracking-wide">{t(s.label)}</dt>
              <dd className="font-display text-2xl leading-none sm:text-3xl">{s.value}</dd>
            </div>
          </div>))}
      </dl>

      <nav aria-label={t("Quick actions")} className="grid grid-cols-3 gap-2.5 sm:flex sm:gap-3">
        {quick.map((q) => (<Link key={q.label} {...q.link} className="flex min-h-16 min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-card px-2 py-2.5 text-center text-xs leading-tight transition-colors hover:border-primary/40 hover:text-primary sm:min-h-11 sm:flex-row sm:px-4 sm:text-sm">
            <q.icon className="size-5 shrink-0 text-primary sm:size-4"/>
            <span className="min-w-0">{t(q.label)}</span>
          </Link>))}
      </nav>

      <section data-tour="museums" aria-labelledby="your-museums">
        <div className="flex items-center justify-between gap-3">
          <h2 id="your-museums" className="font-display text-xl sm:text-2xl">{t("Your museums")}</h2>
          <Link to="/dashboard/museums" className="flex min-h-11 items-center text-sm text-primary hover:underline">{t("Manage")}</Link>
        </div>
        {myMuseums.length === 0 ? (<div className="mt-2 space-y-3 rounded-xl border border-dashed border-border p-5"><p className="text-sm text-muted-foreground">{t("You haven't opened a museum yet. Create your first one to start cataloguing.")}</p><Button asChild size="sm"><Link to="/dashboard/welcome">{t("Create my first museum")}</Link></Button></div>) : (<ul className="mt-2 grid gap-2.5 sm:grid-cols-2">
            {myMuseums.map((m) => (<li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-xl border border-border/80 bg-card transition-colors hover:border-primary/40">
                <Link to="/dashboard/museum/$museumId" params={{ museumId: m.id }} className="flex min-w-0 items-center gap-3 p-2.5">
                  <img src={m.cover} alt="" loading="lazy" className="size-14 shrink-0 rounded-lg object-cover"/>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{m.title}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {objectsOf(m.id).length}{t(" objects \u00B7 ")}{m.isPublic ? t("Public") : t("Private")}
                    </span>
                  </span>
                </Link>
                <Link to="/m/$slug" params={{ slug: m.slug }} aria-label={`${t("View")} ${m.title}`} className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-primary">
                  <Eye className="size-4"/>
                </Link>
              </li>))}
          </ul>)}
      </section>
      <ProductTour open={tourOpen} onClose={closeTour}/>
    </div>);
}
