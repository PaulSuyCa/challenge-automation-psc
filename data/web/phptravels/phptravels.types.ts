/** Contratos de datos independientes de la interfaz Web. */
export interface StayBookingCriteria {
  hotelName: string;
  hotelSlug: string;
  hotelId: string;
  nationality: string;
  nationalityCode: string;
  rooms: number;
  adults: number;
  children: number;
}

export interface TravelerData {
  title: string;
  firstName: string;
  lastName: string;
}

export interface GuestBookingData {
  title: string;
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  countryName: string;
  phone: string;
  secondAdult: TravelerData;
}

export interface StripeCardData {
  cardNumber: string;
  expiryDate: string;
  cvc: string;
  cardHolder: string;
  billingCountry?: string;
  zipCode?: string;
  phoneNumber?: string;
}
