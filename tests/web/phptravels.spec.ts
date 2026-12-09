import { test } from '@playwright/test';
import { HomePage } from '../../pages/phptravels/HomePage';
import { HotelDetailsPage } from '../../pages/phptravels/HotelDetailsPage';
import { takeScreenshot } from '../../utils/screenshotUtil';
import { stayBookingData } from '../../data/stayBookingData';
import { BookingPage } from '../../pages/phptravels/BookingPage';
import { guestBookingData } from '../../data/guestBookingData';
import { InvoicePage } from '../../pages/phptravels/InvoicePage';
import { PaymentPage } from '../../pages/phptravels/PaymentPage';
import { stripeTestCards } from '../../data/stripeTestCards';
import { getWebBaseUrl } from '../../utils/configReader';

/**
 * Pruebas Web para PHPTravels.
 */
test.describe('PHPTravels - Web Tests', () => {
  test('@smoke Validar carga inicial de Home y formulario Stays', async ({ page }, testInfo) => {
    const homePage = new HomePage(page);

    await homePage.navigate();
    await homePage.acceptDemoEnvironmentNoticeIfVisible();

    await homePage.validateHomePageLoaded();
    await homePage.validateHomeSectionsVisible();

    await homePage.selectStaysTab();
    await homePage.validateStaysFormVisible();

    await takeScreenshot(page, testInfo, 'phptravels-smoke-stays');
  });

  test('@hotel-details Validar acceso al hotel destacado y habitaciones', async ({ page }, testInfo) => {
    const homePage = new HomePage(page);
    const hotelDetailsPage = new HotelDetailsPage(page);

    await test.step('Abrir el hotel destacado con la nacionalidad de prueba', async () => {
      await homePage.navigate();
      await homePage.acceptDemoEnvironmentNoticeIfVisible();
      await homePage.selectStaysTab();
      await homePage.openFeaturedHotel(stayBookingData);
    });

    await test.step('Validar detalle y habitaciones sin crear una reserva', async () => {
      await hotelDetailsPage.validateHotelDetailsLoaded(stayBookingData.hotelName, stayBookingData.nationality);
      await hotelDetailsPage.validateRoomsSectionVisible();
    });

    await takeScreenshot(page, testInfo, 'phptravels-hotel-details');
  });

  test.describe('Reserva y pago de demostración', () => {
    // No repetir automáticamente una operación que puede crear reservas.
    test.describe.configure({ retries: 0 });

    test('@booking-details Validar selección de habitación y formulario de reserva', async ({ page }, testInfo) => {
      test.setTimeout(120000);
      const homePage = new HomePage(page);
      const hotelDetailsPage = new HotelDetailsPage(page);
      const bookingPage = new BookingPage(page);

      await test.step('Abrir el hotel y comprobar sus habitaciones', async () => {
        await homePage.navigate();
        await homePage.acceptDemoEnvironmentNoticeIfVisible();
        await homePage.selectStaysTab();
        await homePage.openFeaturedHotel(stayBookingData);
        await hotelDetailsPage.validateHotelDetailsLoaded(stayBookingData.hotelName, stayBookingData.nationality);
      });

      await test.step('Seleccionar la habitación Deluxe y continuar al formulario', async () => {
        await hotelDetailsPage.bookFirstAvailableRoom();
      });

      await test.step('Validar el formulario sin confirmar la reserva', async () => {
        await bookingPage.validateBookingPageLoaded(stayBookingData.hotelName);
      });

      await takeScreenshot(page, testInfo, 'phptravels-booking-details');
    });

    test('@guest-details Completar y validar datos antes de confirmar la reserva', async ({ page }, testInfo) => {
      test.setTimeout(120000);
      const homePage = new HomePage(page);
      const hotelDetailsPage = new HotelDetailsPage(page);
      const bookingPage = new BookingPage(page);

      await test.step('Acceder al formulario de reserva', async () => {
        await homePage.navigate();
        await homePage.acceptDemoEnvironmentNoticeIfVisible();
        await homePage.selectStaysTab();
        await homePage.openFeaturedHotel(stayBookingData);
        await hotelDetailsPage.validateHotelDetailsLoaded(stayBookingData.hotelName, stayBookingData.nationality);
        await hotelDetailsPage.bookFirstAvailableRoom();
        await bookingPage.validateBookingPageLoaded(stayBookingData.hotelName);
      });

      await test.step('Completar y comprobar los datos ficticios de los huéspedes', async () => {
        await bookingPage.fillGuestDetails(guestBookingData);
        await bookingPage.validateGuestDetailsCompleted(guestBookingData);
      });

      await test.step('Seleccionar Stripe y comprobar que la confirmación se habilita', async () => {
        await bookingPage.selectStripePaymentMethod();
        await bookingPage.acceptTermsAndConditions();
      });

      // No pulsar Confirm Booking ni acceder a la pasarela de pago.
      await takeScreenshot(page, testInfo, 'phptravels-guest-details');
    });

    test('@invoice Validar confirmación de reserva y acceso a la factura', async ({ page }, testInfo) => {
      const existingInvoiceId = process.env.DEMO_INVOICE_ID;
      test.skip(!existingInvoiceId && process.env.ALLOW_DEMO_BOOKING !== 'true', 'Se requiere una factura existente o autorización explícita del ambiente demo');
      test.setTimeout(300000);

      // Revalidar una factura propia sin generar otra reserva ni iniciar un pago.
      if (existingInvoiceId) {
        if (!/^[A-Z0-9]{8}$/i.test(existingInvoiceId)) {
          throw new Error('DEMO_INVOICE_ID debe contener el identificador de la factura de demostración');
        }
        const invoicePage = new InvoicePage(page);
        const invoiceUrl = new URL('/invoice/stays/' + existingInvoiceId, getWebBaseUrl());
        await page.goto(invoiceUrl.toString(), { waitUntil: 'domcontentloaded' });
        await invoicePage.validateInvoiceOrPaymentStepLoaded(stayBookingData.hotelName);
        await takeScreenshot(page, testInfo, 'phptravels-existing-invoice');
        return;
      }
      const homePage = new HomePage(page);
      const hotelDetailsPage = new HotelDetailsPage(page);
      const bookingPage = new BookingPage(page);
      const invoicePage = new InvoicePage(page);

      await test.step('Preparar la reserva de demostración', async () => {
        await homePage.navigate();
        await homePage.acceptDemoEnvironmentNoticeIfVisible();
        await homePage.selectStaysTab();
        await homePage.openFeaturedHotel(stayBookingData);
        await hotelDetailsPage.validateHotelDetailsLoaded(stayBookingData.hotelName, stayBookingData.nationality);
        await hotelDetailsPage.bookFirstAvailableRoom();
        await bookingPage.validateBookingPageLoaded(stayBookingData.hotelName);
        await bookingPage.fillGuestDetails(guestBookingData);
        await bookingPage.validateGuestDetailsCompleted(guestBookingData);
        await bookingPage.selectStripePaymentMethod();
        await bookingPage.acceptTermsAndConditions();
      });

      await test.step('Confirmar una sola vez y comprobar la factura', async () => {
        await bookingPage.confirmBooking();
        await invoicePage.validateInvoiceOrPaymentStepLoaded(stayBookingData.hotelName);
      });

      // El escenario termina sin abrir la pasarela ni realizar el pago.
      await takeScreenshot(page, testInfo, 'phptravels-invoice');
    });

    test('@stripe-checkout Validar acceso al formulario de Stripe sin pagar', async ({ page }, testInfo) => {
      test.skip(process.env.ALLOW_DEMO_BOOKING !== 'true', 'Solo ejecutar con autorización explícita del ambiente demo');
      test.setTimeout(240000);
      const invoicePage = new InvoicePage(page);
      const paymentPage = new PaymentPage(page);
      const existingInvoiceId = process.env.DEMO_INVOICE_ID;

      await test.step('Abrir una factura propia vigente o preparar una nueva reserva demo', async () => {
        if (existingInvoiceId) {
          if (!/^[A-Z0-9]{8}$/i.test(existingInvoiceId)) {
            throw new Error('DEMO_INVOICE_ID debe contener el identificador de la factura de demostración');
          }
          const invoiceUrl = new URL('/invoice/stays/' + existingInvoiceId, getWebBaseUrl());
          await page.goto(invoiceUrl.toString(), { waitUntil: 'domcontentloaded' });
        } else {
          const homePage = new HomePage(page);
          const hotelDetailsPage = new HotelDetailsPage(page);
          const bookingPage = new BookingPage(page);

          await homePage.navigate();
          await homePage.acceptDemoEnvironmentNoticeIfVisible();
          await homePage.selectStaysTab();
          await homePage.openFeaturedHotel(stayBookingData);
          await hotelDetailsPage.validateHotelDetailsLoaded(stayBookingData.hotelName, stayBookingData.nationality);
          await hotelDetailsPage.bookFirstAvailableRoom();
          await bookingPage.validateBookingPageLoaded(stayBookingData.hotelName);
          await bookingPage.fillGuestDetails(guestBookingData);
          await bookingPage.validateGuestDetailsCompleted(guestBookingData);
          await bookingPage.selectStripePaymentMethod();
          await bookingPage.acceptTermsAndConditions();
          await bookingPage.confirmBooking();
        }

        await invoicePage.validateInvoiceOrPaymentStepLoaded(stayBookingData.hotelName);
      });

      await test.step('Abrir Stripe desde la factura pendiente y esperar el formulario', async () => {
        await invoicePage.continueToStripePayment();
        await paymentPage.proceedToStripeCheckout();
        await paymentPage.waitForStripeFormLoaded();
      });

      // No ingresar datos de tarjeta ni enviar el formulario de pago.
      await takeScreenshot(page, testInfo, 'phptravels-stripe-checkout');
    });

    test('@paid-invoice Revalidar factura de demostración pagada sin repetir el pago', async ({ page }, testInfo) => {
      const existingInvoiceId = process.env.DEMO_INVOICE_ID;
      test.skip(!existingInvoiceId, 'Se requiere el identificador de una factura propia ya pagada');
      if (!existingInvoiceId || !/^[A-Z0-9]{8}$/i.test(existingInvoiceId)) {
        throw new Error('DEMO_INVOICE_ID debe contener el identificador de la factura de demostración');
      }
      test.setTimeout(150000);
      const invoicePage = new InvoicePage(page);
      const invoiceUrl = new URL('/invoice/stays/' + existingInvoiceId, getWebBaseUrl());
      await page.goto(invoiceUrl.toString(), { waitUntil: 'domcontentloaded' });

      // Los avisos de redirección pueden no persistir al reabrir una factura.
      // Validar los estados y la transacción persistentes sin realizar ningún pago.
      await invoicePage.validatePaidInvoice(invoiceUrl.toString(), false);
      await takeScreenshot(page, testInfo, 'phptravels-paid-invoice');
    });

    test('@payment Abrir hotel destacado, reservar y realizar el pago', async ({ page }, testInfo) => {
      test.skip(process.env.ALLOW_DEMO_BOOKING !== 'true', 'Solo ejecutar con autorización explícita del ambiente demo');
      test.setTimeout(240000);
      const homePage = new HomePage(page);
      const hotelDetailsPage = new HotelDetailsPage(page);
      const bookingPage = new BookingPage(page);
      const invoicePage = new InvoicePage(page);
      const paymentPage = new PaymentPage(page);

      const existingInvoiceId = process.env.DEMO_INVOICE_ID;
      if (existingInvoiceId) {
        if (!/^[A-Z0-9]{8}$/i.test(existingInvoiceId)) {
          throw new Error('DEMO_INVOICE_ID debe contener el identificador de la factura de demostración');
        }
        await page.goto(new URL('/invoice/stays/' + existingInvoiceId, getWebBaseUrl()).toString(), { waitUntil: 'domcontentloaded' });
      } else {
        await homePage.navigate();
        await homePage.acceptDemoEnvironmentNoticeIfVisible();
        await homePage.selectStaysTab();

        await homePage.openFeaturedHotel(stayBookingData);

        await hotelDetailsPage.validateHotelDetailsLoaded(stayBookingData.hotelName, stayBookingData.nationality);
        await hotelDetailsPage.validateRoomsSectionVisible();
        await hotelDetailsPage.bookFirstAvailableRoom();

        await bookingPage.validateBookingPageLoaded(stayBookingData.hotelName);
        await bookingPage.fillGuestDetails(guestBookingData);
        await bookingPage.validateGuestDetailsCompleted(guestBookingData);

        await bookingPage.selectStripePaymentMethod();
        await bookingPage.acceptTermsAndConditions();
        await bookingPage.confirmBooking();
      }

      await invoicePage.validateInvoiceOrPaymentStepLoaded(stayBookingData.hotelName);
      const expectedInvoiceUrl = page.url();
      await invoicePage.continueToStripePayment();

      await paymentPage.proceedToStripeCheckout();
      await paymentPage.waitForStripeFormLoaded();
      if (!stripeTestCards?.successfulVisa) {
        throw new Error('No se encontró la tarjeta de prueba successfulVisa en data/stripeTestCards.ts');
      }

      await paymentPage.payWithStripeCard(stripeTestCards.successfulVisa);
      await invoicePage.validatePaidInvoice(expectedInvoiceUrl);

      await takeScreenshot(page, testInfo, 'phptravels-payment-success');
    });
  });
});
