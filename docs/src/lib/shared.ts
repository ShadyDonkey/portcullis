import { createGetUrl } from 'fumadocs-core/source';

export const appName = 'Portcullis';
export const docsRoute = '/docs';
export const homeImageRoute = '/og/image.png';
export const logoImageRoute = '/brand/logo.png';
export const docsImageRoute = '/og/docs';

export const gitConfig = {
  user: 'ShadyDonkey',
  repo: 'portcullis',
  branch: 'main',
};

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  return getImageUrl([...page.slugs, 'image.png'], page.locale);
}
