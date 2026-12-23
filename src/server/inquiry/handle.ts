/** The full path of an inquiry: limit, bot check, validation, sending, honest answer. */
import { visitorKey } from './limits';
import { validateInquiry, type FieldErrors, type Inquiry } from './validate';

export interface InquiryResult {
  status: 200 | 400 | 422 | 429 | 502 | 503;
  sent: boolean;
  message: string;
  errors?: FieldErrors;
}

export interface InquiryDependencies {
  clientAddress: string;
  productNames: string[];
  contactEmail: string;
  /** Undefined while the email service has not been set up. */
  send: ((inquiry: Inquiry) => Promise<void>) | undefined;
  /** Counts one more inquiry of a visitor. False when there were too many. */
  allow: (visitor: string) => Promise<boolean>;
  logError: (message: string) => void;
}

/** A field people never see. Only bots fill it in. */
export const TRAP_FIELD = 'fax';

export async function handleInquiry(
  form: FormData,
  deps: InquiryDependencies,
): Promise<InquiryResult> {
  const emailInstead = `Please email us at ${deps.contactEmail}.`;

  if (form.get(TRAP_FIELD)) {
    return { status: 400, sent: false, message: `Your message was not sent. ${emailInstead}` };
  }

  const checked = validateInquiry(form, deps.productNames);
  if (!checked.ok) {
    return {
      status: 422,
      sent: false,
      message: Object.values(checked.errors).join(' '),
      errors: checked.errors,
    };
  }

  if (!deps.send) {
    deps.logError('Inquiry not sent: the email service is not set up');
    return {
      status: 503,
      sent: false,
      message: `The form is not available yet, so nothing was sent. ${emailInstead}`,
    };
  }

  try {
    if (!(await deps.allow(visitorKey(deps.clientAddress)))) {
      return {
        status: 429,
        sent: false,
        message: `Too many messages in a short time, so this one was not sent. Please try again later. ${emailInstead}`,
      };
    }
    await deps.send(checked.inquiry);
  } catch (error) {
    // The reason only: visitors' details never go into the log.
    deps.logError(`Inquiry not sent: ${error instanceof Error ? error.message : 'unknown error'}`);
    return {
      status: 502,
      sent: false,
      message: `Something went wrong and your message was not sent. ${emailInstead}`,
    };
  }

  return {
    status: 200,
    sent: true,
    message: `Thank you, ${checked.inquiry.name}. Your message has been sent.`,
  };
}
