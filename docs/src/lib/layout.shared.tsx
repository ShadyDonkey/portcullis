import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';

// The mockup's nav is rendered by SiteNav.astro for every page, so both
// Fumadocs layout headers are disabled here.
export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      enabled: false,
    },
    themeSwitch: { enabled: false },
    searchToggle: { enabled: false },
  };
}
