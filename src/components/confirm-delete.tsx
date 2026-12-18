import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

/** Delete button for edit windows: nothing is removed until the collector confirms. */
export function ConfirmDelete({ title, description, onConfirm, disabled }: { title: string; description: string; onConfirm: () => Promise<void>; disabled?: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={(v) => { if (!busy) setOpen(v); }}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" disabled={disabled} aria-label={t("Delete")} className="mr-auto px-3 text-destructive hover:bg-destructive/10 hover:text-destructive">
          <Trash2 className="size-4" />
          <span className="hidden sm:inline">{t("Delete")}</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description} {t("This action cannot be undone.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{t("Cancel")}</AlertDialogCancel>
          <AlertDialogAction disabled={busy} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={async (e) => {
            e.preventDefault();
            setBusy(true);
            try { await onConfirm(); setOpen(false); }
            catch (err) { toast.error(err instanceof Error ? err.message : t("Unable to delete")); }
            finally { setBusy(false); }
          }}>{busy ? t("Deleting…") : t("Delete permanently")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
