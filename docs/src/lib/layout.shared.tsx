import type { BaseLayoutProps, LinkItemType } from 'fumadocs-ui/layouts/shared';
import { DiscordLogoIcon, GithubLogoIcon } from '@phosphor-icons/react/dist/ssr';
import { Wordmark } from '@/components/wordmark';
import { searchTriggerSlots } from '@/components/search-trigger';

export const navLinks: LinkItemType[] = [
  {
    type: 'main',
    text: 'Docs',
    url: '/docs',
    active: 'none',
  },
  {
    type: 'icon',
    url: 'https://github.com/ShadyDonkey/portcullis',
    icon: <GithubLogoIcon size={16} aria-hidden="true" />,
    label: 'GitHub',
    text: 'GitHub',
    external: true,
    on: 'nav',
  },
  {
    type: 'icon',
    url: 'https://discord.gg/TeqtQ67HMY',
    icon: <DiscordLogoIcon size={16} aria-hidden="true" />,
    label: 'Discord',
    text: 'Discord',
    external: true,
    on: 'nav',
  },
];

/* The docs sidebar is the page tree; a Docs link pointing back at the docs
   root would only repeat it. The homepage header keeps the full set. */
export function docsLinks(): LinkItemType[] {
  return navLinks.filter((item) => !(item.type === 'main' && item.text === 'Docs'));
}

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <Wordmark />,
      url: '/',
    },
    links: navLinks,
    themeSwitch: { enabled: false },
    slots: {
      searchTrigger: searchTriggerSlots,
    },
  };
}
