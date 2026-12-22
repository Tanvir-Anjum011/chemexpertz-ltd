/** Checks and cleans an inquiry. Nothing sent by the browser is trusted. */
import { z } from 'astro/zod';
import { FIELD_LIMITS, MAX_PRODUCTS, OTHER_PRODUCT } from '../../lib/inquiry-options';

/**
 * These remove control characters and invisible marks, so a field can never add its own email header, hide
 * text or turn its direction around. The two joiners (200C, 200D) stay, because Bangla spelling needs them.
 */
const singleLine = (value: string) =>
  value.replace(/[[\p{Cc}\p{Cf}\u2028\u2029]--[\u200C\u200D]]+/gv, ' ').trim();
const multiLine = (value: string) =>
  value
    .replace(/\r\n?/g, '\n')
    .replace(/[[\p{Cc}\p{Cf}]--[\n\t\u200C\u200D]]+/gv, '')
    .trim();

const line = (limit: number, tooLong: string) =>
  z.string().transform(singleLine).pipe(z.string().max(limit, tooLong));

const PHONE = /^[+(]?\d[\d\s()./-]{4,}$/;

const schema = z.object({
  name: line(FIELD_LIMITS.name, 'Please use a shorter name.').pipe(
    z.string().min(1, 'Please add your name.'),
  ),
  company: line(FIELD_LIMITS.company, 'Please use a shorter company name.'),
  email: z
    .string()
    .trim()
    .max(FIELD_LIMITS.email, 'Please add a valid email address.')
    .pipe(z.email('Please add a valid email address.')),
  phone: line(FIELD_LIMITS.phone, 'Please check the phone number.').refine(
    (value) => value === '' || PHONE.test(value),
    'Please check the phone number.',
  ),
  products: z
    .array(
      z.object({
        name: z.string(),
        quantity: line(FIELD_LIMITS.quantity, 'Please use a shorter quantity.'),
      }),
    )
    .max(MAX_PRODUCTS, `Please choose up to ${MAX_PRODUCTS} products.`),
  samples: z.boolean(),
  country: line(FIELD_LIMITS.country, 'Please use a shorter country name.'),
  message: z
    .string()
    .transform(multiLine)
    .pipe(z.string().max(FIELD_LIMITS.message, 'Please use a shorter message.')),
});

export type Inquiry = z.infer<typeof schema>;
export type InquiryProduct = Inquiry['products'][number];
export type FieldErrors = Partial<Record<keyof Inquiry, string>>;
export type ValidationResult = { ok: true; inquiry: Inquiry } | { ok: false; errors: FieldErrors };

const asText = (value: FormDataEntryValue | null | undefined) =>
  typeof value === 'string' ? value : '';

/**
 * The form sends one "product" and one "quantity" for each line. Empty lines are dropped and
 * a product named twice becomes one line. A quantity without a product counts as "Other".
 */
function readProducts(form: FormData): InquiryProduct[] {
  const quantities = form.getAll('quantity');
  const products = new Map<string, string>();
  form.getAll('product').forEach((entry, index) => {
    const quantity = asText(quantities[index]).trim();
    const name = asText(entry) || (quantity ? OTHER_PRODUCT : '');
    if (name) products.set(name, products.get(name) || quantity);
  });
  return [...products].map(([name, quantity]) => ({ name, quantity }));
}

export function validateInquiry(form: FormData, productNames: string[]): ValidationResult {
  const text = (field: string) => asText(form.get(field));
  const result = schema.safeParse({
    name: text('name'),
    company: text('company'),
    email: text('email'),
    phone: text('phone'),
    products: readProducts(form),
    samples: text('samples') === 'yes',
    country: text('country'),
    message: text('message'),
  });

  if (!result.success) {
    const errors: FieldErrors = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof Inquiry;
      errors[field] ??= issue.message;
    }
    return { ok: false, errors };
  }

  const allowed = new Set([OTHER_PRODUCT, ...productNames]);
  if (result.data.products.some((product) => !allowed.has(product.name))) {
    return { ok: false, errors: { products: 'Please choose products from the list.' } };
  }
  return { ok: true, inquiry: result.data };
}
