import { test as base } from './base.fixture';
import { HomePage } from '../pages/phptravels/HomePage';
import { HotelDetailsPage } from '../pages/phptravels/HotelDetailsPage';
import { BookingPage } from '../pages/phptravels/BookingPage';
import { InvoicePage } from '../pages/phptravels/InvoicePage';
import { PaymentPage } from '../pages/phptravels/PaymentPage';

/** Page Objects disponibles para las pruebas Web. */
export interface WebFixtures {
  homePage: HomePage;
  hotelDetailsPage: HotelDetailsPage;
  bookingPage: BookingPage;
  invoicePage: InvoicePage;
  paymentPage: PaymentPage;
}

/**
 * Cada Page Object se crea bajo demanda y pertenece a la prueba actual.
 * Todos usan la página nativa de Playwright; no crean ni cierran otro navegador.
 */
export const test = base.extend<WebFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  hotelDetailsPage: async ({ page }, use) => {
    await use(new HotelDetailsPage(page));
  },
  bookingPage: async ({ page }, use) => {
    await use(new BookingPage(page));
  },
  invoicePage: async ({ page }, use) => {
    await use(new InvoicePage(page));
  },
  paymentPage: async ({ page }, use) => {
    await use(new PaymentPage(page));
  },
});

export { expect } from './base.fixture';
