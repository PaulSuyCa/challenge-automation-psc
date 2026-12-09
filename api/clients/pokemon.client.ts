import type { APIRequestContext, APIResponse } from '@playwright/test';
import { performance } from 'node:perf_hooks';

export interface PokemonResult {
  response: APIResponse;
  durationMs: number;
}

/** Cliente HTTP sin aserciones de negocio. Playwright administra el contexto por prueba. */
export class PokemonClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly baseUrl: string,
  ) {}

  async getPokemon(identifier: number | string): Promise<PokemonResult> {
    const endpoint = this.baseUrl.replace(/\/+$/, '') + '/pokemon/' + encodeURIComponent(String(identifier));
    const start = performance.now();
    const response = await this.request.get(endpoint, { failOnStatusCode: false, timeout: 30000 });
    return { response, durationMs: performance.now() - start };
  }
}
