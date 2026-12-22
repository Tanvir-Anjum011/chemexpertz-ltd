/** Sends an inquiry to the company through Resend (https://resend.com/docs/api-reference). */
import { GENERAL_INQUIRY } from '../../lib/inquiry-options';
import type { Inquiry, InquiryProduct } from './validate';

export interface EmailSettings {
  apiKey: string;
  from: string;
  to: string;
}

const RESEND_URL = 'https://api.resend.com/emails';
const TIMEOUT_MS = 10_000;

/** "Nystatin", or "Nystatin and 2 more". */
function summarise(products: InquiryProduct[]) {
  const [first, ...others] = products;
  if (!first) return GENERAL_INQUIRY;
  return others.length ? `${first.name} and ${others.length} more` : first.name;
}

/** Plain text only: whatever a visitor types can never run as code in the mail program. */
export function buildEmail(inquiry: Inquiry, settings: Pick<EmailSettings, 'from' | 'to'>) {
  const products = inquiry.products.map(
    ({ name, quantity }) => `- ${name}: ${quantity || 'quantity not given'}`,
  );
  return {
    from: settings.from,
    to: [settings.to],
    reply_to: inquiry.email,
    subject: `Website inquiry: ${summarise(inquiry.products)} (${inquiry.name})`,
    text: [
      `Name: ${inquiry.name}`,
      `Company: ${inquiry.company || 'Not given'}`,
      `Email: ${inquiry.email}`,
      `Phone: ${inquiry.phone || 'Not given'}`,
      `Destination country: ${inquiry.country || 'Not given'}`,
      `Samples requested: ${inquiry.samples ? 'Yes' : 'No'}`,
      '',
      'Products:',
      ...(products.length ? products : [GENERAL_INQUIRY]),
      '',
      'Message:',
      inquiry.message || 'No message',
    ].join('\n'),
  };
}

/** Resolves only when Resend confirms it accepted the email; otherwise throws. */
export async function sendInquiryEmail(
  inquiry: Inquiry,
  settings: EmailSettings,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  const response = await fetcher(RESEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${settings.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(buildEmail(inquiry, settings)),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Email service answered ${response.status}`);
  const body = (await response.json()) as { id?: unknown };
  if (typeof body.id !== 'string') throw new Error('Email service did not confirm the email');
}
