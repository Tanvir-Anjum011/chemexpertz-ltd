/** Checks and cleans an inquiry. Nothing sent by the browser is trusted. */
import { z } from 'astro/zod';
import { FIELD_LIMITS, GENERAL_ENQUIRY, OTHER_PRODUCT } from '../../lib/inquiry-options';

/** Removes control characters, so a field can never add its own email header or hidden text. */
const singleLine = (value: string) => value.replace(/[\p{Cc}\p{Cf}\u2028\u2029]+/gu, ' ').trim();
const multiLine = (value: string) =>
  value
    .replace(/\r\n?/g, '\n')
    .replace(/[^\P{Cc}\n\t]/gu, '')
    .trim();

const schema = z.object({
  name: z
    .string()
    .transform(singleLine)
    .pipe(
      z
        .string()
        .min(1, 'Please add your name.')
        .max(FIELD_LIMITS.name, 'Please use a shorter name.'),
    ),
  company: z
    .string()
    .transform(singleLine)
    .pipe(z.string().max(FIELD_LIMITS.company, 'Please use a shorter company name.')),
  email: z
    .string()
    .trim()
    .max(FIELD_LIMITS.email, 'Please add a valid email address.')
    .pipe(z.email('Please add a valid email address.')),
  product: z.string(),
  message: z
    .string()
    .transform(multiLine)
    .pipe(z.string().max(FIELD_LIMITS.message, 'Please use a shorter message.')),
});

export type Inquiry = z.infer<typeof schema>;
export type FieldErrors = Partial<Record<keyof Inquiry, string>>;
export type ValidationResult = { ok: true; inquiry: Inquiry } | { ok: false; errors: FieldErrors };

const text = (form: FormData, field: string) => {
  const value = form.get(field);
  return typeof value === 'string' ? value : '';
};

export function validateInquiry(form: FormData, productNames: string[]): ValidationResult {
  const result = schema.safeParse({
    name: text(form, 'name'),
    company: text(form, 'company'),
    email: text(form, 'email'),
    product: text(form, 'product') || GENERAL_ENQUIRY,
    message: text(form, 'message'),
  });

  const errors: FieldErrors = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof Inquiry;
      errors[field] ??= issue.message;
    }
    return { ok: false, errors };
  }

  const allowed = [GENERAL_ENQUIRY, OTHER_PRODUCT, ...productNames];
  if (!allowed.includes(result.data.product)) {
    return { ok: false, errors: { product: 'Please choose a product from the list.' } };
  }
  return { ok: true, inquiry: result.data };
}
