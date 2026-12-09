# Validación incremental del flujo Web de PHPTravels

La evidencia del Smoke Test de diciembre de 2026 muestra el catálogo actualizado de hoteles destacados, el selector de nacionalidad `#st_nat_trigger`, el campo `#st_nat_q` y la ruta actual del hotel Address Downtown Dubai.

## Alcance de esta adecuación

- Seleccionar y verificar la nacionalidad.
- Abrir el enlace generado del hotel destacado, conservando sus fechas dinámicas y verificando hotel, nacionalidad y ocupación.
- Validar el detalle y la sección de habitaciones sin crear una reserva.
- Validar la selección de la habitación Deluxe y la llegada al formulario de reserva mediante `@booking-details`, sin confirmar la reserva ni realizar el pago.
- Completar datos ficticios de huéspedes, seleccionar Stripe y comprobar que se habilita la confirmación mediante `@guest-details`, sin pulsar el botón de confirmación.
- Mantener el flujo de reserva y pago existente, sin reintentos automáticos.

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

El flujo de pago debe ejecutarse únicamente en un ambiente de demostración autorizado, verificando que el gateway esté en modo de pruebas y utilizando datos ficticios. No se ejecuta en esta validación inicial.

Los escenarios `@hotel-details` y `@booking-details` fueron validados localmente por el propietario. El nuevo escenario `@guest-details` queda pendiente de ejecución, especialmente la selección y representación del código telefónico, cuyas opciones abiertas no se han inspeccionado todavía. La factura y la pasarela Stripe aún requieren validación. Ejecutar estos escenarios solo en el ambiente demo autorizado; se detienen antes de confirmar la reserva. No se afirma que el flujo de pago completo esté validado.
