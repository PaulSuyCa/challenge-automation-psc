import { randomUUID } from 'node:crypto';
import type { GuestBookingData, TravelerData } from './models/booking.types';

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
