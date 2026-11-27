// Every shinobi's kit, built from data/kits.json. Special Jutsu and Secret Technique effects are read from their text
// (src/parse.js); Natures and the few unique effects that text can't express are written here by hand.
'use strict';
const E = require('./engine');
const { parse, TY } = require('./parse');
const { setStatus, lock, gain, drain, heal, selfDmg, dot, charge, weaken, active } = E;

const isA = a => a && a.type === 'A', isC = a => a && a.type === 'C', isG = a => a && a.type === 'G';
const notSJ = a => a && a.kind !== 'skill';
const low = p => p.hp < p.maxHp / 2;
const locked = (p, T) => ['lockA', 'lockC', 'lockG'].some(k => active(p, k, T));
const genjutsud = (p, T) => !!active(p, 'genjutsu', T);
const IMM_ALL = ['all'];
const NO_GSP = ['genjutsu', 'stagger', 'paralyze'];

// ---------- Natures ----------
// hooks: winBonus(c), pierce(c), onWin(c), onLose(c), onTie(c), onTurnEnd(c), onHitTaken(dc, d), takeMod(dc, d), clashDealt(c), onRevert(c)
// flags: healEnd, recoilEnd, chakraEnd, armor, immune[], noClash, noLock, hidden, sense, sjDiscount, extend{}, genjutsuParalyze, dotPlus,
//        burnTurns, dotCantKO, save{hp,times}, berserk, copyNinja, warpST
const sharingan = { onLose: c => {
  const m = c.me.mem, t = c.oppAct.kind === 'basic' ? c.oppAct.type : null;
  if (t && m.lossT === c.T - 1 && m.lossType === t) { charge(c.g, c.me, 4); E.announce(c.g, c.me, `Sharingan reads ${E.NAME[t]}: next win +4!`); m.lossT = 0; }
  else { m.lossT = c.T; m.lossType = t; }
} };
const tieCharge = n => ({ onTie: c => charge(c.g, c.me, n) });
const losePoison = turns => ({ onLose: c => dot(c.g, c.opp, 1, turns, 'poison') });
const vsPowered = n => ({ winBonus: c => E.powered(c.opp) ? n : 0 });

