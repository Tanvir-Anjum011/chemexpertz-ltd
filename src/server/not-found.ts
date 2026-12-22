/**
 * Answers "not found". It takes the place of Astro's picture resizer in the finished site (astro.config.mjs):
 * our pictures are made while building, and resizing on request would let anyone keep the server busy.
 */
import type { APIRoute } from 'astro';

export const prerender = false;

export const ALL: APIRoute = () => new Response('Not found', { status: 404 });
