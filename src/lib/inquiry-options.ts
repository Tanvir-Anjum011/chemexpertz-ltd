/** Choices and limits shared by the contact form (browser) and its endpoint (server). */
export const GENERAL_ENQUIRY = 'General enquiry';
export const OTHER_PRODUCT = 'Other';

export const FIELD_LIMITS = { name: 100, company: 150, email: 254, message: 3000 } as const;
