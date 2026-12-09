# CI/CD y gestión de evidencias

## Estrategia

| Workflow / job | Disparador | Alcance |
| --- | --- | --- |
| Security and Quality Gate | PR y push a main | Audit (umbral high), TypeScript, configuración y unitarias |
| API Tests | PR/push main o manual run_api | Seis casos positivos y dos negativos PokeAPI, sin navegador |
| Web Smoke or Regression | PR/push main o manual run_web | Smoke automático; cuatro casos no transaccionales en ejecución manual |
| Web Payment Flow Test | Solo manual run_payment=true | Un escenario de pago demo en Chromium, sin reintentos |

Los jobs API y Web son independientes: el fallo de API no impide ejecutar Smoke. Cada job usa un entorno aislado y conserva su propio reporte. No se ejecutan pagos automáticos ni se programa carga sobre servicios públicos. Los dos ambientes apuntan a los demos actuales, no a despliegues independientes.

## Reproducibilidad y seguridad

- Node.js 22 y Ubuntu 24.04 en ambos workflows; instalación mediante npm ci.
- Checkout con persist-credentials=false y permisos contents: read.
- Configuración copiada de los ejemplos versionados; ambiente validado por el script.
- Inputs manuales se consumen como variables de entorno, sin interpolar su contenido en comandos de shell.
- Límite de duración por job; un worker para las suites externas. No se cancela automáticamente un pago en curso ni se reintenta.
- Regresión Web con ALLOW_DEMO_BOOKING=false y sin DEMO_INVOICE_ID. El pago conserva los controles demo/Sandbox; solo el paso manual correspondiente habilita la autorización. El runner admite únicamente un escenario transaccional en Chromium, un worker y cero reintentos.

## Evidencias

| Artifact | Contenido |
| --- | --- |
| configuration-test-report | HTML de configuración y unitarias |
| configuration-unit-results | JUnit y resultados de configuración y unitarias |
| playwright-report-api-qa / cert | HTML API |
| test-results-api-qa / cert | JUnit y evidencias API |
| playwright-report-web-qa / cert | HTML Smoke o regresión |
| test-results-web-qa / cert | JUnit y evidencias Web |
| playwright-report-payment-qa / cert | HTML del pago demo manual |
| test-results-payment-qa / cert | JUnit y evidencias del pago demo manual |

Los nombres qa/cert representan el sufijo del ambiente seleccionado. La publicación se intenta incluso si falla la prueba; si no existen archivos, no se inventa un reporte. Retención: siete días. No compartir públicamente evidencias de sesiones Stripe ni datos de facturas. JUnit se genera en CI mediante playwright.config.ts; localmente se conserva el reporter HTML habitual.

## Validación

```bash
npm run typecheck
npm run test:config
npm run test:unit
npm run test:api:qa -- --workers=1
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep "@smoke|@hotel-details|@booking-details|@guest-details" --project=web-chromium --workers=1
```

En el PR revisar ambos workflows y los artefactos independientes. Para probar el disparador manual, usar main una vez integrado el cambio y seleccionar run_api=true, run_web=true, run_payment=false. No ejecutar un nuevo pago para validar el pipeline.

## Protección de main

La rama main no tiene protección clásica activa al momento de revisar el repositorio. Después de integrar este PR y verificar los checks, configurar desde Settings → Rules / Branches: requerir pull request y los checks automáticos del Quality Gate, API Tests y Web Smoke or Regression. No exigir el job manual de pago. El cambio de reglas y los permisos del repositorio requieren la decisión del propietario; no se modifican en este PR.

El Quality Gate incluye pruebas del cliente contra un servidor HTTP local y la verificación Excel/JSON. El README resume los comandos; la protección de main y el portafolio externo requieren acciones separadas del propietario.
