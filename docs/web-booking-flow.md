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

El runner exige un único tag transaccional (@invoice, @stripe-checkout o @payment), el archivo Web y --project=web-chromium. Fija un worker y cero reintentos, y rechaza combinaciones de escenarios o flags que permitan repetir operaciones. Inyecta DEMO_BOOKING_SCENARIO de forma interna; no establecerlo manualmente. Antes de confirmar la reserva o abrir la pasarela se exige el origen HTTPS https://phptravels.net. Una ejecución directa de Playwright sin el escenario autorizado no habilita estas acciones.

Sin esa variable, los escenarios `@invoice` (salvo que se proporcione una factura existente) y los escenarios `@stripe-checkout` y `@payment` se omiten. El método de confirmación también bloquea la acción si no está autorizada. El workflow manual de pago habilita la variable únicamente cuando se solicita expresamente la ejecución del flujo de pago; el operador debe comprobar que el destino y Stripe estén en modo de pruebas.

La evidencia de diciembre de 2026 confirma que la reserva de demostración se genera con estado Pending y Payment Status Unpaid. La factura se identifica por su URL e identificador; el escenario `@invoice` fue validado localmente por el propietario. El acceso a Stripe Checkout fue validado localmente por el propietario. La evidencia del pago de prueba muestra Payment Successful, Booking Received, Payment Status Paid y Booking Status Pending.

Para revalidar una factura propia todavía vigente sin generar otra reserva, usar Git Bash y sustituir el identificador por el de la ejecución anterior:

```bash
DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @invoice --project=web-chromium --headed
```

El modo de factura existente no confirma reservas ni pulsa Make Payment. Si ha expirado, no repetir automáticamente; revisar el estado antes de autorizar una nueva reserva de demostración. Para crear una nueva reserva en Git Bash, utilizar explícitamente `ALLOW_DEMO_BOOKING=true` delante del comando correspondiente.

## Acceso a Stripe sin efectuar el pago

El escenario `@stripe-checkout` abre el formulario desde una factura pendiente con Stripe seleccionado y comprueba que exista un campo de tarjeta visible. No completa datos de tarjeta ni envía el pago. Se requiere autorización expresa del ambiente demo.

En Git Bash, reutilizar una factura propia aún vigente (reemplazar ID_FACTURA):

```bash
ALLOW_DEMO_BOOKING=true DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @stripe-checkout --project=web-chromium --headed
```

Si no existe una factura vigente, omitir DEMO_INVOICE_ID para crear una nueva reserva de demostración autorizada. Sin ALLOW_DEMO_BOOKING=true el escenario se omite. La navegación al formulario fue validada localmente. El escenario completo solo debe ejecutarse en modo de pruebas.

## Validación final del pago de prueba

El escenario `@payment` ejecuta el flujo completo con una nueva reserva demo o reutiliza una factura propia vigente si se proporciona DEMO_INVOICE_ID. Antes de completar la tarjeta y antes de pulsar Pay, exige autorización explícita, origen HTTPS `checkout.stripe.com` e indicador visible Sandbox dentro del encabezado. Bloquea rutas o consultas con sesiones cs_live_. Solo admite la Visa de pruebas configurada y un formulario identificado dentro de un frame de Stripe autorizado. El snapshot de diciembre de 2026 confirma el indicador Sandbox y los campos del formulario, pero no incluye la URL de la página principal ni del frame; los orígenes admitidos aún requieren verificación en ejecución. No compartir URL de sesiones, tokens ni claves.
```bash
ALLOW_DEMO_BOOKING=true node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @payment --project=web-chromium --headed
```

El resultado esperado en el demo es regresar a la misma factura, mostrar Payment Successful y Booking Received, Payment Status Paid, Booking Status Pending y una transacción de Stripe con prefijo cs_test_. El estado Pending corresponde a la reserva con el proveedor, no al pago. El demo no emite confirmaciones reales con proveedores. No se ha verificado un estado Confirmed con el proveedor; queda fuera del alcance de esta prueba de pago. La revalidación local de la factura pagada fue confirmada por el propietario; el flujo completo de pago no se repite en cada refactorización. No se vuelve a enviar el pago ante un fallo de validación; inspeccionar la factura existente primero. No utilizar tarjetas reales.

Si la factura de una ejecución fallida sigue pendiente y vigente, se puede proporcionar `DEMO_INVOICE_ID` junto con `ALLOW_DEMO_BOOKING=true` para evitar generar otra reserva. Si el pago ya se envió, verificar la factura sin repetir el pago.

## Revalidación de una factura ya pagada

El escenario `@paid-invoice` es de solo lectura y requiere el ID de una factura propia previamente pagada. No confirma reservas, no abre Stripe ni pulsa Pay. En Git Bash:

```bash
DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @paid-invoice --project=web-chromium --headed
```

Sustituir ID_FACTURA por el identificador de ocho caracteres de la factura propia. En esta revalidación no se exigen avisos que puedan aparecer únicamente tras la redirección del pago. Se mantienen las comprobaciones de factura, estados, transacción de prueba y ausencia de Make Payment.
