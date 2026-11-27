// Shinobi VS core engine: Attack / Counter / Grab with Chakra, Special Jutsu, Secret Techniques and transformations.
'use strict';

const RULES = {
  ST_COST: 8,            // a Secret Technique always costs 8 Chakra
  HIT_CHAKRA: 1,         // Chakra for taking a hit (not on a turn you used your Special Jutsu)
  TURN_LIMIT: 60,
  FORM_TURNS: 4,         // a transformation lasts 4 turns (Gate of Death: 3)
  CHARGE_TURNS: 4,       // Chakra Charge lasts as long as a transformation
  CHARGE_MULT: 1.3,      // Chakra Charge: all hit damage x1.3, rounded up
  DODGE: true,
  SUB_COST: 2,           // Substitute (avoids a Secret Technique) costs Chakra
};
const BEATS = { A: 'G', G: 'C', C: 'A' };
const NAME = { A: 'Attack', C: 'Counter', G: 'Grab', ST: 'Secret Technique' };
const STATUS_TXT = { stagger: 'Staggered', paralyze: 'Paralyzed', genjutsu: 'caught in Genjutsu', lockA: 'Locked out of Attack', lockC: 'Locked out of Counter', lockG: 'Locked out of Grab', armor: 'Armor' };
const NO_NATURE = Object.freeze({});

// ---------- RNG ----------
function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// ---------- log ----------
function emit(g, text) { if (g.events) g.events.push(text); }
function announce(g, p, text) { if (!g.events) return; g.events.push('★ ' + text); (g.announce = g.announce || []).push({ side: g.p.indexOf(p), text }); }
function nameOf(p) { return p.f.name; }
function stat(g, p) { return g && g.stats ? g.stats[g.p.indexOf(p)] : null; }
function ustat(g, p, key, n = 1) { const st = stat(g, p); if (!st || !n) return; st.unique = st.unique || {}; st.unique[key] = (st.unique[key] || 0) + n; }
function withSrc(g, src, fn, owner) { const a = g.src, b = g.srcP; g.src = src; if (owner) g.srcP = owner; try { return fn(); } finally { g.src = a; g.srcP = b; } }

// ---------- kit access ----------
function active(p, name, T) { const s = p.st[name]; return s && s.from <= T && s.until >= T ? s : null; }
// the active Nature's hooks; switched off while caught in Genjutsu
function NAT(p, T) { return active(p, 'genjutsu', T) ? NO_NATURE : p.kit.nat; }
function immune(p, what, T) { const n = NAT(p, T); return !!(n.immune && (n.immune.includes(what) || n.immune.includes('all'))); }
function sjOf(p, slot = 0) { return slot === 1 ? p.mem.copySJ : p.kit.sj; }
function stOf(p) { return p.kit.st; }
function atkOf(p) { return p.kit.atk; }
function sjName(p, slot) { const s = sjOf(p, slot); return s ? s.name : ''; }
function stName(p) { return p.kit.st.name; }
function natName(p) { return p.kit.natName; }
function sjCost(g, p, o, slot = 0) {
  const s = sjOf(p, slot); if (!s) return 99;
  let c = s.cost; const n = NAT(p, g.T);
  if (n.sjDiscount) c -= n.sjDiscount;
  return Math.max(1, c);
}
function last(p, k = 1) { return p.hist[p.hist.length - k]; }
function wonLast(p) { const h = last(p); return !!(h && h.res === 'win'); }
function inForm(p) { return !!(p.form && !p.form.charge); }
function powered(p) { return !!p.form; }

// ---------- statuses ----------
const LOCKS = { A: 'lockA', C: 'lockC', G: 'lockG' };
function setStatus(g, p, name, turns = 1, v = true) {
  const T = g.T, base = name.startsWith('lock') ? 'lock' : name;
  if (immune(p, base, T)) { emit(g, `${nameOf(p)} is immune to ${base === 'lock' ? 'Lock' : STATUS_TXT[name]} (${natName(p)}).`); return; }
  if (base === 'lock' && NAT(p, T).noLock) { emit(g, `${nameOf(p)} can't be Locked (${natName(p)}).`); return; }
  const src = g.srcP && g.srcP !== p ? NAT(g.srcP, T) : null;
  if (src && src.extend && src.extend[base] && name !== 'armor') turns += src.extend[base];
  if (g.events) {
    const dur = turns > 1 ? ` for ${turns} turns` : ' next turn';
    emit(g, `${nameOf(p)} ${name === 'armor' ? `gains Armor ${v}` : 'is ' + STATUS_TXT[name]}${dur}${g.src ? ` (${g.src})` : ''}.`);
  }
  const from = T + 1, until = T + turns, cur = p.st[name];
  if (name === 'armor') { if (cur && cur.until >= from) { cur.v = Math.max(cur.v, v); cur.until = Math.max(cur.until, until); } else p.st[name] = { from, until, v }; }
  else if (cur && cur.until >= from) cur.until = Math.max(cur.until, until);
  else p.st[name] = { from, until, v };
  if (name === 'genjutsu' && src && src.genjutsuParalyze) setStatus(g, p, 'paralyze', turns);
}
const lock = (g, p, t, turns = 1) => setStatus(g, p, LOCKS[t], turns);

