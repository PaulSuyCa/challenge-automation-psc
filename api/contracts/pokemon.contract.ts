import type { PokemonResponse } from '../models/pokemon.types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Valida el subconjunto del contrato utilizado por los escenarios antes de acceder a sus campos. */
export function parsePokemonResponse(value: unknown): PokemonResponse {
  if (!isRecord(value) ||
      typeof value.id !== 'number' || !Number.isSafeInteger(value.id) || value.id <= 0 ||
      typeof value.name !== 'string' || !value.name.trim() ||
      !Array.isArray(value.abilities) || value.abilities.length === 0) {
    throw new Error('Contrato Pokemon inválido: se requieren id, name y abilities');
  }

  const abilities = value.abilities.map((item: unknown) => {
    if (!isRecord(item) || !isRecord(item.ability) ||
        typeof item.ability.name !== 'string' || !item.ability.name.trim()) {
      throw new Error('Contrato Pokemon inválido: ability.name debe ser un texto no vacío');
    }
    return { ability: { name: item.ability.name } };
  });
  return { id: value.id, name: value.name, abilities };
}
