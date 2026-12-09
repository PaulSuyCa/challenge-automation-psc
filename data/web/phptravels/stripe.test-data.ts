import type { StripeCardData } from './phptravels.types';

/**
 * Data de tarjetas de prueba Stripe usada para validar pagos exitosos en ambiente demo.
 */
export const stripeTestCards = {
  successfulVisa: {
    cardNumber: '4242424242424242',
    expiryDate: '12/34',
    cvc: '123',
    cardHolder: 'Paul Automation',
    billingCountry: 'Peru',
  },
} as const satisfies Record<string, StripeCardData>;
