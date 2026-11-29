import { createElement, type ReactNode } from 'react';
import { ImageResponse } from 'takumi-js/response';
import { brandPaths, brandViewBox } from '@/lib/brand';
import { appName } from '@/lib/shared';

// Takumi cannot resolve CSS variables, so these values mirror theme.css.
const colors = {
  background: '#141414',
  heading: '#efefef',
  body: '#a8a8a8',
  accent: '#ffa726',
};

const displayFont = '"Bricolage Grotesque Variable", sans-serif';
const bodyFont = '"Inter Variable", sans-serif';

function brandMark(size: number): ReactNode {
  return createElement(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      width: size,
      height: size,
      viewBox: brandViewBox,
      fill: 'none',
    },
    brandPaths.map((path) =>
      createElement('path', {
        d: path.d,
        fillRule: path.fillRule,
        fill: colors.accent,
        key: path.d,
      }),
    ),
  );
}

interface OpenGraphImageOptions {
  title: string;
  description?: string;
}

export function createOpenGraphImage({ title, description }: OpenGraphImageOptions) {
  const titleSize = title.length > 30 ? 76 : 96;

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
          padding: '72px 80px',
          backgroundColor: colors.background,
          backgroundImage:
            'radial-gradient(760px 440px at 88% 0%, rgb(255 199 102 / 0.04), transparent 70%)',
          color: colors.heading,
          fontFamily: bodyFont,
        },
      },
      createElement(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '20px' } },
        brandMark(64),
        createElement(
          'p',
          {
            style: {
              margin: 0,
              color: colors.heading,
              fontFamily: displayFont,
              fontSize: '44px',
              fontWeight: 700,
              letterSpacing: '-0.02em',
            },
          },
          appName,
        ),
      ),
      createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '28px' } },
        createElement('div', {
          style: { width: '72px', height: '6px', backgroundColor: colors.accent },
        }),
        createElement(
          'p',
          {
            style: {
              margin: 0,
              maxWidth: '1040px',
              color: colors.heading,
              fontFamily: displayFont,
              fontSize: `${titleSize}px`,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: '-0.03em',
            },
          },
          title,
        ),
        description
          ? createElement(
              'p',
              {
                style: {
                  margin: 0,
                  maxWidth: '940px',
                  color: colors.body,
                  fontFamily: bodyFont,
                  fontSize: '32px',
                  lineHeight: 1.35,
                },
              },
              description,
            )
          : null,
      ),
    ),
    { width: 1200, height: 630, format: 'png' },
  );
}

export function createLogoImage() {
  return new ImageResponse(
    createElement(
      'div',
      {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        },
      },
      brandMark(192),
    ),
    { width: 256, height: 256, format: 'png' },
  );
}
