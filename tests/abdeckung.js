// Node meldet nur geladene Dateien. Für die Projektquote zählen auch die
// übrigen JavaScript-Dateien mit null abgedeckten Zeilen.
const { readdirSync, readFileSync } = require('node:fs');
const { join, resolve, relative } = require('node:path');
const { spawnSync } = require('node:child_process');
const root = resolve(__dirname, '..');
const files = ['sw.js', 'server.js', ...readdirSync(join(root,'js'), {recursive:true})
  .filter(name => name.endsWith('.js')).map(name => join('js',name))];
const result = spawnSync(process.execPath, [
  '--test', '--experimental-test-coverage',
  '--test-coverage-include=js/**/*.js', '--test-coverage-include=sw.js', '--test-coverage-include=server.js',
  '--test-reporter=spec', '--test-reporter-destination=stderr',
  '--test-reporter=lcov', '--test-reporter-destination=stdout', 'tests/*.test.js'
], { cwd: root, encoding:'utf8', stdio:['ignore','pipe','inherit'] });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const reports = new Map();
for (const record of result.stdout.split('end_of_record')) {
  const file = record.match(/^SF:(.+)$/m)?.[1];
  if (!file) continue;
  reports.set(relative(root,resolve(root,file)), {
    hit: Number(record.match(/^LH:(\d+)/m)[1]),
    lines: Number(record.match(/^LF:(\d+)/m)[1])
  });
}
if (!reports.has('sw.js') || !reports.has(join('js','family.js'))) {
  throw new Error('Abdeckungsbericht unvollständig. Bitte Node-Version prüfen.');
}
let hit = 0;
let lines = 0;
const missing = [];
for (const file of files) {
  const stats = reports.get(file);
  if (stats) {
    hit += stats.hit;
    lines += stats.lines;
  } else {
    const source = readFileSync(join(root,file),'utf8');
    lines += source.match(/[^\n]*\n|[^\n]+$/g)?.length ?? 0;
    missing.push(file);
  }
}
console.log('Gesamte App: ' + hit + '/' + lines + ' Zeilen (' + (100*hit/lines).toFixed(2) + ' %)');
if (missing.length) console.log('Ohne Ausführung: ' + missing.join(', '));
