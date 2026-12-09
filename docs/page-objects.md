# Estándar de Page Objects Web

## Responsabilidades

Los Page Objects encapsulan los locators, acciones y validaciones de su pantalla. Los flujos coordinan distintas pantallas; los tests conservan la intención del escenario. Las fixtures inyectan la página y gestionan las instancias por prueba.

| Page Object | Responsabilidad |
| --- | --- |
| HomePage | Navegación, aviso demo y catálogo destacado. |
| HotelDetailsPage | Detalle del hotel y selección de la habitación Deluxe. |
| BookingPage | Resumen, huéspedes, viajeros y estado inicial del pago. |
| InvoicePage | Factura pendiente, acceso a Stripe y factura pagada. |
| PaymentPage | Formulario Stripe y controles de pago de prueba. |

## Convenciones

- Clases PascalCase y métodos/locators camelCase en inglés. Comentarios y documentación en español.
- Preferir roles, nombres accesibles y placeholders. Conservar los selectores verificados cuando son necesarios.
- Getters privados tipados para elementos reutilizados y aserciones web-first.
- Inyección de Page por constructor; evitar clases base sin responsabilidad compartida real.
- Métodos con objetivos concretos; no introducir esperas fijas ni ocultar errores.
- Mantener explícitas las operaciones transaccionales y controles demo/Sandbox.

## Cambios

- `bookFirstAvailableRoom` → `selectDeluxeRoomAndContinue`: refleja la habitación seleccionada realmente.
- `validateInvoiceOrPaymentStepLoaded` → `validatePendingInvoice`: describe el estado anterior al pago.
- BookingPage agrupa las aserciones existentes en cuatro métodos privados.
- InvoicePage reutiliza el locator Make Payment y elimina la navegación antigua sin consumidores en los flujos Web revisados.
- Constructores consistentes y tipo explícito del locator en PaymentPage.

Se mantienen los datos, dependencias, tags, tiempos de espera, reintentos y controles de seguridad existentes. No se implementa aún la búsqueda completa de hotel ni la generalización de habitaciones.

## Validación

```bash
npm run typecheck
npm run test:config
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --list --project=web-chromium
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep "@smoke|@hotel-details|@booking-details|@guest-details" --project=web-chromium --workers=1
```

Se esperan ocho escenarios registrados y cuatro pruebas Web sin confirmar reservas ni realizar pagos. La revalidación opcional de una factura propia previamente pagada utiliza @paid-invoice, sin enviar otro pago. Consultar [web-booking-flow.md](web-booking-flow.md). La ejecución funcional está pendiente.
