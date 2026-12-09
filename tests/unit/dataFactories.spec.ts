import { test, expect } from '@playwright/test';
import { createStayBookingData } from '../../data/stayBookingData';
import { createGuestBookingData } from '../../data/guestBookingData';

test('conserva el catálogo y la ocupación esperados sin fechas vencidas', () => {
  const stay = createStayBookingData();
  expect(stay).toEqual({
    hotelName: 'Address Downtown Dubai',
    hotelSlug: 'address-downtown-dubai',
    hotelId: '202',
    nationality: 'Peru',
    nationalityCode: 'PE',
    rooms: 1,
    adults: 2,
    children: 0,
  });
});

test('personaliza los datos del hotel sin compartir objetos', () => {
  const first = createStayBookingData({ nationality: 'Chile', nationalityCode: 'CL' });
  const second = createStayBookingData();
  expect(first.nationality).toBe('Chile');
  expect(first.nationalityCode).toBe('CL');
  first.rooms = 2;
  expect(second.rooms).toBe(1);
  expect(second.nationality).toBe('Peru');
  expect(createStayBookingData().rooms).toBe(1);
});

test('genera un correo ficticio único por instancia', () => {
  const first = createGuestBookingData();
  const second = createGuestBookingData();
  expect(first.email).toMatch(/^qa-[a-f0-9-]{36}@example\.com$/);
  expect(second.email).toMatch(/^qa-[a-f0-9-]{36}@example\.com$/);
  expect(first.email).not.toBe(second.email);
});

test('permite datos reproducibles y overrides parciales de viajeros', () => {
  const guest = createGuestBookingData({
    email: 'reproducible@example.com',
    firstName: 'Test',
    secondAdult: { firstName: 'Guest' },
  });
  expect(guest.email).toBe('reproducible@example.com');
  expect(guest.firstName).toBe('Test');
  expect(guest.secondAdult).toEqual({ title: 'Miss', firstName: 'Guest', lastName: 'Tester' });
  expect(guest.countryCode).toBe('PE +51');
});

test('aísla los objetos anidados y no modifica los overrides', () => {
  const overrides = { secondAdult: { firstName: 'Guest' } };
  const first = createGuestBookingData(overrides);
  const second = createGuestBookingData(overrides);
  first.secondAdult.firstName = 'Changed';
  first.firstName = 'Changed';
  expect(second.secondAdult.firstName).toBe('Guest');
  expect(second.firstName).toBe('Paul');
  expect(overrides.secondAdult.firstName).toBe('Guest');
  expect(createGuestBookingData().secondAdult.firstName).toBe('Yaneth');
});
