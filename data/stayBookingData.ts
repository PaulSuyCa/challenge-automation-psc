import type { StayBookingCriteria } from './models/booking.types';

/** Datos de catálogo predeterminados; cada llamada devuelve una instancia nueva. */
export function createStayBookingData(overrides: Partial<StayBookingCriteria> = {}): StayBookingCriteria {
  return {
    hotelName: 'Address Downtown Dubai',
    hotelSlug: 'address-downtown-dubai',
    hotelId: '202',
    nationality: 'Peru',
    nationalityCode: 'PE',
    rooms: 1,
    adults: 2,
    children: 0,
    ...overrides,
  };
}
