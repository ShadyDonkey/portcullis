import type { APIRoute } from 'astro';
import { createLogoImage } from '@/lib/open-graph';

export const prerender = true;

export const GET: APIRoute = () => createLogoImage();
