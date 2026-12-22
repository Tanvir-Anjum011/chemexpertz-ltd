/**
 * The products a visitor has chosen for one inquiry. The list stays in this browser tab only
 * (sessionStorage), so it survives moving between product pages and is gone when the tab closes.
 */
import { FIELD_LIMITS, MAX_PRODUCTS } from '../lib/inquiry-options';

export interface InquiryItem {
  name: string;
  quantity: string;
}

const STORAGE_KEY = 'inquiry-products';
const listeners = new Set<() => void>();
let items = read();

function isItem(value: unknown): value is InquiryItem {
  if (typeof value !== 'object' || value === null) return false;
  const { name, quantity } = value as Partial<InquiryItem>;
  return typeof name === 'string' && typeof quantity === 'string';
}

function read(): InquiryItem[] {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter(isItem).slice(0, MAX_PRODUCTS) : [];
  } catch {
    return []; // storage is blocked or damaged: start with an empty list
  }
}

function save() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage is blocked: the list still works on this page.
  }
}

function change(next: InquiryItem[]) {
  items = next;
  save();
  listeners.forEach((listener) => listener());
}

export const inquiryItems = (): readonly InquiryItem[] => items;
export const isInInquiry = (name: string) => items.some((item) => item.name === name);

/** Returns false when the list is full. */
export function addToInquiry(name: string, quantity = ''): boolean {
  if (isInInquiry(name)) return true;
  if (items.length >= MAX_PRODUCTS) return false;
  change([...items, { name, quantity: quantity.slice(0, FIELD_LIMITS.quantity) }]);
  return true;
}

export function removeFromInquiry(name: string) {
  change(items.filter((item) => item.name !== name));
}

/** Remembers a typed quantity without redrawing the form under the visitor's hands. */
export function setQuantity(name: string, quantity: string) {
  items = items.map((item) => (item.name === name ? { name, quantity } : item));
  save();
}

export const clearInquiry = () => change([]);

export function onInquiryChange(listener: () => void) {
  listeners.add(listener);
}

// Going back in the browser can show an older copy of a page: read the list again.
addEventListener('pageshow', (event) => {
  if (event.persisted) change(read());
});
