/** Small, pure helpers for product data. Tested in tests/unit/products.test.ts. */
export type IngredientType = 'API' | 'Sterile' | 'Pellets';

/** The rendered bottles in src/assets/bottles/. Pictures only: they say nothing about the real product. */
export const BOTTLE_LOOKS = [
  'amber',
  'gold',
  'green',
  'blue',
  'coral',
  'pellets',
  'powder',
] as const;
export type BottleLook = (typeof BOTTLE_LOOKS)[number];

export interface Ingredient {
  id: string;
  name: string;
  type: IngredientType;
  monograph?: string | undefined;
  origin?: string | undefined;
  featured?: number | undefined;
  bottle?: BottleLook | undefined;
}

/** An ingredient with its place in the A to Z list and the look of its bottle. */
export interface NumberedIngredient extends Ingredient {
  number: string;
  bottle: BottleLook;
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

export function numberIngredients(ingredients: Ingredient[]): NumberedIngredient[] {
  return [...ingredients]
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'en'))
    .map((item, index) => ({
      ...item,
      number: String(index + 1).padStart(2, '0'),
      bottle: item.bottle ?? (item.type === 'Pellets' ? 'pellets' : 'powder'),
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

/**
 * Sets a name in up to three lines so that its letters can be as large as possible on a label. The size is
 * a share of the bottle's width, in percent.
 */
export function labelLines(name: string): { lines: string[]; size: number } {
  const words = name.split(' ');
  let best = { lines: [name], size: 0 };
  const tryLines = (done: string[], rest: string[]) => {
    if (rest.length === 0) {
      const longest = Math.max(...done.map((line) => line.length));
      const size = Math.min(12, 104 / longest, 34 / done.length);
      if (size > best.size + 0.2) best = { lines: done, size };
      return;
    }
    if (done.length === 3) return;
    for (let count = 1; count <= rest.length; count++) {
      tryLines([...done, rest.slice(0, count).join(' ')], rest.slice(count));
    }
  };
  tryLines([], words);
  return { lines: best.lines, size: Math.max(5, Math.round(best.size)) };
}

/** The products shown in the hero animation, in their chosen order. */
export const featuredIngredients = (items: NumberedIngredient[]) =>
  items
    .filter((item) => item.featured !== undefined)
    .sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0));
