// Shinobi VS core engine: Strike / Ninja Tool / Substitute, a unique resource and Signature move per shinobi,
// a Passive that boosts one basic action, and a full-Chakra Secret Technique.
'use strict';

const RULES = {
  START_CHAKRA: 2,       // everyone starts with enough Chakra for one Substitute
  HIT_CHAKRA: 1,         // Chakra for taking a hit
  BASIC_CHAKRA: 1,       // Chakra for using Strike or a Ninja Tool
  SUB_MULT: 1.5,         // a winning Substitute counterattacks for 1.5x ATK
  SUB_COST_START: 1,     // Substitute costs 1 Chakra, +1 for each Substitute in a row before it
  ST_REFUND: 1,          // a Secret Technique (costs the full bar) gives 1 Chakra back afterwards
  ST_SUB_MULT: 0.5,      // a Substitute halves a Secret Technique
  TURN_LIMIT: 60,
};
// Strike beats Ninja Tool, Ninja Tool beats Substitute, Substitute beats Strike
const S = 'S', T = 'T', U = 'U';
const BEATS = { S: T, T: U, U: S };
const TYPE = { S: 'Strike', T: 'Ninja Tool', U: 'Substitute', ST: 'Secret Technique' };

// ---------- RNG ----------
function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// ---------- log ----------
function emit(g, text) { if (g.events) g.events.push(text); }
function announce(g, p, text) { if (!g.events) return; g.events.push('★ ' + text); (g.announce = g.announce || []).push({ side: g.p.indexOf(p), text }); }
const nameOf = p => p.f.name;
function stat(g, p) { return g && g.stats ? g.stats[g.p.indexOf(p)] : null; }
// unique-resource bookkeeping: gross gained / spent per side, for the post-match mechanics panel
function resFlow(g, p, d) { if (p.resSeen === undefined) p.resSeen = p.res; p.resSeen += d; const st = stat(g, p); if (!st || !d) return; if (d > 0) st.resGained = (st.resGained || 0) + d; else st.resSpent = (st.resSpent || 0) - d; }
function resSync(g, p) { if (p.resSeen === undefined) p.resSeen = p.res; const d = p.res - p.resSeen; if (d) resFlow(g, p, d); }
function ustat(g, p, key, n = 1) { const st = stat(g, p); if (!st || !n) return; st.unique = st.unique || {}; st.unique[key] = (st.unique[key] || 0) + n; }

// ---------- players ----------
function makePlayer(f) {
  const r = f.res;
  return { f, hp: f.hp, maxHp: f.hp, chakra: RULES.START_CHAKRA, maxChakra: f.chakra, res: r.start || 0, maxRes: r.max,
    subStreak: 0, sigLock: 0, locks: {}, forced: null, burns: [], buff: null, mem: {}, hist: [], dmgTurn: 0, healTurn: 0, hitTurn: false };
}
function clonePlayer(p) {
  return { ...p, locks: { ...p.locks }, forced: p.forced && { ...p.forced }, burns: p.burns.map(b => ({ ...b })), buff: p.buff && { ...p.buff },
    mem: { ...p.mem }, hist: p.hist.slice(-4), dmgTurn: 0, healTurn: 0, hitTurn: false };
}
function newGame(fA, fB, seed) { return { T: 1, p: [makePlayer(fA), makePlayer(fB)], rng: makeRng(seed), over: false, winner: null }; }
function cloneGame(g) { return { T: g.T, p: [clonePlayer(g.p[0]), clonePlayer(g.p[1])], rng: g.rng, over: g.over, winner: g.winner, sim: true }; }

