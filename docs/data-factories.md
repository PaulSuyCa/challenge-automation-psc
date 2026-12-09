# Data Factories Web

## Objetivo

Generar instancias independientes de datos de prueba, sin dependencias adicionales ni objetos compartidos entre escenarios. Los contratos se ubican en `data/models/booking.types.ts`, sin depender de Page Objects ni del navegador.

| Factory | Responsabilidad |
| --- | --- |
| createStayBookingData | Crear criterios del hotel destacado con overrides tipados. |
| createGuestBookingData | Crear huésped y segundo adulto independientes, con correo ficticio único por defecto y overrides parciales. |

```ts
import { createGuestBookingData } from '../data/guestBookingData';

const guest = createGuestBookingData({
  email: 'reproducible@example.com',
  secondAdult: { firstName: 'Guest' },
});
```

Las fixtures Web suministran una instancia de cada factory por prueba cuando se solicita. El correo predeterminado utiliza UUID y el dominio reservado example.com; puede sobrescribirse con datos ficticios autorizados para reproducir casos. Los campos de identidad y teléfono conservan los valores de prueba anteriores. No se generan tarjetas aleatorias: la tarjeta Stripe de pruebas y sus controles Sandbox permanecen intactos.

Se eliminan del contrato de catálogo los campos destination, checkIn y checkOut que no intervenían en el flujo; las fechas siguen proviniendo del enlace generado por PHPTravels. Los overrides no implican que el sitio soporte hoteles, habitaciones u ocupaciones arbitrarios: las limitaciones del flujo actual siguen vigentes.

## Validación

```bash
npm run typecheck
npm run test:config
npm run test:unit
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep "@smoke|@hotel-details|@booking-details|@guest-details" --project=web-chromium --workers=1
```

Cinco pruebas unitarias sin navegador ni servicios externos comprueban los valores predeterminados, overrides, unicidad de correo y aislamiento de objetos. El Quality Gate ejecuta configuración y unitarias juntas para conservar un reporte combinado. La regresión Web no confirma reservas ni realiza pagos. No se modifica la API ni la data Excel en esta fase.
