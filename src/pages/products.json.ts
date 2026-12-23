/** The names of all products, for the search in the navigation bar. Built in advance, like every page. */
import type { APIRoute } from 'astro';
import { getProductPages } from '../lib/content';
import { productPath } from '../lib/products';
import type { SearchableProduct } from '../scripts/product-search';

export const GET: APIRoute = async () => {
  const pages = await getProductPages();
  const products: SearchableProduct[] = pages.map((page) =>
    page.kind === 'ingredient'
      ? { name: page.ingredient.name, path: productPath(page.id), tag: page.ingredient.monograph }
      : { name: page.name, path: productPath(page.id), tag: page.group.filter },
  );
  return Response.json(products);
};
