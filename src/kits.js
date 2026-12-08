// Every shinobi's kit: stats, own Ninja Tool / Substitute names (looks only), unique resource, Signature move,
// Passive (boosts one basic action) and Secret Technique. Text is what players see; the hooks are what the engine runs.
'use strict';
const E = require('./engine');
const { S, T, U, addRes, heal, burn, lock, force, gain, announce, ustat } = E;

const basic = (c, t) => c.act && c.act.kind === 'basic' && c.act.type === t;
const usedType = (c, t) => c.act && c.act.type === t && c.act.kind !== 'st';
const low = p => p.hp < p.maxHp / 2;

const KITS = [
  {
    id: 'naruto_ship', name: 'Naruto Uzumaki', stars: 4, hp: 150, atk: 11, chakra: 10,
    moves: { S: 'Strike', T: 'Kunai', U: 'Multi Shadow Clone Substitution' },
    res: { name: 'Shadow Clones', icon: 'clone', max: 3, text: '+1 each turn you use Strike (max 3).',
      gain: c => basic(c, S) ? 1 : 0 },
    sig: { name: 'Clone Barrage', type: S, cost: 1, spendAll: true, copyBonus: 8,
      text: 'Strike. Spends every Shadow Clone: +3 damage per clone.',
      bonus: c => 3 * (c.me.mem.sigSpent || 0) },
    passive: { name: 'Never Give Up', boosts: S, text: 'Strike wins deal +3 while you are below 50% HP.',
      winBonus: c => usedType(c, S) && low(c.me) ? 3 : 0 },
    st: { name: 'Rasenshuriken', dmg: 34, text: '34 damage.' },
  },
  {
    id: 'sasuke_ship', name: 'Sasuke Uchiha', stars: 4, hp: 140, atk: 12, chakra: 9,
    moves: { S: 'Strike', T: 'Windmill Shuriken & Wire', U: 'Log Substitution' },
    res: { name: 'Tomoe', icon: 'tomoe', max: 3, text: '+1 each turn you take a hit (max 3).',
      gain: c => c.hit ? 1 : 0 },
    sig: { name: 'Chidori', type: S, cost: 2, beats: [U], losesTo: [T],
      text: 'Strike that flips the matchup: beats Substitute (and Strike) but loses to Ninja Tool. +4 damage.', bonus: 4 },
    passive: { name: 'Sharingan', boosts: U, text: 'Substitute wins deal +3 and give 1 Tomoe.',
      winBonus: c => usedType(c, U) ? 3 : 0, onWin: c => { if (usedType(c, U)) addRes(c.g, c.me, 1, 'Sharingan'); } },
    st: { name: 'Kirin', dmg: 36, text: '36 damage.' },
  },
  {
    id: 'sakura_shippuden', name: 'Sakura Haruno', stars: 3, hp: 150, atk: 11, chakra: 10,
    moves: { S: 'Strike', T: 'Kunai', U: 'Log Substitution' },
    res: { name: 'Hundred Seal', icon: 'seal', max: 6, text: '+1 at the end of every turn (max 6).',
      gain: () => 1 },
    sig: { name: 'Mystical Palm', type: U, cost: 4,
      text: 'Substitute-type (no Chakra cost). Heal 12 whatever happens, then it wins and loses like a Substitute.',
      onUse: c => { heal(c.g, c.me, 12, 'Mystical Palm'); } },
    passive: { name: 'Monstrous Strength', boosts: S, text: 'Strike wins deal +2.',
      winBonus: c => usedType(c, S) ? 2 : 0 },
    st: { name: 'Cherry Blossom Impact', text: '24 damage, +2 for each Hundred Seal stored (spends them all).',
      dmg: c => { const n = c.me.res; c.me.res = 0; if (n) ustat(c.g, c.me, 'Seals poured into Cherry Blossom Impact', n); return 24 + 2 * n; } },
  },
  {
    id: 'kakashi_ship', name: 'Kakashi Hatake', stars: 4, hp: 145, atk: 12, chakra: 10,
    moves: { S: 'Strike', T: 'Kunai', U: 'Lightning Clone' },
    res: { name: 'Copy Stock', icon: 'eye', max: 2, text: '+1 each time your opponent uses their Signature move (max 2).',
      gain: c => c.oppAct.kind === 'sig' ? 1 : 0 },
    sig: { name: 'Copy Ninja', type: S, cost: 1, copy: true,
      text: "Spend 1 Copy Stock to use your opponent's Signature move (same type and effects)." },
    passive: { name: 'Ninja Hound Tracking', boosts: T, text: "Ninja Tool wins pin the opponent: they can't Substitute next turn.",
      onWin: c => { if (usedType(c, T)) { lock(c.g, c.opp, U, 1, 'Ninja Hounds'); ustat(c.g, c.me, 'Substitutes blocked by hounds'); } } },
    st: { name: 'Kamui', dmg: 32, text: '32 damage.' },
  },
  {
    id: 'lee_ship', name: 'Rock Lee', stars: 3, hp: 150, atk: 12, chakra: 8,
    moves: { S: 'Strike', T: 'Nunchaku', U: 'Afterimage Dodge' },
    res: { name: 'Gates', icon: 'gate', max: 8, text: '+1 each turn you use Strike (max 8). Each open Gate gives Strike wins +1. From 4 Gates on, take 1 damage per Gate past 3 every turn.',
      gain: c => basic(c, S) ? 1 : 0,
      onTurnEnd: c => { const x = c.me.res - 3; if (x > 0) E.selfDmg(c.g, c.me, x, 'Gate strain'); } },
    sig: { name: 'Front Lotus', type: S, cost: 3, text: 'Strike. Closes 3 Gates: +8 damage.', bonus: 8 },
    passive: { name: 'Strong Fist', boosts: S, text: 'You take no damage in a Strike clash. Strike wins deal +1 per open Gate.',
      clashImmune: true, winBonus: c => usedType(c, S) ? c.me.res : 0 },
    st: { name: 'Morning Peacock', text: '24 damage, +2 per open Gate.', dmg: c => 24 + 2 * c.me.res },
  },
  {
    id: 'gaara_ship', name: 'Gaara', stars: 4, hp: 150, atk: 11, chakra: 10,
    moves: { S: 'Strike', T: 'Sand Shuriken', U: 'Sand Clone' },
    res: { name: 'Sand', icon: 'sand', max: 5, text: '+1 at the end of every turn (max 5).', gain: () => 1 },
    sig: { name: 'Sand Coffin', type: T, cost: 3, text: "Ninja Tool. +3 damage, and on a win the opponent can't Strike next turn.", bonus: 3,
      onWin: c => lock(c.g, c.opp, S, 1, 'Sand Coffin') },
    passive: { name: 'Shield of Sand', boosts: U, text: 'When your Substitute loses, Sand blocks half the damage.',
      takeMod: (c, d) => c.act && c.act.type === U ? Math.ceil(d / 2) : d },
    st: { name: 'Sand Waterfall Funeral', dmg: 34, text: '34 damage.' },
  },
  {
    id: 'shikamaru_ship', name: 'Shikamaru Nara', stars: 3, hp: 150, atk: 11, chakra: 9,
    moves: { S: 'Strike', T: 'Chakra Blades', U: 'Log Substitution' },
    res: { name: 'Shadow', icon: 'shadow', max: 4, text: '+1 each turn you use a Ninja Tool (max 4).', gain: c => basic(c, T) ? 1 : 0 },
    sig: { name: 'Shadow Possession', type: T, cost: 2, text: 'Ninja Tool. +2 damage, and on a win the opponent must repeat the action they just lost with next turn.', bonus: 2,
      onWin: c => { if (c.oppAct.kind !== 'st') force(c.g, c.opp, c.oppAct.type, 'Shadow Possession'); } },
    passive: { name: 'Explosive Tags', boosts: T, text: 'Ninja Tool wins deal +4.', winBonus: c => usedType(c, T) ? 4 : 0 },
    st: { name: 'Shadow Neck Bind', dmg: 30, text: '30 damage.' },
  },
  {
    id: 'itachi', name: 'Itachi Uchiha', stars: 5, hp: 130, atk: 12, chakra: 9,
    moves: { S: 'Strike', T: 'Shuriken', U: 'Crow Clone' },
    res: { name: 'Crows', icon: 'crow', max: 3, text: '+1 each turn you use Substitute (max 3).', gain: c => basic(c, U) ? 1 : 0 },
    sig: { name: 'Tsukuyomi', type: U, cost: 3, text: "Substitute-type (no Chakra cost). On a win, the opponent can't use the action they picked for 2 turns.",
      onWin: c => { if (c.oppAct.kind !== 'st') lock(c.g, c.opp, c.oppAct.type, 2, 'Tsukuyomi'); } },
    passive: { name: 'Crow Clone', boosts: U, text: 'Substitute wins give +1 Chakra.',
      onWin: c => { if (usedType(c, U)) { gain(c.g, c.me, 1); ustat(c.g, c.me, 'Chakra from Crow Clone'); } } },
    st: { name: 'Amaterasu', text: '26 damage and Burn 4 for 3 turns.', dmg: 26, rider: c => burn(c.g, c.opp, 4, 3, c.me, 'Amaterasu') },
  },
  {
    id: 'deidara', name: 'Deidara', stars: 4, hp: 145, atk: 11, chakra: 10,
    moves: { S: 'Strike', T: 'Clay Spiders', U: 'Clay Clone' },
    res: { name: 'Clay', icon: 'clay', max: 5, start: 5, text: 'Starts full (5). +1 each turn you use Substitute.', gain: c => basic(c, U) ? 1 : 0 },
    sig: { name: 'C1 Birds', type: T, cost: 2, text: 'Ninja Tool. +6 damage. If it loses, the birds still explode for 4.', bonus: 6,
      onLose: c => { E.emit(c.g, 'The C1 Birds explode anyway!'); E.selfDmg(c.g, c.opp, 4, 'C1 Birds', c.me); } },
    passive: { name: 'Art Is an Explosion', boosts: T, text: 'When Ninja Tools meet Ninja Tools, your Clay Spiders still deal 3.',
      onTie: c => { if (c.act.type === T && c.oppAct.type === T) E.selfDmg(c.g, c.opp, 3, 'Clay Spiders', c.me); } },
    st: { name: 'C4 Karura', dmg: 32, unhalvable: true, text: "32 damage. Microscopic bombs: Substitute can't halve it." },
  },
  {
    id: 'jiraiya', name: 'Jiraiya', stars: 5, hp: 150, atk: 11, chakra: 10,
    moves: { S: 'Strike', T: 'Kunai', U: 'Log Substitution' },
    res: { name: 'Natural Energy', icon: 'toad', max: 6, text: "+2 at the end of each turn you weren't hit (max 6).", gain: c => c.hit ? 0 : 2 },
    sig: { name: 'Sage Mode', type: S, cost: 6, text: 'Strike. Enter Sage Mode for 3 turns (this one included): every win deals +4.',
      onUse: c => { c.me.buff = { name: 'Sage Mode', bonus: 4, until: c.T + 2 }; announce(c.g, c.me, `${E.nameOf(c.me)} enters Sage Mode!`); } },
    passive: { name: 'Toad Summons', boosts: T, text: 'Kunai wins also heal 4.', onWin: c => { if (usedType(c, T)) heal(c.g, c.me, 4, 'Toad Summons'); } },
    st: { name: 'Toad Oil Flame Bullet', text: '30 damage and Burn 3 for 2 turns.', dmg: 30, rider: c => burn(c.g, c.opp, 3, 2, c.me, 'Toad Oil Flame Bullet') },
  },
];

// what the client sees (no functions)
const TYPE_NAME = { S: 'Strike', T: 'Ninja Tool', U: 'Substitute' };
const publicKit = k => ({
  id: k.id, name: k.name, stars: k.stars, hp: k.hp, atk: k.atk, maxChakra: k.chakra, moves: k.moves,
  resource: { name: k.res.name, icon: k.res.icon, max: k.res.max, start: k.res.start || 0, text: k.res.text },
  signature: { name: k.sig.name, type: TYPE_NAME[k.sig.type], cost: k.sig.cost, spendAll: !!k.sig.spendAll, copy: !!k.sig.copy, text: k.sig.text },
  passive: { name: k.passive.name, boosts: TYPE_NAME[k.passive.boosts], text: k.passive.text },
  secretTechnique: { name: k.st.name, text: k.st.text },
});
const SHINOBI = KITS.map(k => ({ ...k, base: k }));
const BY_ID = Object.fromEntries(SHINOBI.map(s => [s.id, s]));
const PUBLIC = KITS.map(publicKit);
module.exports = { SHINOBI, BY_ID, PUBLIC, TYPE_NAME };
