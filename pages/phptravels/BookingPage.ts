import { expect, Locator, Page } from '@playwright/test';

export interface TravelerData {
  title: string;
  firstName: string;
  lastName: string;
}

export interface GuestBookingData {
  title: string;
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  countryName: string;
  phone: string;
  secondAdult: TravelerData;
}

/**
 * Page Object para validar y operar la pantalla de Booking antes del pago.
 */
export class BookingPage {
  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private get bookingTitle(): Locator {
    return this.page.getByRole('region', { name: 'Checkout', exact: true })
      .getByRole('heading', { name: 'Complete your booking', exact: true });
  }

  private get guestDetailsTitle(): Locator {
    return this.page.getByRole('heading', { name: /^Guest Details$/ });
  }

  private get bookingSummary(): Locator {
    return this.page.getByRole('complementary').filter({
      has: this.page.getByText('Booking Summary', { exact: true }),
    });
  }

  private get bookingSummaryTitle(): Locator {
    return this.bookingSummary.getByText('Booking Summary', { exact: true });
  }

  private get paymentMethodsTitle(): Locator {
    return this.page.getByRole('heading', { name: /^Payment Methods$/ });
  }

  private get guestTitleCombo(): Locator {
    return this.page.getByRole('combobox', { name: '', exact: true }).filter({
      has: this.page.getByRole('option', { name: 'Dr', exact: true }),
    });
  }

  private get firstNameInput(): Locator {
    return this.page.getByPlaceholder('Enter First Name', { exact: true });
  }

  private get lastNameInput(): Locator {
    return this.page.getByPlaceholder('Enter Last Name', { exact: true });
  }