const NAT = {
  naruto_p1: { healEnd: 2 },
  'naruto_p1+': { healEnd: 3, winBonus: c => low(c.me) ? 2 : 0 },
  naruto_ship: { healEnd: 2, winBonus: c => { const v = isA(c.act) ? c.me.mem.nextA || 0 : 0; if (v) c.me.mem.nextA = 0; return v; } },
  'naruto_ship+': { winBonus: () => 3, recoilEnd: 2, immune: ['genjutsu'] },
  naruto_sage: { healEnd: 2, onWin: c => { if (isC(c.act)) gain(c.g, c.me, 1); } },
  'naruto_sage+': { winBonus: () => 3, armor: 2, immune: ['genjutsu'], recoilEnd: 2 },
  naruto_war: { healEnd: 3, immune: ['genjutsu'], winBonus: c => c.me.chakra >= 8 ? 2 : 0 },
  'naruto_war+': { healEnd: 3, immune: NO_GSP, onWin: c => drain(c.g, c.opp, 1) },
  sasuke_p1: { ...sharingan },
  'sasuke_p1+': { winBonus: () => 3, recoilEnd: 1 },
  sasuke_ship: { ...sharingan, immune: ['genjutsu'] },
  'sasuke_ship+': { winBonus: () => 3, recoilEnd: 2, onWin: c => { if (isC(c.act)) dot(c.g, c.opp, 2, 1, 'burn'); } },
  sasuke_ms: { immune: ['genjutsu'], burnTurns: 1 },
  'sasuke_ms+': { armor: 4, burnTurns: 1 },
  sasuke_war: { immune: ['genjutsu'], burnTurns: 1, onWin: c => { if (c.act.kind === 'skill') gain(c.g, c.me, 1); } },
  'sasuke_war+': { immune: NO_GSP, ...tieCharge(4) },
  sakura_p1: { immune: ['genjutsu'], winBonus: c => isC(c.act) ? 1 : 0 },
  sakura_shippuden: { sjDiscount: 1, onWin: c => { if (isC(c.act)) heal(c.g, c.me, 3); } },
  sakura_war: { sjDiscount: 1, onWin: c => { if (isC(c.act)) heal(c.g, c.me, 3); } },
  'sakura_war+': { healEnd: 4 },
  kakashi_p1: { copyNinja: true },
  kakashi_ship: { copyNinja: true },
  'kakashi_ship+': { immune: ['genjutsu'], warpST: true },
  kakashi_dms: { copyNinja: true, immune: ['genjutsu'] },
  'kakashi_dms+': { armor: 3, immune: NO_GSP },
  sai: { hidden: true },
  yamato: vsPowered(4),
  hinata_p1: { sense: true, winBonus: c => isG(c.act) ? 1 : 0 },
  hinata_ship: { winBonus: c => isG(c.act) ? 1 : 0, onWin: c => { if (isG(c.act)) drain(c.g, c.opp, 1); } },
  'hinata_ship+': { onWin: c => { drain(c.g, c.opp, 1); heal(c.g, c.me, 2); } },
  neji_p1: { noClash: true },
  neji_ship: { noClash: true, onWin: c => { if (isG(c.act)) drain(c.g, c.opp, 1); } },
  lee_p1: { immune: ['drain'], winBonus: c => isA(c.act) ? 2 : 0 },
  'lee_p1+': { winBonus: () => 2, recoilEnd: 2 },
  lee_ship: { immune: ['drain'], winBonus: c => isA(c.act) ? 2 : 0 },
  'lee_ship+': { winBonus: () => 3, recoilEnd: 2 },
  tenten_p1: { winBonus: c => notSJ(c.act) ? 1 : 0 },
  tenten_ship: { winBonus: c => (notSJ(c.act) ? 1 : 0) + (isC(c.act) ? 1 : 0) },
  guy: { immune: ['drain'], winBonus: c => isA(c.act) ? 2 : 0, onLose: c => gain(c.g, c.me, 1) },
  'guy+': { immune: IMM_ALL, winBonus: () => 4, onRevert: c => { if (c.me.hp > 1) { c.me.hp = 1; E.announce(c.g, c.me, 'The Gate of Death closes: Guy collapses to 1 HP.'); } } },
  kiba_p1: { winBonus: c => isA(c.act) ? 2 : 0 },
  kiba_ship: { winBonus: c => isA(c.act) ? 2 + (c.me.mem.marking ? 2 : 0) : 0 },
  'kiba_ship+': { winBonus: c => isA(c.act) ? 4 + (c.me.mem.marking ? 2 : 0) : 0 },
  shino_p1: { immune: ['drain'], onWin: c => drain(c.g, c.opp, 1) },
  shino_ship: { immune: ['drain'], onWin: c => drain(c.g, c.opp, 1) },
  shikamaru_p1: { extend: { lock: 1, paralyze: 1 } },
  shikamaru_ship: { extend: { lock: 1, paralyze: 1 }, winBonus: c => locked(c.opp, c.T) ? 2 : 0 },
  choji_p1: { onWin: c => { if (isG(c.act)) heal(c.g, c.me, 2); } },
  'choji_p1+': { winBonus: () => 2, recoilEnd: 2 },
  choji_ship: { onWin: c => { if (isG(c.act)) heal(c.g, c.me, 2); } },
  'choji_ship+': { winBonus: () => 3, recoilEnd: 2 },
  ino_p1: { onWin: c => { if (c.oppAct.kind === 'skill') setStatus(c.g, c.opp, 'stagger', 2); } },
  ino_ship: { extend: { genjutsu: 1, stagger: 1 } },
  kurenai: { extend: { genjutsu: 1 }, winBonus: c => genjutsud(c.opp, c.T) ? 2 : 0 },
  asuma: { winBonus: c => isA(c.act) ? 2 : 0, onWin: c => { if (isG(c.act)) dot(c.g, c.opp, 1, 2, 'burn'); } },
  gaara_p1: { armor: 2 },
  'gaara_p1+': { armor: 2, winBonus: () => 2, berserk: 0.25 },
  gaara_ship: { armor: 3 },
  temari_p1: { winBonus: c => isC(c.act) ? 2 : 0 },
  temari_ship: { winBonus: c => isC(c.act) ? 2 : 0, noClash: true },
  kankuro_p1: losePoison(1), kankuro_ship: losePoison(1), chiyo: losePoison(1),
  rasa: { onWin: c => { if (isG(c.act)) weaken(c.g, c.opp, 2); } },
  orochimaru_p1: { save: { hp: 13 } },
  'orochimaru_p1+': { healEnd: 3, onWin: c => dot(c.g, c.opp, 1, 2, 'poison') },
  orochimaru_ship: { save: { hp: 18 } },
  'orochimaru_ship+': { healEnd: 3, onWin: c => dot(c.g, c.opp, 1, 2, 'poison') },
  kabuto_p1: { healEnd: 2 },
  kabuto_sage: { healEnd: 3, immune: ['genjutsu'] },
  'kabuto_sage+': { healEnd: 3, onWin: c => dot(c.g, c.opp, 2, 1, 'poison') },
  jirobo: { onWin: c => { if (isG(c.act)) { drain(c.g, c.opp, 1); gain(c.g, c.me, 1); } } },
  'jirobo+': { winBonus: () => 2, armor: 2, recoilEnd: 2 },
  kidomaru: { winBonus: c => isC(c.act) ? 2 : 0 },
  'kidomaru+': { winBonus: c => isC(c.act) ? 3 : 0, sense: true, recoilEnd: 2 },
  sakon_ukon: { winBonus: () => 1, save: { hp: 9 } },
  'sakon_ukon+': { winBonus: () => 2, armor: 3, recoilEnd: 2 },
  tayuya: { genjutsuParalyze: true },
  'tayuya+': { genjutsuParalyze: true, extend: { genjutsu: 1 }, recoilEnd: 2 },
  kimimaro: { armor: 2, pierce: c => isA(c.act) },
  'kimimaro+': { armor: 3, pierce: c => isA(c.act), winBonus: c => isA(c.act) ? 2 : 0, recoilEnd: 2 },
  anko: { onWin: c => { if (isG(c.act)) dot(c.g, c.opp, 1, 2, 'poison'); } },
  'anko+': { winBonus: () => 2, onWin: c => dot(c.g, c.opp, 1, 2, 'poison'), recoilEnd: 1 },
  zabuza: { winBonus: c => (c.me.mem.firstWin ? 0 : 7) + (isA(c.act) ? 1 : 0), onWin: c => { c.me.mem.firstWin = 1; } },
  haku: {
    onWin: c => { c.me.mem.mirror = Math.min(6, (c.me.mem.mirror || 0) + 2); },
    takeMod: (dc, d) => { const m = dc.me.mem.mirror || 0; if (dc.win && m) { dc.me.mem.mirror = 0; E.ustat(dc.g, dc.me, 'Damage blocked by Ice Mirrors', Math.min(m, d)); return d - m; } return d; },
  },
  danzo: { save: { hp: 13, times: 2 } },
  mei: { dotPlus: 1 },
  chojuro: { winBonus: c => isA(c.act) ? 2 : 0 },
  ao: { sense: true, immune: ['genjutsu'] },
  gengetsu: { takeMod: (dc, d) => dc.win && isA(dc.oppAct) ? d - 2 : d },
  suigetsu: { takeMod: (dc, d) => dc.win && isA(dc.oppAct) ? d - 2 : d },
  yugito: { takeMod: (dc, d) => dc.win && isA(dc.oppAct) ? d - 2 : d },
  'yugito+': { takeMod: (dc, d) => dc.win && isA(dc.oppAct) ? d - 2 : d, onWin: c => dot(c.g, c.opp, 1, 2, 'burn') },
  yagura: { takeMod: (dc, d) => d - 2 },
  'yagura+': { armor: 4 },
  obito_tobi: { noClash: true, onTie: c => gain(c.g, c.me, 1) },
  obito_masked: { noClash: true, onTie: c => gain(c.g, c.me, 1), immune: ['genjutsu'] },
  obito_war: { noClash: true, onTie: c => gain(c.g, c.me, 1), immune: ['genjutsu'] },
  'obito_war+': { healEnd: 4, immune: NO_GSP, onWin: c => drain(c.g, c.opp, 1) },
  zetsu_white: { hidden: true, onWin: c => drain(c.g, c.opp, 1) },
  zetsu_black: { takeMod: (dc, d) => { if (!dc.me.mem.merged && d > 0) { dc.me.mem.merged = 1; E.announce(dc.g, dc.me, 'Ground Merge: the hit passes through Black Zetsu!'); return 0; } return d; } },
  kisame: { onWin: c => { if (isA(c.act)) { drain(c.g, c.opp, 1); gain(c.g, c.me, 1); } } },
  'kisame+': { healEnd: 3, onWin: c => { drain(c.g, c.opp, 1); gain(c.g, c.me, 1); } },
  itachi: { immune: ['genjutsu'], extend: { genjutsu: 1 } },
  'itachi+': { armor: 5, immune: ['genjutsu'] },
  deidara: { winBonus: () => 1, onWin: c => { if (isC(c.act)) dot(c.g, c.opp, 1, 2, 'burn'); } },
  hidan: { dotCantKO: true, save: { hp: 18 } },
  'hidan+': { onHitTaken: (dc, d) => { const r = Math.floor(d / 2); if (dc.win && r > 0) selfDmg(dc.g, dc.opp, r, 'Cursed Ritual', dc.me); } },
  kakuzu: { save: { hp: 22 }, winBonus: () => 1 },
  'kakuzu+': { winBonus: () => 2, onWin: c => { if (isA(c.act)) dot(c.g, c.opp, 1, 2, 'burn'); if (isC(c.act)) setStatus(c.g, c.opp, 'paralyze', 1); } },
  sasori: { immune: ['poison', 'genjutsu'], ...losePoison(2) },
  'sasori+': { immune: ['poison', 'genjutsu'], armor: 2, onWin: c => dot(c.g, c.opp, 1, 2, 'poison') },
  konan: { takeMod: (dc, d) => dc.win && isG(dc.oppAct) ? d - 2 : d },
  'konan+': { takeMod: (dc, d) => dc.win ? d - 2 : d },
  nagato_pain: { immune: ['genjutsu'], onLose: c => { if (c.oppAct.kind === 'skill') gain(c.g, c.me, 2); } },
  nagato_reanimated: { immune: ['poison', 'genjutsu'], healEnd: 2 },
  karin: { sense: true },
  jugo: { winBonus: c => low(c.me) ? 3 : 0 },
  'jugo+': { winBonus: () => 3, healEnd: 2 },
  karui: { winBonus: c => low(c.me) ? 3 : 0 },
  konohamaru: { winBonus: c => low(c.me) ? 2 : 0 },
  hashirama: { healEnd: 3 },
  'hashirama+': { healEnd: 4, immune: ['genjutsu'] },
  tobirama: { sense: true, onWin: c => { if (isC(c.act)) gain(c.g, c.me, 1); } },
  hiruzen: { sjDiscount: 1, winBonus: c => c.oppAct.kind === 'skill' ? 1 : 0 },
  minato: { ...tieCharge(3), noLock: true },
  'minato+': { ...tieCharge(4), healEnd: 2 },
  tsunade: { healEnd: 2, onWin: c => { if (isA(c.act)) heal(c.g, c.me, 3); } },
  'tsunade+': { healEnd: 5 },
  jiraiya: { sense: true, winBonus: () => 1 },
  'jiraiya+': { winBonus: () => 2, immune: ['genjutsu'] },
  raikage_a: { armor: 2, pierce: c => isA(c.act) },
  killer_bee: { healEnd: 2, immune: ['genjutsu'] },
  'killer_bee+': { healEnd: 3, immune: ['genjutsu'], armor: 2 },
  darui: { onWin: c => { if (isC(c.act)) setStatus(c.g, c.opp, 'paralyze', 1); } },
  onoki: { noClash: true, takeMod: (dc, d) => dc.win && isG(dc.oppAct) ? d - 2 : d },
  kurotsuchi: { extend: { lock: 1 } },
  akatsuchi: { armor: 3 },
  mu: { hidden: true, noClash: true },
  madara_reanimated: { immune: ['poison'], healEnd: 2, chakraEnd: 1 },
  'madara_reanimated+': { armor: 4, immune: ['poison', 'genjutsu'] },
  madara_six_paths: { immune: NO_GSP, onWin: c => drain(c.g, c.opp, 1) },
  kaguya: { immune: NO_GSP, onWin: c => { drain(c.g, c.opp, 1); gain(c.g, c.me, 1); } },
  fu: { noClash: true, onWin: c => { if (isC(c.act)) gain(c.g, c.me, 1); } },
  'fu+': { noClash: true, takeMod: (dc, d) => dc.win && isG(dc.oppAct) ? d - 2 : d },
  utakata: { onWin: c => { if (isC(c.act)) weaken(c.g, c.opp, 2); } },
  'utakata+': { takeMod: (dc, d) => dc.win && isA(dc.oppAct) ? d - 2 : d, onWin: c => dot(c.g, c.opp, 1, 2, 'poison') },
  han: { onLose: c => { if (isA(c.oppAct)) dot(c.g, c.opp, 2, 1, 'burn'); } },
  'han+': { armor: 3, onLose: c => dot(c.g, c.opp, 2, 1, 'burn') },
  roshi: { immune: ['burn'], onWin: c => { if (isA(c.act)) dot(c.g, c.opp, 1, 2, 'burn'); } },
  'roshi+': { immune: ['burn'], armor: 2, onWin: c => dot(c.g, c.opp, 1, 2, 'burn') },
  hanzo: { immune: ['poison'], onWin: c => dot(c.g, c.opp, 1, 2, 'poison') },
  iruka: { takeMod: (dc, d) => dc.oppAct && dc.oppAct.kind === 'skill' ? d - 2 : d },
  kushina: vsPowered(4),
  mifune: { winBonus: c => isC(c.act) ? 3 : 0 },
  shisui: { ...tieCharge(3), immune: ['genjutsu'] },
  'shisui+': { armor: 4, immune: ['genjutsu'] },
  shizune: { healEnd: 2 },
};

