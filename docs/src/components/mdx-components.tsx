import { Fragment, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react';

export interface GlanceItem {
  label: string;
  value: string;
}

export function Glance({ items }: { items: GlanceItem[] }) {
  return (
    <div className="pc-glance">
      {items.map((item, index) => (
        <div key={`${item.label}-${index}`}>
          <small>{item.label}</small>
          <b>{item.value}</b>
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
    <div className="pc-flow">
      {nodes.map((node, index) => (
        <Fragment key={`${node.label}-${index}`}>
          {index > 0 && <div className="ar" aria-hidden="true" />}
          <div className={node.hot ? 'dn hot' : 'dn'}>
            <b>{node.label}</b>
            {node.sub && <small>{node.sub}</small>}
          </div>
        </Fragment>
      ))}
    </div>
  );
}

export function HeadsUp({
  title = 'Heads up',
  children,
}: {
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div className="pc-callout">
      <b className="pc-callout-title">{title}</b>
      <div>{children}</div>
    </div>
  );
}

function titleFrom(props: { title?: string; 'data-title'?: string; children?: ReactNode }): string {
  if (props.title) return props.title;
  if (props['data-title']) return props['data-title'];
  const child = props.children;
  if (child && !Array.isArray(child) && typeof child === 'object' && 'props' in child) {
    const inner = (child as ReactElement<{ 'data-title'?: string; className?: string }>).props;
    if (inner['data-title']) return inner['data-title'];
    const match = /language-([a-z0-9]+)/.exec(inner.className ?? '');
    if (match) return TITLE_BY_LANG[match[1]] ?? `${match[1]}.txt`;
  }
  return 'example';
}

const TITLE_BY_LANG: Record<string, string> = {
  toml: 'config.toml',
  bash: 'shell',
  sh: 'shell',
  shell: 'shell',
  yaml: 'compose.yaml',
  yml: 'compose.yaml',
  go: 'example.go',
  http: 'request',
  json: 'event.json',
};

// Sätteri drops code fence meta in this setup, so every code block gets an
// explicit title bar from the MDX `pre` component instead.
export function CodeFigure({
  children,
  title,
  className,
  style,
  ...props
}: ComponentProps<'pre'>) {
  const [copied, setCopied] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);
  const label = titleFrom({ title, children, 'data-title': (props as Record<string, unknown>)['data-title'] as string | undefined });

  const copy = () => {
    const text = preRef.current?.textContent ?? '';
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      done();
    }
  };

  return (
    <figure className="pc-code shiki" style={style} {...props}>
      <figcaption>
        {label}
        <button type="button" className="pc-copy" data-copy onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <pre ref={preRef} className={className}>
        {children}
      </pre>
    </figure>
  );
}
