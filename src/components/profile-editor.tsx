import { useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Camera, ImageUp, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CountrySelect } from '@/components/country-select';
import { useI18n } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { uploadAvatar, uploadObjectImage, IMAGE_TYPES, IMAGE_MAX_BYTES } from '@/lib/images.functions';
import { makeAvatar, resizeImage } from '@/lib/resize-image';

/** Edit window for the public profile: cover, photo, name, country, location and bio. */
export function ProfileEditor({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <ProfileEditorBody close={() => onOpenChange(false)}/>}
    </Dialog>
  );
}

function ProfileEditorBody({ close }: { close: () => void }) {
  const { t } = useI18n();
  const { currentUser, updateProfile } = useStore();
  const sendAvatar = useServerFn(uploadAvatar);
  const sendImage = useServerFn(uploadObjectImage);
  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'avatar' | 'cover' | 'save' | null>(null);
  const [form, setForm] = useState(() => ({
    name: currentUser?.name ?? '',
    bio: currentUser?.bio ?? '',
    location: currentUser?.location ?? '',
    country: currentUser?.country ?? '',
    cover: currentUser?.cover ?? '',
  }));
  const [avatar, setAvatar] = useState(currentUser?.avatar ?? '');
  if (!currentUser) return null;

  const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : String(e));

  async function pickAvatar(file?: File) {
    if (!file || busy) return;
    setBusy('avatar');
    try {
      const fd = new FormData();
      fd.append('file', await makeAvatar(file));
      const { url } = await sendAvatar({ data: fd });
      setAvatar(url);
      await updateProfile({ avatar: url });
      toast.success(t('Profile photo updated'));
    } catch (e) { fail(e); }
    finally { setBusy(null); if (avatarInput.current) avatarInput.current.value = ''; }
  }

  async function pickCover(file?: File) {
    if (!file || busy) return;
    if (!IMAGE_TYPES.includes(file.type)) { toast.error(t('Unsupported image format')); return; }
    setBusy('cover');
    try {
      const small = await resizeImage(file, 1600, 0.78);
      if (small.size > IMAGE_MAX_BYTES) throw new Error(t('Image is larger than 10 MB'));
      const fd = new FormData();
      fd.append('file', small);
      const { url } = await sendImage({ data: fd });
      setForm(f => ({ ...f, cover: url }));
    } catch (e) { fail(e); }
    finally { setBusy(null); if (coverInput.current) coverInput.current.value = ''; }
  }

  async function save() {
    if (busy) return;
    setBusy('save');
    try {
      await updateProfile(form);
      toast.success(t('Profile saved'));
      close();
    } catch (e) { fail(e); }
    finally { setBusy(null); }
  }

  return (
    <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
      <DialogHeader className="border-b border-border/70 px-5 py-4 pr-12 text-left">
        <DialogTitle className="font-display text-xl">{t('Edit profile')}</DialogTitle>
        <DialogDescription className="sr-only">{t('Change how other collectors see you.')}</DialogDescription>
      </DialogHeader>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="relative">
          <div className="aspect-[3/1] w-full overflow-hidden bg-muted">
            {form.cover && <img src={form.cover} alt="" className="size-full object-cover"/>}
          </div>
          <div className="absolute right-3 top-3 flex gap-2">
            <Button type="button" size="sm" variant="secondary" className="h-10 shadow-sm" disabled={busy !== null} onClick={() => coverInput.current?.click()}>
              {busy === 'cover' ? <Loader2 className="size-4 animate-spin"/> : <ImageUp className="size-4"/>}
              {busy === 'cover' ? t('Uploading…') : form.cover ? t('Change cover') : t('Add cover')}
            </Button>
            {form.cover && (
              <Button type="button" size="icon" variant="secondary" className="size-10 shadow-sm" aria-label={t('Remove cover')} disabled={busy !== null} onClick={() => setForm(f => ({ ...f, cover: '' }))}>
                <X className="size-4"/>
              </Button>
            )}
          </div>
          <input ref={coverInput} type="file" accept="image/*" className="hidden" aria-label={t('Cover photo')} onChange={e => void pickCover(e.target.files?.[0])}/>

          <div className="absolute -bottom-10 left-5">
            <button type="button" aria-label={t('Change photo')} disabled={busy !== null} onClick={() => avatarInput.current?.click()} className="group relative block rounded-full ring-4 ring-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <Avatar className="size-20">
                <AvatarImage src={avatar} alt=""/>
                <AvatarFallback>{form.name.slice(0, 2)}</AvatarFallback>
              </Avatar>
              <span className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm">
                {busy === 'avatar' ? <Loader2 className="size-4 animate-spin"/> : <Camera className="size-4"/>}
              </span>
            </button>
            <input ref={avatarInput} type="file" accept="image/*" className="hidden" aria-label={t('Profile photo')} onChange={e => void pickAvatar(e.target.files?.[0])}/>
          </div>
        </div>

        <div className="space-y-4 px-5 pb-5 pt-14">
          <div className="space-y-2">
            <Label htmlFor="pe-name">{t('Display name')}</Label>
            <Input id="pe-name" className="text-base md:text-sm" value={form.name} maxLength={120} onChange={e => setForm({ ...form, name: e.target.value })}/>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pe-country">{t('Country of origin')}</Label>
            <CountrySelect id="pe-country" value={form.country} onChange={country => setForm({ ...form, country })}/>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pe-location">{t('Location')}</Label>
            <Input id="pe-location" className="text-base md:text-sm" value={form.location} maxLength={200} onChange={e => setForm({ ...form, location: e.target.value })} placeholder={t('Antwerp, Belgium')}/>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pe-bio">{t('Bio')}</Label>
            <Textarea id="pe-bio" rows={4} className="text-base md:text-sm" value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} placeholder={t('What do you collect, and why?')}/>
          </div>
        </div>
      </div>

      <DialogFooter className="flex-row items-center justify-end gap-2 border-t border-border/70 px-5 py-3 sm:space-x-0">
        <Button type="button" variant="ghost" onClick={close}>{t('Cancel')}</Button>
        <Button type="button" disabled={busy !== null || !form.country || !form.name.trim()} onClick={() => void save()}>
          {busy === 'save' ? t('Saving\u2026') : t('Save changes')}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
