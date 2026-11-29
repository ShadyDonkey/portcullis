// @ts-check
import { defineConfig } from 'astro/config';
import { createCssVariablesTheme } from 'shiki/core';
import tailwindcss from '@tailwindcss/vite';
import fumadocs, { serializeSitemap } from '@fumadocs/astro';
import sitemap from '@astrojs/sitemap';

const site = 'https://portcullisgw.com';

/* Token colors resolve against the --shiki-* mapping in src/styles/theme.css. */
const syntaxTheme = createCssVariablesTheme({ fontStyle: false });

/* Keys and properties (TOML, JSON, YAML) and TOML table names such as
   [bridges.jetstream] are scoped in ways the stock theme leaves on the
   plain foreground or the keyword channel; route them to their own tokens
   in src/styles/theme.css. */
syntaxTheme.tokenColors = [
  {
    scope: ['variable.other.key', 'support.type.property-name', 'entity.name.tag.yaml'],
    settings: { foreground: 'var(--pc-syntax-key)' },
  },
  {
    scope: ['entity.name.section'],
    settings: { foreground: 'var(--pc-syntax-function)' },
  },
  ...(syntaxTheme.tokenColors ?? []),
];

export default defineConfig({
  site,
  integrations: [
    fumadocs({
      components: './src/components/mdx.tsx',
      includeProcessedMarkdown: true,
      rehypeCodeOptions: {
        /* Fumadocs types `themes` as builtin theme names; shiki accepts any
           registration, so this is the one place a cast is needed. */
        themes: /** @type {{ light: import('shiki').BuiltinTheme; dark: import('shiki').BuiltinTheme }} */ ({
          light: syntaxTheme,
          dark: syntaxTheme,
        }),
        defaultColor: false,
        addLanguageClass: true,
      },
    }),
    sitemap({
      serialize: serializeSitemap,
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
