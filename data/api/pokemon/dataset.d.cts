import type { PokemonData } from '../../../api/models/pokemon.types';
export function readPokemonData(filePath?: string): Promise<PokemonData[]>;