function gain(g, p, n, quiet) {
  if (n <= 0 || p.hp <= 0) return;
  if (active(p, 'paralyze', g.T)) { if (!quiet) emit(g, `${nameOf(p)} is Paralyzed and gains no Chakra.`); return; }
  const b = p.chakra; p.chakra = Math.min(p.maxChakra, p.chakra + n);
  if (!quiet && p.chakra > b) emit(g, `${nameOf(p)} gains ${p.chakra - b} Chakra${g.src ? ` (${g.src})` : ''}.`);
}
function drain(g, p, n) {
  if (immune(p, 'drain', g.T)) { emit(g, `${nameOf(p)} can't be Drained (${natName(p)}).`); return 0; }
  const t = Math.min(n, p.chakra); p.chakra -= t;
  if (t) emit(g, `${nameOf(p)} loses ${t} Chakra${g.src ? ` (${g.src})` : ''}.`);
  return t;
}
function heal(g, p, n) {
  if (p.hp <= 0 || n <= 0) return; const b = p.hp; p.hp = Math.min(p.maxHp, p.hp + n);
  const st = stat(g, p); if (st) st.healed += p.hp - b;
  if (p.hp > b) { emit(g, `${nameOf(p)} heals ${p.hp - b} HP${g.src ? ` (${g.src})` : ''}.`); if (g.src) ustat(g, p, `HP healed (${g.src})`, p.hp - b); }
}
// damage that isn't a hit: recoil, Burn/Poison/Frozen ticks, reflected damage
function selfDmg(g, p, n, why, owner) {
  if (n <= 0) return;
  p.hp -= n; p.dmgTurn += n; const st = stat(g, p); if (st) st.otherTaken += n;
  if (owner && owner !== p) ustat(g, owner, `${why} damage dealt`, n); else ustat(g, p, `${why || 'Recoil'} taken`, n);
  emit(g, `${nameOf(p)} takes ${n} damage (${why || g.src || 'Recoil'}).`);
}
const DOT = { burn: ['Burned', 'Burn'], poison: ['Poisoned', 'Poison'], freeze: ['Frozen', 'Frozen'] };
function dot(g, p, x, turns, kind = 'burn') {
  if (immune(p, kind, g.T)) { emit(g, `${nameOf(p)} is immune to ${DOT[kind][1]} (${natName(p)}).`); return; }
  const src = g.srcP && g.srcP !== p ? NAT(g.srcP, g.T) : null;
  if (src && src.dotPlus) x += src.dotPlus;
  if (src && src.burnTurns && kind === 'burn') turns += src.burnTurns;
  p.burns.push({ x, left: turns, start: g.T + 1, by: g.srcP ? g.p.indexOf(g.srcP) : -1, kind });
  emit(g, `${nameOf(p)} is ${DOT[kind][0]}: ${x} damage at the end of the next ${turns > 1 ? turns + ' turns' : 'turn'}${g.src ? ` (${g.src})` : ''}.`);
}
function charge(g, p, n) { if (n > p.charge) { p.charge = n; emit(g, `${nameOf(p)} gains Charge ${n}: next win deals +${n}${g.src ? ` (${g.src})` : ''}.`); } }
function weaken(g, p, n) {
  if (immune(p, 'weaken', g.T)) return;
  if (n > p.weaken) { p.weaken = n; emit(g, `${nameOf(p)} is Weakened ${n}: next win deals ${n} less${g.src ? ` (${g.src})` : ''}.`); }
}

