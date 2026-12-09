import { randomUUID } from 'node:crypto';
import type { GuestBookingData, StayBookingCriteria, TravelerData } from './phptravels.types';

export type GuestBookingOverrides = Partial<Omit<GuestBookingData, 'secondAdult'>> & {
  secondAdult?: Partial<TravelerData>;
};

/** Genera datos ficticios por prueba; permite sobrescribir el correo para reproducir un escenario. */
export function createGuestBookingData(overrides: GuestBookingOverrides = {}): GuestBookingData {
  const { secondAdult, ...primaryGuest } = overrides;
  return {
    title: 'Mr',
    firstName: 'Paul',
    lastName: 'Automation',
    email: 'qa-' + randomUUID() + '@example.com',
    countryCode: 'PE +51',
    countryName: 'Peru',
    phone: '999888777',
    ...primaryGuest,
    secondAdult: {
      title: 'Miss',
      firstName: 'Yaneth',
      lastName: 'Tester',
      ...secondAdult,
    },
  };
}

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
