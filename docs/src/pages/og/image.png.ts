import type { APIRoute } from 'astro';
import { heroContent, heroHeadline } from '@/components/home/content';
import { createOpenGraphImage } from '@/lib/open-graph';

export const prerender = true;

export const GET: APIRoute = () =>
  createOpenGraphImage({
    title: heroHeadline,
    description: heroContent.subline,
  });
