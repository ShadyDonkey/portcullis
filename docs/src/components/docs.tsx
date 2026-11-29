import { type SerializedPageTree, useFumadocsLoader } from 'fumadocs-core/source/client';
import type { TOCItemType } from 'fumadocs-core/toc';
import type { CSSProperties } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import { Provider, type ProviderProps } from '@/components/provider';
import { baseOptions, docsLinks } from '@/lib/layout.shared';

export interface DocsProps extends ProviderProps {
  tree: SerializedPageTree;
  title: string;
  description?: string;
  toc: TOCItemType[];
  footer?: {
    className?: string;
    items: {
      previous?: { name: string; description?: string; url: string };
      next?: { name: string; description?: string; url: string };
    };
  };
}

export function Docs({ tree, title, description, toc, footer, children, ...props }: DocsProps) {
  const data = useFumadocsLoader({ tree });
  const year = new Date().getFullYear();

  return (
    <Provider {...props}>
      <DocsLayout
        {...baseOptions()}
        links={docsLinks()}
        tabs={false}
        sidebar={{
          collapsible: true,
          defaultOpenLevel: 1,
        }}
        containerProps={{
          className: 'fd-docs-container',
          style: { '--pc-year': `"${year}"` } as CSSProperties,
        }}
        tree={data.tree}
      >
        <DocsPage
          toc={toc}
          footer={{ ...footer, className: 'pc-page-footer' }}
          breadcrumb={{ className: 'pc-breadcrumb' }}
        >
          <DocsTitle>{title}</DocsTitle>
          <DocsDescription>{description}</DocsDescription>
          {children}
        </DocsPage>
      </DocsLayout>
    </Provider>
  );
}
