import { useI18n } from '@/lib/i18n';
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BarChart3, Loader2, Pencil, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/confirm-delete";
import { CoverUpload } from "@/components/cover-upload";
import { InfoHint } from "@/components/info-hint";
import { ObjectEditor } from "@/components/object-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { useStore } from "@/lib/store";
import { CATEGORIES, MUSEUM_SKINS, type CollectionObject, type MuseumSkin } from "@/lib/types";
export const Route = createFileRoute("/_authenticated/dashboard/museums")({
    validateSearch: (s: Record<string, unknown>): { new?: boolean } => (s["new"] === true || s["new"] === "true" ? { new: true } : {}),
    head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Manage museums — Moon Collector" }, { name: "description", content: "Manage museums." }, { property: "og:title", content: "Manage museums — Moon Collector" }, { property: "og:description", content: "Manage museums." }, { name: "robots", content: "noindex" }] }),
    component: DashboardMuseums,
});
interface MuseumForm {
    title: string;
    description: string;
    cover: string;
    category: string;
    isPublic: boolean;
    skin: MuseumSkin;
}
const emptyMuseum: MuseumForm = {
    title: "",
    description: "",
    cover: "/placeholder-object.svg",
    category: CATEGORIES[0],
    isPublic: true,
    skin: "lunar",
};
function DashboardMuseums() {
    const { t } = useI18n();
    const navigate = useNavigate();
    const { currentUser, museumsOf, objectsOf, createMuseum, updateMuseum, deleteMuseum } = useStore();
    const [museumDialog, setMuseumDialog] = useState<{
        id: string | null;
    } | null>(null);
    const [museumForm, setMuseumForm] = useState<MuseumForm>(emptyMuseum);
    const [objectDialog, setObjectDialog] = useState<string | null>(null);
    const [editObj, setEditObj] = useState<CollectionObject | null>(null);
    const [expanded, setExpanded] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const saveLock = useRef(false);
    const { new: startNew } = Route.useSearch();
    useEffect(() => {
        if (!startNew) return;
        setMuseumForm(emptyMuseum);
        setMuseumDialog({ id: null });
        void navigate({ to: "/dashboard/museums", replace: true });
    }, [startNew, navigate]);
    if (!currentUser)
        return null;
    const myMuseums = museumsOf(currentUser.id);
    const openNewMuseum = () => {
        setMuseumForm(emptyMuseum);
        setMuseumDialog({ id: null });
    };
    const openEditMuseum = (id: string) => {
        const m = myMuseums.find((x) => x.id === id);
        if (!m)
            return;
        setMuseumForm({
            title: m.title,
            description: m.description,
            cover: m.cover,
            category: m.category,
            isPublic: m.isPublic,
            skin: m.skin ?? "lunar",
        });
        setMuseumDialog({ id });
    };
    const saveMuseum = async () => {
        if (saveLock.current) return;
        saveLock.current = true;
        setSaving(true);
        try {
            if (!museumForm.title.trim()) {
                toast.error(t("Give your museum a title"));
                return;
            }
            if (museumDialog?.id) {
                await updateMuseum(museumDialog.id, museumForm);
                toast.success(t("Museum updated"));
            }
            else {
                await createMuseum(museumForm);
                toast.success(t("Museum created"));
            }
            setMuseumDialog(null);
        }
        catch (e) {
            toast.error(e instanceof Error ? e.message : t("Unable to save museum"));
        }
        finally {
            saveLock.current = false;
            setSaving(false);
        }
    };
    return (<div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="flex min-w-0 items-center gap-1">
          <h2 className="truncate font-display text-2xl">{t("Museums")}</h2>
          <InfoHint about={t("Museums")} text={t("Create galleries and catalogue the objects inside them.")}/>
        </div>
        <Button onClick={openNewMuseum}>
          <Plus className="size-4"/>{t(" New museum")}</Button>
      </div>

      {myMuseums.length === 0 ? (<Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">{t("No museums yet. Create your first gallery to begin.")}</CardContent>
        </Card>) : (<div className="space-y-4">
          {myMuseums.map((m) => {
                const objs = objectsOf(m.id);
                const open = expanded === m.id;
                return (<Card key={m.id}>
                <CardHeader role="link" tabIndex={0} aria-label={m.title} onClick={() => navigate({ to: "/dashboard/museum/$museumId", params: { museumId: m.id } })} onKeyDown={(e) => { if (e.key === "Enter") navigate({ to: "/dashboard/museum/$museumId", params: { museumId: m.id } }); }} className="cursor-pointer flex-row items-center gap-3 space-y-0 p-4 transition-colors hover:bg-muted/40 sm:gap-4 sm:p-6">
                  <img src={m.cover} alt="" loading="lazy" className="size-14 shrink-0 rounded object-cover sm:size-16"/>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="truncate font-display text-lg sm:text-xl">{m.title}</CardTitle>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <Badge variant={m.isPublic ? "default" : "secondary"} className="shrink-0">
                        {m.isPublic ? t("Public") : t("Private")}
                      </Badge>
                      <span className="min-w-0 truncate">{objs.length}{t(" objects \u00B7 ")}{m.category}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                    <Button asChild variant="ghost" size="icon" className="size-11 sm:size-9">
                      <Link to="/dashboard/museum/$museumId" params={{ museumId: m.id }} search={{ tab: "stats" }} aria-label={`${t("Statistics")}: ${m.title}`} title={t("Statistics")}>
                        <BarChart3 className="size-4"/>
                      </Link>
                    </Button>
                    <Button variant="ghost" size="icon" className="size-11 sm:size-9" aria-label={`${t("Edit museum")}: ${m.title}`} onClick={() => openEditMuseum(m.id)}>
                      <Pencil className="size-4"/>
                    </Button>
                  </div>
                </CardHeader>

                {open && (<CardContent className="space-y-2 border-t border-border/70 pt-4">
                    <div className="flex justify-end">
                      <Button size="sm" variant="secondary" onClick={() => {
                            setEditObj(null);
                            setObjectDialog(m.id);
                        }}>
                        <Plus className="size-4"/>{t(" Add object")}</Button>
                    </div>
                    {objs.length === 0 ? (<p className="py-4 text-center text-sm text-muted-foreground">{t("This gallery is empty.")}</p>) : (objs.map((o) => (<div key={o.id} className="flex items-center gap-3 rounded-md border border-border/70 p-2">
                          <img src={o.images[0]} alt={o.title} loading="lazy" className="size-10 rounded object-cover"/>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{o.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {o.manufacturer || t("Unknown maker")}{t(" \u00B7 ")}{o.year || t("n.d.")}
                            </p>
                          </div>
                          {o.isVisible === false && (<Badge variant="outline" className="text-[10px]">{t("Hidden")}</Badge>)}
                          <Button variant="ghost" size="icon" onClick={() => setEditObj(o)} aria-label={t("Edit object")}>
                            <Pencil className="size-4"/>
                          </Button>
                          <Button asChild variant="ghost" size="sm">
                            <Link to="/o/$objectId" params={{ objectId: o.id }}>{t("Open")}</Link>
                          </Button>
                        </div>)))}
                  </CardContent>)}
              </Card>);
            })}
        </div>)}

      <Dialog open={!!museumDialog} onOpenChange={(o) => !o && !saving && setMuseumDialog(null)}>
        <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="border-b border-border/70 px-5 py-4 pr-12 text-left">
            <DialogTitle className="font-display text-xl sm:text-2xl">
              {museumDialog?.id ? t("Edit museum") : t("New museum")}
            </DialogTitle>
            <DialogDescription className="sr-only">{t("Museums group objects around a theme, era or maker.")}</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div className="space-y-2">
              <Label htmlFor="m-title">{t("Title")}</Label>
              <Input id="m-title" value={museumForm.title} onChange={(e) => setMuseumForm({ ...museumForm, title: e.target.value })} placeholder={t("Signals of the Front")}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="m-desc">{t("Description")}</Label>
              <Textarea id="m-desc" rows={4} value={museumForm.description} onChange={(e) => setMuseumForm({ ...museumForm, description: e.target.value })} placeholder={t("What is this collection about?")}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="m-cover">{t("Cover image")}</Label>
              <CoverUpload id="m-cover" value={museumForm.cover} onChange={(cover) => setMuseumForm((f) => ({ ...f, cover }))}/>
            </div>
            <div className="space-y-2">
              <Label>{t("Category")}</Label>
              <Select value={museumForm.category} onValueChange={(v) => setMuseumForm({ ...museumForm, category: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (<SelectItem key={c} value={c}>
                      {t(c)}
                    </SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border border-border/70 px-3 py-2">
              <div className="flex min-w-0 items-center gap-1">
                <Label htmlFor="m-public" className="text-sm font-medium">{t("Public museum")}</Label>
                <InfoHint about={t("Public museum")} text={t("Public museums appear in Explore and on your profile.")}/>
              </div>
              <Switch id="m-public" checked={museumForm.isPublic} onCheckedChange={(v) => setMuseumForm({ ...museumForm, isPublic: v })}/>
            </div>
            <div className="space-y-2">
              <Label>{t("Museum atmosphere")}</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MUSEUM_SKINS.map((skin) => {
                  const active = museumForm.skin === skin;
                  return (<button key={skin} type="button" aria-pressed={active} onClick={() => setMuseumForm({ ...museumForm, skin })} className={`rounded-lg border-2 p-0.5 text-left transition ${active ? "border-primary" : "border-transparent hover:border-border"}`}>
                    <div data-museum-skin={skin} className="rounded-md p-2.5">
                      <div className="flex gap-1"><span className="size-3 rounded-full bg-primary"/><span className="size-3 rounded-full bg-gold"/><span className="size-3 rounded-full bg-accent"/></div>
                      <p className="mt-2 text-sm font-medium">{t(`skin.${skin}`)}</p>
                    </div>
                  </button>);
                })}
              </div>
            </div>
          </div>
          <DialogFooter className="flex-row items-center justify-end gap-2 border-t border-border/70 px-5 py-3 sm:space-x-0">
            {museumDialog?.id && <ConfirmDelete disabled={saving} title={t("Delete this museum?")} description={t("The museum and the objects inside it will be removed.")} onConfirm={async () => { const id = museumDialog.id; if (!id) return; await deleteMuseum(id); toast.success(t("Museum removed")); setMuseumDialog(null); }}/>}
            <Button variant="ghost" disabled={saving} onClick={() => setMuseumDialog(null)}>{t("Cancel")}</Button>
            <Button disabled={saving} onClick={() => void saveMuseum()}>{saving && <Loader2 className="animate-spin"/>}{saving ? t("Saving…") : t("Save museum")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {objectDialog && (<ObjectEditor museumId={objectDialog} object={editObj} open={!!objectDialog} onOpenChange={(o) => {
                if (!o) {
                    setObjectDialog(null);
                    setEditObj(null);
                }
            }}/>)}
    </div>);
}
