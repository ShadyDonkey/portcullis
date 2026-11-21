import { createGetUrl } from 'fumadocs-core/source';

export const appName = 'Portcullis';
export const docsRoute = '/docs';
export const docsImageRoute = '/og/docs';

export const gitConfig = {
  user: 'ShadyDonkey',
  repo: 'portcullis',
  branch: 'main',
};

export const installCommand = `docker run -d --name portcullis \\
  --restart unless-stopped \\
  -v $(pwd)/data:/app/data \\
  -e DISCORD_TOKEN=your-bot-token \\
  ghcr.io/shadydonkey/portcullis:latest`;

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  return getImageUrl([...page.slugs, 'image.webp'], page.locale);
}
