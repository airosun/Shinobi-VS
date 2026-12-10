// What each player is allowed to see: both sides, the actions on offer, and the turn reveal.
'use strict';
const E = require('./engine');
const ART = require('../data/art.json');
const TYPE = { S: 'Strike', T: 'Ninja Tool', U: 'Substitute', ST: 'Secret Technique' };

function art(p) { const a = ART[p.f.id] || {}; return { img: a.front, v: 'base' }; }

function effectList(p, g) {
  const Tn = g.T, out = [];
  for (const kind of Object.keys(E.DOT)) {
    const bs = p.burns.filter(b => (b.kind || 'burn') === kind); if (!bs.length) continue;
    const total = bs.reduce((a, b) => a + b.x * b.left, 0), per = bs.reduce((a, b) => a + b.x, 0);
    const t = Math.max(...bs.map(b => b.left + Math.max(0, (b.start || 0) - Tn)));
    out.push({ id: kind, debuff: true, n: per, t, tip: `${E.DOT[kind][1]}: takes ${per} damage at the end of each turn for ${t} more turn${t > 1 ? 's' : ''}${bs.length > 1 ? ` (${bs.map(b => `${b.x} × ${b.left}`).join(' + ')})` : ''}, ${total} total.` });
  }
  if ((p.mem.regenUntil || 0) >= Tn) { const t = p.mem.regenUntil - Tn + 1, n = p.mem.regenAmt || 6;
    out.push({ id: 'regen', n, t, tip: `${p.mem.regenName || 'Healing'}: heals ${n} HP at the end of each turn for ${t} more turn${t > 1 ? 's' : ''} (this one included), ${n * t} total.` }); }
  if ((p.mem.linkUntil || 0) >= Tn) { const t = p.mem.linkUntil - Tn + 1;
    out.push({ id: 'ritual', t, tip: `Jashin Ritual: whoever hits ${p.f.name} takes half that damage too. ${t} turn${t > 1 ? 's' : ''} left (this one included).` }); }
  if ((p.sigLock || 0) >= Tn) out.push({ id: 'sealed', debuff: true, t: p.sigLock - Tn + 1, tip: `Mind Body Switch: can't use ${p.f.sig.name}${p.sigLock > Tn ? ` for ${p.sigLock - Tn + 1} turns` : ' this turn'}` });
  for (const t of ['S', 'T', 'U']) if (E.locked(p, t, Tn)) {
    const left = p.locks[t] - Tn + 1;
    out.push({ id: 'lock', type: t, debuff: true, t: left, tip: `Can't use ${TYPE[t]}${left > 1 ? ` for ${left} turns` : ' this turn'}` });
  }
  if (p.forced && p.forced.T === Tn) out.push({ id: 'forced', debuff: true, t: 1, tip: `Shadow Possession: must use ${TYPE[p.forced.type]} this turn` });
  if (p.buff && p.buff.until >= Tn) out.push({ id: 'charge', n: p.buff.bonus, t: p.buff.until - Tn + 1, tip: `${p.buff.name}: wins deal +${p.buff.bonus} (${p.buff.until - Tn + 1} turn${p.buff.until > Tn ? 's' : ''} left)` });
  return out;
}

function side(g, i) {
  const p = g.p[i], o = g.p[1 - i], f = p.f, s = E.sigOf(p, o);
  return {
    id: f.id, name: f.name, art: art(p), hp: Math.max(0, p.hp), maxHp: p.maxHp, dmgTurn: p.dmgTurn || 0, healTurn: p.healTurn || 0, atk: f.atk,
    chakra: p.chakra, maxChakra: p.maxChakra, stReady: p.chakra >= p.maxChakra,
    res: { name: f.res.name, icon: f.res.icon, n: p.res, max: p.maxRes },
    subCost: E.subCost(p), subStreak: p.subStreak, moves: f.moves,
    copied: f.sig.copy && s ? s.name : null,
    effects: effectList(p, g),
  };
}

