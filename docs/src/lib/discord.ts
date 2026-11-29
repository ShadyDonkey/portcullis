import { docsRoute, gitConfig, logoImageRoute } from '@/lib/shared';

const MAX_BYTES = 3_000;
const MAX_MEDIA_URL_LENGTH = 2_048;
const MAX_BUTTON_URL_LENGTH = 512;

interface ComponentEmbedOptions {
  title: string;
  description?: string;
  imageUrl: string;
  site: URL;
}

function siteMediaUrl(value: string, site: URL): string {
  const url = new URL(value, site);
  if (url.protocol !== 'https:' || url.origin !== site.origin) {
    throw new Error(`Discord embed media URL must use the site origin: ${value}`);
  }
  if (url.toString().length > MAX_MEDIA_URL_LENGTH) {
    throw new Error(`Discord embed media URL exceeds ${MAX_MEDIA_URL_LENGTH} characters: ${value}`);
  }
  return url.toString();
}

function buttonUrl(value: string, site: URL): string {
  const url = new URL(value, site);
  if (url.protocol !== 'https:') {
    throw new Error(`Discord embed button URL must use HTTPS: ${value}`);
  }
  if (url.toString().length > MAX_BUTTON_URL_LENGTH) {
    throw new Error(`Discord embed button URL exceeds ${MAX_BUTTON_URL_LENGTH} characters: ${value}`);
  }
  return url.toString();
}

export function serializeComponentEmbed({
  title,
  description,
  imageUrl,
  site,
}: ComponentEmbedOptions): string {
  const documentationUrl = buttonUrl(docsRoute, site);
  const githubUrl = buttonUrl(`https://github.com/${gitConfig.user}/${gitConfig.repo}`, site);
  const content = description ? `# ${title}\n${description}` : `# ${title}`;
  const payload = {
    component: {
      type: 17,
      accent_color: 0xffa726,
      components: [
        {
          type: 9,
          components: [{ type: 10, content }],
          accessory: {
            type: 11,
            media: { url: siteMediaUrl(logoImageRoute, site) },
          },
        },
        {
          type: 12,
          items: [{ media: { url: siteMediaUrl(imageUrl, site) } }],
        },
        // { type: 14, spacing: 1 },
        {
          type: 1,
          components: [
            // { type: 2, style: 5, url: documentationUrl, label: 'Documentation' },
            { type: 2, style: 5, url: documentationUrl, label: 'Getting started' },
            { type: 2, style: 5, url: githubUrl, label: 'GitHub' },
          ],
        },
      ],
    },
  };

  const json = JSON.stringify(payload).replace(/</g, '\\u003c');
  const byteLength = new TextEncoder().encode(json).byteLength;
  if (byteLength > MAX_BYTES) {
    throw new Error(
      `Discord component embed for "${title}" is ${byteLength} bytes, over the ${MAX_BYTES} byte limit.`,
    );
  }
  return json;
}
