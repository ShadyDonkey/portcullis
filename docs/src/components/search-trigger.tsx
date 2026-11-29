import type { FC } from 'react';
import { useSearchContext } from 'fumadocs-ui/contexts/search';
import { SearchTrigger, type FullSearchTriggerProps, type SearchTriggerProps } from 'fumadocs-ui/layouts/shared/slots/search-trigger';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr';
import { I } from '@/components/icons';

/* One search box for the docs sidebar and the homepage header: flat surface,
   hairline border, Phosphor magnifying glass, hotkey chips. overrides.css
   pins the radius on [data-search-full] so the home header's rounded-full
   class cannot win. The icon-only mobile trigger stays Fumadocs' default:
   swapping its icon means reimplementing how the dialog opens. */

function SearchTriggerFull({ className, hideIfDisabled, ...props }: FullSearchTriggerProps) {
  const { enabled, hotKey, setOpenSearch } = useSearchContext();
  if (hideIfDisabled && !enabled) return null;
  return (
    <button
      type="button"
      data-search-full=""
      onClick={() => setOpenSearch(true)}
      className={`inline-flex items-center gap-2 rounded-lg border bg-fd-secondary/50 p-1.5 ps-2.5 text-sm text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground ${className ?? ''}`}
      {...props}
    >
      <I icon={MagnifyingGlassIcon} size={16} />
      Search
      <span className="ms-auto inline-flex gap-0.5">
        {hotKey.map((key, index) => (
          <kbd key={index} className="rounded-md border bg-fd-background px-1.5">
            {key.display}
          </kbd>
        ))}
      </span>
    </button>
  );
}

export const searchTriggerSlots: {
  sm: FC<SearchTriggerProps>;
  full: FC<FullSearchTriggerProps>;
} = {
  sm: SearchTrigger,
  full: SearchTriggerFull,
};
