# Playwright Native Framework

Framework de automatización **Web y API con Playwright Test y TypeScript**, evolucionado a partir del challenge técnico original. Utiliza fixtures tipadas, Page Object Model, flujos de negocio, factories de datos, clientes API y validación de contratos parciales. La entrega histórica se conserva en el historial y la rama `feature/automation-testing`.

## Arquitectura

```text
api/          Clientes HTTP, modelos y contratos
config/       Ejemplos de configuración QA/CERT
data/         Factories, modelos, Excel y snapshot JSON
fixtures/     Inyección de páginas, flujos, clientes y datos
flows/        Orquestación de acciones Web
pages/        Page Objects y validaciones de pantalla
scripts/      Ejecución por ambiente y sincronización de datos
tests/
  api/        Pruebas PokeAPI
  config/     Configuración aislada
  unit/       Factories, contrato y cliente con servidor local
  web/        Escenarios PHPTravels
utils/        Configuración, lectura Excel y evidencias
docs/         Guías técnicas
.github/      Workflows CI/CD
```

## Inicio rápido

Node.js 22 (versión utilizada en CI), npm y Git. Los tests API y del proyecto unit no necesitan navegador.

```bash
git clone https://github.com/PaulSuyCa/challenge-automation-psc.git
cd challenge-automation-psc
git switch main
npm ci
cp config/qa.example.properties config/qa.properties
cp config/cert.example.properties config/cert.properties
npx playwright install chromium
```

No sobrescribir configuraciones locales existentes. En Linux/CI puede ser necesario `npx playwright install --with-deps chromium`. QA y CERT apuntan por defecto a los mismos demos públicos; no representan despliegues independientes. Las suites actuales no requieren secretos. No incluir credenciales reales en configuración o evidencias.

## Ejecución

| Comando | Alcance |
| --- | --- |
| `npm run typecheck` | TypeScript |
| `npm run test:config` | 6 pruebas aisladas de configuración |
| `npm run test:unit` | 22 pruebas de factories, datos, contrato, cliente local y seguridad del runner |
| `npm run data:check` | Verificar Excel/JSON sin escribir |
| `npm run data:sync` | Regenerar el snapshot desde Excel |
| `npm run test:api:qa` | 8 pruebas API (6 positivas y 2 negativas) |
| `npm run test:web:smoke:qa -- --project=web-chromium` | Smoke Web |
| `npm run test:web:regression:qa` | 4 escenarios sin confirmar reservas ni pagar |
| `npm run report` | Abrir el último reporte HTML local |

Los comandos por ambiente tienen variantes CERT. Para listar escenarios sin ejecutarlos, usar `npm run test:api:qa -- --list`. Los navegadores Firefox y WebKit están configurados, pero la regresión y el pipeline descritos se validan en Chromium; instalar los navegadores adicionales antes de utilizarlos.

## API Testing

PokeAPI: consultas por ID y nombre para cada registro de `data/Datos-pruebas.xlsx`. El cliente encapsula HTTP, la fixture administra el contexto y las pruebas validan estado, latencia, contrato parcial e información esperada. Dos negativos esperan 404. El proyecto unit simula respuestas HTTP en localhost, sin contactar servicios externos. El límite de diez segundos para positivos es un criterio del reto, no una prueba de carga.

El Excel es la fuente de datos. Después de modificarlo, ejecutar `npm run data:sync`, revisar el diff y confirmar ambos archivos juntos. El Quality Gate comprueba su coherencia.

## Web Testing

PHPTravels Demo: acceso al hotel destacado del catálogo, habitación Deluxe, formulario y datos ficticios. No equivale a ejecutar una búsqueda completa por destino y fechas. Los ocho escenarios están registrados por separado.

| Tag | Objetivo |
| --- | --- |
| @smoke | Home y formulario Stays |
| @hotel-details | Detalle y habitaciones |
| @booking-details | Selección de habitación y formulario |
| @guest-details | Huéspedes y preparación de confirmación |
| @invoice | Confirmar reserva demo o revalidar factura pendiente propia |
| @stripe-checkout | Abrir Stripe sin pagar |
| @paid-invoice | Revalidar factura propia pagada |
| @payment | Pago de prueba autorizado en Stripe Sandbox |

Los cuatro primeros no confirman reservas ni realizan pagos. Los demás requieren una factura propia o autorización explícita según el caso. Para una ejecución de pago demo deliberada en Git Bash:

```bash
ALLOW_DEMO_BOOKING=true npm run test:web:payment:qa
```

Solo usar datos y tarjetas de prueba. El runner exige un único escenario demo explícito y Chromium, fija un worker y cero reintentos y rechaza selecciones amplias. Las acciones transaccionales requieren el origen HTTPS de PHPTravels Demo y la autorización del escenario. No habilitar la autorización para una ejecución general. Antes de repetir una ejecución fallida, verificar si la factura ya fue pagada. El resultado observado del demo es Payment Status Paid, Booking Status Pending y una transacción de prueba; no se confirma una reserva real con el proveedor. Consultar [Flujo Web](docs/web-booking-flow.md) para revalidar facturas y controles Sandbox.

## CI/CD y evidencias

GitHub Actions ejecuta Security and Quality Gate (auditoría, TypeScript, configuración y unitarias), API y Web Smoke como jobs separados. La regresión Web y el pago demo son manuales; el pago está desactivado por defecto. Se generan reportes HTML y JUnit en CI, adjuntos HTTP, capturas, videos en fallos y traces según la configuración de cada suite. Retención de artefactos: siete días. No compartir tokens ni datos de facturas en evidencias públicas.

## Documentación técnica

- [Gestión de configuración](docs/configuration-management.md)
- [Custom Fixtures](docs/custom-fixtures.md)
- [Reusable Flows](docs/reusable-flows.md)
- [Page Objects](docs/page-objects.md)
- [Data Factories](docs/data-factories.md)
- [Arquitectura API](docs/api-architecture.md)
- [Flujo Web y seguridad del pago](docs/web-booking-flow.md)
- [CI/CD y protección de main](docs/ci-cd.md)

## Autor

**Paul Suybate** — QA Automation Engineer / Quality Engineer.
