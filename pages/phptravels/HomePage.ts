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
    return this.page.locator('#st_nat_q');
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
   * Abre el hotel destacado del catálogo con la nacionalidad seleccionada.
   * No representa una búsqueda completa del formulario Stays.
   */
  async openFeaturedHotel(criteria: StayBookingCriteria): Promise<void> {
    await this.selectNationality(criteria.nationality, criteria.nationalityCode);

    const hotelLink = this.page.getByRole('link').filter({
      has: this.page.getByRole('heading', { name: criteria.hotelName, exact: true }),
    });
    await expect(hotelLink).toHaveCount(1);
    await expect(hotelLink).toBeVisible();

    const href = await hotelLink.getAttribute('href');
    if (!href) throw new Error('El hotel destacado no tiene enlace');

    // El catálogo genera las fechas; no se utilizan fechas vencidas del reto.
    const url = new URL(href, this.page.url());
    const segments = url.pathname.split('/').filter(Boolean);
    if (url.origin !== new URL(this.page.url()).origin ||
        segments.length !== 9 ||
        segments[0] !== 'stay' ||
        segments[1] !== criteria.hotelSlug ||
        segments[2] !== criteria.hotelId) {
      throw new Error('La ruta generada del hotel no coincide con el hotel esperado');
    }

    // La ruta observada contiene NULL en la posición de nacionalidad.
    // Conservamos las fechas y los demás parámetros generados por el catálogo.
    if (segments[6] !== 'NULL' && segments[6] !== criteria.nationalityCode) {
      throw new Error('La nacionalidad del enlace generado no coincide con la esperada');
    }
    if (segments[7] !== String(criteria.rooms) ||
        segments[8] !== `${criteria.adults}-${criteria.children}`) {
      throw new Error('La ocupación del enlace generado no coincide con la esperada');
    }
    segments[6] = criteria.nationalityCode;
    url.pathname = '/' + segments.join('/');
    await this.page.goto(url.toString(), { waitUntil: 'domcontentloaded' });
  }

  /**
   * Selecciona y verifica la nacionalidad en el selector actual de Stays.
   */
  private async selectNationality(nationality: string, code: string): Promise<void> {
    const selected = this.page.locator('#search-panel-stays input[name="nationality"]');
    if (await selected.inputValue() !== code) {
      await this.nationalitySelector.click();
      await expect(this.countrySearchInput).toBeVisible();
      await this.countrySearchInput.fill(nationality);
      const option = this.page.locator('#search-panel-stays [x-text="country.nicename"]')
        .and(this.page.getByText(nationality, { exact: true }));
      await expect(option).toBeVisible();
      await option.click();
    }
    await expect(selected).toHaveValue(code);
  }
}
