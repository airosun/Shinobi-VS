// Win rates from CPU-vs-CPU games, recalculated every time the server starts (so every deploy picks up new shinobi).
// Runs in small chunks so the server stays responsive while it works.
'use strict';
const E = require('./engine');
const AI = require('./ai');
const { SHINOBI } = require('./kits');

const GAMES_PER_PAIR = +process.env.WINRATE_GAMES || 20;   // per ordered pair (A vs B and B vs A each get this many)
const state = { status: 'idle', done: 0, total: 0, result: null, startedAt: null };

function playOne(a, b) {
  const g = E.newGame(a, b, (Math.random() * 2 ** 31) | 0);
  while (!g.over) E.resolve(g, AI.chooseActions(g));
  return { winner: g.winner, turns: g.T - 1 };
}

function start() {
  if (state.status === 'running') return;
  const ids = SHINOBI.map(s => s.id), n = ids.length;
  const pairs = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) pairs.push([i, j]);
  const wins = ids.map(() => ids.map(() => 0)), games = ids.map(() => ids.map(() => 0));
  let turns = 0, played = 0, k = 0;
  Object.assign(state, { status: 'running', done: 0, total: pairs.length * GAMES_PER_PAIR, startedAt: new Date().toISOString() });
  const step = () => {
    const until = Date.now() + 40;
    while (k < pairs.length && Date.now() < until) {
      const [i, j] = pairs[k++];
      for (let r = 0; r < GAMES_PER_PAIR; r++) {
        const o = playOne(SHINOBI[i], SHINOBI[j]);
        const w = o.winner === 0 ? 1 : o.winner === -1 ? 0.5 : 0;
        wins[i][j] += w; wins[j][i] += 1 - w; games[i][j]++; games[j][i]++;
        turns += o.turns; played++;
      }
      state.done = k * GAMES_PER_PAIR;
    }
    if (k < pairs.length) return setImmediate(step);
    const rows = SHINOBI.map((s, i) => {
      const w = wins[i].reduce((a, b) => a + b, 0), g = games[i].reduce((a, b) => a + b, 0);
      return { id: s.id, name: s.name, hp: s.hp, atk: s.atk, chakra: s.chakra, resource: s.res.name, signature: s.sig.name,
        wins: Math.round(w * 10) / 10, games: g, winRate: g ? w / g : 0 };
    });
    const matchups = ids.map((_, i) => ids.map((__, j) => (i === j || !games[i][j] ? null : wins[i][j] / games[i][j])));
    state.result = { ids, names: SHINOBI.map(s => s.name), rows, matchups, gamesPerMatchup: GAMES_PER_PAIR * 2, totalGames: played,
      avgTurns: played ? turns / played : 0, roster: n, calculatedAt: new Date().toISOString() };
    state.status = 'done';
    console.log(`Win rates ready: ${played} games across ${n} shinobi.`);
  };
  setImmediate(step);
}

function csv() {
  const r = state.result; if (!r) return '';
  const q = v => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
  const pct = v => (v === null ? '' : (100 * v).toFixed(1));
  const lines = [['Rank', 'Shinobi', 'Win %', 'Wins', 'Games', 'HP', 'ATK', 'Chakra', 'Resource', 'Signature'].join(',')];
  [...r.rows].sort((a, b) => b.winRate - a.winRate).forEach((x, i) =>
    lines.push([i + 1, x.name, pct(x.winRate), x.wins, x.games, x.hp, x.atk, x.chakra, x.resource, x.signature].map(q).join(',')));
  lines.push('', ['Matchups (row shinobi\'s win % vs column shinobi)', ...r.names].map(q).join(','));
  r.names.forEach((nm, i) => lines.push([nm, ...r.matchups[i].map(pct)].map(q).join(',')));
  lines.push('', q(`${r.totalGames} CPU-vs-CPU games, ${r.gamesPerMatchup} per matchup, calculated ${r.calculatedAt}`));
  return lines.join('\n');
}

function mount(app) {
  app.get('/api/winrates', (_, res) => res.json({ status: state.status, done: state.done, total: state.total, result: state.result }));
  app.get('/winrates.csv', (_, res) => {
    if (!state.result) return res.status(503).send('Win rates are still being calculated. Try again in a minute.');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="Shinobi VS win rates.csv"');
    res.send('﻿' + csv());
  });
}
module.exports = { start, mount, state, csv };
