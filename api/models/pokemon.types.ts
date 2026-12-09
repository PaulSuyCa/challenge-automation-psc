/** Contratos de datos esperados y de la respuesta parcial de PokeAPI. */
export interface PokemonData {
  id: number;
  name: string;
  abilities: string;
}

export interface PokemonResponse {
  id: number;
  name: string;
  abilities: Array<{ ability: { name: string } }>;
}
