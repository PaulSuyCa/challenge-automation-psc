import { expect, Locator, Page } from '@playwright/test';

/**
 * Page Object para validar y operar la pantalla de detalle del hotel.
 */
export class HotelDetailsPage {
  constructor(private readonly page: Page) {}

  private get detailsBreadcrumb(): Locator {
    return this.page.getByText('Details', { exact: true });
  }

  private get updateSearchButton(): Locator {
    return this.page.getByRole('button', { name: 'Update', exact: true });
  }

  private get filterRoomsSection(): Locator {
    return this.page.getByRole('heading', { name: 'Filter Rooms', exact: true });
  }

  private get roomHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Deluxe Room', exact: true });
  }

  // La interfaz presenta tarjetas, no filas de una tabla.
  // Limitar los controles al ancestro más cercano de la habitación esperada.
  private get roomCard(): Locator {
    return this.roomHeading.locator(
      'xpath=ancestor::*[.//select and .//button[normalize-space(.)="Select"]][1]'
    );
  }

  private get roomQuantityCombo(): Locator {
    return this.roomCard.getByRole('combobox', { name: 'Qty', exact: true });
  }

  private get roomSelectButton(): Locator {
    return this.roomCard.getByRole('button', { name: 'Select', exact: true });
  }

  private get continueBookingButton(): Locator {
    return this.page.getByRole('button', { name: 'Continue Booking', exact: true });
  }

  /** Espera señales funcionales del detalle, sin depender de la carga de recursos externos. */
  private async waitUntilHotelDetailsIsReady(): Promise<void> {
    await expect(this.detailsBreadcrumb).toBeVisible();
    await expect(this.updateSearchButton).toBeVisible();
  }

  /** Valida la identidad del hotel y los parámetros visibles de la búsqueda. */
  async validateHotelDetailsLoaded(hotelName: string, nationality: string): Promise<void> {
    await this.waitUntilHotelDetailsIsReady();
    await expect(this.page.getByRole('heading', { name: hotelName, exact: true })).toBeVisible();
    await expect(this.page.getByRole('textbox', { name: 'Check-in Date', exact: true })).not.toHaveValue('');
    await expect(this.page.getByRole('textbox', { name: 'Check-out Date', exact: true })).not.toHaveValue('');
    await expect(this.page.getByRole('textbox', { name: 'Select Nationality', exact: true })).toHaveValue(nationality);
  }

  /** Valida la habitación y sus controles sin seleccionar ni reservar. */
  async validateRoomsSectionVisible(): Promise<void> {
    await expect(this.filterRoomsSection).toBeVisible();
    await expect(this.roomHeading).toBeVisible();
    await expect(this.roomCard.getByText('Breakfast Included', { exact: false })).toBeVisible();
    await expect(this.roomCard.getByText('Free cancellation', { exact: false })).toBeVisible();
    await expect(this.roomQuantityCombo).toBeVisible();
    await expect(this.roomQuantityCombo).toBeEnabled();
    await expect(this.roomSelectButton).toBeVisible();
  }

  /** Selecciona la habitación Deluxe y continúa hacia la reserva. */
  async bookFirstAvailableRoom(): Promise<void> {
    await this.validateRoomsSectionVisible();
    await this.roomQuantityCombo.selectOption('1');
    await expect(this.roomQuantityCombo).toHaveValue('1');
    await expect(this.roomSelectButton).toBeEnabled();
    await this.roomSelectButton.click();

    // El comportamiento posterior a Select aún requiere validación del ambiente demo.
    await expect(this.continueBookingButton).toBeVisible({ timeout: 15000 });
    await Promise.all([
      this.page.waitForURL(/booking|checkout|invoice|reservation/i, { timeout: 60000 }),
      this.continueBookingButton.click(),
    ]);
  }
}
