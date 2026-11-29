import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { createElement, type ReactNode } from 'react';
import { ImageResponse } from 'takumi-js/response';
import { source } from '@/lib/source';
import { appName } from '@/lib/shared';
import { brandPaths, brandViewBox } from '@/lib/brand';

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
  return createElement(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      width: '68',
      height: '68',
      viewBox: brandViewBox,
      fill: 'none',
    },
    brandPaths.map((path) =>
      createElement('path', {
        d: path.d,
        fillRule: path.fillRule,
        fill: '#ffa726',
        key: path.d,
      }),
    ),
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
          // #141414 mirrors --pc-bg from theme.css; the rasterizer cannot resolve CSS vars.
          backgroundColor: '#141414',
          backgroundImage:
            'radial-gradient(760px 440px at 82% 8%, rgb(255 120 30 / 0.12), transparent 70%)',
        },
      },
      children,
    ),
    { width: 1200, height: 630, format: 'webp' },
  );
};
