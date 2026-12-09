import { test as base } from '@playwright/test';
import { PokemonClient } from '../api/clients/pokemon.client';
import { getBaseUrl } from '../utils/configReader';

interface ApiFixtures {
  pokemonClient: PokemonClient;
}

/** Reutiliza request de Playwright y su ciclo de vida aislado por prueba. */
export const test = base.extend<ApiFixtures>({
  pokemonClient: async ({ request }, use) => {
    await use(new PokemonClient(request, getBaseUrl()));
  },
});

export { expect } from '@playwright/test';
