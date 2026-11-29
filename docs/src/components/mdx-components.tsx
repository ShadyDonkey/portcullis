import { Fragment } from 'react';
import { ArrowRightIcon } from '@phosphor-icons/react/dist/ssr';

export interface GlanceItem {
  label: string;
  value: string;
}

export function Glance({ items }: { items: GlanceItem[] }) {
  return (
    <div className="grid max-w-(--pc-measure) grid-cols-2 gap-px border border-fd-border bg-fd-border sm:grid-cols-4">
      {items.map((item, index) => (
        <div key={`${item.label}-${index}`} className="bg-fd-background px-4 py-3">
          <small className="mb-1 block text-xs font-medium text-fd-muted-foreground">{item.label}</small>
          <b className="text-sm font-medium text-fd-foreground">{item.value}</b>
        </div>
      ))}
    </div>
  );
}

export interface FlowNode {
  label: string;
  sub?: string;
  hot?: boolean;
}

export function Flow({ nodes }: { nodes: FlowNode[] }) {
  return (
    <div className="my-5 grid max-w-(--pc-measure) grid-cols-1 items-stretch gap-2 sm:grid-cols-[1fr_40px_1.1fr_40px_1fr] sm:items-center">
      {nodes.map((node, index) => (
        <Fragment key={`${node.label}-${index}`}>
          {index > 0 && (
            <div aria-hidden="true" className="justify-self-center self-center text-fd-muted-foreground">
              <ArrowRightIcon size={16} className="rotate-90 sm:rotate-0" />
            </div>
          )}
          <div
            className={
              node.hot
                ? 'rounded-xs border border-fd-border border-s-2 border-s-fd-primary bg-fd-card px-4 py-3'
                : 'rounded-xs border border-fd-border bg-fd-card px-4 py-3'
            }
          >
            <b className="block font-display text-[15px] font-semibold">{node.label}</b>
            {node.sub && <small className="text-xs text-fd-muted-foreground">{node.sub}</small>}
          </div>
        </Fragment>
      ))}
    </div>
  );
}
