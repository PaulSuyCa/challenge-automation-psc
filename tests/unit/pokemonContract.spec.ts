import { test, expect } from '@playwright/test';
import { parsePokemonResponse } from '../../api/contracts/pokemon.contract';
import { readPokemonData } from '../../data/api/pokemon/dataset.cjs';
import cases from '../../data/api/pokemon/pokemon-cases.json';

test('el dataset registrado coincide con el Excel del reto', async () => {
  const actual = await readPokemonData();
  expect(actual, 'Ejecutar npm run data:sync al modificar el Excel').toEqual(cases);
});

test('acepta el contrato requerido y campos adicionales del proveedor', () => {
  const valid = { id: 1, name: 'bulbasaur', abilities: [{ ability: { name: 'overgrow', url: 'ignored' }, slot: 1 }], height: 7 };
  expect(parsePokemonResponse(valid)).toEqual({ id: 1, name: 'bulbasaur', abilities: [{ ability: { name: 'overgrow' } }] });
});

test('rechaza un ID no numérico o no válido', () => {
  for (const id of ['1', 0, 1.5, NaN]) {
    expect(() => parsePokemonResponse({ id, name: 'bulbasaur', abilities: [{ ability: { name: 'overgrow' } }] })).toThrow(/Contrato Pokemon inválido/);
  }
});

test('rechaza respuestas sin campos esenciales', () => {
  for (const value of [null, [], {}, { id: 1, name: '', abilities: [] }, { id: 1, name: 'bulbasaur', abilities: null }]) {
    expect(() => parsePokemonResponse(value)).toThrow(/Contrato Pokemon inválido/);
  }
});

test('rechaza habilidades vacías o con estructura incorrecta', () => {
  for (const abilities of [[], [null], [{ ability: null }], [{ ability: { name: 123 } }], [{ ability: { name: ' ' } }]]) {
    expect(() => parsePokemonResponse({ id: 1, name: 'bulbasaur', abilities })).toThrow(/Contrato Pokemon inválido/);
  }
});