// ---------- Special Jutsu / Secret Technique extras the parser can't read ----------
const endForm = (c, why) => { if (E.inForm(c.opp)) { E.revert(c.g, c.opp, why); E.announce(c.g, c.me, `${why}: ${E.nameOf(c.opp)}'s form is sealed!`); return true; } return false; };
const lockChosen = (c, turns = 1) => { const t = c.oppAct.type; if (['A', 'C', 'G'].includes(t)) lock(c.g, c.opp, t, turns); else setStatus(c.g, c.opp, 'stagger', turns); };
const SJX = {
  naruto_p1: { loseReduce: 4 },
  naruto_ship: { rider: c => { c.me.mem.nextA = 3; } },
  'kakashi_ship+': { rider: c => { if (c.opp.st.armor) delete c.opp.st.armor; c.opp.charge = 0; E.emit(c.g, `${E.nameOf(c.opp)}'s Armor and Charge are warped away.`); } },
  lee_ship: { bonus: c => 4 + (E.wonLast(c.me) ? 3 : 0) },
  shikamaru_p1: { rider: c => lockChosen(c) }, shikamaru_ship: { rider: c => lockChosen(c) },
  obito_tobi: { loseReduce: 99 }, obito_masked: { loseReduce: 99 }, obito_war: { loseReduce: 99 },
  hidan: { rider: c => { c.me.mem.stBonus = 4; } },
  'hidan+': { rider: c => { selfDmg(c.g, c.me, 3, 'Sacrificial Stab'); selfDmg(c.g, c.opp, 3, 'Sacrificial Stab', c.me); } },
  yagura: { bonus: c => E.atkOf(c.opp) },
  onoki: { rider: c => charge(c.g, c.me, 3) },
};
const STX = {
  yamato: { rider: c => endForm(c, 'Wood Style: Great Forest') },
  kushina: { fx: [], rider: c => { if (!endForm(c, 'Chain Barrier')) setStatus(c.g, c.opp, 'paralyze', 1); } },
  kiba_ship: { rider: c => { c.me.mem.marking = 1; E.announce(c.g, c.me, 'Dynamic Marking: Attack wins deal +2 for the rest of the battle!'); } },
  kabuto_sage: { extra: c => lockChosen(c) },
  'guy+': { extra: c => { c.me.form.until = c.T; } },
  obito_war: { dmg: c => Math.min(27, (c.me.mem.lastHit || 0) + 14) },
  shisui: { rider: c => lockChosen(c, 2) },
};
// "Ignores Armor" only stops Armor; Secret Techniques are never reduced by Weaken anyway

