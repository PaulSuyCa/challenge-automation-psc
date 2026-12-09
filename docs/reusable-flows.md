# Flujos reutilizables Web

## Arquitectura

```text
tests/web → fixtures/web.fixture.ts → flows/phptravels → pages/phptravels
```

Las pruebas solicitan las fixtures de los flujos o de los Page Objects según sus necesidades. Las fixtures inyectan las mismas instancias de Page Objects por prueba. Los flujos no crean navegadores, no almacenan datos globales ni dependen de otros tests.

| Flujo | Responsabilidad |
| --- | --- |
| HotelFlow | Abrir el hotel destacado y, cuando corresponde, comprobar el detalle. |
| BookingFlow | Seleccionar habitación, preparar datos de huéspedes y términos; acceder a una factura propia. |
| PaymentFlow | Navegar desde una factura pendiente hasta el formulario de Stripe. |

## Ejemplo

```ts
import { test } from '../../fixtures/web.fixture';
import { stayBookingData } from '../../data/stayBookingData';
import { guestBookingData } from '../../data/guestBookingData';

test('Preparar reserva sin confirmarla', async ({ bookingFlow }) => {
  await bookingFlow.openBookingForm(stayBookingData);
  await bookingFlow.fillAndValidateGuestDetails(guestBookingData);
  await bookingFlow.prepareStripeConfirmation();
});
```

Los datos se reciben por parámetro. Las validaciones de pantalla permanecen en los Page Objects. Los pasos descriptivos de Playwright y las capturas siguen en los tests; la confirmación de reserva y el envío del pago continúan siendo llamadas explícitas, protegidas por las validaciones existentes. No se cambian tags, retries, timeouts ni dependencias. La selección de hotel sigue utilizando el catálogo destacado, no el formulario completo de búsqueda.

El acceso a una factura existente valida su identificador antes de navegar. No cambia los estados ni repite el pago. Se conservan los escenarios de solo lectura y los controles de autorización.

## Validación

```bash
npm run typecheck
npm run test:config
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --list --project=web-chromium
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep "@smoke|@hotel-details|@booking-details|@guest-details" --project=web-chromium --workers=1
```

Se esperan ocho escenarios registrados y cuatro pruebas Web no transaccionales exitosas. No activar ALLOW_DEMO_BOOKING para esta regresión. La ejecución completa de pago queda fuera de esta revisión; consultar [web-booking-flow.md](web-booking-flow.md). No se afirma que los cambios hayan superado la ejecución hasta obtener evidencia.
