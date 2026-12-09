import type { StayBookingCriteria, GuestBookingData } from '../../data/web/phptravels/phptravels.types';
import type { HotelDetailsPage } from '../../pages/phptravels/HotelDetailsPage';
import type { BookingPage } from '../../pages/phptravels/BookingPage';
import type { HotelFlow } from './hotel.flow';

/** Prepara una reserva sin confirmarla. Las acciones transaccionales permanecen explícitas en el test. */
export class BookingFlow {
  constructor(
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
}