function buildSJ(src, key) {
  const p = parse(src.text), x = SJX[key] || {};
  const fx = x.fx || p.fx;
  return { name: src.name, type: TY[src.type], cost: src.cost, text: src.text, bonus: x.bonus || p.bonus || 0, ignoreArmor: p.ignoreArmor, ignoreWeaken: p.ignoreWeaken,
    loseReduce: x.loseReduce, rider: c => { for (const f of fx) f(c); if (x.rider) x.rider(c); }, parsedRest: x.rider || x.bonus || x.loseReduce ? '' : p.rest };
}
function buildST(src, key) {
  const p = parse(src.text), x = STX[key] || {};
  const fx = x.fx || p.fx;
  return { name: src.name, text: src.text, dmg: x.dmg || p.dmg || 0, ignoreArmor: p.ignoreArmor,
    rider: c => { for (const f of fx) f(c); if (x.extra) x.extra(c); if (x.rider) x.rider(c); }, parsedRest: x.rider || x.extra || x.dmg ? '' : p.rest };
}

const DATA = require('../data/kits.json');
const SHINOBI = DATA.map(d => {
  const base = { natName: d.nature.name, nat: NAT[d.id] || {}, sj: buildSJ(d.specialJutsu, d.id), st: buildST(d.secretTechnique, d.id), atk: d.atk };
  const fc = d.fullChakra;
  const form = fc.kind === 'transformation' ? { name: fc.name, turns: fc.turns, natName: fc.nature.name, nat: NAT[d.id + '+'] || {},
    sj: buildSJ(fc.specialJutsu, d.id + '+'), st: buildST(fc.secretTechnique, d.id + '+'), atk: fc.atk } : null;
  return { id: d.id, name: d.name, stars: d.stars, hp: d.hp, chakra: d.maxChakra, base, form };
});
const BY_ID = Object.fromEntries(SHINOBI.map(s => [s.id, s]));
module.exports = { SHINOBI, BY_ID, NAT, DATA };
