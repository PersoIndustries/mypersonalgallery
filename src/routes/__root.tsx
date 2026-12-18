import { useI18n } from '@/lib/i18n';
import {I18nProvider} from '@/lib/i18n';
import { QueryClient, QueryClientProvider, useSuspenseQuery } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, useNavigate, HeadContent, Scripts, type ErrorComponentProps, } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { installImageFallback } from "@/lib/placeholder";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { publicCatalogQuery } from "@/lib/public-catalog-query";
import { StoreProvider, useStore } from "@/lib/store";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BottomNav } from "@/components/bottom-nav";
import { Toaster } from "@/components/ui/sonner";
import { WifiOff } from "lucide-react";

function ConnectionBanner() {
    const { t } = useI18n();
    const [offline, setOffline] = useState(false);
    useEffect(() => {
        const sync = () => setOffline(!navigator.onLine);
        sync();
        window.addEventListener("online", sync);
        window.addEventListener("offline", sync);
        return () => {
            window.removeEventListener("online", sync);
            window.removeEventListener("offline", sync);
        };
    }, []);
    if (!offline) return null;
    return (<div role="status" className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-xl md:bottom-4 items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm text-card-foreground shadow-lg">
      <WifiOff className="size-5 shrink-0 text-primary" aria-hidden="true"/>
      <span>{t("You're offline. You can browse loaded pages; reconnect to refresh or save changes.")}</span>
    </div>);
}
/** A signed-in collector who opens the app on the public home goes straight to their panel. */
function EntryRedirect() {
    const { currentUser } = useStore();
    const navigate = useNavigate();
    const openedOnHome = useRef(false);
    useEffect(() => { openedOnHome.current = window.location.pathname === "/"; }, []);
    useEffect(() => {
        if (!currentUser || !openedOnHome.current) return;
        openedOnHome.current = false;
        if (window.location.pathname === "/") void navigate({ to: "/dashboard", replace: true });
    }, [currentUser, navigate]);
    return null;
}
function NotFoundComponent() {
    const { t } = useI18n();
    return (<div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <p className="eyebrow">{t("Gallery closed")}</p>
        <h1 className="mt-3 font-display text-6xl">{t("404")}</h1>
        <h2 className="mt-3 text-xl">{t("This exhibit doesn't exist")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("The page you're looking for has been moved or was never on display.")}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">{t("Go home")}</Link>
          <Link to="/explore" className="inline-flex items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted">{t("Explore museums")}</Link>
        </div>
      </div>
    </div>);
}
function ErrorComponent({ error, reset }: ErrorComponentProps) {
    const { t } = useI18n();
    console.error(error);
    const router = useRouter();
    const [retrying, setRetrying] = useState(false);
    const retryLock = useRef(false);
    const automaticRetry = useRef(false);
    const retry = useCallback(async () => {
        if (retryLock.current) return;
        retryLock.current = true;
        setRetrying(true);
        try {
            await router.invalidate();
            reset();
        }
        finally {
            retryLock.current = false;
            setRetrying(false);
        }
    }, [router, reset]);
    useEffect(() => {
        reportLovableError(error, { boundary: "tanstack_root_error_component" });
        const reconnect = () => { void retry(); };
        window.addEventListener("online", reconnect);
        const timer = automaticRetry.current ? undefined : window.setTimeout(() => {
            automaticRetry.current = true;
            void retry();
        }, 1500);
        return () => {
            window.removeEventListener("online", reconnect);
            if (timer !== undefined) window.clearTimeout(timer);
        };
    }, [error, retry]);
    return (<div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight">{t("This page didn't load")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("Something went wrong on our end. You can try refreshing or head back home.")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button disabled={retrying} onClick={() => void retry()} className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">{retrying ? t("Retrying…") : t("Try again")}</button>
          <a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent">{t("Go home")}</a>
        </div>
      </div>
    </div>);
}
export const Route = createRootRouteWithContext<{
    queryClient: QueryClient;
}>()({
    loader: ({ context }) => context.queryClient.ensureQueryData(publicCatalogQuery),
    head: () => ({
        meta: [
            { charSet: "utf-8" },
            { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
            { name: "theme-color", content: "#15132a" },
            { name: "mobile-web-app-capable", content: "yes" },
            { name: "apple-mobile-web-app-capable", content: "yes" },
            { name: "apple-mobile-web-app-status-bar-style", content: "default" },
            { name: "apple-mobile-web-app-title", content: "Moon Collector" },
            { title: "Moon Collector — Digital museums for collectors" },
            {
                name: "description",
                content: "Create beautiful digital museums for your collection: vintage radios, watches, cameras and more.",
            },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
        ],
        links: [
            { rel: "stylesheet", href: appCss },
            { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
            { rel: "manifest", href: "/manifest.webmanifest" },
            { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png", sizes: "180x180" },
            { rel: "preconnect", href: "https://fonts.googleapis.com" },
            { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
            {
                rel: "stylesheet",
                href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
            },
        ],
    }),
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
});
function RootShell({ children }: {
    children: ReactNode;
}) {
    return (<html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <I18nProvider>{children}</I18nProvider>
        <Scripts />
      </body>
    </html>);
}
function RootComponent() {
    const { queryClient } = Route.useRouteContext();
    useEffect(() => installImageFallback(document), []);
    const { data: catalog } = useSuspenseQuery(publicCatalogQuery, queryClient);
    return (<QueryClientProvider client={queryClient}>
      <StoreProvider initialCatalog={catalog}>
        <div className="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
          <SiteHeader />
          <main className="flex-1">
            {/* Required: nested routes render here. */}
            <Outlet />
          </main>
          <SiteFooter />
        </div>
        <BottomNav />
        <EntryRedirect />
        <ConnectionBanner />
        <Toaster position="bottom-right" mobileOffset={{ bottom: 84 }}/>
      </StoreProvider>
    </QueryClientProvider>);
}
