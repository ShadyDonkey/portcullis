import { createGetUrl } from 'fumadocs-core/source';

export const appName = 'Portcullis';
export const docsRoute = '/docs';
export const docsImageRoute = '/og/docs';

export const gitConfig = {
  user: 'ShadyDonkey',
  repo: 'portcullis',
  branch: 'main',
};

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  return getImageUrl([...page.slugs, 'image.webp'], page.locale);
}