// ---------- players ----------
function makePlayer(f) {
  return { f, kit: f.base, form: null, formUsed: false, hp: f.hp, maxHp: f.hp, chakra: 0, maxChakra: f.chakra, st: {}, burns: [],
    charge: 0, weaken: 0, mem: {}, hist: [], dmgTurn: 0 };
}
function clonePlayer(p) {
  const st = {}; for (const k in p.st) st[k] = { ...p.st[k] };
  return { ...p, st, burns: p.burns.map(b => ({ ...b })), mem: { ...p.mem }, hist: p.hist.slice(-4), form: p.form && { ...p.form }, dmgTurn: 0 };
}
function newGame(fA, fB, seed) { return { T: 1, p: [makePlayer(fA), makePlayer(fB)], rng: makeRng(seed), over: false, winner: null }; }
function cloneGame(g) { return { T: g.T, p: [clonePlayer(g.p[0]), clonePlayer(g.p[1])], rng: g.rng, over: g.over, winner: g.winner, sim: true }; }

// ---------- full-Chakra modes ----------
function canTransform(g, p) { return !p.formUsed && !p.form && p.chakra >= p.maxChakra && !active(p, 'genjutsu', g.T); }
function transform(g, p) {
  p.chakra = 0; p.formUsed = true;
  const f = p.f;
  if (f.form) {
    p.kit = f.form; p.form = { until: g.T + f.form.turns - 1, name: f.form.name };
    p.mem.formMem = {};
    announce(g, p, `${nameOf(p)} transforms: ${f.form.name}!`);
  } else {
    p.form = { until: g.T + RULES.CHARGE_TURNS - 1, name: 'Chakra Charge', charge: true };
    announce(g, p, `${nameOf(p)} enters Chakra Charge: damage ×${RULES.CHARGE_MULT} for ${RULES.CHARGE_TURNS} turns!`);
  }
  ustat(g, p, p.form.charge ? 'Chakra Charge turns' : 'Transformations', p.form.charge ? 0 : 1);
}
function revert(g, p, why) {
  if (!p.form) return;
  const was = p.form;
  if (!was.charge) {
    const n = p.kit.nat;
    p.kit = p.f.base;
    if (n.onRevert) withSrc(g, p.f.form.natName, () => n.onRevert({ g, me: p }), p);
  }
  p.form = null;
  emit(g, `${nameOf(p)}'s ${was.name} ends${why ? ` (${why})` : ''}. It can't be used again this battle.`);
}

// ---------- actions ----------
// basic actions may carry tf: true (transform / Chakra Charge with full Chakra, declared alongside the action)
function legalActions(g, i) {
  const p = g.p[i], o = g.p[1 - i], T = g.T, acts = [];
  const tf = canTransform(g, p), gen = active(p, 'genjutsu', T);
  const allLocked = ['A', 'C', 'G'].every(t => active(p, LOCKS[t], T));   // never locked out of every basic action
  for (const t of ['A', 'C', 'G']) if (allLocked || !active(p, LOCKS[t], T)) { acts.push({ kind: 'basic', type: t }); if (tf) acts.push({ kind: 'basic', type: t, tf: true }); }
  for (const slot of [0, 1]) {
    const s = sjOf(p, slot); if (!s) continue;
    if (!active(p, 'stagger', T) && !gen && !active(p, LOCKS[s.type], T) && p.chakra >= sjCost(g, p, o, slot) && (!s.can || s.can(p, o, g)))
      acts.push({ kind: 'skill', type: s.type, slot });
  }
  if (p.chakra >= RULES.ST_COST && !gen) acts.push({ kind: 'st', type: 'ST' });
  if (subThreat(g, i) && p.chakra >= RULES.SUB_COST) acts.push({ kind: 'dodge', type: 'D' });
  return acts;
}
// Substitute is on offer while the opponent could fire a Secret Technique (or hides their Chakra)
function subThreat(g, i) { const o = g.p[1 - i]; return RULES.DODGE && (o.chakra >= RULES.ST_COST || !!o.kit.nat.hidden); }
function sameAct(a, b) { return a.kind === b.kind && a.type === b.type && !!a.tf === !!b.tf && (a.slot || 0) === (b.slot || 0); }

// ---------- hits ----------
function part(parts, label, v) { if (parts && v) parts.push({ label, v }); }
const fmtPart = x => `${x.v > 0 ? '+' : '−'}${Math.abs(x.v)} ${x.label}`;

