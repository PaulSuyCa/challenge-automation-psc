# Arquitectura API Testing

## Estructura

```text
api/
├── clients/pokemon.client.ts
├── models/pokemon.types.ts
└── contracts/pokemon.contract.ts
fixtures/api.fixture.ts
data/pokemon-cases.json
tests/api/pokemon.spec.ts
tests/unit/pokemonContract.spec.ts
```

El cliente utiliza APIRequestContext nativo de Playwright, sin Axios ni un cliente base innecesario. La fixture crea el cliente por prueba con la URL del ambiente. El cliente mide la duración de la petición, devuelve la respuesta sin aserciones de negocio y no registra cabeceras, secretos ni cuerpos. El test verifica primero el estado HTTP y después el contrato parcial de respuesta, ID, nombre y habilidades esperadas. La evidencia HTTP adjunta únicamente método, estado y duración.

## Data-driven testing

El Excel original `data/Datos-pruebas.xlsx` sigue siendo la fuente de datos. Playwright registra los tests de forma síncrona; la lectura del Excel es asíncrona. Por ello se utiliza un snapshot JSON versionado para el descubrimiento, con los tres registros reales del Excel (Bulbasaur, Pikachu y Snorlax). Cada registro genera dos pruebas independientes, por ID y por nombre.

Al modificar el Excel, ejecutar `npm run data:sync` y revisar el diff de `data/pokemon-cases.json`. `npm run data:check` verifica el contenido sin modificar archivos. El comando y las pruebas reutilizan el mismo lector. `npm run test:unit` compara ambos archivos y falla ante cualquier divergencia. No se actualiza el snapshot automáticamente durante una prueba ni se ignoran discrepancias. Se conserva la lectura del Excel y se valida que no esté vacío ni contenga IDs duplicados.

## Seguridad

PokeAPI no requiere autenticación. Se elimina el acceso al secreto y el registro de su hash en las pruebas; se retiran también los fallbacks e inyección de secrets del workflow. La configuración y la utilidad SHA-256 se conservan para uso futuro; SHA-256 es hash, no cifrado. La entrega histórica del challenge no se modifica. No se envían secretos a PokeAPI.

## Validación

```bash
npm run typecheck
npm run test:config
npm run test:unit
npm run data:check
npm run test:api:qa -- --list
npm run test:api:qa -- --workers=1
```

Se esperan seis pruebas de configuración, veintidós pruebas del proyecto unit (incluidas seis de integración local con servidor HTTP simulado y seis de seguridad del runner), seis API positivas y dos negativas. El proyecto unit no requiere navegador ni servicios externos. El contrato valida solo los campos usados por el challenge, no el OpenAPI completo. Los negativos en vivo consultan dos identificadores inexistentes y esperan 404 sin imponer el contrato de éxito. El servidor local simula éxito, 404, 503, contrato inválido, JSON malformado y codificación de ruta; no representa un contrato completo del proveedor. El umbral de 10 segundos se conserva como criterio del challenge, no como prueba de carga. Las pruebas API se ejecutan secuencialmente dentro de este archivo para limitar solicitudes al servicio público. QA y CERT continúan apuntando al mismo demo.