// ---------- resources & statuses ----------
function gain(g, p, n, quiet) {
  if (n <= 0 || p.hp <= 0) return;
  const b = p.chakra; p.chakra = Math.min(p.maxChakra, p.chakra + n);
  if (!quiet && p.chakra > b) emit(g, `${nameOf(p)} gains ${p.chakra - b} Chakra.`);
}
function addRes(g, p, n, why) {
  if (!n || p.hp <= 0) return;
  resSync(g, p); const b = p.res; p.res = Math.max(0, Math.min(p.maxRes, p.res + n)); resFlow(g, p, p.res - b);
  if (p.res !== b) emit(g, `${nameOf(p)} ${p.res > b ? 'gains' : 'loses'} ${Math.abs(p.res - b)} ${p.f.res.name}${why ? ` (${why})` : ''}: ${p.res}/${p.maxRes}.`);
}
function heal(g, p, n, why) {
  if (p.hp <= 0 || n <= 0) return; const b = p.hp; p.hp = Math.min(p.maxHp, p.hp + n); p.healTurn = (p.healTurn || 0) + p.hp - b;
  const st = stat(g, p); if (st) st.healed += p.hp - b;
  if (p.hp > b) { emit(g, `${nameOf(p)} heals ${p.hp - b} HP${why ? ` (${why})` : ''}.`); if (why) ustat(g, p, `HP healed (${why})`, p.hp - b); }
}
// damage that isn't a hit: Burn ticks, Gate strain
function selfDmg(g, p, n, why, owner) {
  if (n <= 0 || p.hp <= 0) return;
  p.hp -= n; p.dmgTurn += n; const st = stat(g, p); if (st) st.otherTaken += n;
  if (owner && owner !== p) ustat(g, owner, `${why} damage dealt`, n); else ustat(g, p, `${why} taken`, n);
  emit(g, `${nameOf(p)} takes ${n} damage (${why}).`);
}
const DOT = { burn: ['Burned', 'Burn'], poison: ['Poisoned', 'Poison'], insects: ['infested', 'Insects'] };
function burn(g, p, x, turns, owner, why, kind = 'burn') {
  p.burns.push({ x, left: turns, start: g.T + 1, by: g.p.indexOf(owner), kind });
  emit(g, `${nameOf(p)} is ${DOT[kind][0]}: ${x} damage at the end of the next ${turns > 1 ? turns + ' turns' : 'turn'}${why ? ` (${why})` : ''}.`);
}
function drain(g, p, n, why) {
  const t = Math.min(n, p.chakra); if (!t) return 0; p.chakra -= t;
  emit(g, `${nameOf(p)} loses ${t} Chakra${why ? ` (${why})` : ''}.`);
  return t;
}
// sealed: can't use their Signature move for N turns, starting next turn
function sealSig(g, p, turns, why) {
  p.sigLock = Math.max(p.sigLock || 0, g.T + turns);
  emit(g, `${nameOf(p)} can't use ${p.f.sig.name} for ${turns > 1 ? turns + ' turns' : 'next turn'}${why ? ` (${why})` : ''}.`);
}
// lock: can't pick any action of that type (basic or Signature) for N turns, starting next turn
function lock(g, p, type, turns, why) {
  const until = g.T + turns, cur = p.locks[type] || 0; p.locks[type] = Math.max(cur, until);
  emit(g, `${nameOf(p)} can't use ${TYPE[type]} for ${turns > 1 ? turns + ' turns' : 'next turn'}${why ? ` (${why})` : ''}.`);
}
// forced: next turn they must repeat this basic action
function force(g, p, type, why) {
  p.forced = { type, T: g.T + 1 };
  emit(g, `${nameOf(p)} is forced to use ${TYPE[type]} again next turn${why ? ` (${why})` : ''}.`);
}
const locked = (p, type, T_) => (p.locks[type] || 0) >= T_;
const subCost = p => Math.max(1, RULES.SUB_COST_START + p.subStreak - (p.f.passive.subDiscount || 0));

// ---------- actions ----------
// { kind: 'basic', type: S|T|U } · { kind: 'sig', type } · { kind: 'st', type: 'ST' }
function sigOf(p, o) {
  const s = p.f.sig;
  if (s.copy) return o && !o.f.sig.copy ? copyOf(o.f.sig) : null;   // Copy Ninja: the opponent's Signature
  return s;
}
// a copied Signature keeps its type, matchups and effects; anything that scaled with the owner's resource uses copyBonus
function copyOf(s) {
  return { name: s.name, type: s.type, beats: s.beats, losesTo: s.losesTo, safeFrom: s.safeFrom, loseReduce: s.loseReduce, loseHalf: s.loseHalf, text: s.text, copied: true,
    bonus: s.copyBonus !== undefined ? s.copyBonus : s.bonus, onUse: s.copyOnUse || (s.spendAll ? null : s.onUse), onWin: s.onWin, onLose: s.onLose };
}
function sigCost(p) { return p.f.sig.cost; }
function sigReady(g, p, o) {
  const s = p.f.sig;
  if (p.res < s.cost) return `Needs ${s.cost} ${p.f.res.name}`;
  if ((p.sigLock || 0) >= g.T) return 'Sealed';
  if (s.copy && (!o || o.f.sig.copy)) return 'Nothing to copy';
  return null;
}
function sigType(p, o) { const s = sigOf(p, o); return s ? s.type : p.f.sig.type; }
function legalActions(g, i) {
  const p = g.p[i], o = g.p[1 - i], Tn = g.T, acts = [];
  if (p.forced && p.forced.T === Tn) {
    const t = p.forced.type;
    if (t !== U || p.chakra >= subCost(p)) return [{ kind: 'basic', type: t }];
  }
  const all = [S, T, U].every(t => locked(p, t, Tn));      // never locked out of everything
  const ok = t => all || !locked(p, t, Tn);
  for (const t of [S, T, U]) if (ok(t) && (t !== U || p.chakra >= subCost(p))) acts.push({ kind: 'basic', type: t });
  const st = sigType(p, o);
  if (!sigReady(g, p, o) && ok(st)) acts.push({ kind: 'sig', type: st });
  if (p.chakra >= p.maxChakra) acts.push({ kind: 'st', type: 'ST' });
  if (!acts.length) acts.push({ kind: 'basic', type: S });
  return acts;
}
function sameAct(a, b) { return a.kind === b.kind && a.type === b.type; }

