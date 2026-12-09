# Revisión de cierre del framework

## Evidencia previa al último endurecimiento

En el commit 95ba625 del PR #14, Security and Quality Gate y Playwright Automation Tests finalizaron con éxito (runs 48229690380 y 48229690442). API Tests, Web Smoke or Regression y Dependency audit and configuration checks fueron exitosos; Web Payment Flow Test se omitió. Se verificó la existencia de los seis artefactos independientes de configuración/unit, API y Web. La regresión local fue confirmada por el propietario. Esta evidencia corresponde al commit anterior, no sustituye la ejecución del último cambio.

## Hallazgo corregido

Los comandos de pago dedicados ya limitaban navegador y reintentos, pero una ejecución general con ALLOW_DEMO_BOOKING=true podía seleccionar varios escenarios transaccionales. Se añadió validación explícita de selección en el runner, comprobación del escenario en las pruebas y verificación del origen demo antes de las acciones de confirmación y apertura de Stripe. Se conservan los controles Sandbox y la revalidación de factura propia sin pago. Se agregaron seis pruebas aisladas de seguridad y la comprobación del snapshot por CLI en CI. No se ejecuta un pago nuevo para validar estas medidas.

## Checklist final

- [ ] Validar último commit: TypeScript, data:check, 6 pruebas de configuración, 22 del proyecto unit, 8 API y 4 Web no transaccionales.
- [ ] Verificar checks y artefactos del PR #14.
- [ ] Integrar únicamente cuando el propietario apruebe.
- [ ] Probar ejecución manual de API y regresión Web (run_payment=false) tras integrar.
- [ ] Proteger main con los checks automáticos; no exigir el pago manual.
- [ ] Preservar referencia de la entrega original y renombrar repositorio desde Settings cuando el propietario lo decida.
- [ ] Actualizar el portafolio en su repositorio independiente.

## Límites conocidos

QA y CERT comparten demos públicos. La cobertura de contrato es parcial y la búsqueda de hotel utiliza el catálogo destacado. La regresión principal usa Chromium; Firefox y WebKit no han sido revalidados en esta fase. Los servicios públicos pueden variar. No se afirma una reserva real ni una certificación de seguridad. La protección de main y el renombramiento requieren permisos de administración; no se realizan en este PR.
