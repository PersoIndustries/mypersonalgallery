import { useI18n } from '@/lib/i18n';
import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, MoonStar, User2, Bell, Gem } from "lucide-react";
import { useStore } from "@/lib/store";
export const Route = createFileRoute("/_authenticated/dashboard")({
    head: () => ({
        meta: [
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
            { title: "Collector dashboard — Moon Collector" },
            {
                name: "description",
                content: "Manage your digital museums, catalogue new objects and edit your collector profile.",
            },
            { property: "og:title", content: "Collector dashboard — Moon Collector" },
            {
                property: "og:description",
                content: "Manage museums, objects and your public collector profile.",
            },
            { name: "robots", content: "noindex" },
        ],
    }),
    component: DashboardLayout,
});
const links = [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/dashboard/museums", label: "Museums", icon: MoonStar },
    { to: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { to: "/dashboard/plans", label: "Plans and billing", icon: Gem },
    { to: "/dashboard/settings", label: "Profile", icon: User2 },
] as const;
function DashboardLayout() {
    const { t } = useI18n();
    const { currentUser } = useStore();
    if (!currentUser) {
        return (<div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm text-muted-foreground sm:px-6">{t("Loading your dashboard\u2026")}</div>);
    }
    return (<div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="sr-only">{t("Collector tools")}</h1>
      <div className="grid gap-6 lg:grid-cols-[200px_1fr] lg:gap-8">
        <nav data-tour="nav" aria-label={t("Collector tools")} className="hidden flex-wrap gap-1 md:flex lg:flex-col lg:flex-nowrap">
          {links.map((l) => (<Link key={l.to} to={l.to} activeOptions={{ exact: l.to === "/dashboard" }} activeProps={{ className: "bg-primary/12 text-primary" }} className="flex min-h-11 shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm lg:min-h-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
              <l.icon className="size-4"/>
              {t(l.label)}
            </Link>))}
        </nav>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>);
}
