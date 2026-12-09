import { test as base } from '@playwright/test';
import type { StayBookingCriteria, GuestBookingData } from '../data/web/phptravels/phptravels.types';
import { createStayBookingData, createGuestBookingData } from '../data/web/phptravels/booking.factory';
import { HotelFlow } from '../flows/phptravels/hotel.flow';
import { BookingFlow } from '../flows/phptravels/booking.flow';
import { PaymentFlow } from '../flows/phptravels/payment.flow';
import { HomePage } from '../pages/phptravels/HomePage';
import { HotelDetailsPage } from '../pages/phptravels/HotelDetailsPage';
import { BookingPage } from '../pages/phptravels/BookingPage';
import { InvoicePage } from '../pages/phptravels/InvoicePage';
import { PaymentPage } from '../pages/phptravels/PaymentPage';

/** Page Objects, flujos y datos disponibles por prueba Web. */
export interface WebFixtures {
  homePage: HomePage;
  hotelDetailsPage: HotelDetailsPage;
  bookingPage: BookingPage;
  invoicePage: InvoicePage;
  paymentPage: PaymentPage;
  hotelFlow: HotelFlow;
  bookingFlow: BookingFlow;
  paymentFlow: PaymentFlow;
  stayBookingData: StayBookingCriteria;
  guestBookingData: GuestBookingData;
}

/**
 * Cada Page Object se crea bajo demanda y pertenece a la prueba actual.
 * Todos usan la página nativa de Playwright; no crean ni cierran otro navegador.
 */
export const test = base.extend<WebFixtures>({
  // Datos independientes por escenario.
  stayBookingData: async ({}, use) => {
    await use(createStayBookingData());
  },
  guestBookingData: async ({}, use) => {
    await use(createGuestBookingData());
  },
  // Page Objects sobre la misma page nativa de Playwright.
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
  // Flujos que reutilizan los Page Objects de la prueba.
  hotelFlow: async ({ homePage, hotelDetailsPage }, use) => {
    await use(new HotelFlow(homePage, hotelDetailsPage));
  },
  bookingFlow: async ({ hotelFlow, hotelDetailsPage, bookingPage }, use) => {
    await use(new BookingFlow(hotelFlow, hotelDetailsPage, bookingPage));
  },
  paymentFlow: async ({ invoicePage, paymentPage }, use) => {
    await use(new PaymentFlow(invoicePage, paymentPage));
  },
});

export { expect } from '@playwright/test';
