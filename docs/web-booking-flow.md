# Validación incremental del flujo Web de PHPTravels

La evidencia del Smoke Test de diciembre de 2026 muestra el catálogo actualizado de hoteles destacados, el selector de nacionalidad `#st_nat_trigger`, el campo `#st_nat_q` y la ruta actual del hotel Address Downtown Dubai.

## Alcance de esta adecuación

- Seleccionar y verificar la nacionalidad.
- Abrir el enlace generado del hotel destacado, conservando sus fechas dinámicas y verificando hotel, nacionalidad y ocupación.
- Validar el detalle y la sección de habitaciones sin crear una reserva.
- Validar la selección de la habitación Deluxe y la llegada al formulario de reserva mediante `@booking-details`, sin confirmar la reserva ni realizar el pago.
- Completar datos ficticios de huéspedes, seleccionar Stripe y comprobar que se habilita la confirmación mediante `@guest-details`, sin pulsar el botón de confirmación.
- Confirmar una reserva de demostración y validar la factura con `@invoice`, sin iniciar el pago.
- Mantener el flujo de pago existente, sin reintentos automáticos. Los escenarios que confirman reservas requieren autorización explícita mediante `ALLOW_DEMO_BOOKING=true`.

El acceso directo por el catálogo no equivale a completar el formulario de búsqueda de Stays. Las fechas fijas del reto original no controlan este enlace; se usan las fechas generadas por el sitio.

## Validación local

```sh
npm ci
npm run typecheck
npm run test:web:smoke:qa -- --project=web-chromium
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @hotel-details --project=web-chromium
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @booking-details --project=web-chromium --headed
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @guest-details --project=web-chromium --headed
```

Los escenarios `@hotel-details`, `@booking-details` y `@guest-details` fueron validados localmente por el propietario.

## Confirmación de reserva de demostración

Ejecutar únicamente en un ambiente demo autorizado y con datos ficticios. El escenario `@invoice` sí confirma una reserva, pero no realiza un pago. En PowerShell:

```powershell
$env:ALLOW_DEMO_BOOKING = 'true'
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @invoice --project=web-chromium --headed
Remove-Item Env:ALLOW_DEMO_BOOKING
```

Sin esa variable, los escenarios `@invoice` (salvo que se proporcione una factura existente) y `@payment` se omiten. El método de confirmación también bloquea la acción si no está autorizada. El workflow manual de pago habilita la variable únicamente cuando se solicita expresamente la ejecución del flujo de pago; el operador debe comprobar que el destino y Stripe estén en modo de pruebas.

La evidencia de diciembre de 2026 confirma que la reserva de demostración se genera con estado Pending y Payment Status Unpaid. La factura se identifica por su URL e identificador; la validación actualizada está pendiente de ejecución local. Stripe Checkout y el resultado del pago aún requieren evidencia.

Para revalidar una factura propia todavía vigente sin generar otra reserva, usar Git Bash y sustituir el identificador por el de la ejecución anterior:

```bash
DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @invoice --project=web-chromium --headed
```

El modo de factura existente no confirma reservas ni pulsa Make Payment. Si ha expirado, no repetir automáticamente; revisar el estado antes de autorizar una nueva reserva de demostración. Para crear una nueva reserva en Git Bash, utilizar explícitamente `ALLOW_DEMO_BOOKING=true` delante del comando correspondiente.
