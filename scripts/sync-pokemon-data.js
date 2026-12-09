const fs = require('node:fs/promises');
const path = require('node:path');
const { readPokemonData } = require('../data/api/pokemon/dataset.cjs');

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !['--check', '--write'].includes(args[0])) {
    throw new Error('Use --check o --write');
  }
  const target = path.resolve(__dirname, '../data/api/pokemon/pokemon-cases.json');
  const rows = await readPokemonData();
  const expected = JSON.stringify(rows, null, 2) + '\n';
  if (args[0] === '--check') {
    const current = JSON.parse(await fs.readFile(target, 'utf8'));
    if (JSON.stringify(current) !== JSON.stringify(rows)) {
      throw new Error('Dataset desactualizado. Ejecutar npm run data:sync y revisar el diff.');
    }
    console.log('Dataset sincronizado: ' + rows.length + ' registros.');
    return;
  }
  // El Excel se valida por completo antes de modificar el snapshot.
  const temporary = target + '.' + process.pid + '.tmp';
  try {
    await fs.writeFile(temporary, expected, { encoding: 'utf8', flag: 'wx' });
    await fs.rename(temporary, target);
  } finally {
    await fs.rm(temporary, { force: true });
  }
  console.log('Snapshot generado: ' + rows.length + ' registros.');
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'No se pudo sincronizar el dataset');
  process.exitCode = 1;
});
