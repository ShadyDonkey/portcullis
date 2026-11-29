import { navigate } from 'astro:transitions/client';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/astro';
import DefaultSearchDialog from 'fumadocs-ui/components/dialog/search-default';

export interface ProviderProps {
  /** `Astro.url.pathname` */
  pathname: string;
  /** `Astro.params` record from Astro */
  params: Record<string, string | undefined>;
  children?: ReactNode;
}

export function Provider({ pathname, params, children }: ProviderProps) {
  return (
    <RootProvider
      pathname={pathname}
      params={params}
      navigate={navigate}
      theme={{ enabled: false }}
      search={{
        SearchDialog: (props) => <DefaultSearchDialog type="static" api="/api/search" {...props} />,
      }}
    >
      {children}
    </RootProvider>
  );
}
