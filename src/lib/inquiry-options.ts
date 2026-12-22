/** Choices and limits shared by the inquiry form (browser) and its endpoint (server). */
export const GENERAL_INQUIRY = 'General inquiry';
export const OTHER_PRODUCT = 'Other';

export const MAX_PRODUCTS = 20;
export const FIELD_LIMITS = {
  name: 100,
  company: 150,
  email: 254,
  phone: 40,
  quantity: 60,
  country: 80,
  message: 3000,
} as const;
