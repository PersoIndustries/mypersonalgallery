import { Link, useLocation } from "@tanstack/react-router";
import { Compass, Home, LayoutDashboard, LogIn, MoonStar, User2, Users } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useStore } from "@/lib/store";

type Item = "panel" | "museums" | "explore" | "profile" | "home" | "collectors" | "signin";

/** Which bottom-bar entry the current address belongs to. */
function activeItem(pathname: string, tab: unknown, signedIn: boolean): Item | null {
    if (pathname.startsWith("/dashboard/settings") || pathname.startsWith("/admin")) return "profile";
    if (pathname.startsWith("/dashboard/museum")) return "museums";
    if (pathname.startsWith("/dashboard")) return "panel";
    if (pathname === "/auth") return "signin";
    if (pathname === "/") return signedIn ? null : "home";
    if (!signedIn && ((pathname === "/explore" && tab === "collectors") || pathname.startsWith("/u/"))) return "collectors";
    if (pathname === "/explore" || pathname.startsWith("/m/") || pathname.startsWith("/o/") || pathname.startsWith("/u/")) return "explore";
    return null;
}

const itemClass = "flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-tight transition-colors";

export function BottomNav() {
    const { t } = useI18n();
    const { currentUser } = useStore();
    const location = useLocation();
    const active = activeItem(location.pathname, (location.search as Record<string, unknown>)["tab"], Boolean(currentUser));
    const cls = (item: Item) => `${itemClass} ${active === item ? "text-primary" : "text-muted-foreground"}`;
    const current = (item: Item) => (active === item ? ("page" as const) : undefined);
    return (<nav data-tour="nav" aria-label={t("Main navigation")} className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      {currentUser ? (<div className="grid grid-cols-4">
          <Link to="/dashboard" className={cls("panel")} aria-current={current("panel")}><LayoutDashboard className="size-5"/><span className="truncate">{t("Dashboard")}</span></Link>
          <Link to="/dashboard/museums" className={cls("museums")} aria-current={current("museums")}><MoonStar className="size-5"/><span className="truncate">{t("Museums")}</span></Link>
          <Link to="/explore" className={cls("explore")} aria-current={current("explore")}><Compass className="size-5"/><span className="truncate">{t("Explore")}</span></Link>
          <Link to="/dashboard/settings" className={cls("profile")} aria-current={current("profile")}><User2 className="size-5"/><span className="truncate">{t("Profile")}</span></Link>
        </div>) : (<div className="grid grid-cols-4">
          <Link to="/" className={cls("home")} aria-current={current("home")}><Home className="size-5"/><span className="truncate">{t("Home")}</span></Link>
          <Link to="/explore" className={cls("explore")} aria-current={current("explore")}><Compass className="size-5"/><span className="truncate">{t("Explore")}</span></Link>
          <Link to="/explore" search={{ tab: "collectors" }} className={cls("collectors")} aria-current={current("collectors")}><Users className="size-5"/><span className="truncate">{t("Collectors")}</span></Link>
          <Link to="/auth" className={cls("signin")} aria-current={current("signin")}><LogIn className="size-5"/><span className="truncate">{t("Sign in")}</span></Link>
        </div>)}
    </nav>);
}