// does action x beat action y? (Signatures beat a basic action of their own type and can rewrite who they beat)
function beats(x, xs, y, ys) {
  if (ys && ys.losesTo && ys.losesTo.includes(x.type)) return true;
  if (xs && xs.losesTo && xs.losesTo.includes(y.type)) return false;
  if (ys && ys.beats && ys.beats.includes(x.type)) return false;     // an explicit matchup beats the default one
  if (ys && ys.safeFrom && ys.safeFrom.includes(x.type)) return false; // e.g. Evening Elephant can't be beaten by Substitute
  if (x.type === y.type) return (x.kind === 'sig' && y.kind !== 'sig') || (x.kind === 'basic' && y.kind === 'basic' && !!x.prio && !y.prio);
  const list = xs && xs.beats ? xs.beats : [BEATS[x.type]];
  return list.includes(y.type);
}

// ---------- hits ----------
function hit(g, att, def, o) {
  // o: { base, win, clash, st, aAct, dAct, label, parts }
  const c = { g, me: att, opp: def, act: o.aAct, oppAct: o.dAct, T: g.T, win: o.win, st: o.st };
  const parts = [];
  let d = o.base;
  const add = (label, v) => { if (v) { d += v; parts.push(`${v > 0 ? '+' : '−'}${Math.abs(v)} ${label}`); } };
  if (o.win) {
    if (o.aAct.kind === 'sig' && o.sig) add(o.sig.name, typeof o.sig.bonus === 'function' ? o.sig.bonus(c) : (o.sig.bonus || 0));
    const pa = att.f.passive;
    if (pa.winBonus) add(pa.name, pa.winBonus(c) || 0);
    if (att.buff && att.buff.until >= g.T) add(att.buff.name, att.buff.bonus);
  }
  if (o.clash && att.f.passive.clashFull) add(att.f.passive.name, att.f.atk - d);
  if (o.clash && att.f.passive.clashBonus) add(att.f.passive.name, att.f.passive.clashBonus);
  if (o.clash && def.f.passive.clashImmune) { parts.push(`blocked by ${def.f.passive.name}`); d = 0; }
  if (o.win && o.dSig && o.dSig.loseReduce) { const v = Math.min(Math.max(0, d), o.dSig.loseReduce); if (v) { d -= v; parts.push(`−${v} ${o.dSig.name}`); } }
  if (o.win && o.dSig && o.dSig.loseHalf) { const v = Math.floor(Math.max(0, d) / 2); if (v) { d -= v; parts.push(`−${v} ${o.dSig.name}`); } }
  if (o.win && def.f.passive.takeMod) { const b = d; d = def.f.passive.takeMod({ g, me: def, opp: att, act: o.dAct, oppAct: o.aAct }, d); if (d !== b) parts.push(`−${b - d} ${def.f.passive.name}`); }
  if (o.st && o.halved) { const b = d; d = Math.floor(d * RULES.ST_SUB_MULT); parts.push(`halved by Substitution (−${b - d})`); }
  d = Math.max(0, Math.round(d));
  def.hp -= d; def.dmgTurn += d; if (d > 0) def.hitTurn = true;
  if (g.stats) {
    const a = stat(g, att), b = stat(g, def); a.dealt += d; b.hitTaken += d;
    const w = o.label;
    if (d > a.biggest) { a.biggest = d; a.biggestWith = w; a.biggestTurn = g.T; }
    if (o.st) a.stDamage += d;
  }
  emit(g, `${nameOf(att)}'s ${o.label} deals ${d} to ${nameOf(def)}${parts.length ? ` (${o.base} base ${parts.join(' ')})` : ''}.`);
  // Hidan's Curse Ritual: while it lasts, the attacker takes half of what they deal to him
  if (d > 0 && (def.mem.linkUntil || 0) >= g.T && att !== def) selfDmg(g, att, Math.ceil(d / 2), 'Curse Ritual', def);
  // no Chakra for a hit taken while Substituting: every Substitute costs its full price, even when it loses
  const subbing = o.dAct && o.dAct.kind === 'basic' && o.dAct.type === U;
  if (d > 0 && !subbing) gain(g, def, RULES.HIT_CHAKRA, true);
  return d;
}
const actName = (p, a, o) => a.kind === 'st' ? p.f.st.name : a.kind === 'sig' ? (sigOf(p, o) || p.f.sig).name : p.f.moves[a.type];

