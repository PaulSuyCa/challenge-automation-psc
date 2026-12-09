import type { HomePage } from '../../pages/phptravels/HomePage';
import type { StayBookingCriteria } from '../../data/web/phptravels/phptravels.types';
import type { HotelDetailsPage } from '../../pages/phptravels/HotelDetailsPage';

/** Orquesta el acceso al hotel destacado sin seleccionar habitaciones. */
export class HotelFlow {
  constructor(
    private readonly homePage: HomePage,
    private readonly hotelDetailsPage: HotelDetailsPage,
  ) {}

  async openFeaturedHotel(criteria: StayBookingCriteria): Promise<void> {
    await this.homePage.navigate();
    await this.homePage.acceptDemoEnvironmentNoticeIfVisible();
    await this.homePage.selectStaysTab();
    await this.homePage.openFeaturedHotel(criteria);
  }

  async openHotelDetails(criteria: StayBookingCriteria): Promise<void> {
    await this.openFeaturedHotel(criteria);
    await this.hotelDetailsPage.validateHotelDetailsLoaded(criteria.hotelName, criteria.nationality);
  }
}
