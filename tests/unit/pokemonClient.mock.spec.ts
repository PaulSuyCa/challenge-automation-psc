import { test, expect } from '@playwright/test';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { PokemonClient } from '../../api/clients/pokemon.client';
import { parsePokemonResponse } from '../../api/contracts/pokemon.contract';

const valid = { id: 1, name: 'bulbasaur', abilities: [{ ability: { name: 'overgrow' } }] };
let server: Server;
let baseUrl: string;

test.beforeAll(async () => {
  server = createServer((req, res) => {
    const route = req.url;
    if (req.method !== 'GET') {
      res.writeHead(405).end();
      return;
    }
    if (route === '/api/v2/pokemon/1' || route === '/api/v2/pokemon/bulbasaur') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(valid));
    } else if (route === '/api/v2/pokemon/unavailable') {
      res.writeHead(503, { 'Content-Type': 'text/plain' }).end('Service unavailable');
    } else if (route === '/api/v2/pokemon/invalid-contract') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ id: '1', name: 'bulbasaur' }));
    } else if (route === '/api/v2/pokemon/invalid-json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{');
    } else if (route === '/api/v2/pokemon/qa%2Fexample%3Fx%3D1') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(valid));
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not Found');
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  baseUrl = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v2/';
});

test.afterAll(async () => {
  if (!server?.listening) return;
  await new Promise<void>((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
    server.closeAllConnections();
  });
});

test('consulta por ID y nombre utilizando el cliente real', async ({ request }) => {
  const client = new PokemonClient(request, baseUrl);
  for (const id of [1, 'bulbasaur']) {
    const { response, durationMs } = await client.getPokemon(id);
    expect(response.status()).toBe(200);
    expect(durationMs).toBeGreaterThanOrEqual(0);
    expect(parsePokemonResponse(await response.json())).toEqual(valid);
  }
});

test('devuelve 404 sin intentar interpretar el error como JSON', async ({ request }) => {
  const { response } = await new PokemonClient(request, baseUrl).getPokemon('missing');
  expect(response.status()).toBe(404);
  expect(await response.text()).toBe('Not Found');
});

test('devuelve 503 para que la prueba pueda evaluar el error', async ({ request }) => {
  const { response } = await new PokemonClient(request, baseUrl).getPokemon('unavailable');
  expect(response.status()).toBe(503);
});

test('detecta una respuesta exitosa con contrato inválido', async ({ request }) => {
  const { response } = await new PokemonClient(request, baseUrl).getPokemon('invalid-contract');
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(() => parsePokemonResponse(body)).toThrow(/Contrato Pokemon inválido/);
});

test('detecta JSON malformado aunque el estado sea 200', async ({ request }) => {
  const { response } = await new PokemonClient(request, baseUrl).getPokemon('invalid-json');
  expect(response.status()).toBe(200);
  await expect(response.json()).rejects.toThrow();
});

test('codifica el identificador como un segmento de ruta', async ({ request }) => {
  const { response } = await new PokemonClient(request, baseUrl).getPokemon('qa/example?x=1');
  expect(response.status()).toBe(200);
});
