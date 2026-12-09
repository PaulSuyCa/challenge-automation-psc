import type { Page } from '@playwright/test';
import type { StayBookingCriteria, GuestBookingData } from '../../data/models/booking.types';
import type { HotelDetailsPage } from '../../pages/phptravels/HotelDetailsPage';
import type { BookingPage } from '../../pages/phptravels/BookingPage';
import type { HotelFlow } from './hotel.flow';
import { getWebBaseUrl } from '../../utils/configReader';

/** Prepara una reserva sin confirmarla. Las acciones transaccionales permanecen explícitas en el test. */
export class BookingFlow {
  constructor(
    private readonly page: Page,
    private readonly hotelFlow: HotelFlow,
    private readonly hotelDetailsPage: HotelDetailsPage,
    private readonly bookingPage: BookingPage,
  ) {}

  async selectRoomAndOpenForm(hotelName: string): Promise<void> {
    await this.hotelDetailsPage.selectDeluxeRoomAndContinue();
    await this.bookingPage.validateBookingPageLoaded(hotelName);
  }

  async openBookingForm(criteria: StayBookingCriteria): Promise<void> {
    await this.hotelFlow.openHotelDetails(criteria);
    await this.selectRoomAndOpenForm(criteria.hotelName);
  }

  async fillAndValidateGuestDetails(guestData: GuestBookingData): Promise<void> {
    await this.bookingPage.fillGuestDetails(guestData);
    await this.bookingPage.validateGuestDetailsCompleted(guestData);
  }

  async prepareStripeConfirmation(): Promise<void> {
    await this.bookingPage.selectStripePaymentMethod();
    await this.bookingPage.acceptTermsAndConditions();
  }

  async prepareBooking(criteria: StayBookingCriteria, guestData: GuestBookingData): Promise<void> {
    await this.openBookingForm(criteria);
    await this.fillAndValidateGuestDetails(guestData);
    await this.prepareStripeConfirmation();
  }

  /** Acceso de solo lectura a una factura propia; no confirma reservas ni inicia pagos. */
  async openExistingInvoice(invoiceId: string): Promise<string> {
    if (!/^[A-Z0-9]{8}$/i.test(invoiceId)) {
      throw new Error('DEMO_INVOICE_ID debe contener el identificador de la factura de demostración');
    }
    const invoiceUrl = new URL('/invoice/stays/' + invoiceId, getWebBaseUrl()).toString();
    await this.page.goto(invoiceUrl, { waitUntil: 'domcontentloaded' });
    return invoiceUrl;
  }
}
