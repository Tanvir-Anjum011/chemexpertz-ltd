/** POST /api/inquiry: receives the contact form. The rules live in src/server/inquiry/. */
import type { APIRoute } from 'astro';
import { INQUIRY_FROM_EMAIL, INQUIRY_TO_EMAIL, RESEND_API_KEY } from 'astro:env/server';
import { company } from '../../config/company';
import { getProductNames } from '../../lib/content';
import { sendInquiryEmail } from '../../server/inquiry/email';
import { handleInquiry } from '../../server/inquiry/handle';
import { RateLimiter } from '../../server/inquiry/rate-limit';

export const prerender = false;

const MINUTE = 60_000;
const perVisitor = new RateLimiter(5, 10 * MINUTE);
const overall = new RateLimiter(60, 60 * MINUTE);

const emailSettings =
  RESEND_API_KEY && INQUIRY_FROM_EMAIL && INQUIRY_TO_EMAIL
    ? { apiKey: RESEND_API_KEY, from: INQUIRY_FROM_EMAIL, to: INQUIRY_TO_EMAIL }
    : undefined;

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ sent: false, message: 'The form could not be read.' }, { status: 400 });
  }

  const { status, ...answer } = await handleInquiry(form, {
    clientAddress,
    productNames: await getProductNames(),
    contactEmail: company.emails[0],
    send: emailSettings && ((inquiry) => sendInquiryEmail(inquiry, emailSettings)),
    perVisitor,
    overall,
    logError: (message) => console.error(`[inquiry] ${message}`),
  });

  // Without JavaScript the browser submits the form itself, so it needs a page, not data.
  if (!request.headers.get('accept')?.includes('application/json')) {
    return redirect(answer.sent ? '/inquiry/sent' : '/inquiry/not-sent', 303);
  }
  return Response.json(answer, { status, headers: { 'Cache-Control': 'no-store' } });
};
