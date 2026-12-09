# Validación incremental del flujo Web de PHPTravels

La evidencia del Smoke Test de diciembre de 2026 muestra el catálogo actualizado de hoteles destacados, el selector de nacionalidad `#st_nat_trigger`, el campo `#st_nat_q` y la ruta actual del hotel Address Downtown Dubai.

## Alcance de esta adecuación

- Seleccionar y verificar la nacionalidad.
- Abrir el enlace generado del hotel destacado, conservando sus fechas dinámicas y verificando hotel, nacionalidad y ocupación.
- Validar el detalle y la sección de habitaciones sin crear una reserva.
- Validar la selección de la habitación Deluxe y la llegada al formulario de reserva mediante `@booking-details`, sin confirmar la reserva ni realizar el pago.
- Mantener el flujo de reserva y pago existente, sin reintentos automáticos.

El acceso directo por el catálogo no equivale a completar el formulario de búsqueda de Stays. Las fechas fijas del reto original no controlan este enlace; se usan las fechas generadas por el sitio.

## Validación local

```sh
npm ci
npm run typecheck
npm run test:web:smoke:qa -- --project=web-chromium
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @hotel-details --project=web-chromium
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @booking-details --project=web-chromium --headed
```

El flujo de pago debe ejecutarse únicamente en un ambiente de demostración autorizado, verificando que el gateway esté en modo de pruebas y utilizando datos ficticios. No se ejecuta en esta validación inicial.

El escenario `@hotel-details` fue validado localmente por el propietario. La selección de habitación y los locators del formulario de reserva, factura y Stripe aún requieren validación. Ejecutar `@booking-details` solo en el ambiente demo autorizado; el escenario se detiene antes de confirmar la reserva. No se afirma que el flujo de pago completo esté validado.
