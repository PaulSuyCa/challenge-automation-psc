# Playwright Native Framework

[![Quality Gate](https://github.com/PaulSuyCa/playwright-native-framework/actions/workflows/quality-gate.yml/badge.svg?branch=main&event=push)](https://github.com/PaulSuyCa/playwright-native-framework/actions/workflows/quality-gate.yml)
[![Playwright Tests](https://github.com/PaulSuyCa/playwright-native-framework/actions/workflows/playwright-tests.yml/badge.svg?branch=main&event=push)](https://github.com/PaulSuyCa/playwright-native-framework/actions/workflows/playwright-tests.yml)
[![Latest Release](https://img.shields.io/github/v/release/PaulSuyCa/playwright-native-framework)](https://github.com/PaulSuyCa/playwright-native-framework/releases/latest)
![Node.js 22](https://img.shields.io/badge/Node.js-22-339933)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)

Proyecto de automatización de pruebas desarrollado con **Playwright + TypeScript**, orientado a validar flujos API y Web. Evoluciona el challenge técnico PSC hacia un framework reutilizable; la entrega original se conserva en el historial y el tag [`v0.1.0-challenge`](https://github.com/PaulSuyCa/playwright-native-framework/tree/v0.1.0-challenge).

El proyecto cubre PokeAPI con datos externos desde Excel, PHPTravels Demo (hotel, formulario, facturas y pago Sandbox), configuración QA/CERT, pruebas unitarias y mocks HTTP, evidencias y ejecución continua.

---

## Tecnologías utilizadas

- Node.js 22, TypeScript y Playwright Test.
- read-excel-file para el dataset API.
- PokeAPI, PHPTravels Demo y Stripe Sandbox.
- GitHub Actions para calidad y regresión cross-browser.

---

## Estructura del proyecto

```text
playwright-native-framework/
├── .github/workflows/
├── api/
│   ├── clients/pokemon.client.ts
│   ├── contracts/pokemon.contract.ts
│   └── models/pokemon.types.ts
├── config/
│   ├── qa.example.properties
│   └── cert.example.properties
├── data/
│   ├── api/pokemon/
│   │   ├── Datos-pruebas.xlsx
│   │   ├── pokemon-cases.json
│   │   ├── dataset.cjs
│   │   └── dataset.d.cts
│   └── web/phptravels/
│       ├── booking.factory.ts
│       ├── phptravels.types.ts
│       └── stripe.test-data.ts
├── fixtures/
│   ├── api.fixture.ts
│   └── web.fixture.ts
├── flows/phptravels/
│   ├── hotel.flow.ts
│   ├── booking.flow.ts
│   └── payment.flow.ts
├── pages/phptravels/
│   ├── HomePage.ts
│   ├── HotelDetailsPage.ts
│   ├── BookingPage.ts
│   ├── InvoicePage.ts
│   └── PaymentPage.ts
├── reporters/summary.reporter.ts
├── scripts/
│   ├── run-tests.js
│   └── sync-pokemon-data.js
├── tests/
│   ├── api/
│   ├── config/
│   ├── unit/
│   └── web/
├── utils/
│   ├── configReader.ts
│   ├── demoExecution.cjs
│   ├── demoExecution.d.cts
│   └── evidence.ts
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── playwright.config.ts
├── tsconfig.json
└── README.md
```

Arquitectura Web: tests → fixtures → flows → Page Objects. API: tests → fixture → cliente HTTP y contrato. Las fixtures crean dependencias bajo demanda, aisladas por prueba. Las factories generan datos independientes con overrides tipados; los flows reutilizan acciones y no confirman reservas ni realizan pagos por sí solos.

---

## Instalación del proyecto

Desde Git Bash, con Node.js 22:

```bash
git clone https://github.com/PaulSuyCa/playwright-native-framework.git
cd playwright-native-framework
git switch main
npm ci
npx playwright install chromium firefox
```

**WebKit no es necesario para la ejecución local habitual.** GitHub Actions instala los tres motores en Ubuntu 24.04. Para una ejecución local explícita en WebKit, instalarlo primero si el sistema lo soporta.

---

## Configuración de ambientes

Crear los archivos locales sin sobrescribir configuraciones existentes:

```bash
cp -n config/qa.example.properties config/qa.properties
cp -n config/cert.example.properties config/cert.properties
```

Ejemplo QA:

```properties
environment=QA
baseUrl=https://pokeapi.co/api/v2
webBaseUrl=https://phptravels.net/
secretVariable=QA_SECRET_KEY
```

CERT utiliza environment=CERT y secretVariable=CERT_SECRET_KEY. Ambos apuntan actualmente a los mismos demos públicos. Prioridad: variables de proceso > .env.qa/.env.cert > .properties. Los archivos locales están ignorados por Git. No se necesitan secretos para los servicios actuales; su acceso se conserva bajo demanda para futuras APIs autenticadas.

---

## Ejecución de pruebas

### Regresión completa

```bash
npm run verify:cross:qa
npm run report
```

El runner selecciona Chromium y Firefox localmente y los tres motores en GitHub Actions cuando se utiliza el perfil cross. TypeScript y Excel/JSON se validan antes de ejecutar Playwright. La variante CERT es `npm run verify:cross:cert`. Para una validación rápida con solo Chromium, usar `npm run verify:qa`.

| Suite | Local cross | CI automático |
| --- | ---: | ---: |
| Configuration | 6 | 6 |
| Unit / Mock / Security / Reporting | 26 | 26 |
| API | 8 | 8 |
| Web Chromium | 4 | 4 |
| Web Firefox | 4 | 4 |
| Web WebKit | — | 4 |
| **Total planificado** | **48** | **52** |

Son cantidades seleccionadas, no resultados garantizados. La validación de aceptación del PR #14 registró 52/52 pruebas exitosas en CI (sin reintentos), 0 vulnerabilidades detectadas mediante npm audit y validación local confirmada. Las suites no Web se ejecutan una sola vez. Las pruebas Web no confirman reservas, abren facturas ni pagan durante la regresión. La variante rápida Chromium selecciona 44 ejecuciones.

### Pruebas API

PokeAPI valida ID, nombre, habilidades, estado HTTP, contrato parcial y duración inferior a diez segundos en positivos. Seis consultas positivas y dos negativas 404. Los mocks HTTP locales cubren también 503, JSON inválido y errores de contrato.

```bash
npm run test:api:qa
npm run test:api:cert
```

El Excel fuente está en `data/api/pokemon/Datos-pruebas.xlsx`. Al cambiarlo:

```bash
npm run data:sync
npm run data:check
```

Versionar Excel y snapshot JSON juntos. El lector es compartido entre CLI y pruebas; no se modifica el Excel durante la ejecución.

### Pruebas Web

```bash
npm run test:web:smoke:qa
npm run test:web:cross:qa
npm run test:web:cross:cert
```

El smoke usa Chromium; el perfil cross selecciona dos motores localmente y tres en Actions. Los cuatro escenarios seguros son @smoke, @hotel-details, @booking-details y @guest-details. Se usa el enlace real del hotel destacado Address Downtown Dubai y sus fechas de catálogo, con el código de nacionalidad del dataset. Se valida la nacionalidad visible en el detalle, no una búsqueda completa por destino ni la selección interactiva del país en Home. Smoke sigue verificando la presencia del control de nacionalidad.

| Proyecto | Local habitual | Actions |
| --- | :---: | :---: |
| web-chromium | Sí | Sí |
| web-firefox | Sí | Sí |
| web-webkit | No (opcional) | Sí |

Los tres tienen viewport 1366 × 768. Chromium y WebKit son motores de Playwright, no las instalaciones comerciales de Chrome o Safari. No se omite un motor solicitado explícitamente si falla: se reporta el error. Para ejecutar exclusivamente WebKit de forma opcional:

```bash
npx playwright install webkit
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep "@smoke|@hotel-details|@booking-details|@guest-details" --project=web-webkit --workers=1
```

<details>
<summary><strong>Flujo de reserva, factura y pago demo</strong></summary>

```text
Home → Stays → Hotel destacado → Deluxe Room → Booking
→ Guest Details → Stripe → Confirm Booking → Invoice
→ Stripe Checkout → Pago Sandbox → Invoice
```

| Tag | Alcance |
| --- | --- |
| @invoice | Confirmar reserva demo o consultar factura pendiente propia |
| @stripe-checkout | Abrir Stripe sin pagar |
| @paid-invoice | Revalidar factura propia pagada |
| @payment | Enviar pago de prueba autorizado |

Para consultar una factura propia, reemplazar ID_FACTURA por su identificador de ocho caracteres y elegir el estado correspondiente:

```bash
DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @invoice --project=web-chromium
DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @paid-invoice --project=web-chromium
```

Para crear una reserva demo deliberada o abrir la pasarela sin pagar:

```bash
ALLOW_DEMO_BOOKING=true node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @invoice --project=web-chromium
ALLOW_DEMO_BOOKING=true DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @stripe-checkout --project=web-chromium
```

Para pagar en Sandbox, preferir una factura propia pendiente y vigente:

```bash
ALLOW_DEMO_BOOKING=true DEMO_INVOICE_ID=ID_FACTURA npm run test:web:payment:qa
```

Omitir DEMO_INVOICE_ID únicamente al autorizar una nueva reserva demo. El runner exige un escenario transaccional explícito, Chromium, un worker y cero reintentos. No establecer DEMO_BOOKING_SCENARIO manualmente. El pago requiere origen Stripe autorizado, indicador Sandbox, tarjeta de prueba y controles contra sesiones live. No usar tarjetas reales. Verificar factura antes de repetir. Resultado esperado: Payment Status Paid, Booking Status Pending y transacción cs_test_; no se confirma una reserva real.

</details>

---

## Comandos disponibles

| Comando | Descripción |
| --- | --- |
| `npm run verify:cross:qa` | Validación completa local (48) o perfil Actions (52) |
| `npm run verify:qa` | Validación rápida Chromium (44) |
| `npm run test:qa` | Regresión segura del perfil, sin verificaciones previas |
| `npm run test:config` | Configuración |
| `npm run test:unit` | Unit, mocks, seguridad y reporting |
| `npm run test:api:qa` | API |
| `npm run test:web:cross:qa` | Web cross-browser (8 local / 12 Actions) |
| `npm run test:web:regression:qa` | Web solo Chromium (4) |
| `npm run test:web:smoke:qa` | Smoke Chromium |
| `npm run test:web:qa:headed` | Regresión Web visible |
| `npm run test:web:qa:debug` | Depuración Web |
| `npm run typecheck` | TypeScript |
| `npm run data:check` | Sincronización Excel/JSON sin escritura |
| `npm run data:sync` | Regenerar JSON |
| `npm run report` | Abrir reporte HTML |

Los comandos por ambiente tienen variantes CERT. Agregar -- --list a un comando de prueba para listar escenarios; usar -- --reporter=list,html para salida tradicional local.

---

## Reporte HTML y evidencias

El reporter personalizado muestra resultados y duración por suite, incluidos fallos, flaky, omisiones y no ejecutados. HTML conserva el detalle; JUnit se genera en CI. Las capturas se centralizan en utils/evidence.ts y los adjuntos HTTP contienen método, estado y duración.

```bash
npm run report
```

Resultados en `playwright-report/` y `test-results/`. Las ejecuciones individuales reemplazan el último reporte local; verify:cross conserva un reporte conjunto. Playwright genera screenshots en fallos, videos retenidos en fallos y traces en el primer reintento. No compartir sesiones Stripe ni identificadores de factura.

---

## Ejecución en GitHub Actions

| Job | Alcance |
| --- | --- |
| Dependency audit and configuration checks | Auditoría, TypeScript, dataset, config y unit |
| API Tests | 8 escenarios API |
| Web Smoke or Regression | 12 escenarios Web seguros en Chromium, Firefox y WebKit |
| Web Payment Flow Test | Manual y autorizado; Chromium Sandbox |

Los tres primeros se ejecutan en PR/push a main. Para regresión manual: Actions → Playwright Automation Tests → Run workflow; seleccionar environment, run_api=true, run_web=true y run_payment=false. Los jobs publican HTML, JUnit y evidencias independientes durante siete días. La rama `main` está protegida mediante un ruleset activo: requiere Pull Request, los tres checks automáticos y una rama actualizada antes del merge; bloquea force pushes y eliminaciones. El pago manual no es un check obligatorio.

Cada ejecución Playwright en Actions publica un Job Summary Markdown por job: totales por proyecto, passed, failed, flaky, skipped, no ejecutados y duración. Un caso flaky genera una advertencia visible, pero no bloquea el merge por sí solo; los fallos definitivos mantienen el resultado de error de Playwright. Los logs list de API/Web y los artefactos HTML/JUnit conservan el detalle. El resumen se genera al finalizar Playwright; si falla la instalación o se cancela el job antes, consultar los logs.

Los nuevos commits de un mismo Pull Request cancelan ejecuciones obsoletas de cada workflow. Los push a `main` y los disparos manuales tienen grupos únicos por ejecución y no se cancelan por nuevos PR. Los tres navegadores continúan en secuencia con un worker para evitar incrementar la carga al demo público.

---

## Buenas prácticas y consideraciones técnicas

- Page Object Model, fixtures tipadas, flows y factories reutilizables.
- Contratos API parciales, mocks HTTP y datos externos versionados.
- Configuración por ambiente y secretos bajo demanda.
- Aserciones web-first, evidencias aisladas y controles para operaciones transaccionales.
- QA y CERT comparten demos públicos; cambios de catálogo, modales o disponibilidad pueden afectar los resultados.

### Validación y alcance

La regresión de aceptación del PR #14 validó 52/52 ejecuciones en QA, incluidas cuatro pruebas Web por motor. Los dos workflows posteriores al merge en `main` también finalizaron correctamente: [Security and Quality Gate](https://github.com/PaulSuyCa/playwright-native-framework/actions/runs/48238660927) y [Playwright Automation Tests](https://github.com/PaulSuyCa/playwright-native-framework/actions/runs/48238660887).

El acceso al hotel destacado conserva las fechas y ocupación del enlace real del catálogo y aplica el código de nacionalidad del dataset. Se comprueba la nacionalidad en el detalle; la selección interactiva del país en Home queda fuera del alcance actual debido a la variabilidad observada en el listado de países del demo. No se simulan respuestas del proveedor en las pruebas Web de regresión. La validación de Chromium, Firefox y WebKit no implica compatibilidad universal con navegadores comerciales o móviles. El pago Sandbox requiere autorización explícita y no se repite en CI automático. QA y CERT comparten los mismos servicios públicos.

### Versionado

- `v0.1.0-challenge`: entrega original preservada.
- `v1.0.0`: primera versión estable publicada; consultar [Releases](https://github.com/PaulSuyCa/playwright-native-framework/releases) para las versiones publicadas.

---

## Autor

**Paul Suybate**  
QA Automation Engineer / Quality Engineer  
Automatización Web, API, Mobile y Performance Testing.
