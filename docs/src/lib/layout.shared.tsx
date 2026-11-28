import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { GithubLogo } from '@phosphor-icons/react/dist/ssr';
import { Wordmark } from '@/components/wordmark';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <Wordmark />,
      url: '/',
    },
    links: [
      {
        text: 'Docs',
        url: '/docs',
        active: 'none',
      },
      {
        type: 'icon',
        url: 'https://github.com/ShadyDonkey/portcullis',
        icon: <GithubLogo size={16} aria-hidden="true" />,
        label: 'GitHub',
        text: 'GitHub',
        external: true,
        on: 'nav',
      },
    ],
    themeSwitch: { enabled: false },
  };
}