function hit(g, att, def, o) {
  // o: {base, win, clash, st, aAct, dAct, ignoreArmor, ignoreWeaken, label}
  const T = g.T, An = NAT(att, T), Dn = NAT(def, T);
  const c = { g, me: att, opp: def, act: o.aAct, oppAct: o.dAct, T, win: o.win, st: o.st };
  const dc = { g, me: def, opp: att, act: o.dAct, oppAct: o.aAct, T, win: o.win, clash: o.clash, st: o.st };
  const parts = (g.events || g.stats) ? [] : null;
  let d = o.base, v;
  if (o.win) {
    if (o.aAct.kind === 'skill') {
      const s = sjOf(att, o.aAct.slot);
      v = typeof s.bonus === 'function' ? s.bonus(c) : (s.bonus || 0); d += v; part(parts, s.name, v);
      if (s.ignoreArmor) o.ignoreArmor = true; if (s.ignoreWeaken) o.ignoreWeaken = true;
    }
    if (An.winBonus) { v = An.winBonus(c) || 0; d += v; part(parts, natName(att), v); }
    if (An.pierce && An.pierce(c)) o.ignoreArmor = true;
    if (att.charge) { d += att.charge; part(parts, 'Charge', att.charge); att.charge = 0; }
    if (att.weaken) { if (!o.ignoreWeaken) { d -= att.weaken; part(parts, 'Weaken', -att.weaken); } att.weaken = 0; }
    if (o.dAct.kind === 'skill') { const ds = sjOf(def, o.dAct.slot); if (ds && ds.loseReduce) { v = -Math.min(Math.max(0, d), ds.loseReduce); d += v; part(parts, ds.name, v); } }
  }
  if (o.st && att.mem.stBonus) { d += att.mem.stBonus; part(parts, 'stored', att.mem.stBonus); att.mem.stBonus = 0; }
  if (o.clash) {
    if (An.clashDealt) { v = An.clashDealt(c); d += v; part(parts, natName(att), v); }
    if (Dn.noClash) { part(parts, natName(def), -d); d = 0; }
  }
  if (!o.ignoreArmor && d > 0) {
    const ar = active(def, 'armor', T); if (ar) { d -= ar.v; part(parts, 'Armor', -ar.v); }
    if (Dn.armor) { d -= Dn.armor; part(parts, natName(def), -Dn.armor); }
  }
  if (Dn.takeMod && d > 0) { const b = d; d = Dn.takeMod(dc, d); part(parts, natName(def), d - b); }
  if (att.form && att.form.charge && d > 0) { const b = Math.max(0, d); d = Math.ceil(b * RULES.CHARGE_MULT); part(parts, 'Chakra Charge', d - b); }
  d = Math.max(0, Math.round(d));
  def.hp -= d; def.dmgTurn += d; def.mem.lastHit = d;
  if (g.stats) {
    const a = stat(g, att), b = stat(g, def); a.dealt += d; b.hitTaken += d;
    const w = o.st ? stName(att) : o.aAct.kind === 'skill' ? sjName(att, o.aAct.slot) : o.clash ? 'Clash' : NAME[o.aAct.type];
    if (d > a.biggest) { a.biggest = d; a.biggestWith = w; a.biggestTurn = T; }
    if (o.st) a.stDamage += d;
  }
  if (g.events) {
    const label = o.st ? stName(att) : o.clash ? 'clash' : o.aAct.kind === 'skill' ? sjName(att, o.aAct.slot) : 'hit';
    emit(g, `${nameOf(att)}'s ${label} deals ${d} to ${nameOf(def)}${parts.length ? ` (${o.base} base ${parts.map(fmtPart).join(' ')})` : ''}.`);
  }
  if (d > 0) {
    if (!o.dAct || o.dAct.kind !== 'skill') gain(g, def, RULES.HIT_CHAKRA, true);
    if (Dn.onHitTaken) withSrc(g, natName(def), () => Dn.onHitTaken(dc, d), def);
  }
  return d;
}

// ---------- Secret Technique ----------
function secretTech(g, att, def, aAct, dAct) {
  const s = stOf(att), c = { g, me: att, opp: def, act: aAct, oppAct: dAct, T: g.T };
  if (dAct.kind === 'dodge') { announce(g, def, `Substitution! ${s.name} hits a log instead of ${nameOf(def)}!`); ustat(g, def, 'Secret Techniques substituted'); return; }
  const Dn = NAT(def, g.T);
  if (Dn.warpST && !def.mem.warped) { def.mem.warped = true; announce(g, def, `${natName(def)}: ${s.name} is warped away!`); return; }
  const base = typeof s.dmg === 'function' ? s.dmg(c) : s.dmg;
  hit(g, att, def, { base, st: true, aAct, dAct, ignoreArmor: !!s.ignoreArmor, ignoreWeaken: true });
  if (s.rider) withSrc(g, s.name, () => s.rider(c), att);
}

