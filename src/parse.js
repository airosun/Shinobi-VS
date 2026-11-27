// Turns kit effect text ("+5 damage and Burn 2 (2 turns).") into engine effects, so the game always matches the kit sheet.
'use strict';
const E = require('./engine');
const TY = { Attack: 'A', Counter: 'C', Grab: 'G' };

// returns { bonus|dmg, ignoreArmor, ignoreWeaken, fx: [fn(c)], rest } where rest is any text the parser didn't understand
function parse(text) {
  let t = ' ' + text + ' ';
  const out = { fx: [], ignoreArmor: false, ignoreWeaken: false };
  const take = (re, fn) => { t = t.replace(re, (...m) => { fn(...m); return ' '; }); };
  take(/\+(\d+) damage/i, (_, n) => { out.bonus = +n; });
  take(/(?<![+\w])(\d+) damage/i, (_, n) => { out.dmg = +n; });
  take(/ignores Armor and Weaken|Ignores Armor and Weaken/, () => { out.ignoreArmor = out.ignoreWeaken = true; });
  take(/(that )?ignores Armor|Ignores Armor/, () => { out.ignoreArmor = true; });
  take(/You take Recoil (\d+)/, (_, n) => out.fx.push(c => E.selfDmg(c.g, c.me, +n, 'Recoil')));
  take(/(Burn|Poison|Frozen) (\d+) \((\d+) turns?\)/g, (_, k, x, n) => out.fx.push(c => E.dot(c.g, c.opp, +x, +n, k === 'Burn' ? 'burn' : k === 'Poison' ? 'poison' : 'freeze')));
  take(/(?:You gain )?Armor (\d+) next turn/g, (_, n) => out.fx.push(c => E.setStatus(c.g, c.me, 'armor', 1, +n)));
  take(/Genjutsu(?: \((\d+) turns\))?/g, (_, n) => out.fx.push(c => E.setStatus(c.g, c.opp, 'genjutsu', n ? +n : 1)));
  take(/Stagger/g, () => out.fx.push(c => E.setStatus(c.g, c.opp, 'stagger', 1)));
  take(/Paralyze/g, () => out.fx.push(c => E.setStatus(c.g, c.opp, 'paralyze', 1)));
  take(/Lock (Attack|Counter|Grab)/g, (_, k) => out.fx.push(c => E.lock(c.g, c.opp, TY[k])));
  take(/Weaken (\d+)/g, (_, n) => out.fx.push(c => E.weaken(c.g, c.opp, +n)));
  take(/Drain (\d+)/g, (_, n) => out.fx.push(c => E.drain(c.g, c.opp, +n)));
  take(/Gain (\d+)/g, (_, n) => out.fx.push(c => E.gain(c.g, c.me, +n)));
  take(/Heal (\d+)/g, (_, n) => out.fx.push(c => E.heal(c.g, c.me, +n)));
  out.rest = t.replace(/\b(and|\+|You|you)\b/g, ' ').replace(/[.,+]/g, ' ').replace(/\s+/g, ' ').trim();
  return out;
}
module.exports = { parse, TY };
