import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/lib/i18n";

/** Small (i) button that shows a secondary explanation on demand instead of a permanent paragraph. */
export function InfoHint({ text, about }: { text: string; about?: string }) {
  const { t } = useI18n();
  const label = about ? `${t("More information")}: ${about}` : t("More information");
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={label} className="inline-grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
          <Info className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3 text-xs leading-relaxed">{text}</PopoverContent>
    </Popover>
  );
}
