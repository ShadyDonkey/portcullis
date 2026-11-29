import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Callout } from 'fumadocs-ui/components/callout';
import { DocsBody } from 'fumadocs-ui/layouts/docs/page';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { InfoIcon } from '@phosphor-icons/react/dist/ssr';
import { Flow, Glance } from './mdx-components';
import { I } from './icons';
import type { MDXComponents } from 'mdx/types';
import type { ReactNode } from 'react';

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Step,
    Steps,
    Tab,
    Tabs,
    Glance,
    Flow,
    Callout: ({ title = 'Heads up', children, ...props }: { title?: string; children?: ReactNode }) => (
      <Callout title={title} icon={<I icon={InfoIcon} size={16} />} className="pc-callout" {...props}>
        {children}
      </Callout>
    ),
    ...components,
  } satisfies MDXComponents;
}

// for the Fumadocs integration, `wrapper` gives the content its prose styles
export default getMDXComponents({ wrapper: DocsBody });
