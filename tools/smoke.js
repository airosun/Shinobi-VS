// Smoke test + quick balance read: CPU vs CPU games for every pairing, with an error check.
'use strict';
const E = require('../src/engine'), AI = require('../src/ai'), { SHINOBI } = require('../src/kits');
const N = +process.argv[2] || 3, verbose = process.argv.includes('-v');
let games = 0, turns = 0, sts = 0, subs = 0, sigs = 0, errors = 0;
const rec = Object.fromEntries(SHINOBI.map(s => [s.id, [0, 0]]));
for (const a of SHINOBI) for (const b of SHINOBI) for (let k = 0; k < N; k++) {
  const g = E.newGame(a, b, (Math.random() * 2 ** 31) | 0); g.events = [];
  try {
    while (!g.over) {
      const acts = AI.chooseActions(g);
      acts.forEach(x => { if (x.kind === 'st') sts++; if (x.kind === 'sig') sigs++; if (x.kind === 'basic' && x.type === 'U') subs++; });
      E.resolve(g, acts);
      if (verbose && games === 0) console.log(g.events.join('\n'));
      g.events.length = 0;
    }
  } catch (e) { errors++; console.log('ERROR', a.id, 'vs', b.id, e.stack.split('\n').slice(0, 4).join(' | ')); continue; }
  games++; turns += g.T - 1;
  if (a !== b) { rec[a.id][0] += g.winner === 0 ? 1 : g.winner === -1 ? 0.5 : 0; rec[a.id][1]++; rec[b.id][0] += g.winner === 1 ? 1 : g.winner === -1 ? 0.5 : 0; rec[b.id][1]++; }
}
const pg = x => (x / games).toFixed(2);
console.log(`${games} games, avg ${(turns / games).toFixed(1)} turns, per game: ${pg(sts)} Secret Techniques, ${pg(sigs)} Signatures, ${pg(subs)} Substitutes, ${errors} errors`);
for (const s of SHINOBI) console.log(`  ${s.name.padEnd(16)} ${s.stars}★  ${(100 * rec[s.id][0] / rec[s.id][1]).toFixed(0)}%`);
if (errors) process.exit(1);
