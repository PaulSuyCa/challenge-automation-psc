import { test } from '../../fixtures/web.fixture';
import type { TestInfo } from '@playwright/test';
import { isDemoScenarioAuthorized, type DemoScenario } from '../../utils/demoExecution.cjs';
import { takeScreenshot } from '../../utils/screenshotUtil';
import { stripeTestCards } from '../../data/stripeTestCards';

/** Evita duplicar acciones transaccionales entre proyectos, reintentos o repeticiones. */
function canRunDemoScenario(testInfo: TestInfo, scenario: DemoScenario): boolean {
  return isDemoScenarioAuthorized(process.env, scenario) &&
    testInfo.project.name === 'web-chromium' &&
    testInfo.retry === 0 && testInfo.repeatEachIndex === 0;
}

/**
 * Pruebas Web para PHPTravels.
 */
test.describe('PHPTravels - Web Tests', () => {
  test('@smoke Validar carga inicial de Home y formulario Stays', async ({ page, homePage }, testInfo) => {
    await homePage.navigate();
    await homePage.acceptDemoEnvironmentNoticeIfVisible();

    await homePage.validateHomePageLoaded();
    await homePage.validateHomeSectionsVisible();

    await homePage.selectStaysTab();
    await homePage.validateStaysFormVisible();

    await takeScreenshot(page, testInfo, 'phptravels-smoke-stays');
  });

  test('@hotel-details Validar acceso al hotel destacado y habitaciones', async ({ page, hotelDetailsPage, hotelFlow, stayBookingData }, testInfo) => {
    await test.step('Abrir el hotel destacado con la nacionalidad de prueba', async () => {
      await hotelFlow.openFeaturedHotel(stayBookingData);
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

    test('@booking-details Validar selección de habitación y formulario de reserva', async ({ page, hotelDetailsPage, bookingPage, hotelFlow, stayBookingData }, testInfo) => {
      test.setTimeout(120000);

      await test.step('Abrir el hotel y comprobar sus habitaciones', async () => {
        await hotelFlow.openHotelDetails(stayBookingData);
      });

      await test.step('Seleccionar la habitación Deluxe y continuar al formulario', async () => {
        await hotelDetailsPage.selectDeluxeRoomAndContinue();
      });

      await test.step('Validar el formulario sin confirmar la reserva', async () => {
        await bookingPage.validateBookingPageLoaded(stayBookingData.hotelName);
      });

      await takeScreenshot(page, testInfo, 'phptravels-booking-details');
    });

    test('@guest-details Completar y validar datos antes de confirmar la reserva', async ({ page, bookingFlow, stayBookingData, guestBookingData }, testInfo) => {
      test.setTimeout(120000);

      await test.step('Acceder al formulario de reserva', async () => {
        await bookingFlow.openBookingForm(stayBookingData);
      });

      await test.step('Completar y comprobar los datos ficticios de los huéspedes', async () => {
        await bookingFlow.fillAndValidateGuestDetails(guestBookingData);
      });

      await test.step('Seleccionar Stripe y comprobar que la confirmación se habilita', async () => {
        await bookingFlow.prepareStripeConfirmation();
      });

      // No pulsar Confirm Booking ni acceder a la pasarela de pago.
      await takeScreenshot(page, testInfo, 'phptravels-guest-details');
    });

    test('@invoice Validar confirmación de reserva y acceso a la factura', async ({ page, bookingPage, invoicePage, bookingFlow, stayBookingData, guestBookingData }, testInfo) => {
      const existingInvoiceId = process.env.DEMO_INVOICE_ID;
      test.skip(!existingInvoiceId && !canRunDemoScenario(testInfo, '@invoice'), 'Se requiere una factura propia o un escenario demo explícito en Chromium');
      test.setTimeout(300000);

      // Revalidar una factura propia sin generar otra reserva ni iniciar un pago.
      if (existingInvoiceId) {
        await bookingFlow.openExistingInvoice(existingInvoiceId);
        await invoicePage.validatePendingInvoice(stayBookingData.hotelName);
        await takeScreenshot(page, testInfo, 'phptravels-existing-invoice');
        return;
      }

      await test.step('Preparar la reserva de demostración', async () => {
        await bookingFlow.prepareBooking(stayBookingData, guestBookingData);
      });

      await test.step('Confirmar una sola vez y comprobar la factura', async () => {
        await bookingPage.confirmBooking();
        await invoicePage.validatePendingInvoice(stayBookingData.hotelName);
      });

      // El escenario termina sin abrir la pasarela ni realizar el pago.
      await takeScreenshot(page, testInfo, 'phptravels-invoice');
    });

    test('@stripe-checkout Validar acceso al formulario de Stripe sin pagar', async ({ page, bookingPage, invoicePage, bookingFlow, paymentFlow, stayBookingData, guestBookingData }, testInfo) => {
      test.skip(!canRunDemoScenario(testInfo, '@stripe-checkout'), 'Se requiere un escenario demo explícito en Chromium');
      test.setTimeout(240000);
      const existingInvoiceId = process.env.DEMO_INVOICE_ID;

      await test.step('Abrir una factura propia vigente o preparar una nueva reserva demo', async () => {
        if (existingInvoiceId) {
          await bookingFlow.openExistingInvoice(existingInvoiceId);
        } else {

          await bookingFlow.prepareBooking(stayBookingData, guestBookingData);
          await bookingPage.confirmBooking();
        }

        await invoicePage.validatePendingInvoice(stayBookingData.hotelName);
      });

      await test.step('Abrir Stripe desde la factura pendiente y esperar el formulario', async () => {
        await paymentFlow.openStripeCheckout();
      });

      // No ingresar datos de tarjeta ni enviar el formulario de pago.
      await takeScreenshot(page, testInfo, 'phptravels-stripe-checkout');
    });

    test('@paid-invoice Revalidar factura de demostración pagada sin repetir el pago', async ({ page, invoicePage, bookingFlow }, testInfo) => {
      const existingInvoiceId = process.env.DEMO_INVOICE_ID;
      test.skip(!existingInvoiceId, 'Se requiere el identificador de una factura propia ya pagada');
      if (!existingInvoiceId) throw new Error('DEMO_INVOICE_ID debe contener el identificador de la factura de demostración');
      test.setTimeout(150000);
      const invoiceUrl = await bookingFlow.openExistingInvoice(existingInvoiceId);

      // Los avisos de redirección pueden no persistir al reabrir una factura.
      // Validar los estados y la transacción persistentes sin realizar ningún pago.
      await invoicePage.validatePaidInvoice(invoiceUrl, false);
      await takeScreenshot(page, testInfo, 'phptravels-paid-invoice');
    });

    test('@payment Abrir hotel destacado, reservar y realizar el pago', async ({ page, hotelDetailsPage, bookingPage, invoicePage, paymentPage, hotelFlow, bookingFlow, paymentFlow, stayBookingData, guestBookingData }, testInfo) => {
      test.skip(!canRunDemoScenario(testInfo, '@payment'), 'Se requiere un escenario demo explícito en Chromium');
      test.setTimeout(240000);

      const existingInvoiceId = process.env.DEMO_INVOICE_ID;
      if (existingInvoiceId) {
        await bookingFlow.openExistingInvoice(existingInvoiceId);
      } else {
        await hotelFlow.openHotelDetails(stayBookingData);
        await hotelDetailsPage.validateRoomsSectionVisible();
        await bookingFlow.selectRoomAndOpenForm(stayBookingData.hotelName);
        await bookingFlow.fillAndValidateGuestDetails(guestBookingData);

        await bookingFlow.prepareStripeConfirmation();
        await bookingPage.confirmBooking();
      }

      await invoicePage.validatePendingInvoice(stayBookingData.hotelName);
      const expectedInvoiceUrl = page.url();
      await paymentFlow.openStripeCheckout();
      if (!stripeTestCards?.successfulVisa) {
        throw new Error('No se encontró la tarjeta de prueba successfulVisa en data/stripeTestCards.ts');
      }

      await paymentPage.payWithStripeCard(stripeTestCards.successfulVisa);
      await invoicePage.validatePaidInvoice(expectedInvoiceUrl);

      await takeScreenshot(page, testInfo, 'phptravels-payment-success');
    });
  });
});
