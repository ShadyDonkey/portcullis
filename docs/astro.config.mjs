// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import fumadocs, { serializeSitemap } from '@fumadocs/astro';
import sitemap from '@astrojs/sitemap';

const site = 'https://portcullisgw.com';

export default defineConfig({
  site,
  integrations: [
    fumadocs({
      components: './src/components/mdx.tsx',
      includeProcessedMarkdown: true,
      rehypeCodeOptions: {
        themes: { light: 'vitesse-dark', dark: 'vitesse-dark' },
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
