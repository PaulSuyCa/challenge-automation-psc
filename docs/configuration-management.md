# Gestión de la configuración

Esta refactorización incremental conserva las pruebas Web y API existentes y la interfaz de los métodos de acceso a la configuración.

## Configuración local

- Copia `config/qa.example.properties` a `config/qa.properties` (o los archivos equivalentes para CERT).
- Opcionalmente, crea `.env.qa` o `.env.cert` con credenciales ficticias para pruebas locales y variables de configuración que necesites sobrescribir. Nunca incluyas credenciales en los commits.
- Instala las dependencias con `npm ci`.

El ambiente predeterminado es QA. La interfaz de línea de comandos acepta únicamente `qa` o `cert`. La variable preferida es `TEST_ENV`; se conserva `ENV` por compatibilidad. Si ambas se proporcionan directamente, deben coincidir.

Para sobrescribir las URLs, el orden de prioridad es: variables de entorno del proceso > archivo local `.env` > archivo `.properties` del ambiente seleccionado. El formato local admite entradas `CLAVE=valor` sin comillas y comentarios de línea completa. Las URLs deben ser absolutas, usar HTTP(S) y no incluir credenciales, parámetros de consulta ni fragmentos.

Los ejemplos actuales de QA y CERT apuntan a los mismos servicios públicos de demostración, no a despliegues aislados. Los secretos solo son obligatorios cuando una prueba invoca el método que los obtiene. Desde la refactorización API, las suites públicas actuales no requieren secretos: se eliminaron su registro y los valores de respaldo en CI. El acceso bajo demanda se conserva para futuros servicios autenticados y las pruebas aisladas de configuración.

## Comandos

```sh
npm run typecheck
npm run test:config
npm run test:api:qa
npm run test:web:smoke:cert
```

Las pruebas de configuración utilizan archivos locales temporales y no necesitan un servicio externo ni un navegador. Se mantiene la compatibilidad con los comandos de pruebas API y Web existentes.
