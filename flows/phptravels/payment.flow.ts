import type { InvoicePage } from '../../pages/phptravels/InvoicePage';
import type { PaymentPage } from '../../pages/phptravels/PaymentPage';

/** Navega desde una factura pendiente hasta Stripe, sin ingresar una tarjeta ni enviar un pago. */
export class PaymentFlow {
  constructor(
    private readonly invoicePage: InvoicePage,
    private readonly paymentPage: PaymentPage,
  ) {}

  async openStripeCheckout(): Promise<void> {
    await this.invoicePage.continueToStripePayment();
    await this.paymentPage.proceedToStripeCheckout();
    await this.paymentPage.waitForStripeFormLoaded();
  }
}
