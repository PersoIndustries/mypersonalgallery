import { useI18n } from '@/lib/i18n';
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BarChart3, Boxes, Eye, EyeOff, ExternalLink, FolderOpen, Globe, LayoutGrid, List, Lock, Pencil, Plus, Settings, Square, } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/cards";
import { ConfirmDelete } from "@/components/confirm-delete";
import { CoverUpload } from "@/components/cover-upload";
import { InfoHint } from "@/components/info-hint";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ObjectEditor } from "@/components/object-editor";
import { MuseumStats } from "@/components/museum-stats";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/lib/store";
import { addCollection, objectsInCollection, renameCollection, toggleId } from "@/lib/collections";
import { FEATURES, museumFeatures, type CollectionObject, type FeatureKey, MUSEUM_SKINS, type MuseumSkin, } from "@/lib/types";
export const Route = createFileRoute("/_authenticated/dashboard/museum/$museumId")({
    head: () => ({
        meta: [
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
            { title: "Museum setup — Moon Collector" },
            { name: "description", content: "Configure visibility and public sections of your museum." },
            { property: "og:title", content: "Museum setup — Moon Collector" },
            { property: "og:description", content: "Preview and configure your digital museum." },
            { name: "robots", content: "noindex" },
        ],
    }),
    validateSearch: (s: Record<string, unknown>): { tab?: string } => (typeof s["tab"] === "string" ? { tab: s["tab"] } : {}),
    component: MuseumSetup,
});
type ObjectView = "list" | "grid" | "large";
type MuseumTab = "objects" | "collections" | "stats" | "setup";
const VIEW_KEY = "mooncollector.museumView";
const OBJECT_VIEWS = [
    { id: "list", label: "List view", icon: List },
    { id: "grid", label: "Grid view", icon: LayoutGrid },
    { id: "large", label: "Large view", icon: Square },
] as const;
function MuseumSetup() {
    const { t } = useI18n();
    const { museumId } = Route.useParams();
    const search = Route.useSearch();
    const navigate = Route.useNavigate();
    const tab: MuseumTab = search.tab === "collections" || search.tab === "stats" || search.tab === "setup" ? search.tab : "objects";
    const setTab = (next: string) => void navigate({ to: ".", search: next === "objects" ? {} : { tab: next }, replace: true });
    const { getMuseum, objectsOf, updateMuseum, updateObject, currentUser } = useStore();
    const museum = getMuseum(museumId);
    const [editor, setEditor] = useState<{
        object: CollectionObject | null;
    } | null>(null);
    const [view, setView] = useState<ObjectView>("grid");
    useEffect(() => {
        try {
            const saved = localStorage.getItem(VIEW_KEY);
            if (saved === "list" || saved === "grid" || saved === "large") setView(saved);
        }
        catch { /* storage blocked: keep the default view */ }
    }, []);
    const chooseView = (next: ObjectView) => {
        setView(next);
        try { localStorage.setItem(VIEW_KEY, next); }
        catch { /* storage blocked: the choice lasts for this visit */ }
    };
    const [pendingSwitch, setPendingSwitch] = useState<string | null>(null);
    const switchLock = useRef(false);
    const [newCollection, setNewCollection] = useState("");
    const [openCollection, setOpenCollection] = useState<string | null>(null);
    const [editCollection, setEditCollection] = useState<{ id: string; name: string } | null>(null);
    if (!museum || museum.ownerId !== currentUser?.id) {
        return (<EmptyState icon={Boxes} title={t("Museum not found")} description={t("This museum doesn't exist or isn't yours.")} action={<Button asChild variant="outline">
            <Link to="/dashboard/museums">{t("Back to museums")}</Link>
          </Button>}/>);
    }
    const objs = objectsOf(museum.id);
    const visibleCount = objs.filter((o) => o.isVisible !== false).length;
    const flags = museumFeatures(museum);
    const saveSwitch = async (key: string, action: () => Promise<void>) => {
        if (switchLock.current) return;
        switchLock.current = true;
        setPendingSwitch(key);
        try {
            await action();
        }
        catch (e) {
            toast.error(e instanceof Error ? e.message : t("Unable to save changes"));
        }
        finally {
            switchLock.current = false;
            setPendingSwitch(null);
        }
    };
    const setFlag = (k: FeatureKey, v: boolean) => void saveSwitch(`feature:${k}`, () => updateMuseum(museum.id, { features: { ...flags, [k]: v } }));
    const collections = museum.collections ?? [];
    const saveCollections = (next: typeof collections) => void saveSwitch("collections", () => updateMuseum(museum.id, { collections: next }));
    const createCollection = () => {
        const next = addCollection(collections, newCollection, crypto.randomUUID());
        if (next === collections) { if (newCollection.trim()) toast.error(t("That collection already exists")); return; }
        setNewCollection("");
        saveCollections(next);
    };
    const saveCollectionName = () => {
        if (!editCollection) return;
        const next = renameCollection(collections, editCollection.id, editCollection.name);
        if (next === collections) { toast.error(editCollection.name.trim() ? t("That collection already exists") : t("Give the collection a name")); return; }
        setEditCollection(null);
        saveCollections(next);
    };
    return (<div className="space-y-4">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-xs">
          <Link to="/dashboard/museums" className="inline-flex min-h-10 min-w-0 items-center gap-1.5 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3.5 shrink-0"/><span className="truncate">{t(" All museums")}</span></Link>
          <div className="flex shrink-0 items-center gap-1">
            <Button variant={tab === "stats" ? "secondary" : "ghost"} size="icon" className="size-10" aria-pressed={tab === "stats"} aria-label={t("Statistics")} title={t("Statistics")} onClick={() => setTab(tab === "stats" ? "objects" : "stats")}><BarChart3 className="size-4"/></Button>
            <Button variant={tab === "setup" ? "secondary" : "ghost"} size="icon" className="size-10" aria-pressed={tab === "setup"} aria-label={t("Museum settings")} title={t("Museum settings")} onClick={() => setTab(tab === "setup" ? "objects" : "setup")}><Settings className="size-4"/></Button>
            <Button asChild variant="ghost" size="icon" className="size-10">
              <Link to="/m/$slug" params={{ slug: museum.slug }} aria-label={t("View public page")} title={t("View public page")}><ExternalLink className="size-4"/></Link>
            </Button>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-xl border border-border/80 bg-card">
          {museum.cover && (<>
              <img src={museum.cover} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover"/>
              <div className="absolute inset-0 bg-linear-to-t from-background via-background/75 to-background/10"/>
            </>)}
          <div className={`relative space-y-1.5 px-4 pb-3 ${museum.cover ? "pt-20 sm:pt-28" : "pt-3"}`}>
            <h1 className="font-display text-2xl break-words sm:text-4xl">{museum.title}</h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant={museum.isPublic ? "default" : "secondary"} className="gap-1">
                {museum.isPublic ? <Globe className="size-3"/> : <Lock className="size-3"/>}
                {museum.isPublic ? t("Public") : t("Private")}
              </Badge>
              <span>{museum.category}</span>
              <span>·</span>
              <span>{t("{count} visible to visitors", { count: visibleCount })}</span>
            </div>
          </div>
        </div>
      </header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid grid-cols-2 sm:inline-flex">
          <TabsTrigger value="objects">{t("Objects")} ({objs.length})</TabsTrigger>
          <TabsTrigger value="collections">{t("Collections")} ({collections.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="stats" className="mt-4"><MuseumStats museumId={museum.id}/></TabsContent>

        {/* OBJECTS */}
        <TabsContent value="objects" className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div role="group" aria-label={t("Object view")} className="inline-flex rounded-lg bg-muted p-1">
              {OBJECT_VIEWS.map(({ id, label, icon: Icon }) => (<button key={id} type="button" aria-pressed={view === id} aria-label={t(label)} title={t(label)} onClick={() => chooseView(id)} className={`inline-flex size-10 items-center justify-center rounded-md transition sm:size-8 ${view === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                  <Icon className="size-4"/>
                </button>))}
            </div>
            <Button onClick={() => setEditor({ object: null })}><Plus className="size-4"/>{t("Add object")}</Button>
          </div>
          {objs.length === 0 ? (<EmptyState icon={Boxes} title={t("This gallery is empty")} description={t("Add your first object to start the catalogue.")}/>) : view === "list" ? (<ul data-object-view="list" className="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/80 bg-card">
              {objs.map((o) => {
            const visible = o.isVisible !== false;
            return (<li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 p-2">
                    <button type="button" onClick={() => setEditor({ object: o })} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 text-left" aria-label={`${t("Edit")} ${o.title}`}>
                      <img src={o.images[0]} alt="" loading="lazy" className={`size-13 shrink-0 rounded-md bg-muted object-cover ${visible ? "" : "opacity-40"}`}/>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{o.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{o.manufacturer || t("Unknown maker")}{t(" \u00B7 ")}{o.year || t("n.d.")}</span>
                      </span>
                    </button>
                    {visible ? <Eye className="size-4 text-muted-foreground"/> : <EyeOff className="size-4 text-muted-foreground"/>}
                    <Switch checked={visible} disabled={pendingSwitch !== null} onCheckedChange={(v) => void saveSwitch(`object:${o.id}`, () => updateObject(o.id, { isVisible: v }))} aria-label={`${t("Visible to visitors")}: ${o.title}`}/>
                  </li>);
        })}
            </ul>) : (<div data-object-view={view} className={view === "grid" ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
              {objs.map((o) => {
            const visible = o.isVisible !== false;
            const compact = view === "grid";
            return (<div key={o.id} className="group min-w-0 overflow-hidden rounded-lg border border-border/80 bg-card">
                    <button type="button" onClick={() => setEditor({ object: o })} className={`relative block w-full overflow-hidden bg-muted ${compact ? "aspect-square" : "aspect-4/3"}`} aria-label={`${t("Edit")} ${o.title}`}>
                      <img src={o.images[0]} alt={o.title} loading="lazy" className={`size-full object-cover transition group-hover:scale-[1.02] ${visible ? "" : "opacity-40"}`}/>
                      {!visible && (<Badge variant="secondary" className="absolute left-2 top-2 gap-1"><EyeOff className="size-3"/>{t("Hidden")}</Badge>)}
                    </button>
                    <div className={compact ? "space-y-1 p-2" : "space-y-3 p-3"}>
                      <div className="min-w-0">
                        <p className={compact ? "truncate text-sm font-medium" : "truncate font-display text-lg leading-snug"}>{o.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{o.manufacturer || t("Unknown maker")}{t(" \u00B7 ")}{o.year || t("n.d.")}</p>
                      </div>
                      <div className={`flex items-center justify-between gap-2 ${compact ? "" : "border-t border-border/60 pt-2"}`}>
                        <label className="flex items-center gap-2 text-xs text-muted-foreground">
                          {visible ? <Eye className="size-4"/> : <EyeOff className="size-4"/>}
                          {!compact && (visible ? t("Visible") : t("Hidden"))}
                          <Switch checked={visible} disabled={pendingSwitch !== null} onCheckedChange={(v) => void saveSwitch(`object:${o.id}`, () => updateObject(o.id, { isVisible: v }))} aria-label={`${t("Visible to visitors")}: ${o.title}`}/>
                        </label>
                        <Button variant="ghost" size="icon" className="size-11 sm:size-9" onClick={() => setEditor({ object: o })} aria-label={`${t("Edit")} ${o.title}`}><Pencil className="size-4"/></Button>
                      </div>
                    </div>
                  </div>);
        })}
            </div>)}
        </TabsContent>

        {/* COLLECTIONS */}
        <TabsContent value="collections" className="mt-4 space-y-4">
          <form className="flex gap-2 sm:max-w-lg" onSubmit={(e) => { e.preventDefault(); createCollection(); }}>
            <Input aria-label={t("Collection name")} placeholder={t("New collection, e.g. WWII radios")} value={newCollection} maxLength={120} onChange={(e) => setNewCollection(e.target.value)}/>
            <Button type="submit" disabled={pendingSwitch !== null || !newCollection.trim()}><Plus className="size-4"/>{t("Create")}</Button>
          </form>
          {collections.length === 0 ? (<EmptyState icon={FolderOpen} title={t("No collections yet")} description={t("Group objects into collections. One object can belong to several.")}/>) : (<div className="space-y-3">
              {collections.map((c) => {
                const members = objectsInCollection(objs, c.id);
                const expanded = openCollection === c.id;
                return (<Card key={c.id}>
                    <CardContent className="pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button type="button" className="flex items-center gap-2 text-left" onClick={() => setOpenCollection(expanded ? null : c.id)}>
                          <FolderOpen className="size-4 text-primary"/>
                          <span className="font-display text-lg">{c.name}</span>
                          <Badge variant="secondary">{t("{count} objects", { count: members.length })}</Badge>
                        </button>
                        <div className="flex items-center gap-1">
                          <Button variant="outline" size="sm" onClick={() => setOpenCollection(expanded ? null : c.id)}>{expanded ? t("Done") : t("Choose objects")}</Button>
                          <Button variant="ghost" size="icon" className="size-11 sm:size-9" aria-label={`${t("Edit collection")}: ${c.name}`} disabled={pendingSwitch !== null} onClick={() => setEditCollection({ id: c.id, name: c.name })}><Pencil className="size-4"/></Button>
                        </div>
                      </div>
                      {expanded && (objs.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">{t("Add objects to the museum first.")}</p> : (<div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {objs.map((o) => { const on = (o.collectionIds ?? []).includes(c.id); return (<label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-md border p-2 text-sm ${on ? "border-primary bg-primary/5" : "border-border/70"}`}>
                              <input type="checkbox" className="accent-primary" checked={on} disabled={pendingSwitch !== null} onChange={() => void saveSwitch(`object:${o.id}`, () => updateObject(o.id, { collectionIds: toggleId(o.collectionIds ?? [], c.id) }))}/>
                              <img src={o.images[0]} alt="" className="size-10 rounded object-cover"/>
                              <span className="truncate">{o.title}</span>
                            </label>); })}
                        </div>))}
                    </CardContent>
                  </Card>);
              })}
            </div>)}
        </TabsContent>

        {/* SETUP */}
        <TabsContent value="setup" className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
              <div className="flex items-start gap-3">
                {museum.isPublic ? <Globe className="mt-0.5 size-5 text-primary"/> : <Lock className="mt-0.5 size-5 text-muted-foreground"/>}
                <div>
                  <p className="text-sm font-medium">{museum.isPublic ? t("Your museum is public") : t("Your museum is private")}</p>
                  <p className="text-xs text-muted-foreground">{museum.isPublic ? t("Anyone with the link can visit it.") : t("Only you can see it until you publish it.")}</p>
                </div>
              </div>
              <Switch checked={museum.isPublic} disabled={pendingSwitch !== null} aria-label={t("Public")} onCheckedChange={(v) => void saveSwitch("museum:public", async () => { await updateMuseum(museum.id, { isPublic: v }); toast.success(v ? t("Museum is now public") : t("Museum is now private")); })}/>
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-1 font-display text-xl">{t("Museum atmosphere")}<InfoHint about={t("Museum atmosphere")} text={t("Choose the look visitors see in your museum and its objects.")}/></CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              {MUSEUM_SKINS.map((skin: MuseumSkin) => {
                const active = (museum.skin ?? "lunar") === skin;
                return (<button key={skin} type="button" disabled={pendingSwitch !== null} aria-pressed={active} onClick={() => void saveSwitch("museum:skin", () => updateMuseum(museum.id, { skin }))} className={`rounded-xl border-2 p-1 text-left transition ${active ? "border-primary" : "border-transparent hover:border-border"}`}>
                  <div data-museum-skin={skin} className="rounded-lg p-4">
                    <div className="h-14 rounded-md bg-card vault-glow border border-border"/>
                    <div className="mt-3 flex gap-1.5">
                      <span className="size-4 rounded-full bg-primary"/><span className="size-4 rounded-full bg-gold"/><span className="size-4 rounded-full bg-accent"/>
                    </div>
                    <p className="mt-3 font-display text-lg">{t(`skin.${skin}`)}</p>
                    <p className="text-xs text-muted-foreground">{t(`skin.${skin}.hint`)}</p>
                  </div>
                </button>);
              })}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl">{t("Museum details")}</CardTitle>
              <CardDescription>{t("Changes are saved automatically.")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="s-title">{t("Title")}</Label>
                <Input id="s-title" defaultValue={museum.title} onChange={(e) => { e.currentTarget.dataset["draft"] = e.target.value; }} onBlur={(e) => void updateMuseum(museum.id, { title: e.target.value }).catch(e => toast.error(e.message))}/>
              </div>
              <div className="space-y-2">
                <Label htmlFor="s-desc">{t("Description")}</Label>
                <Textarea id="s-desc" rows={4} defaultValue={museum.description} onBlur={(e) => void updateMuseum(museum.id, { description: e.target.value }).catch(e => toast.error(e.message))}/>
              </div>
              <div className="space-y-2">
                <Label htmlFor="s-cover">{t("Cover image")}</Label>
                <CoverUpload id="s-cover" value={museum.cover} onChange={(cover) => void updateMuseum(museum.id, { cover }).catch(e => toast.error(e.message))}/>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1 font-display text-xl">{t("Public sections")}<InfoHint about={t("Public sections")} text={t("Choose what visitors see. Disabled sections stay internal. Each object can hide more from its own editor.")}/></CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {FEATURES.map((feat) => (<div key={feat.key} className="flex min-h-11 items-center justify-between gap-2 rounded-md px-2 hover:bg-muted/50">
                  <span className="flex min-w-0 items-center gap-1">
                    <Label htmlFor={`feat-${feat.key}`} className="text-sm font-normal">{t(feat.label)}</Label>
                    <InfoHint about={t(feat.label)} text={t(feat.hint)}/>
                  </span>
                  <Switch id={`feat-${feat.key}`} checked={flags[feat.key]} disabled={pendingSwitch !== null} onCheckedChange={(v) => setFlag(feat.key, v)}/>
                </div>))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editCollection} onOpenChange={(o) => { if (!o) setEditCollection(null); }}>
        <DialogContent>
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="font-display text-xl">{t("Edit collection")}</DialogTitle>
            <DialogDescription className="sr-only">{t("Rename or delete this collection.")}</DialogDescription>
          </DialogHeader>
          <form id="collection-form" className="space-y-2" onSubmit={(e) => { e.preventDefault(); saveCollectionName(); }}>
            <Label htmlFor="c-name">{t("Collection name")}</Label>
            <Input id="c-name" maxLength={120} value={editCollection?.name ?? ""} onChange={(e) => setEditCollection((c) => (c ? { ...c, name: e.target.value } : c))}/>
          </form>
          <DialogFooter className="flex-row items-center justify-end gap-2 sm:space-x-0">
            <ConfirmDelete title={t("Delete this collection?")} description={t("Its objects are kept in the museum.")} onConfirm={async () => { const id = editCollection?.id; if (!id) return; await updateMuseum(museum.id, { collections: collections.filter((x) => x.id !== id) }); toast.success(t("Collection deleted")); setEditCollection(null); }}/>
            <Button type="button" variant="ghost" onClick={() => setEditCollection(null)}>{t("Cancel")}</Button>
            <Button type="submit" form="collection-form">{t("Save changes")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ObjectEditor museumId={museum.id} object={editor?.object ?? null} open={!!editor} onOpenChange={(o) => !o && setEditor(null)}/>
    </div>);
}
