/** Reads the content files. Pages and the inquiry endpoint use these, never the files directly. */
import { getCollection } from 'astro:content';
import { numberIngredients } from './products';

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

/** Every product name the contact form may send. */
export async function getProductNames() {
  const [ingredients, groups] = await Promise.all([getIngredients(), getProductGroups()]);
  return [...ingredients.map((item) => item.name), ...groups.flatMap((group) => group.items)];
}
