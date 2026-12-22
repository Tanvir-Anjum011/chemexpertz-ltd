/** Reads the content files. Pages and the inquiry endpoint use these, never the files directly. */
import { getCollection } from 'astro:content';
import { numberIngredients, slugify } from './products';

export async function getIngredients() {
  const entries = await getCollection('ingredients');
  return numberIngredients(entries.map((entry) => entry.data));
}

export async function getProductGroups() {
  const entries = await getCollection('productGroups');
  return entries.map((entry) => entry.data).sort((a, b) => a.order - b.order);
}

export async function getServices() {
  const entries = await getCollection('services');
  return entries.map((entry) => entry.data).sort((a, b) => a.order - b.order);
}

export async function getPartners() {
  const entries = await getCollection('partners');
  return entries.map((entry) => entry.data).sort((a, b) => a.order - b.order);
}

/** One entry per product page: every API and every item of the other product groups. */
export async function getProductPages() {
  const [ingredients, groups] = await Promise.all([getIngredients(), getProductGroups()]);
  const pages = [
    ...ingredients.map((ingredient) => ({
      kind: 'ingredient' as const,
      id: ingredient.id,
      ingredient,
    })),
    ...groups.flatMap((group) =>
      group.items.map((name) => ({ kind: 'item' as const, id: slugify(name), name, group })),
    ),
  ];
  const ids = pages.map((page) => page.id);
  const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
  if (repeated) throw new Error(`Two products share the web address /products/${repeated}`);
  return pages;
}

/** Every product name the contact form may send. */
export async function getProductNames() {
  const [ingredients, groups] = await Promise.all([getIngredients(), getProductGroups()]);
  return [...ingredients.map((item) => item.name), ...groups.flatMap((group) => group.items)];
}