// ---------- resolve one turn ----------
function resolve(g, acts) {
  const Tn = g.T, P = g.p, res = ['tie', 'tie'];
  acts = acts.map(a => ({ ...a }));
  const sigs = [0, 1].map(i => acts[i].kind === 'sig' ? sigOf(P[i], P[1 - i]) : null);
  for (let i = 0; i < 2; i++) if (acts[i].kind === 'basic' && P[i].f.passive.prio === acts[i].type) acts[i].prio = true;
  for (let i = 0; i < 2; i++) { P[i].dmgTurn = 0; P[i].healTurn = 0; P[i].hitTurn = false; }
  // ---- pay costs ----
  for (let i = 0; i < 2; i++) {
    const p = P[i], o = P[1 - i], a = acts[i];
    if (a.kind === 'basic' && a.type === U) {
      const c = subCost(p); p.chakra -= c; p.subStreak++;
      emit(g, `${nameOf(p)} spends ${c} Chakra on ${p.f.moves.U}.`);
    } else p.subStreak = 0;
    if (a.kind === 'sig') {
      const own = p.f.sig, s = sigs[i], spent = own.spendAll ? p.res : own.cost;
      resSync(g, p); p.res -= spent; resFlow(g, p, -spent); p.mem.sigSpent = spent;
      emit(g, `${nameOf(p)} spends ${spent} ${p.f.res.name} on ${own.copy ? `${own.name}: ${s.name}` : s.name}.`);
      if (own.copy) ustat(g, p, 'Signatures copied');
      if (s.onUse) s.onUse({ g, me: p, opp: o, act: a, oppAct: acts[1 - i], T: Tn });
    }
    if (a.kind === 'st') { p.chakra = 0; emit(g, `${nameOf(p)} uses a SECRET TECHNIQUE: ${p.f.st.name}!`); }
    if (a.kind === 'basic' && a.type !== U) gain(g, p, RULES.BASIC_CHAKRA, true);
  }
  const [a0, a1] = acts;
  let winner = -1, kind = 'none';
  if (a0.kind === 'st' || a1.kind === 'st') {
    kind = 'st';
    for (const i of [0, 1]) if (acts[i].kind === 'st') {
      const att = P[i], def = P[1 - i], da = acts[1 - i], st = att.f.st;
      const subbed = da.type === U && da.kind !== 'st';
      const halved = subbed && !st.unhalvable;
      if (subbed) announce(g, def, halved ? `Substitution! ${actName(def, da, att)} takes half of ${st.name}!` : `${st.name} can't be dodged by ${actName(def, da, att)}!`);
      const c = { g, me: att, opp: def, act: acts[i], oppAct: da, T: Tn };
      const base = typeof st.dmg === 'function' ? st.dmg(c) : st.dmg;
      hit(g, att, def, { base, st: true, halved, aAct: acts[i], dAct: da, label: st.name });
      if (st.rider) st.rider(c);
      if (halved) ustat(g, def, 'Secret Techniques halved');
    }
  } else {
    const w0 = beats(a0, sigs[0], a1, sigs[1]), w1 = beats(a1, sigs[1], a0, sigs[0]);
    if (w0 && !w1) winner = 0; else if (w1 && !w0) winner = 1;
    else kind = a0.type === S && a1.type === S ? 'clash' : 'whiff';
  }
  if (winner >= 0) {
    kind = 'win';
    const W = P[winner], L = P[1 - winner], wa = acts[winner], la = acts[1 - winner], ws = sigs[winner], ls = sigs[1 - winner];
    res[winner] = 'win'; res[1 - winner] = 'lose';
    emit(g, `${actName(W, wa, L)} beats ${actName(L, la, W)}: ${nameOf(W)} wins the exchange.`);
    const cW = { g, me: W, opp: L, act: wa, oppAct: la, T: Tn }, cL = { g, me: L, opp: W, act: la, oppAct: wa, T: Tn };
    const base = wa.type === U ? Math.ceil(W.f.atk * RULES.SUB_MULT) : W.f.atk;
    hit(g, W, L, { base, win: true, aAct: wa, dAct: la, sig: ws, dSig: ls, label: actName(W, wa, L) });
    if (ws && ws.onWin) ws.onWin(cW);
    if (ls && ls.onLose) ls.onLose(cL);
    if (W.f.passive.onWin) W.f.passive.onWin(cW);
    if (L.f.passive.onLose) L.f.passive.onLose(cL);
  } else if (kind === 'clash') {
    emit(g, 'Strike vs Strike: CLASH!');
    hit(g, P[0], P[1], { base: Math.floor(P[0].f.atk / 2), clash: true, aAct: a0, dAct: a1, label: 'clash' });
    hit(g, P[1], P[0], { base: Math.floor(P[1].f.atk / 2), clash: true, aAct: a1, dAct: a0, label: 'clash' });
  } else if (kind === 'whiff') emit(g, `${actName(P[0], a0, P[1])} vs ${actName(P[1], a1, P[0])}: nothing lands.`);
  if (kind === 'clash' || kind === 'whiff') for (let i = 0; i < 2; i++) {
    const p = P[i], pa = p.f.passive;
    if (pa.onTie) pa.onTie({ g, me: p, opp: P[1 - i], act: acts[i], oppAct: acts[1 - i], T: Tn, kind });
  }
  // Secret Techniques give 1 Chakra back, so a Substitute can follow
  for (let i = 0; i < 2; i++) if (acts[i].kind === 'st') gain(g, P[i], RULES.ST_REFUND, true);
  // ---- end of turn ----
  for (let i = 0; i < 2; i++) {
    const p = P[i];
    for (const b of p.burns) if (b.start <= Tn && b.left > 0 && p.hp > 0) { selfDmg(g, p, b.x, DOT[b.kind || 'burn'][1], b.by >= 0 ? P[b.by] : null); b.left--; }
    p.burns = p.burns.filter(b => b.left > 0);
  }
  for (let i = 0; i < 2; i++) {
    const p = P[i], o = P[1 - i], c = { g, me: p, opp: o, act: acts[i], oppAct: acts[1 - i], T: Tn, res: res[i], hit: p.hitTurn };
    if (p.hp > 0 && p.f.res.gain) { const n = p.f.res.gain(c); if (n) addRes(g, p, n); }
    if (p.hp > 0 && p.f.passive.onTurnEnd) p.f.passive.onTurnEnd(c);
    if (p.hp > 0 && p.f.res.onTurnEnd) p.f.res.onTurnEnd(c);
    if (p.buff && p.buff.until <= Tn) { emit(g, `${nameOf(p)}'s ${p.buff.name} ends.`); p.buff = null; }
    p.hist.push({ kind: acts[i].kind, type: acts[i].type, res: res[i], T: Tn });
    if (p.hist.length > 6) p.hist.shift();
  }
  for (let i = 0; i < 2; i++) { const p = P[i]; if (p.hp <= 0 && p.f.res.onKO) p.f.res.onKO({ g, me: p, opp: P[1 - i], T: Tn }); }
  for (const p of P) resSync(g, p);
  const ko0 = P[0].hp <= 0, ko1 = P[1].hp <= 0;
  if (ko0 || ko1) { g.over = true; g.winner = ko0 && ko1 ? -1 : ko0 ? 1 : 0; }
  g.T++;
  if (!g.over && g.T > RULES.TURN_LIMIT) { g.over = true; g.winner = P[0].hp === P[1].hp ? -1 : P[0].hp > P[1].hp ? 0 : 1; emit(g, 'Turn limit reached: the shinobi with more HP wins.'); }
  return { winner, kind };
}

module.exports = { copyOf, drain, sealSig, DOT, RULES, S, T, U, BEATS, TYPE, makeRng, emit, announce, nameOf, ustat, gain, addRes, heal, selfDmg, burn, lock, force, locked, subCost,
  sigOf, sigCost, sigReady, sigType, newGame, cloneGame, legalActions, sameAct, beats, hit, actName, resolve };
