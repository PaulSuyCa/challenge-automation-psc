import { test, expect } from '../../fixtures/api.fixture';
import type { TestInfo } from '@playwright/test';
import type { PokemonResult } from '../../api/clients/pokemon.client';
import type { PokemonData } from '../../api/models/pokemon.types';
import { parsePokemonResponse } from '../../api/contracts/pokemon.contract';
import cases from '../../data/api/pokemon/pokemon-cases.json';

const pokemonCases: PokemonData[] = cases;
if (!pokemonCases.length) throw new Error('Dataset Pokemon vacío; sincronizar el Excel antes de ejecutar');

/** Adjunta únicamente metadatos HTTP, nunca secretos, cabeceras ni cuerpos. */
async function attachHttpSummary(testInfo: TestInfo, { response, durationMs }: PokemonResult): Promise<void> {
  await testInfo.attach('http-summary', {
    body: JSON.stringify({ method: 'GET', status: response.status(), durationMs: Math.round(durationMs) }),
    contentType: 'application/json',
  });
}

/** Cada registro y modalidad de consulta se reportan como una prueba independiente. */
test.describe('PokeAPI - Validación de Pokémon desde Excel', () => {
  for (const pokemon of pokemonCases) {
    for (const [mode, identifier] of [
      ['ID', pokemon.id],
      ['nombre', pokemon.name.toLowerCase()],
    ] as const) {
      test(`GET Pokemon por ${mode} - ${pokemon.id} ${pokemon.name}`, async ({ pokemonClient }, testInfo) => {
        const { response, durationMs } = await pokemonClient.getPokemon(identifier);

        await attachHttpSummary(testInfo, { response, durationMs });

        expect(response.status(), 'Estado HTTP esperado').toBe(200);
        expect(durationMs, 'Tiempo de respuesta en ms').toBeLessThan(10000);
        const body = parsePokemonResponse(await response.json());

        expect(body.id).toBe(pokemon.id);
        expect(body.name).toBe(pokemon.name.toLowerCase());
        const responseAbilities = body.abilities.map(item => item.ability.name);
        const expectedAbilities = pokemon.abilities.split(',').map(ability => ability.trim().toLowerCase()).filter(Boolean);

        for (const ability of expectedAbilities) {
          expect(responseAbilities).toContain(ability);
        }
      });
    }
  }
});

/** Consultas no destructivas a identificadores inexistentes. */
test.describe('PokeAPI - Casos negativos', () => {
  for (const [label, identifier] of [
    ['ID inexistente', 0],
    ['nombre inexistente', 'qa-nonexistent-pokemon-2026'],
  ] as const) {
    test(`@negative GET Pokemon - ${label}`, async ({ pokemonClient }, testInfo) => {
      const { response, durationMs } = await pokemonClient.getPokemon(identifier);
      await attachHttpSummary(testInfo, { response, durationMs });
      // El proveedor puede devolver texto en errores; no imponer el contrato de éxito.
      expect(response.status()).toBe(404);
    });
  }
});
