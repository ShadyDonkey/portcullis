import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { createElement, type ReactNode } from 'react';
import { ImageResponse } from 'takumi-js/response';
import { source } from '@/lib/source';
import { appName } from '@/lib/shared';

export const prerender = true;

export const getStaticPaths = (() => {
  return source.getPages().map((page) => ({
    params: { slug: decodeURI(page.slugs.join('/')) || undefined },
    props: { page },
  }));
}) satisfies GetStaticPaths;

// Bricolage is requested by family name; takumi reads TTF/OTF only and the
// installed Fontsource files are woff2, so its built-in face renders the text.
function shield(): ReactNode {
  const bar = (x: number, height: number) =>
    createElement('path', {
      d: `M${x} 12h3.4v${height}l-1.7 4-1.7-4z`,
      fill: 'url(#og-g)',
      key: `b${x}`,
    });

  return createElement(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      width: '68',
      height: '68',
      viewBox: '0 0 64 64',
      fill: 'none',
    },
    createElement(
      'defs',
      null,
      createElement(
        'linearGradient',
        { id: 'og-gd', x1: '0', y1: '0', x2: '0', y2: '1' },
        createElement('stop', { offset: '0', stopColor: '#ffa63d' }),
        createElement('stop', { offset: '1', stopColor: '#e2501a' }),
      ),
      createElement(
        'linearGradient',
        { id: 'og-g', x1: '0', y1: '0', x2: '0', y2: '1' },
        createElement('stop', { offset: '0', stopColor: '#ffc766' }),
        createElement('stop', { offset: '1', stopColor: '#ff6b2c' }),
      ),
    ),
    createElement('path', { d: 'M8 3h48l5 5v30L32 61 3 38V8z', fill: 'url(#og-gd)' }),
    createElement('path', {
      d: 'M8 3h48l5 5',
      fill: 'none',
      stroke: '#ffd9a0',
      strokeOpacity: '.55',
      strokeWidth: '1.2',
    }),
    createElement('path', { d: 'M12 12h40v24L32 52 12 36z', fill: '#0c0a09' }),
    bar(17, 22),
    bar(24, 26),
    bar(30.3, 30),
    bar(36.6, 26),
    bar(43.6, 22),
    createElement('rect', { x: '12', y: '20', width: '40', height: '3', fill: 'url(#og-g)' }),
  );
}

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({ props: { page } }) => {
  const children = [
    createElement(
      'div',
      { style: { display: 'flex', alignItems: 'center', gap: '1rem' } },
      shield(),
      createElement(
        'p',
        {
          style: {
            margin: 0,
            fontSize: '38px',
            fontWeight: 700,
            color: '#f5efe6',
            fontFamily: '"Bricolage Grotesque Variable", sans-serif',
          },
        },
        appName,
      ),
    ),
    createElement(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '1.25rem' } },
      createElement(
        'p',
        {
          style: {
            margin: 0,
            fontSize: '66px',
            lineHeight: 1.05,
            fontWeight: 800,
            maxWidth: '980px',
            fontFamily: '"Bricolage Grotesque Variable", sans-serif',
          },
        },
        page.data.title,
      ),
      page.data.description
        ? createElement(
            'p',
            {
              style: {
                margin: 0,
                fontSize: '28px',
                lineHeight: 1.3,
                color: '#a89f94',
                maxWidth: '900px',
              },
            },
            page.data.description,
          )
        : null,
    ),
  ];

  return new ImageResponse(
    createElement(
      'div',
      {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '4.5rem 5rem',
          backgroundColor: '#0c0a09',
          backgroundImage:
            'radial-gradient(760px 440px at 82% 8%, rgb(255 120 30 / 0.12), transparent 70%)',
        },
      },
      children,
    ),
    { width: 1200, height: 630, format: 'webp' },
  );
};
