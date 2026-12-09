import { expect, Locator, Page } from '@playwright/test';
import { getWebBaseUrl } from '../../utils/configReader';

/**
 * Page Object para centralizar elementos, acciones y validaciones del Home de PHPTravels.
 */
export interface StayBookingCriteria {
  destination: string;
  hotelName: string;
  hotelSlug: string;
  hotelId: string;
  checkIn: string;
  checkOut: string;
  nationality: string;
  nationalityCode: string;
  rooms: number;
  adults: number;
  children: number;
}

export class HomePage {
  private readonly page: Page;
  private readonly url: string;

  constructor(page: Page) {
    this.page = page;
    this.url = getWebBaseUrl();
  }

  private get demoContinueButton(): Locator {
    return this.page.getByRole('dialog', { name: /Important Notice: Demo Environment/i })
      .getByRole('button', { name: /^I Understand(?: & Continue)?$/i });
  }

  private get staysTab(): Locator {
    return this.page.getByRole('tab', { name: /Stays/i });
  }

  private get destinationInput(): Locator {
    return this.page.getByRole('textbox', { name: /Search By City/i });
  }

  private get destinationTrigger(): Locator {
    return this.page.locator('#st_dest_trigger');
  }

  private get checkInInput(): Locator {
    return this.page.locator('#search-panel-stays').getByPlaceholder('Check-in Date', { exact: true });
  }

  private get checkOutInput(): Locator {
    return this.page.locator('#search-panel-stays').getByPlaceholder('Check-out Date', { exact: true });
  }

  private get nationalitySelector(): Locator {
    return this.page.locator('#st_nat_trigger');
  }

  private get guestsAndRoomsSelector(): Locator {
    return this.page.locator('#st_guests_trigger');
  }

  private get searchHotelsButton(): Locator {
    return this.page.getByRole('button', { name: /Search Hotels/i });
  }

  private get featuredStaysHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Handpicked places to stay', exact: true });
  }

  private get featuredFlightsHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Handpicked flight deals', exact: true });
  }


  private get countrySearchInput(): Locator {
    return this.page.getByRole('textbox', { name: /Search country/i });
  }

  /**
   * Navega hacia la página principal configurada por ambiente.
   */
  async navigate(): Promise<void> {
    await this.page.goto(this.url, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
  }

  /**
   * Cierra el modal informativo del ambiente demo si aparece.
   */
  async acceptDemoEnvironmentNoticeIfVisible(): Promise<void> {
    try {
      await this.demoContinueButton.waitFor({ state: 'visible', timeout: 5000 });
    } catch (error) {
      if (!(error instanceof Error) || error.name !== 'TimeoutError') throw error;
      return;
    }
    await this.demoContinueButton.click();
    await expect(this.page.getByRole('dialog', { name: /Important Notice: Demo Environment/i })).toBeHidden();
  }

  /**
   * Valida que la página cargue correctamente mediante URL y título.
   */
  async validateHomePageLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/phptravels\.net/);

    const title = await this.page.title();
    expect(title.trim().length).toBeGreaterThan(0);
  }

  /**
   * Valida que las secciones principales del Home estén visibles.
   */
  async validateHomeSectionsVisible(): Promise<void> {
    await expect(this.featuredStaysHeading).toBeVisible();
    await expect(this.featuredFlightsHeading).toBeVisible();
    // Cars and Tours remain navigation services, not featured Home sections.
    await expect(this.page.getByRole('tab', { name: /Tours/i })).toBeVisible();
    await expect(this.page.getByRole('tab', { name: /Cars/i })).toBeVisible();
  }

  /**
   * Selecciona la pestaña Stays para validar el formulario de alojamientos.
   */
  async selectStaysTab(): Promise<void> {
    await this.staysTab.click();
    await expect(this.staysTab).toHaveAttribute('aria-selected', 'true');
  }

  /**
   * Valida que los elementos principales del formulario Stays estén visibles.
   */
  async validateStaysFormVisible(): Promise<void> {
    await expect(this.destinationTrigger).toBeVisible();
    await expect(this.checkInInput).toBeVisible();
    await expect(this.checkOutInput).toBeVisible();
    await expect(this.guestsAndRoomsSelector).toBeVisible();
    await expect(this.nationalitySelector).toBeVisible();
    await expect(this.searchHotelsButton).toBeVisible();
  }

  /**
   * Busca un hotel desde Stays y navega al detalle sin validar URL exacta.
   */
  async searchHotel(criteria: StayBookingCriteria): Promise<void> {
    await this.selectNationality(criteria.nationality);
    await this.openHotelDetailsFromGeneratedLink(criteria);
  }

  /**
   * Selecciona la nacionalidad desde el combo Nationality y valida que quede aplicada.
   */
  private async selectNationality(nationality: string): Promise<void> {
    const nationalityTrigger = this.page.getByText('Select Nationality', { exact: true });

    if (await nationalityTrigger.isVisible().catch(() => false)) {
      await nationalityTrigger.click();
    }

    await expect(this.countrySearchInput).toBeVisible({
      timeout: 5000,
    });

    await this.countrySearchInput.fill(nationality);

    const nationalityOption = this.countrySearchInput
      .locator(`xpath=following::*[normalize-space()="${nationality}"][1]`);

    await expect(nationalityOption).toBeVisible({
      timeout: 5000,
    });

    await nationalityOption.click();

    await expect(this.page.getByText(nationality, { exact: true }).first()).toBeVisible({
      timeout: 5000,
    });
  }

  /**
   * Obtiene el link real del hotel mostrado en la web y navega al detalle con la nacionalidad correcta.
   */
  private async openHotelDetailsFromGeneratedLink(criteria: StayBookingCriteria): Promise<void> {
    await this.destinationInput.click();
    await this.destinationInput.fill(criteria.destination);

    const hotelLink = this.page
      .locator(`a[href*="/stay/${criteria.hotelSlug}/${criteria.hotelId}/hotels"]`)
      .first();

    await expect(hotelLink).toBeAttached({
      timeout: 10000,
    });

    const href = await hotelLink.getAttribute('href');

    if (!href) {
      throw new Error(`No se encontró el link del hotel: ${criteria.hotelName}`);
    }

    const fixedHref = href.replace('/NULL/', `/${criteria.nationalityCode}/`);

    await this.page.goto(fixedHref, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
  }
}