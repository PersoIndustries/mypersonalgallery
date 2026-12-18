import { useI18n } from '@/lib/i18n';
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SearchX, Search } from "lucide-react";
import { useState } from "react";
import { CardSkeletonGrid, CollectorCard, EmptyState, MuseumCard, ObjectCard, } from "@/components/cards";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useStore } from "@/lib/store";
import { CATEGORIES } from "@/lib/types";
type Tab = "museums" | "objects" | "collectors";
export const Route = createFileRoute("/explore")({
    validateSearch: (search: Record<string, unknown>): {
        q?: string | undefined;
        tab?: Tab | undefined;
        category?: string | undefined;
    } => ({
        q: typeof search["q"] === "string" && search["q"] ? (search["q"] as string) : undefined,
        tab: (["museums", "objects", "collectors"] as const).includes(search["tab"] as Tab)
            ? (search["tab"] as Tab)
            : undefined,
        category: typeof search["category"] === "string" && (CATEGORIES as readonly string[]).includes(search["category"] as string) ? (search["category"] as string) : undefined,
    }),
    head: () => ({
        meta: [
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
            { title: "Explore museums and collectors — Moon Collector" },
            {
                name: "description",
                content: "Browse public museums of vintage radios, avionics, watches and cameras, and discover the collectors behind them.",
            },
            { property: "og:title", content: "Explore collections on Moon Collector" },
            {
                property: "og:description",
                content: "Search museums, objects and collectors across the platform.",
            },
        ],
    }),
    component: Explore,
});
function Explore() {
    const { t } = useI18n();
    const { q, tab, category: categoryParam } = Route.useSearch();
    const navigate = useNavigate({ from: Route.fullPath });
    const { publicMuseums: museums, publicObjects: objects, users, ready } = useStore();
    const [query, setQuery] = useState(q ?? "");
    const category = categoryParam ?? "All";
    const setCategory = (c: string) => navigate({ search: (prev) => ({ ...prev, category: c === "All" ? undefined : c }) });
    const clearFilters = () => { setQuery(""); navigate({ search: (prev) => ({ ...prev, q: undefined, category: undefined }) }); };
    const clearAction = (q || category !== "All") ? <Button variant="outline" onClick={clearFilters}>{t("Clear filters")}</Button> : undefined;
    const term = (q ?? "").toLowerCase();
    const matchCat = (c: string) => category === "All" || c === category;
    const filteredMuseums = museums.filter((m) => matchCat(m.category) &&
        (!term ||
            [m.title, m.description, m.category].join(" ").toLowerCase().includes(term)));
    const filteredObjects = objects.filter((o) => matchCat(o.category) &&
        (!term ||
            [o.title, o.description, o.manufacturer, o.model, o.year, ...o.tags]
                .join(" ")
                .toLowerCase()
                .includes(term)));
    const filteredUsers = users.filter((u) => !term || [u.name, u.username, u.bio, u.location].join(" ").toLowerCase().includes(term));
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        navigate({ search: (prev) => ({ ...prev, q: query || undefined }) });
    };
    return (<div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 md:py-12">
      <div className="fade-up">
        <p className="eyebrow hidden md:block">{t("Directory")}</p>
        <h1 className="font-display text-2xl md:mt-2 md:text-5xl">{t("Explore the collections")}</h1>
        <p className="mt-3 hidden max-w-xl text-muted-foreground md:block">
          {museums.length}{t(" museums, ")}{objects.length}{t(" catalogued objects and")}{" "}
          {users.length}{t(" collectors \u2014 search by name, manufacturer, year or tag.")}</p>
      </div>

      <form onSubmit={submit} role="search" className="relative mt-3 flex gap-3 md:mt-8">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/>
          <Input aria-label={t("Search")} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Try \u201CCollins\u201D, \u201CWWII\u201D, \u201Caircraft\u201D, \u201Cdiver\u201D\u2026")} type="search" enterKeyHint="search" className="h-11 pl-10 md:h-12"/>
        </div>
        <Button type="submit" size="lg" className="hidden md:inline-flex">{t("Search")}</Button>
      </form>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 md:mt-5" role="group" aria-label={t("Category")}>
        {["All", ...CATEGORIES].map((c) => (<Button key={c} size="sm" variant={category === c ? "default" : "outline"} aria-pressed={category === c} onClick={() => setCategory(c)} className="h-9 shrink-0 rounded-full sm:h-8 sm:rounded-md">
            {t(c)}
          </Button>))}
      </div>

      <Tabs value={tab ?? "museums"} onValueChange={(v) => navigate({ search: (prev) => ({ ...prev, tab: v as Tab }) })} className="mt-4 md:mt-10">
        <TabsList>
          <TabsTrigger value="museums">{t("Museums (")}{filteredMuseums.length}{t(")")}</TabsTrigger>
          <TabsTrigger value="objects">{t("Objects (")}{filteredObjects.length}{t(")")}</TabsTrigger>
          <TabsTrigger value="collectors">{t("Collectors (")}{filteredUsers.length}{t(")")}</TabsTrigger>
        </TabsList>

        <TabsContent value="museums" className="mt-4 md:mt-8">
          {!ready ? (<CardSkeletonGrid />) : filteredMuseums.length === 0 ? (<EmptyState icon={SearchX} title={t("No museums match that search")} description={t("Try a broader term or clear the category filter.")} action={clearAction}/>) : (<div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {filteredMuseums.map((m) => (<MuseumCard key={m.id} museum={m} owner={users.find((u) => u.id === m.ownerId)} count={objects.filter((o) => o.museumId === m.id).length}/>))}
            </div>)}
        </TabsContent>

        <TabsContent value="objects" className="mt-4 md:mt-8">
          {!ready ? (<CardSkeletonGrid />) : filteredObjects.length === 0 ? (<EmptyState icon={SearchX} title={t("No objects found")} description={t("Nothing in the catalogue matches that description yet.")} action={clearAction}/>) : (<div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {filteredObjects.map((o) => (<ObjectCard key={o.id} object={o}/>))}
            </div>)}
        </TabsContent>

        <TabsContent value="collectors" className="mt-4 md:mt-8">
          {filteredUsers.length === 0 ? (<EmptyState icon={SearchX} title={t("No collectors found")} description={t("Try searching by name, callsign or city.")} action={clearAction}/>) : (<div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {filteredUsers.map((u) => (<CollectorCard key={u.id} user={u} museums={museums.filter((m) => m.ownerId === u.id).length}/>))}
            </div>)}
        </TabsContent>
      </Tabs>
    </div>);
}
