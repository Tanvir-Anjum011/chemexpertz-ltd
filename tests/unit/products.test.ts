import { describe, expect, it } from 'vitest';
import {
  featuredIngredients,
  nameLines,
  numberIngredients,
  productCode,
  slugify,
} from '../../src/lib/products';
import { matchProducts } from '../../src/scripts/product-search';

const list = numberIngredients([
  { id: 'nystatin', name: 'Nystatin', type: 'API', featured: 2 },
  { id: 'cod-liver-oil', name: 'Cod Liver Oil', type: 'API', colour: '#D9A441' },
  { id: 'itraconazole-pellets', name: 'Itraconazole Pellets', type: 'Pellets', featured: 1 },
]);

describe('products', () => {
  it('sorts by name and numbers the result', () => {
    expect(list.map((item) => `${item.number} ${item.name}`)).toEqual([
      '01 Cod Liver Oil',
      '02 Itraconazole Pellets',
      '03 Nystatin',
    ]);
  });

  it('keeps a chosen colour and gives the others a default', () => {
    expect(list[0]?.colour).toBe('#D9A441');
    expect(list[1]?.colour).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('orders featured products by their position', () => {
    expect(featuredIngredients(list).map((item) => item.id)).toEqual([
      'itraconazole-pellets',
      'nystatin',
    ]);
  });

  it('builds the product code and splits names after the first word', () => {
    expect(productCode(list[1]!)).toBe('02 / Pellets');
    expect(nameLines('Cod Liver Oil')).toEqual(['Cod', 'Liver Oil']);
    expect(nameLines('Nystatin')).toEqual(['Nystatin', '']);
  });

  it('makes web addresses from names', () => {
    expect(slugify('Nasal Bottle with Pump & Actuator')).toBe('nasal-bottle-with-pump-actuator');
    expect(slugify('Stable Bleaching Powder (Calcium Hypochlorite 34–36%)')).toBe(
      'stable-bleaching-powder-calcium-hypochlorite-34-36',
    );
  });

  it('suggests names that start with the text first, and at most six', () => {
    const names = ['Esomeprazole', 'Omeprazole', 'Omadacycline', 'Nystatin'];
    const products = names.map((name) => ({ name, path: '' }));
    const found = (text: string) => matchProducts(products, text).map(({ name }) => name);
    expect(found(' OME ')).toEqual(['Omeprazole', 'Esomeprazole']);
    expect(found('')).toEqual([]);
    const many = Array.from({ length: 9 }, (_, index) => ({ name: `Acid ${index}`, path: '' }));
    expect(matchProducts(many, 'acid')).toHaveLength(6);
  });
});