// ---------- resolve one turn ----------
function resolve(g, acts) {
  const T = g.T, P = g.p, res = ['tie', 'tie'];
  const S = (p, fn) => withSrc(g, natName(p), fn, p);
  acts = acts.map(a => ({ ...a }));
  // full-Chakra modes are declared with a basic action and take effect before the turn resolves
  for (let i = 0; i < 2; i++) if (acts[i].tf && canTransform(g, P[i])) transform(g, P[i]); else delete acts[i].tf;
  for (let i = 0; i < 2; i++) {
    const p = P[i], a = acts[i], n = NAT(p, T);
    p.dmgTurn = 0;
    if (n.berserk && a.kind === 'basic' && g.rng() < n.berserk) {
      a.type = ['A', 'C', 'G'][Math.floor(g.rng() * 3)];
      announce(g, p, `${natName(p)}: ${nameOf(p)} loses control and uses ${NAME[a.type]}!`);
    }
  }
  for (let i = 0; i < 2; i++) {
    const p = P[i], o = P[1 - i], a = acts[i];
    if (a.kind === 'skill') {
      const cost = sjCost(g, p, o, a.slot); p.chakra -= cost; const s = sjOf(p, a.slot);
      emit(g, `${nameOf(p)} spends ${cost} Chakra on ${s.name}.`);
      if (s.onUse) withSrc(g, s.name, () => s.onUse({ g, me: p, opp: o, act: a, oppAct: acts[1 - i], T }), p);
    } else if (a.kind === 'st') { p.chakra -= RULES.ST_COST; emit(g, `${nameOf(p)} uses a SECRET TECHNIQUE: ${stName(p)}!`); }
    else if (a.kind === 'dodge') { p.chakra -= RULES.SUB_COST; emit(g, `${nameOf(p)} spends ${RULES.SUB_COST} Chakra on the Substitution Jutsu.`); }
  }
  for (let i = 0; i < 2; i++) if (acts[i].kind === 'basic') gain(g, P[i], 1, true);
  const [a0, a1] = acts;
  let winner = -1, kind = 'none', priority = false, dodged = false;
  if (a0.kind === 'st' || a1.kind === 'st') {
    kind = 'st';
    for (const i of [0, 1]) if (acts[i].kind === 'st') secretTech(g, P[i], P[1 - i], acts[i], acts[1 - i]);
  } else if (a0.kind === 'dodge' || a1.kind === 'dodge') {
    if (a0.kind === 'dodge' && a1.kind === 'dodge') kind = 'whiff';
    else { winner = a0.kind === 'dodge' ? 1 : 0; dodged = true; emit(g, `${nameOf(P[1 - winner])} used Substitution, but there was no Secret Technique to avoid.`); }
  } else if (a0.type === a1.type) {
    if (a0.kind !== a1.kind) { winner = a0.kind === 'skill' ? 0 : 1; priority = true; }
    else if (a0.type === 'A') kind = 'clash';
    else kind = 'whiff';
  } else winner = BEATS[a0.type] === a1.type ? 0 : 1;

  if (winner >= 0) {
    kind = 'win';
    const W = P[winner], L = P[1 - winner], wa = acts[winner], la = acts[1 - winner];
    res[winner] = 'win'; res[1 - winner] = 'lose';
    if (priority) emit(g, `Priority: ${nameOf(W)}'s Special Jutsu beats a basic ${NAME[wa.type]}.`);
    else if (dodged) emit(g, `${nameOf(W)}'s ${NAME[wa.type]} catches them before the Substitution.`);
    else emit(g, `${NAME[wa.type]} beats ${NAME[la.type]}: ${nameOf(W)} wins the exchange.`);
    const cW = { g, me: W, opp: L, act: wa, oppAct: la, T }, cL = { g, me: L, opp: W, act: la, oppAct: wa, T };
    hit(g, W, L, { base: atkOf(W), win: true, aAct: wa, dAct: la });
    if (wa.kind === 'skill') { const s = sjOf(W, wa.slot); if (s.rider) withSrc(g, s.name, () => s.rider(cW), W); }
    const Wn = NAT(W, T), Ln = NAT(L, T);
    if (Wn.onWin) S(W, () => Wn.onWin(cW));
    if (Ln.onLose) S(L, () => Ln.onLose(cL));
    if (wa.kind === 'skill' && Ln.copyNinja && !L.mem.copySJ && wa.slot !== 1) {
      L.mem.copySJ = { ...sjOf(W, wa.slot), copiedFrom: W.f.id };
      announce(g, L, `Copy Ninja: ${nameOf(L)} copies ${L.mem.copySJ.name}!`); ustat(g, L, 'Jutsu copied');
    }
    if (la.kind === 'skill') emit(g, `${nameOf(L)}'s ${sjName(L, la.slot)} was read.`);
  } else if (kind === 'clash') {
    emit(g, 'Attack vs Attack: CLASH!');
    hit(g, P[0], P[1], { base: Math.floor(atkOf(P[0]) / 2), clash: true, aAct: a0, dAct: a1 });
    hit(g, P[1], P[0], { base: Math.floor(atkOf(P[1]) / 2), clash: true, aAct: a1, dAct: a0 });
  } else if (kind === 'whiff') emit(g, `${NAME[a0.type]} vs ${NAME[a1.type]}: whiff, nothing happens.`);
  if (kind === 'clash' || kind === 'whiff') for (let i = 0; i < 2; i++) {
    const p = P[i], n = NAT(p, T); if (n.onTie) S(p, () => n.onTie({ g, me: p, opp: P[1 - i], act: acts[i], oppAct: acts[1 - i], T, kind }));
  }
  // ---- end of turn ----
  for (let i = 0; i < 2; i++) {
    const p = P[i], n = NAT(p, T);
    for (const b of p.burns) if (b.start <= T && b.left > 0 && p.hp > 0) {
      let x = b.x; if (n.dotCantKO && p.hp - x < 1) x = Math.max(0, p.hp - 1);
      selfDmg(g, p, x, DOT[b.kind][1], b.by >= 0 ? g.p[b.by] : null); b.left--;
    }
    p.burns = p.burns.filter(b => b.left > 0);
  }
  for (let i = 0; i < 2; i++) {
    const p = P[i], o = P[1 - i], n = NAT(p, T);
    if (p.hp > 0) {
      if (n.healEnd) S(p, () => heal(g, p, n.healEnd));
      if (n.recoilEnd) S(p, () => selfDmg(g, p, n.recoilEnd, natName(p)));
      if (n.chakraEnd) S(p, () => gain(g, p, n.chakraEnd));
    }
    p.hist.push({ kind: acts[i].kind, type: acts[i].type, res: res[i], T, oppKind: acts[1 - i].kind, oppType: acts[1 - i].type });
    if (p.hist.length > 6) p.hist.shift();
    if (n.onTurnEnd) S(p, () => n.onTurnEnd({ g, me: p, opp: o, act: acts[i], oppAct: acts[1 - i], T, res: res[i] }));
  }
  for (let i = 0; i < 2; i++) {
    const p = P[i];
    if (p.form && p.form.until <= T && p.hp > 0) revert(g, p);
  }
  for (let i = 0; i < 2; i++) {         // once/twice-per-battle KO saves (Body Shedding, Izanagi, Five Hearts…)
    const p = P[i], n = NAT(p, T);
    if (p.hp <= 0 && n.save && (p.mem.saves || 0) < (n.save.times || 1)) {
      p.mem.saves = (p.mem.saves || 0) + 1; p.hp = n.save.hp;
      announce(g, p, `${natName(p)}: ${nameOf(p)} survives at ${n.save.hp} HP!`); ustat(g, p, 'KOs survived');
    }
  }
  const ko0 = P[0].hp <= 0, ko1 = P[1].hp <= 0;
  if (ko0 || ko1) { g.over = true; g.winner = ko0 && ko1 ? -1 : ko0 ? 1 : 0; }
  g.T++;
  if (!g.over && g.T > RULES.TURN_LIMIT) { g.over = true; g.winner = P[0].hp === P[1].hp ? -1 : P[0].hp > P[1].hp ? 0 : 1; emit(g, 'Turn limit reached: the shinobi with more HP wins.'); }
  return { winner, kind };
}

module.exports = { RULES, BEATS, NAME, LOCKS, makeRng, emit, announce, nameOf, ustat, withSrc, active, NAT, immune, sjOf, stOf, atkOf, sjName, stName, natName, sjCost,
  last, wonLast, inForm, powered, setStatus, lock, gain, drain, heal, selfDmg, dot, charge, weaken, newGame, cloneGame, canTransform, transform, revert,
  legalActions, subThreat, sameAct, hit, resolve };
