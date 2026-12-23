/**
 * The shape of every content file in src/content/.
 * A missing or misspelled field stops the build, so mistakes never reach the site.
 */
import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';
import { BOTTLE_LOOKS } from './lib/products';

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use small letters, numbers and dashes');

const ingredients = defineCollection({
  loader: file('src/content/ingredients.yaml'),
  schema: z.strictObject({
    id: slug,
    name: z.string().min(1),
    type: z.enum(['API', 'Sterile', 'Pellets']),
    monograph: z.string().optional(),
    origin: z.string().optional(),
    featured: z.number().int().positive().optional(),
    bottle: z.enum(BOTTLE_LOOKS).optional(),
  }),
});

const productGroups = defineCollection({
  loader: file('src/content/product-groups.yaml'),
  schema: z.strictObject({
    id: slug,
    order: z.number().int(),
    name: z.string().min(1),
    filter: z.string().min(1),
    origin: z.string().min(1),
    media: z.enum(['packaging', 'dairy', 'textile']),
    items: z.array(z.string().min(1)).min(1),
  }),
});

const services = defineCollection({
  loader: file('src/content/services.yaml'),
  schema: z.strictObject({
    id: slug,
    order: z.number().int(),
    name: z.string().min(1),
    text: z.string().min(1),
    tags: z.array(z.string().min(1)),
    icon: z.enum(['clock', 'flask', 'box']),
  }),
});

const partners = defineCollection({
  loader: file('src/content/partners.yaml'),
  schema: ({ image }) =>
    z.strictObject({
      id: slug,
      order: z.number().int(),
      name: z.string().min(1),
      logo: image(),
      unnamed: z.boolean().optional(),
      width: z.number().int().positive(),
      row: z.union([z.literal(1), z.literal(2)]),
    }),
});

export const collections = { ingredients, productGroups, services, partners };
