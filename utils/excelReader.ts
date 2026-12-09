import { readSheet } from 'read-excel-file/node';

export interface PokemonData {
  id: number;
  name: string;
  abilities: string;
}

export async function readPokemonData(
  filePath: string
): Promise<PokemonData[]> {

  const rows = await readSheet(filePath, 'GET pokemon');

  return rows.slice(1)
    .filter(row => row.some(cell => cell !== null))
    .map((row, index) => {
      const id = Number(row[0]);
      const name = String(row[1] ?? '').trim();
      const abilities = String(row[2] ?? '').trim();

      if (!Number.isSafeInteger(id) || id <= 0 || !name || !abilities) {
        throw new Error(`Invalid Pokemon data at row ${index + 2}`);
      }

      return { id, name, abilities };
    });
}