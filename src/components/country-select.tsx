import { useMemo, useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { countryCodes } from '@/lib/platform-rules';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

/** Lower-cased and accent-free, so "espana" finds "España". */
export const searchKey = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Country picker with a search box: type a few letters, tap the country. */
export function CountrySelect({ value, onChange, id }: { value: string; onChange: (value: string) => void; id: string }) {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const countries = useMemo(() => {
    const local = new Intl.DisplayNames([locale], { type: 'region' });
    const english = new Intl.DisplayNames(['en'], { type: 'region' });
    return countryCodes
      .map(code => { const name = local.of(code) || code; return { code, name, keywords: `${name} ${english.of(code) ?? ''} ${code}` }; })
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [locale]);
  const current = countries.find(c => c.code === value);
  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} className="h-11 w-full justify-between px-3 text-base font-normal md:h-9 md:text-sm">
          <span className={`min-w-0 truncate ${current ? '' : 'text-muted-foreground'}`}>{current ? current.name : t('Country of origin')}</span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-50"/>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        <Command filter={(itemValue, search) => (searchKey(itemValue).includes(searchKey(search)) ? 1 : 0)}>
          <CommandInput placeholder={t('Search country…')} aria-label={t('Search country…')} className="h-11 text-base md:text-sm"/>
          <CommandList className="max-h-[40dvh]">
            <CommandEmpty>{t('No country found')}</CommandEmpty>
            <CommandGroup>
              {countries.map(c => (
                <CommandItem key={c.code} value={c.keywords} className="min-h-11 md:min-h-8" onSelect={() => { onChange(c.code); setOpen(false); }}>
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  {c.code === value && <Check className="size-4 shrink-0 text-primary"/>}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
