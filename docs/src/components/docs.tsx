import { type SerializedPageTree, useFumadocsLoader } from 'fumadocs-core/source/client';
import type { TOCItemType } from 'fumadocs-core/toc';
import type { CSSProperties } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import { Provider, type ProviderProps } from '@/components/provider';
import { baseOptions } from '@/lib/layout.shared';

export interface DocsProps extends ProviderProps {
  tree: SerializedPageTree;
  title: string;
  description?: string;
  toc: TOCItemType[];
  footer?: {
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
        tabs={false}
        sidebar={{
          collapsible: true,
          defaultOpenLevel: 1,
          footer: (
            <p className="px-1 pb-1 text-xs text-fd-muted-foreground">
              &copy; {year} Shady Donkey. AGPL-3.0.
            </p>
          ),
        }}
        containerProps={{
          className: 'fd-docs-container',
          style: { '--pc-year': `"${year}"` } as CSSProperties,
        }}
        tree={data.tree}
      >
        <DocsPage toc={toc} footer={footer}>
          <DocsTitle>{title}</DocsTitle>
          <DocsDescription>{description}</DocsDescription>
          {children}
        </DocsPage>
      </DocsLayout>
    </Provider>
  );
}