  private get emailInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Enter Email', exact: true });
  }

  private get countryCodeInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Select Country', exact: true });
  }

  private get phoneInput(): Locator {
    return this.page.getByRole('textbox', { name: 'Enter Phone Number', exact: true });
  }

  private get roomTravelers(): Locator {
    return this.page.getByRole('region', { name: 'Room 1', exact: true });
  }

  private get secondAdultTitle(): Locator {
    return this.roomTravelers.getByText('Adult 2', { exact: true });
  }

  private get secondAdultTitleCombo(): Locator {
    return this.roomTravelers.getByRole('combobox', { name: 'Title', exact: true }).nth(1);
  }

  private get secondAdultFirstNameInput(): Locator {
    return this.roomTravelers.getByRole('textbox', { name: 'First Name', exact: true }).nth(1);
  }

  private get secondAdultLastNameInput(): Locator {
    return this.roomTravelers.getByRole('textbox', { name: 'Last Name', exact: true }).nth(1);
  }

  private get stripePaymentRadio(): Locator {
    return this.page.getByRole('radio', { name: /^Stripe Credit Card Stripe(?:\s+check_circle Selected)?$/i });
  }

  private get termsCheckbox(): Locator {
    return this.page.getByRole('checkbox', { name: 'I agree to the Terms & Conditions and Privacy Policy', exact: true });
  }

  private get termsText(): Locator {
    return this.page.getByText(/I agree to the/i);
  }

  private get confirmBookingButton(): Locator {
    return this.page.getByRole('button', { name: /Confirm Booking/i });
  }

  private get processingMessage(): Locator {
    return this.page.getByText(/Processing/i);
  }

  private get processingInstruction(): Locator {
    return this.page.getByText(/Please wait, Do Not Refresh or Close This Page/i);
  }

  /**
   * Valida que la pantalla de Booking haya cargado correctamente.
   */
  async validateBookingPageLoaded(hotelName: string): Promise<void> {
    await expect(this.bookingTitle).toBeVisible({ timeout: 30000 });
    await expect(this.guestDetailsTitle).toBeVisible();
    await expect(this.bookingSummaryTitle).toBeVisible();
    await expect(this.bookingSummary.getByText(hotelName, { exact: true })).toBeVisible();
    await expect(this.bookingSummary.getByText('Deluxe Room', { exact: true })).toBeVisible();
    await expect(this.page.getByRole('radio', { name: /Guest Booking/i })).toBeChecked();
    await expect(this.guestTitleCombo).toBeVisible();
    await expect(this.firstNameInput).toBeEditable();
    await expect(this.lastNameInput).toBeEditable();
    await expect(this.emailInput).toBeEditable();
    await expect(this.countryCodeInput).toBeVisible();
    await expect(this.phoneInput).toBeEditable();
    await expect(this.page.getByRole('heading', { name: 'Travelers Details', exact: true })).toBeVisible();
    await expect(this.roomTravelers).toBeVisible();
    await expect(this.roomTravelers.getByRole('combobox', { name: 'Title', exact: true })).toHaveCount(2);
    await expect(this.roomTravelers.getByRole('textbox', { name: 'First Name', exact: true })).toHaveCount(2);
    await expect(this.roomTravelers.getByRole('textbox', { name: 'Last Name', exact: true })).toHaveCount(2);
    await expect(this.secondAdultTitleCombo).toBeEnabled();
    await expect(this.secondAdultFirstNameInput).toBeEditable();
    await expect(this.secondAdultLastNameInput).toBeEditable();
    await expect(this.paymentMethodsTitle).toBeVisible();
    await expect(this.stripePaymentRadio).toBeVisible();
    await expect(this.termsCheckbox).not.toBeChecked();
    await expect(this.confirmBookingButton).toBeVisible();
    await expect(this.confirmBookingButton).toBeDisabled();
  }

  /**
   * Completa los datos principales del huésped y del segundo adulto.
   */
  async fillGuestDetails(guestData: GuestBookingData): Promise<void> {
    await expect(this.firstNameInput).toBeVisible({ timeout: 10000 });

    await this.guestTitleCombo.selectOption({ label: guestData.title });
    await this.firstNameInput.fill(guestData.firstName);
    await this.lastNameInput.fill(guestData.lastName);
    await this.emailInput.fill(guestData.email);

    await this.selectCountryCode(guestData.countryCode, guestData.countryName);

    await this.phoneInput.fill(guestData.phone);
    await this.fillSecondAdultDetails(guestData.secondAdult);
  }

  /** Filtra el listado por país y selecciona el botón con ISO y prefijo exactos. */
  private async selectCountryCode(countryCode: string, countryName: string): Promise<void> {
    const match = /^([A-Z]{2})\s+(\+\d{1,4})$/.exec(countryCode);
    if (!match || !countryName.trim()) {
      throw new Error('Se requiere el código ISO, nombre del país y prefijo telefónico');
    }
    const [, iso, prefix] = match;

    await this.countryCodeInput.click();
    await this.countryCodeInput.fill(countryName);

    const countryOption = this.page.getByRole('button', {
      name: [iso, countryName, prefix].join(' '),
      exact: true,
    });
    await expect(countryOption).toBeVisible();
    await countryOption.click();
    await expect(countryOption).toBeHidden();
    await expect(this.countryCodeInput).toHaveValue(
      new RegExp('\\' + prefix + '(?!\\d)')
    );
  }

  /**
   * Completa los datos del segundo adulto de la habitación.
   */
  private async fillSecondAdultDetails(secondAdult: TravelerData): Promise<void> {
    await this.secondAdultTitle.scrollIntoViewIfNeeded();

    await expect(this.secondAdultTitle).toBeVisible({
      timeout: 10000,
    });

    await expect(this.secondAdultTitleCombo).toBeVisible({
      timeout: 10000,
    });

    await this.secondAdultTitleCombo.selectOption({ label: secondAdult.title });
    await this.secondAdultFirstNameInput.fill(secondAdult.firstName);
    await this.secondAdultLastNameInput.fill(secondAdult.lastName);
  }

  /**
   * Valida que los datos del huésped hayan sido ingresados correctamente.
   */
  async validateGuestDetailsCompleted(guestData: GuestBookingData): Promise<void> {
    await expect(this.guestTitleCombo.locator('option:checked')).toHaveText(guestData.title);
    await expect(this.firstNameInput).toHaveValue(guestData.firstName);
    await expect(this.lastNameInput).toHaveValue(guestData.lastName);
    await expect(this.emailInput).toHaveValue(guestData.email);
    await expect(this.phoneInput).toHaveValue(guestData.phone);

    await expect(this.secondAdultTitleCombo.locator('option:checked')).toHaveText(guestData.secondAdult.title);
    await expect(this.secondAdultFirstNameInput).toHaveValue(guestData.secondAdult.firstName);
    await expect(this.secondAdultLastNameInput).toHaveValue(guestData.secondAdult.lastName);
  }

  /**
   * Selecciona el método de pago Credit Card - Stripe.
   */
  async selectStripePaymentMethod(): Promise<void> {
    await this.paymentMethodsTitle.scrollIntoViewIfNeeded();

    await expect(this.paymentMethodsTitle).toBeVisible({
      timeout: 15000,
    });

    await this.stripePaymentRadio.check();

    await expect(this.stripePaymentRadio).toBeChecked({
      timeout: 10000,
    });
  }

  /**
   * Acepta los términos y condiciones mediante la interacción real con el checkbox.
   */
  async acceptTermsAndConditions(): Promise<void> {
    // El checkbox nativo usa sr-only; la interacción por teclado evita hacer clic fuera del viewport.
    await expect(this.termsCheckbox).toBeEnabled();
    if (!(await this.termsCheckbox.isChecked())) {
      await this.termsCheckbox.press('Space');
    }

    await expect(this.termsCheckbox).toBeChecked({
      timeout: 10000,
    });

    await expect(this.confirmBookingButton).toBeEnabled({
      timeout: 10000,
    });
  }

  /**
   * Confirma la reserva y espera hasta que termine la pantalla Processing.
   */
  async confirmBooking(): Promise<void> {
    await this.confirmBookingButton.scrollIntoViewIfNeeded();

    await expect(this.confirmBookingButton).toBeEnabled({
      timeout: 15000,
    });

    await this.confirmBookingButton.click();

    await this.waitUntilProcessingFinish();
  }

  /**
   * Espera que aparezca Processing y no permite avanzar hasta que desaparezca.
   */
  private async waitUntilProcessingFinish(): Promise<void> {
    const processingText = this.page.getByText(/Processing/i).first();

    await expect(processingText).toBeVisible({
      timeout: 15000,
    });

    await expect(processingText).toBeHidden({
      timeout: 180000,
    });

    await this.page.waitForLoadState('domcontentloaded', {
      timeout: 60000,
    }).catch(() => {
      console.log('[WARN] No se detectó domcontentloaded después de Processing.');
    });
  }
}