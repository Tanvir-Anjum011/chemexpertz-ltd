/** Small, pure helpers for product data. Tested in tests/unit/products.test.ts. */
export type IngredientType = 'API' | 'Sterile' | 'Pellets';

export interface Ingredient {
  id: string;
  name: string;
  type: IngredientType;
  monograph?: string | undefined;
  origin?: string | undefined;
  featured?: number | undefined;
  colour?: string | undefined;
}

/** An ingredient with its place in the A to Z list and its drawing colour. */
export interface NumberedIngredient extends Ingredient {
  number: string;
  colour: string;
}

export interface Fact {
  key: 'monograph' | 'group' | 'origin' | 'samples';
  label: string;
  value: string;
  note: string;
}

/** Shown when the company has not stated a monograph or origin. */
const NOT_STATED = { value: 'On request', note: 'Confirmed when you ask' };

const PHARMACOPOEIAS: Record<string, string> = {
  BP: 'British',
  USP: 'United States',
  EP: 'European',
};

/** Writes out the letters of a monograph: "BP/USP" is in the British and United States pharmacopoeias. */
export function explainMonograph(monograph: string) {
  if (monograph === 'INN') return 'International nonproprietary name';
  const names = monograph.split('/').map((code) => PHARMACOPOEIAS[code]);
  if (names.includes(undefined)) return '';
  return names.length === 1 ? `${names[0]} pharmacopoeia` : `${names.join(' and ')} pharmacopoeias`;
}

const spaced = (value: string) => value.replaceAll('/', ' / ');

export function originFact(origin: string | undefined): Fact {
  const note = origin?.includes('/') ? 'Countries of origin' : 'Country of origin';
  const text = origin ? { value: spaced(origin), note } : NOT_STATED;
  return { key: 'origin', label: 'Origin', ...text };
}

export const SAMPLES_FACT: Fact = {
  key: 'samples',
  label: 'Samples',
  value: 'Available',
  note: 'Before purchase',
};

/** What the company states about an ingredient, in the order it is shown. */
export function ingredientFacts(item: Pick<Ingredient, 'monograph' | 'origin'>): Fact[] {
  const { monograph } = item;
  const text = monograph
    ? { value: spaced(monograph), note: explainMonograph(monograph) }
    : NOT_STATED;
  return [{ key: 'monograph', label: 'Monograph', ...text }, originFact(item.origin), SAMPLES_FACT];
}

/** Off-white powder shades, for the drawings only. They say nothing about the real product. */
const POWDER_COLOURS = ['#F4F3EE', '#EFEDE4', '#F2F0E8', '#ECEAE0', '#F5F4EF', '#EEE9DA'];

export function numberIngredients(ingredients: Ingredient[]): NumberedIngredient[] {
  return [...ingredients]
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'en'))
    .map((item, index) => ({
      ...item,
      number: String(index + 1).padStart(2, '0'),
      colour: item.colour ?? POWDER_COLOURS[index % POWDER_COLOURS.length]!,
    }));
}

/** Turns a product name into the last part of its web address: "Milk Fat" becomes "milk-fat". */
export const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const productPath = (id: string) => `/products/${id}`;

/** The short code under each vial, for example "31 / Pellets". */
export const productCode = (item: NumberedIngredient) => `${item.number} / ${item.type}`;

/** Splits a name over two lines, after the first word. */
export function nameLines(name: string): [string, string] {
  const space = name.indexOf(' ');
  return space < 0 ? [name, ''] : [name.slice(0, space), name.slice(space + 1)];
}

/** The products shown in the hero animation, in their chosen order. */
export const featuredIngredients = (items: NumberedIngredient[]) =>
  items
    .filter((item) => item.featured !== undefined)
    .sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0));
