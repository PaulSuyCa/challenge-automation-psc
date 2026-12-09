import { readSheet } from 'read-excel-file/node';

import type { PokemonData } from '../api/models/pokemon.types';
export type { PokemonData } from '../api/models/pokemon.types';

export async function readPokemonData(
  filePath: string
): Promise<PokemonData[]> {

  const rows = await readSheet(filePath, 'GET pokemon');

  const data = rows.slice(1)
    .map((row, index) => ({ row, rowNumber: index + 2 }))
    .filter(({ row }) => row.some(cell => cell !== null))
    .map(({ row, rowNumber }) => {
      const id = Number(row[0]);
      const name = String(row[1] ?? '').trim();
      const abilities = String(row[2] ?? '').trim();

      if (!Number.isSafeInteger(id) || id <= 0 || !name || !abilities.split(',').some(ability => ability.trim())) {
        throw new Error(`Invalid Pokemon data at row ${rowNumber}`);
      }

      return { id, name, abilities };
    });

  if (!data.length) throw new Error('Pokemon dataset is empty');
  const ids = new Set(data.map(item => item.id));
  if (ids.size !== data.length) throw new Error('Pokemon dataset contains duplicate IDs');
  return data;
}