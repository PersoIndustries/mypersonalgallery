import { useI18n } from '@/lib/i18n';
import { publicCatalogQuery } from '@/lib/public-catalog-query';
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CalendarDays, MoonStar, MapPin, Pencil } from "lucide-react";
import { useState } from "react";
import { ProfileEditor } from "@/components/profile-editor";
import { EmptyState, MuseumCard } from "@/components/cards";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
export const Route = createFileRoute("/u/$username")({
    loader: async ({ params, context }) => { const c = await context.queryClient.ensureQueryData(publicCatalogQuery); return c.users.find(u => u.username === params.username) ?? null; },
    head: ({ loaderData }) => { const title = (loaderData?.name ?? 'Collection') + ' — Moon Collector'; const description = loaderData?.bio || 'A collector profile on Moon Collector.'; const image = loaderData?.avatar; return { meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }, ...(image?.startsWith('https://') ? [{ property: 'og:image', content: image }, { name: 'twitter:image', content: image }] : [])] }; },
    component: Profile,
});
function Profile() {
    const { t } = useI18n();
    const { username } = Route.useParams();
    const { users, publicMuseums: museums, publicObjects: objects, currentUser } = useStore();
    const [editing, setEditing] = useState(false);
    const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
        return (<div className="mx-auto max-w-3xl px-4 py-24">
        <EmptyState icon={MoonStar} title={t("No collector here")} description={`We couldn't find anyone using @${username}.`} action={<Button asChild variant="outline">
              <Link to="/explore">Browse collectors</Link>
            </Button>}/>
      </div>);
    }
    const owned = museums.filter((m) => m.ownerId === user.id);
    const objectCount = objects.filter((o) => owned.some((m) => m.id === o.museumId)).length;
    const isMe = currentUser?.id === user.id;
    return (<div>
      <div className="border-b border-border/70 bg-surface/60">
        {user.cover && (<div className="h-36 w-full overflow-hidden bg-muted sm:h-60">
            <img src={user.cover} alt="" fetchPriority="high" className="size-full object-cover"/>
          </div>)}
        <div className={`mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:gap-6 sm:px-6 ${user.cover ? "pb-8 sm:items-start" : "py-10 sm:items-end"}`}>
          <Avatar className={`size-24 shrink-0 sm:size-28 ${user.cover ? "-mt-12 ring-4 ring-background sm:-mt-14" : "ring-2 ring-primary/25"}`}>
            <AvatarImage src={user.avatar} alt={user.name}/>
            <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
          </Avatar>
          <div className={`min-w-0 flex-1 fade-up ${user.cover ? "sm:pt-4" : ""}`}>
            <p className="eyebrow">{t("Collector")}</p>
            <h1 className="mt-1 font-display text-3xl sm:text-5xl">{user.name}</h1>
            <p className="mt-1 text-primary/85">{t("@")}{user.username}</p>
            {user.bio && (<p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {user.bio}
              </p>)}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
              {user.location && (<span className="flex items-center gap-1.5">
                  <MapPin className="size-3.5"/> {user.location}
                </span>)}
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5"/>{t(" Joined ")}{user.joined}
              </span>
              <span>{owned.length}{t(" museums")}</span>
              <span>{objectCount}{t(" objects")}</span>
            </div>
          </div>
          {isMe && (<div className={`flex flex-wrap gap-2 ${user.cover ? "sm:pt-4" : ""}`}>
              <Button variant="outline" className="h-11 md:h-9" onClick={() => setEditing(true)}>
                <Pencil className="size-4"/>{t("Edit profile")}
              </Button>
              <Button asChild variant="ghost" className="hidden md:inline-flex">
                <Link to="/dashboard">{t("Manage my museums")}</Link>
              </Button>
            </div>)}
        </div>
      </div>
      {isMe && <ProfileEditor open={editing} onOpenChange={setEditing}/>}

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 className="font-display text-2xl">{t("Museums")}</h2>
        {owned.length === 0 ? (<div className="mt-6">
            <EmptyState icon={MoonStar} title={t("No museums yet")} description={t("This collector hasn't opened a museum to the public.")}/>
          </div>) : (<div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {owned.map((m) => (<MuseumCard key={m.id} museum={m} owner={user} count={objects.filter((o) => o.museumId === m.id).length}/>))}
          </div>)}
      </div>
    </div>);
}
void notFound;
