// What each player is allowed to see: both sides, the actions on offer, and the turn reveal.
'use strict';
const E = require('./engine');
const ART = require('../data/art.json');
const TYPE = { A: 'Attack', C: 'Counter', G: 'Grab', ST: 'Secret Technique', D: 'Substitute' };

function art(p) { const a = ART[p.f.id] || {}; return E.inForm(p) && a.tf ? { img: a.tf, fallback: a.front, v: 'tf' } : { img: a.front, v: 'base' }; }

function effectList(p, g) {
  const T = g.T, out = [];
  for (const [kind, name] of [['burn', 'Burn'], ['poison', 'Poison'], ['freeze', 'Frozen']]) {
    const bs = p.burns.filter(b => b.kind === kind); if (!bs.length) continue;
    const total = bs.reduce((a, b) => a + b.x * b.left, 0), per = bs.reduce((a, b) => a + b.x, 0);
    out.push({ id: kind, debuff: true, n: per, tip: `${name}: ${bs.map(b => `${b.x} × ${b.left} turn${b.left > 1 ? 's' : ''}`).join(', ')} (${total} total)` });
  }
  if (p.weaken) out.push({ id: 'weaken', debuff: true, n: p.weaken, tip: `Weakened: next win deals ${p.weaken} less` });
  if (E.active(p, 'genjutsu', T)) out.push({ id: 'genjutsu', debuff: true, tip: 'Genjutsu: Nature switched off, no Special Jutsu or Secret Technique this turn' });
  if (E.active(p, 'stagger', T)) out.push({ id: 'stagger', debuff: true, tip: "Staggered: can't use their Special Jutsu this turn" });
  if (E.active(p, 'paralyze', T)) out.push({ id: 'paralyze', debuff: true, tip: 'Paralyzed: gains no Chakra this turn' });
  for (const t of ['A', 'C', 'G']) if (E.active(p, E.LOCKS[t], T)) out.push({ id: 'lock', debuff: true, n: t, tip: `Locked: can't choose ${TYPE[t]} this turn` });
  if (p.charge) out.push({ id: 'charge', n: p.charge, tip: `Charge: next win deals +${p.charge}` });
  const a = E.active(p, 'armor', T); if (a) out.push({ id: 'armor', n: a.v, tip: `Armor: takes ${a.v} less from each hit this turn` });
  const n = p.kit.nat;
  if (n.armor && !E.active(p, 'genjutsu', T)) out.push({ id: 'armor', n: n.armor, tip: `${p.kit.natName}: takes ${n.armor} less from every hit` });
  if (p.mem.mirror) out.push({ id: 'mirror', n: p.mem.mirror, tip: `Ice Mirrors: your next loss deals ${p.mem.mirror} less` });
  if (p.mem.stBonus) out.push({ id: 'charge', n: p.mem.stBonus, tip: `Next Secret Technique deals +${p.mem.stBonus}` });
  if (p.mem.nextA) out.push({ id: 'charge', n: p.mem.nextA, tip: `Next Attack win deals +${p.mem.nextA}` });
  if (p.mem.marking) out.push({ id: 'mark', tip: 'Dynamic Marking: Attack wins deal +2 for the rest of the battle' });
  return out;
}
// once-per-battle things worth tracking on screen
function trackers(p) {
  const out = [], n = p.f.base.nat;
  if (n.save) out.push({ label: p.f.base.natName, used: p.mem.saves || 0, max: n.save.times || 1, what: `survive a KO at ${n.save.hp} HP` });
  if (n.copyNinja) out.push({ label: 'Copy Ninja', used: p.mem.copySJ ? 1 : 0, max: 1, what: p.mem.copySJ ? `copied ${p.mem.copySJ.name}` : 'copy the next Special Jutsu that beats you' });
  if (p.f.id === 'zetsu_black') out.push({ label: 'Ground Merge', used: p.mem.merged ? 1 : 0, max: 1, what: 'the first hit you take deals 0' });
  if (p.f.id === 'zabuza') out.push({ label: 'Silent Killing', used: p.mem.firstWin ? 1 : 0, max: 1, what: 'first win deals +7' });
  return out;
}
const sjView = (p, g, o, slot) => { const s = E.sjOf(p, slot); return s && { name: s.name, type: s.type, cost: E.sjCost(g, p, o, slot), text: s.text, slot, copied: slot === 1 }; };

