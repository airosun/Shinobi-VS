// Smoke test + quick balance read: CPU vs CPU games for every shinobi, with a full event log on one game each.
'use strict';
const E = require('../src/engine'), AI = require('../src/ai'), { SHINOBI } = require('../src/kits');
const N = +process.argv[2] || 3;
let games = 0, turns = 0, forms = 0, sts = 0, errors = 0;
const byStar = {};
for (const a of SHINOBI) {
  for (let k = 0; k < N; k++) {
    const b = SHINOBI[(Math.random() * SHINOBI.length) | 0];
    const g = E.newGame(a, b, (Math.random() * 2 ** 31) | 0); g.events = [];
    try {
      while (!g.over) {
        const acts = AI.chooseActions(g);
        acts.forEach(x => { if (x.tf) forms++; if (x.kind === 'st') sts++; });
        E.resolve(g, acts); g.events.length = 0;
      }
    } catch (e) { errors++; console.log('ERROR', a.id, 'vs', b.id, e.stack.split('\n').slice(0, 3).join(' | ')); break; }
    games++; turns += g.T - 1;
    const d = a.stars - b.stars; (byStar[d] = byStar[d] || [0, 0])[0] += g.winner === 0 ? 1 : g.winner === -1 ? 0.5 : 0; byStar[d][1]++;
  }
}
console.log(`${games} games, avg ${(turns / games).toFixed(1)} turns, ${(forms / games).toFixed(2)} transforms/game, ${(sts / games).toFixed(2)} Secret Techniques/game, ${errors} errors`);
console.log('win rate by star gap (attacker stars − defender stars):');
for (const d of Object.keys(byStar).sort((x, y) => x - y)) console.log(`  ${d > 0 ? '+' : ''}${d}: ${(100 * byStar[d][0] / byStar[d][1]).toFixed(0)}% (${byStar[d][1]})`);
