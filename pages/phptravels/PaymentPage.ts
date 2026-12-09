import { expect, Frame, Locator, Page } from '@playwright/test';
import { isDemoScenarioAuthorized } from '../../utils/demoExecution.cjs';

export interface StripeCardData {
  cardNumber: string;
  expiryDate: string;
  cvc: string;
  cardHolder: string;
  billingCountry?: string;
  zipCode?: string;
  phoneNumber?: string;
}

/**
 * Page Object para completar el formulario de pago con tarjeta Stripe.
 */
export class PaymentPage {
  constructor(private readonly page: Page) {}

  private get proceedToPaymentButton(): Locator {
    return this.page.getByRole('button', { name: /^Proceed to Payment$/ });
  }

  /** Identifica si ya está visible el campo de tarjeta, incluso dentro de un iframe. */
  private async isStripeCardFieldVisible(): Promise<boolean> {
    const selector = 'input[name="cardnumber"], input[name="cardNumber"], #cardNumber, input[autocomplete="cc-number"]';
    for (const frame of this.page.frames()) {
      const fields = frame.locator(selector);
      for (const field of await fields.all()) {
        if (await field.isVisible()) return true;
      }
    }
    return false;
  }

  /** Abre Stripe si existe el paso intermedio, o acepta la llegada directa al formulario. */
  async proceedToStripeCheckout(): Promise<void> {
    const intermediateHeading = this.page.getByRole('heading', { name: /^Proceed to Payment$/ });
    await expect.poll(async () => {
      return (await this.isStripeCardFieldVisible()) || (await intermediateHeading.isVisible());
    }, {
      timeout: 60000,
      message: 'Esperando el paso intermedio o el formulario de Stripe',
    }).toBe(true);

    if (await this.isStripeCardFieldVisible()) return;

    await expect(intermediateHeading).toBeVisible();
    await expect(this.proceedToPaymentButton).toBeEnabled();
    await this.proceedToPaymentButton.click();
  }

  /** Exige un origen Stripe autorizado y el indicador visible de Sandbox. */
  private async assertStripeTestMode(): Promise<void> {
    const url = new URL(this.page.url());
    if (!isDemoScenarioAuthorized(process.env, '@payment') ||
        url.origin !== 'https://checkout.stripe.com' ||
        /cs_live_/i.test(url.pathname + url.search)) {
      throw new Error('Pago bloqueado: origen o autorización no válidos para Stripe Sandbox. Origen: ' + url.origin);
    }
    await expect(this.page.getByRole('banner').getByText('Sandbox', { exact: true }),
      'Pago bloqueado: debe aparecer el indicador Sandbox de Stripe').toBeVisible();
  }

  /** Identifica el iframe que contiene el formulario de tarjeta sin depender de su posición. */
  private async getCardFrame(): Promise<Frame> {
    const candidates = async (): Promise<Frame[]> => {
      const matches: Frame[] = [];
      for (const frame of this.page.frames()) {
        const origin = new URL(frame.url()).origin;
        if (!['https://checkout.stripe.com', 'https://js.stripe.com'].includes(origin)) continue;
        const card = frame.getByRole('textbox', { name: 'Card number', exact: true });
        if (await card.count() === 1 && await card.isVisible()) matches.push(frame);
      }
      return matches;
    };

    await expect.poll(async () => (await candidates()).length, {
      timeout: 30000,
      message: 'Debe existir un único formulario de tarjeta visible en un frame de Stripe autorizado',
    }).toBe(1);

    const frames = await candidates();
    if (frames.length !== 1) throw new Error('El formulario Stripe cambió antes de continuar');
    return frames[0];
  }

  /** Espera el formulario visible antes de completar los datos. */
  async waitForStripeFormLoaded(): Promise<void> {
    await expect.poll(() => this.isStripeCardFieldVisible(), {
      timeout: 60000,
      message: 'Esperando un campo de tarjeta visible en Stripe',
    }).toBe(true);
  }

  /** Completa y envía exclusivamente la tarjeta de prueba configurada. */
  async payWithStripeCard(cardData: StripeCardData): Promise<void> {
    await this.assertStripeTestMode();
    if (cardData.cardNumber.replace(/\s/g, '') !== '4242424242424242') {
      throw new Error('Solo se permite la tarjeta Visa de pruebas configurada para este escenario');
    }

    const frame = await this.getCardFrame();
    const method = frame.getByRole('group', { name: 'Payment method', exact: true });
    const card = method.getByRole('textbox', { name: 'Card number', exact: true });
    const expiration = method.getByRole('textbox', { name: 'Expiration (MM/YY)', exact: true });
    const securityCode = method.getByRole('textbox', { name: 'Security code', exact: true });
    const name = method.getByRole('textbox', { name: 'Name on card', exact: true });
    const country = method.getByRole('combobox', { name: 'Country', exact: true });
    const saveInformation = method.getByRole('checkbox', { name: 'Save my information for faster checkout', exact: true });

    await this.assertStripeTestMode();
    await card.fill(cardData.cardNumber);
    await expiration.fill(cardData.expiryDate);
    await securityCode.fill(cardData.cvc);
    await name.fill(cardData.cardHolder);
    const billingCountry = cardData.billingCountry ?? 'Peru';
    await country.selectOption({ label: billingCountry });
    await expect(country.locator('option:checked')).toHaveText(billingCountry);

    if (await saveInformation.isVisible()) {
      await saveInformation.uncheck();
      await expect(saveInformation).not.toBeChecked();
    }

    if (cardData.zipCode) {
      await method.getByRole('textbox', { name: /postal code|zip/i }).fill(cardData.zipCode);
    }
    if (cardData.phoneNumber) {
      await method.getByRole('textbox', { name: /phone/i }).fill(cardData.phoneNumber);
    }

    await expect(name).toHaveValue(cardData.cardHolder);
    const payButton = frame.getByRole('button', { name: 'Pay', exact: true });
    await expect(payButton).toBeVisible();
    await expect(payButton).toBeEnabled();

    // Revalidar el entorno y el frame antes de la única acción de envío.
    await this.assertStripeTestMode();
    const currentFrame = await this.getCardFrame();
    if (currentFrame !== frame) throw new Error('El formulario de Stripe cambió antes del pago');
    await payButton.click();
  }
}