function side(g, i, self) {
  const p = g.p[i], o = g.p[1 - i];
  const hidden = !self && p.kit.nat.hidden && !E.NAT(o, g.T).sense;
  const k = p.kit, f = p.f;
  return {
    id: f.id, name: f.name, stars: f.stars, art: art(p), hp: Math.max(0, p.hp), maxHp: p.maxHp, atk: k.atk,
    chakra: hidden ? null : p.chakra, maxChakra: p.maxChakra, hiddenBy: hidden ? k.natName : null,
    nature: { name: k.natName, off: !!E.active(p, 'genjutsu', g.T) },
    sj: sjView(p, g, o, 0), sj2: sjView(p, g, o, 1), st: { name: k.st.name, text: k.st.text },
    form: p.form ? { name: p.form.name, charge: !!p.form.charge, left: p.form.until - g.T + 1, total: p.form.charge ? E.RULES.CHARGE_TURNS : f.form.turns } : null,
    aura: p.form ? (p.form.charge ? 'charge' : (ART[f.id] || {}).tf ? null : 'curse') : null, formUsed: p.formUsed, tfReady: !hidden && E.canTransform(g, p), fullName: f.form ? f.form.name : 'Chakra Charge', sense: !!E.NAT(p, g.T).sense,
    effects: effectList(p, g), trackers: trackers(p),
  };
}

function blockReason(g, i, slot) {
  const p = g.p[i], o = g.p[1 - i], T = g.T, s = E.sjOf(p, slot);
  if (E.active(p, 'genjutsu', T)) return 'In Genjutsu';
  if (E.active(p, 'stagger', T)) return 'Staggered';
  if (E.active(p, E.LOCKS[s.type], T)) return `${TYPE[s.type]} locked`;
  const c = E.sjCost(g, p, o, slot); if (p.chakra < c) return `Needs ${c} Chakra`;
  return 'Unavailable';
}
// every button the player should see this turn, usable or greyed out with the reason
function actionList(g, i) {
  const p = g.p[i], o = g.p[1 - i], legal = E.legalActions(g, i), has = a => legal.some(l => E.sameAct(l, a));
  const out = [];
  for (const t of ['A', 'C', 'G']) out.push({ kind: 'basic', type: t, title: TYPE[t], sub: 'Basic', blocked: has({ kind: 'basic', type: t }) ? null : 'Locked' });
  for (const slot of [0, 1]) {
    const s = E.sjOf(p, slot); if (!s) continue;
    const a = { kind: 'skill', type: s.type, slot };
    out.push({ ...a, title: s.name, sub: `${slot ? 'Copied · ' : ''}${TYPE[s.type]} Jutsu · ${E.sjCost(g, p, o, slot)} Chakra`, blocked: has(a) ? null : blockReason(g, i, slot) });
  }
  out.push({ kind: 'st', type: 'ST', title: p.kit.st.name, sub: `Secret Technique · ${E.RULES.ST_COST} Chakra`,
    blocked: has({ kind: 'st', type: 'ST' }) ? null : E.active(p, 'genjutsu', g.T) ? 'In Genjutsu' : `Needs ${E.RULES.ST_COST} Chakra` });
  if (E.subThreat(g, i)) out.push({ kind: 'dodge', type: 'D', title: 'Substitute', sub: `Avoids Secret Techniques · ${E.RULES.SUB_COST} Chakra`,
    blocked: has({ kind: 'dodge', type: 'D' }) ? null : `Needs ${E.RULES.SUB_COST} Chakra` });
  return out;
}

function view(g, seat, pending, reveal) {
  let rv = null;
  if (reveal) {
    const pick = a => (seat === 1 ? [a[1], a[0]] : a);
    const hideCh = arr => arr.map((v, k) => (k !== seat && g.p[k].kit.nat.hidden && !E.NAT(g.p[seat], g.T).sense ? null : v));
    rv = { turn: reveal.turn, kind: reveal.kind, winner: reveal.winner < 0 ? -1 : reveal.winner === seat ? 'me' : 'opp', acts: pick(reveal.acts),
      before: { hp: pick(reveal.before.hp), chakra: pick(hideCh(reveal.before.chakra)), art: pick(reveal.before.art) },
      events: reveal.events, announce: (reveal.announce || []).map(a => ({ side: a.side === seat ? 'me' : 'opp', text: a.text })) };
  }
  const p = g.p[seat];
  return {
    turn: g.T, over: g.over, winner: g.winner, seat,
    me: side(g, seat, true), opp: side(g, 1 - seat, false),
    actions: g.over ? [] : actionList(g, seat),
    canTransform: !g.over && E.canTransform(g, p), transformName: p.f.form ? p.f.form.name : 'Chakra Charge',
    waiting: !!pending[seat], oppReady: !!pending[1 - seat], reveal: rv,
  };
}

function actLabel(p, a) {
  if (a.kind === 'st') return { title: E.stName(p), sub: 'SECRET TECHNIQUE', type: 'ST' };
  if (a.kind === 'dodge') return { title: 'Substitute', sub: `Substitution Jutsu · ${E.RULES.SUB_COST} Chakra`, type: 'D' };
  if (a.kind === 'skill') return { title: E.sjName(p, a.slot), sub: `${TYPE[a.type]} Jutsu`, type: a.type };
  return { title: TYPE[a.type], sub: a.tf ? (p.f.form ? p.f.form.name : 'Chakra Charge') : 'Basic', type: a.type, tf: !!a.tf };
}
module.exports = { view, actLabel, art };