function sigBlock(g, i) {
  const p = g.p[i], o = g.p[1 - i];
  const r = E.sigReady(g, p, o); if (r) return r;
  if (E.locked(p, E.sigType(p, o), g.T)) return `${TYPE[E.sigType(p, o)]} blocked`;
  return 'Unavailable';
}
// every button the player should see this turn, usable or greyed out with the reason
function actionList(g, i) {
  const p = g.p[i], o = g.p[1 - i], f = p.f, legal = E.legalActions(g, i), has = a => legal.some(l => E.sameAct(l, a));
  const forced = p.forced && p.forced.T === g.T ? 'Shadow Possession' : null;
  const why = t => forced || (E.locked(p, t, g.T) ? 'Blocked' : null);
  const out = [];
  out.push({ kind: 'basic', type: 'S', title: f.moves.S, sub: 'Strike · beats Ninja Tool', blocked: has({ kind: 'basic', type: 'S' }) ? null : why('S') || 'Blocked' });
  out.push({ kind: 'basic', type: 'T', title: f.moves.T, sub: 'Ninja Tool · beats Substitute', blocked: has({ kind: 'basic', type: 'T' }) ? null : why('T') || 'Blocked' });
  const sc = E.subCost(p);
  out.push({ kind: 'basic', type: 'U', title: f.moves.U, sub: `Substitute · beats Strike · ${sc} Chakra`,
    blocked: has({ kind: 'basic', type: 'U' }) ? null : why('U') || `Needs ${sc} Chakra` });
  const s = E.sigOf(p, o), st = E.sigType(p, o);
  const cost = f.sig.spendAll ? `all ${f.res.name}` : `${f.sig.cost} ${f.res.name}`;
  out.push({ kind: 'sig', type: st, title: f.sig.copy ? (s ? `Copy: ${s.name}` : f.sig.name) : f.sig.name, sub: `Signature · ${TYPE[st]} · ${cost}`,
    blocked: has({ kind: 'sig', type: st }) ? null : forced || sigBlock(g, i) });
  out.push({ kind: 'st', type: 'ST', title: f.st.name, sub: `Secret Technique · full Chakra (${p.maxChakra})`,
    blocked: has({ kind: 'st', type: 'ST' }) ? null : forced || `Needs ${p.maxChakra} Chakra` });
  return out;
}

function view(g, seat, pending, reveal) {
  let rv = null;
  if (reveal) {
    const pick = a => (seat === 1 ? [a[1], a[0]] : a);
    rv = { turn: reveal.turn, kind: reveal.kind, winner: reveal.winner < 0 ? -1 : reveal.winner === seat ? 'me' : 'opp', acts: pick(reveal.acts),
      before: { hp: pick(reveal.before.hp), chakra: pick(reveal.before.chakra), res: pick(reveal.before.res), art: pick(reveal.before.art) },
      events: reveal.events, announce: (reveal.announce || []).map(a => ({ side: a.side === seat ? 'me' : 'opp', text: a.text })) };
  }
  return {
    turn: g.T, over: g.over, winner: g.winner, seat,
    me: side(g, seat), opp: side(g, 1 - seat),
    actions: g.over ? [] : actionList(g, seat),
    waiting: !!pending[seat], oppReady: !!pending[1 - seat], reveal: rv,
  };
}

function actLabel(g, i, a) {
  const p = g.p[i], o = g.p[1 - i], f = p.f;
  if (a.kind === 'st') return { title: f.st.name, sub: 'SECRET TECHNIQUE', type: 'ST' };
  if (a.kind === 'sig') { const s = E.sigOf(p, o); return { title: f.sig.copy ? `Copy: ${s.name}` : s.name, sub: `Signature · ${TYPE[a.type]}`, type: a.type, sig: true }; }
  return { title: f.moves[a.type], sub: a.type === 'U' ? `Substitute · ${E.subCost(p)} Chakra` : TYPE[a.type], type: a.type };
}
module.exports = { view, actLabel, art, TYPE };
