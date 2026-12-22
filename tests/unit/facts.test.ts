/**
 * Guards against invented facts: everything the site states about products, partners and the company must
 * be written in docs/COMPANY_FACTS.md, and nothing from its product list may be missing.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { company } from '../../src/config/company';

const facts = readFileSync('docs/COMPANY_FACTS.md', 'utf8');

/** Reads our simple content files: a list of blocks with "key: value" lines and one list of items. */
function read<T>(name: string): T[] {
  const blocks = readFileSync(`src/content/${name}.yaml`, 'utf8').split(/^- /m).slice(1);
  return blocks.map((block) => {
    const entry: Record<string, string | string[]> = {};
    for (const [, key, value] of block.matchAll(/^(?: {2})?(\w+): (.+)$/gm)) entry[key!] = value!;
    const items = [...block.matchAll(/^ {4}- (.+)$/gm)].map(([, item]) => item!);
    if (items.length) entry['items'] = items;
    return entry as T;
  });
}
const section = (title: string) => {
  const start = facts.indexOf(title);
  const end = facts.indexOf('\n#', start + title.length);
  return facts.slice(start, end < 0 ? undefined : end);
};

describe('facts', () => {
  it('lists exactly the APIs of the facts file, with the same monograph and origin', () => {
    const documented = [
      ...section('### Active pharmaceutical ingredients').matchAll(
        /^\s*\d+\. (.+?)(?: — ([A-Z/]+), (.+))?$/gm,
      ),
    ].map(([, name, monograph, origin]) => ({ name, monograph, origin }));
    const shown = read<{ name: string; monograph?: string; origin?: string }>('ingredients').map(
      ({ name, monograph, origin }) => ({ name, monograph, origin }),
    );
    const byName = (a: { name: string | undefined }, b: { name: string | undefined }) =>
      (a.name ?? '').localeCompare(b.name ?? '');
    expect(documented).toHaveLength(64);
    expect(shown.sort(byName)).toEqual(documented.sort(byName));
  });

  it('lists exactly the other products, with the same origin', () => {
    const titles = {
      packaging: '### Pharma packaging materials',
      dairy: '### Dairy products',
      textile: '### Basic chemicals',
    } as const;
    for (const group of read<{ id: keyof typeof titles; origin: string; items: string[] }>(
      'product-groups',
    )) {
      const text = section(titles[group.id]);
      expect(text).toContain(`(origin ${group.origin})`);
      const documented = [...text.matchAll(/^- (.+)$/gm)].map(([, name]) => name);
      expect(group.items).toEqual(documented);
    }
  });

  it('names only partners of the company profile', () => {
    const partners = read<{ name: string; unnamed?: boolean }>('partners');
    expect(partners).toHaveLength(37);
    const text = section('## Partners').toLowerCase();
    for (const { name, unnamed } of partners) {
      if (unnamed) continue;
      const first = name.toLowerCase().split(' ')[0]!;
      expect(text, name).toContain(first);
    }
  });

  it('shows only documented contact details, people, countries and slogans', () => {
    const digits = (text: string) => text.replace(/\D/g, '');
    for (const { label, href } of company.phones) {
      expect(facts).toContain(label);
      expect(digits(href)).toBe(digits(label));
    }
    for (const email of company.emails) expect(facts).toContain(email);
    for (const country of company.countries) expect(section('## Worldwide')).toContain(country);
    for (const line of company.slogan) expect(facts).toContain(line);
    expect(facts).toContain(company.address);
    expect(facts).toContain(company.managingDirector);
    expect(facts).toContain(company.tagline);
    expect(facts).toContain(String(company.founded));
  });
});
