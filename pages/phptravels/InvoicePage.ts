import { expect, Locator, Page } from '@playwright/test';
import { assertDemoOrigin } from '../../utils/demoExecution.cjs';
import { getWebBaseUrl } from '../../utils/configReader';

/**
 * Page Object para validar invoice y avanzar hacia la pantalla de pago.
 */
export class InvoicePage {
  constructor(private readonly page: Page) {}

  /** Acceso de solo lectura a una factura propia; no confirma reservas ni inicia pagos. */
  async openExistingInvoice(invoiceId: string): Promise<string> {
    if (!/^[A-Z0-9]{8}$/i.test(invoiceId)) {
      throw new Error('DEMO_INVOICE_ID debe contener el identificador de la factura de demostración');
    }
    const invoiceUrl = new URL('/invoice/stays/' + invoiceId, getWebBaseUrl()).toString();
    await this.page.goto(invoiceUrl, { waitUntil: 'domcontentloaded' });
    return invoiceUrl;
  }

  private get makePaymentButton(): Locator {
    return this.page.getByRole('button', { name: /^(?:payment\s+)?Make Payment$/i });
  }

  private get paymentSummaryHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Payments Summary', exact: true });
  }

  private get stripeGatewayButton(): Locator {
    return this.page.getByRole('button', { name: /^Stripe Stripe Credit Card(?:\s+expand_more)?$/i });
  }

  /** Comprueba el estado dentro del contenedor inmediato de su etiqueta. */
  private async validateStatus(label: string, status: string): Promise<void> {
    const field = this.page.getByText(label, { exact: true });
    await expect(field).toBeVisible();
    await expect(field.locator('xpath=..').getByText(status, { exact: true })).toBeVisible();
  }

  /** Avanza solo desde una factura pendiente con Stripe seleccionado. */
  async continueToStripePayment(): Promise<void> {
    assertDemoOrigin(this.page.url(), process.env, ['@stripe-checkout', '@payment']);
    await expect(this.paymentSummaryHeading).toBeVisible();
    await this.validateStatus('Booking Status', 'Pending');
    await this.validateStatus('Payment Status', 'Unpaid');
    await expect(this.page.getByText('Demo website', { exact: true })).toBeVisible();
    await expect(this.stripeGatewayButton).toBeVisible();
    await expect(this.makePaymentButton).toBeEnabled();
    assertDemoOrigin(this.page.url(), process.env, ['@stripe-checkout', '@payment']);
    await this.makePaymentButton.click();
  }

  /** Valida la factura generada antes del pago y sus estados iniciales. */
  async validatePendingInvoice(hotelName: string): Promise<void> {
    await expect(this.page).toHaveURL(url => /^\/invoice\/stays\/[A-Z0-9]+\/?$/i.test(url.pathname), {
      timeout: 60000,
    });
    const bookingId = new URL(this.page.url()).pathname.split('/').filter(Boolean).pop();
    if (!bookingId) throw new Error('No se encontró el identificador de la factura');

    await expect(this.page.getByRole('heading', { level: 1, name: bookingId, exact: true })).toBeVisible();
    await expect(this.paymentSummaryHeading).toBeVisible();
    await expect(this.page.getByText('Invoice #' + bookingId, { exact: true })).toBeVisible();
    await expect(this.page.getByText(hotelName, { exact: true })).toBeVisible();
    await expect(this.page.getByText('Deluxe Room ×1', { exact: true })).toBeVisible();
    await expect(this.page.getByRole('button', { name: /Download Invoice/i })).toBeVisible();
    await this.validateStatus('Booking Status', 'Pending');
    await this.validateStatus('Payment Status', 'Unpaid');
    await expect(this.page.getByText('Demo website', { exact: true })).toBeVisible();
    await expect(this.stripeGatewayButton).toBeVisible();
    await expect(this.makePaymentButton).toBeEnabled();
    await expect(this.page.getByRole('heading', { name: 'Complete your booking', exact: true })).toBeHidden();
  }

  /** Comprueba el retorno a la misma factura y su estado final, sin repetir el pago. */
  async validatePaidInvoice(expectedInvoiceUrl: string, requireSuccessNotice = true): Promise<void> {
    const expected = new URL(expectedInvoiceUrl);
    const bookingId = expected.pathname.split('/').filter(Boolean).pop();
    if (!bookingId) throw new Error('Falta el identificador de la factura original');

    await expect(this.page).toHaveURL(url =>
      url.origin === expected.origin &&
      url.pathname.replace(/\/$/, '') === expected.pathname.replace(/\/$/, ''),
      { timeout: 120000 }
    );
    await expect(this.paymentSummaryHeading).toBeVisible();
    await expect(this.page.getByRole('heading', { level: 1, name: bookingId, exact: true })).toBeVisible();
    await expect(this.page.getByText('Invoice #' + bookingId, { exact: true })).toBeVisible();
    // El pago de la factura y la confirmación con el proveedor son estados distintos.
    // En el ambiente demo no se emite una reserva real con el proveedor.
    await this.validateStatus('Payment Status', 'Paid');
    await this.validateStatus('Booking Status', 'Pending');
    await expect(this.page.getByText('Demo website', { exact: true })).toBeVisible();

    const transactionLabel = this.page.getByText('Transaction ID', { exact: true });
    await expect(transactionLabel).toBeVisible();
    await expect(transactionLabel.locator('xpath=..').getByText(/^cs_test_[A-Za-z0-9]+$/)).toBeVisible();

    if (requireSuccessNotice) {
      await expect(this.page.getByText('Payment Successful', { exact: true })).toBeVisible();
      await expect(this.page.getByText('Invoice #' + bookingId + ' has been paid successfully.', { exact: true })).toBeVisible();
      await expect(this.page.getByText('Booking Received', { exact: true })).toBeVisible();
    }
    await expect(this.makePaymentButton).toBeHidden();
  }
}
