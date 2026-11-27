// Shinobi VS server: serves the client and runs every battle on the shared engine.
'use strict';
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const E = require('./src/engine');
const AI = require('./src/ai');
const { SHINOBI, BY_ID } = require('./src/kits');
const KITS = require('./data/kits.json');
const ART = require('./data/art.json');
const { view, actLabel, art } = require('./src/view');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, 'public')));
app.get('/api/kits', (_, res) => res.json({ kits: KITS, art: ART, rules: E.RULES }));
// Portrait Studio: /studio (page) and /api/portraits (saved framing). Saving needs STUDIO_KEY.
const studioStore = require('./src/studio').mountStudio(app, new Set(KITS.map(k => k.id)));
if (studioStore.kind === 'memory' && process.env.NODE_ENV === 'production') console.warn('DATABASE_URL is not set: portrait framing is kept in memory and lost on restart.');
app.get('/studio', (_, res) => res.sendFile(path.join(__dirname, 'public', 'studio.html')));

const rooms = new Map();
const newStats = () => ({ dealt: 0, hitTaken: 0, otherTaken: 0, healed: 0, biggest: 0, biggestWith: '', biggestTurn: 0, stDamage: 0,
  wins: 0, losses: 0, clashes: 0, whiffs: 0, acts: { A: 0, C: 0, G: 0 }, skillUses: 0, skillWins: 0, stUses: 0, dodges: 0,
  chakraGained: 0, chakraSpent: 0, streak: 0, bestStreak: 0, transformedOn: 0 });
const code = () => { let c; do c = Math.random().toString(36).slice(2, 6).toUpperCase(); while (rooms.has(c)); return c; };
const clampTiers = t => { let a = Math.max(1, Math.min(5, +t.min || 1)), b = Math.max(1, Math.min(5, +t.max || 5)); if (a > b) [a, b] = [b, a]; return { min: a, max: b }; };
const allowed = (r, id) => BY_ID[id] && BY_ID[id].stars >= r.tiers.min && BY_ID[id].stars <= r.tiers.max;
const randomPick = r => { const pool = SHINOBI.filter(s => allowed(r, s.id)); return pool[(Math.random() * pool.length) | 0].id; };

function newRoom(cpu) {
  const r = { code: code(), cpu, seats: [null, null], picks: [null, null], random: [false, false], tiers: { min: 1, max: 5 }, game: null, pending: [null, null], log: [], rematch: [false, false], reveal: null };
  rooms.set(r.code, r);
  return r;
}
function seatOf(r, id) { return r.seats.findIndex(s => s && s.id === id); }
function resetPicks(r) { r.game = null; r.picks = [null, null]; r.random = [false, false]; r.log = []; r.reveal = null; }

function lobby(r, i = 0) {
  return { code: r.code, cpu: r.cpu, host: i === 0, tiers: r.tiers, players: r.seats.map((s, k) => s && { name: s.name, picked: !!r.picks[k], away: !!s.away }), myPick: r.random[i] ? 'random' : r.picks[i] };
}
function push(r) {
  r.seats.forEach((s, i) => {
    if (!s || s.cpu) return;
    const sock = s.id && io.sockets.sockets.get(s.id);
    if (!sock) return;
    if (!r.game) sock.emit('lobby', lobby(r, i));
    else sock.emit('state', { ...view(r.game, i, r.pending, r.reveal), log: r.log.slice(-300), names: r.seats.map(x => x && x.name), code: r.code, cpu: r.cpu,
      away: r.seats.map(x => !!(x && x.away)), rematch: r.rematch, stats: r.game.over ? { players: r.game.stats, timeline: r.timeline, turns: r.game.T - 1 } : null });
  });
}
const who = (g, names, i) => E.nameOf(g.p[0]) === E.nameOf(g.p[1]) ? `${names[i]}'s ${E.nameOf(g.p[i])}` : E.nameOf(g.p[i]);
function start(r) {
  r.random.forEach((rnd, i) => { if (rnd && r.game) r.picks[i] = randomPick(r); });   // a rematch re-rolls Random
  r.game = E.newGame(BY_ID[r.picks[0]], BY_ID[r.picks[1]], (Math.random() * 2 ** 31) | 0);
  r.pending = [null, null]; r.rematch = [false, false]; r.reveal = null;
  r.game.stats = [newStats(), newStats()];
  r.timeline = [{ turn: 0, hp: r.game.p.map(p => p.hp), chakra: [0, 0] }];
  const names = r.seats.map(x => x.name);
  r.log = [{ turn: 0, lines: [`Hajime! ${who(r.game, names, 0)} vs ${who(r.game, names, 1)}`] }];
  push(r);
}
function tryResolve(r) {
  const g = r.game;
  if (r.cpu && !r.pending[1]) r.pending[1] = AI.chooseActions(g)[1];
  if (!r.pending[0] || !r.pending[1]) return push(r);
  const acts = r.pending.map(a => ({ kind: a.kind, type: a.type, ...(a.tf ? { tf: true } : {}), ...(a.slot ? { slot: a.slot } : {}) }));
  const turn = g.T, names = r.seats.map(s => s.name);
  const before = { hp: g.p.map(p => Math.max(0, p.hp)), chakra: g.p.map(p => p.chakra), art: g.p.map(p => art(p)) };
  const labels = acts.map((a, i) => actLabel(g.p[i], a));
  g.events = []; g.announce = [];
  labels.forEach((l, i) => g.events.push(`${who(g, names, i)} chose ${l.title}${l.sub && l.sub !== 'Basic' ? ` (${l.sub})` : ''}.`));
  const spent = acts.map((a, i) => a.kind === 'skill' ? E.sjCost(g, g.p[i], g.p[1 - i], a.slot) : a.kind === 'st' ? E.RULES.ST_COST : a.kind === 'dodge' ? E.RULES.SUB_COST : a.tf ? g.p[i].chakra : 0);
  const out = E.resolve(g, acts);
  acts.forEach((a, i) => {
    const st = g.stats[i];
    if (a.kind === 'basic') st.acts[a.type]++;
    if (a.kind === 'skill') { st.skillUses++; if (out.winner === i) st.skillWins++; }
    if (a.kind === 'st') st.stUses++;
    if (a.kind === 'dodge') st.dodges++;
    if (a.tf) st.transformedOn = turn;
    if (out.kind === 'win') { if (out.winner === i) { st.wins++; st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak); } else { st.losses++; st.streak = 0; } }
    else { st.streak = 0; if (out.kind === 'clash') st.clashes++; if (out.kind === 'whiff') st.whiffs++; }
    st.chakraSpent += spent[i]; st.chakraGained += Math.max(0, g.p[i].chakra - before.chakra[i] + spent[i]);
  });
  r.timeline.push({ turn, hp: g.p.map(p => Math.max(0, p.hp)), chakra: g.p.map(p => p.chakra) });
  for (let i = 0; i < 2; i++) {
    const p = g.p[i], dh = Math.max(0, p.hp) - before.hp[i], dc = p.chakra - before.chakra[i];
    g.events.push(`${E.nameOf(p)}: ${Math.max(0, p.hp)}/${p.maxHp} HP (${dh >= 0 ? '+' : ''}${dh}), Chakra ${p.chakra}/${p.maxChakra} (${dc >= 0 ? '+' : ''}${dc}).`);
  }
  if (g.over) g.events.push(g.winner === -1 ? 'Hikiwake! It\'s a draw.' : `Shobu Ari! ${who(g, names, g.winner)} wins!`);
  r.reveal = { turn, kind: out.kind, winner: out.winner, acts: labels, before, events: g.events, announce: g.announce };
  r.log.push({ turn, lines: g.events });
  g.events = null; g.announce = null;
  r.pending = [null, null];
  push(r);
}

// Players are identified by a per-browser id (pid), so a reload or a sleeping phone drops you back into your game.
const GRACE_CPU = 30 * 60e3, GRACE_PVP = 5 * 60e3;
function roomOfPid(pid) { if (!pid) return null; for (const r of rooms.values()) if (r.seats.some(s => s && s.pid === pid)) return r; return null; }
function dropSeat(r, i) {
  const s = r.seats[i]; if (s && s.timer) clearTimeout(s.timer);
  r.seats[i] = null;
  if (r.seats.every(x => !x || x.cpu)) { r.seats.forEach(x => x && x.timer && clearTimeout(x.timer)); rooms.delete(r.code); }
  else { resetPicks(r); push(r); }
}

io.on('connection', sock => {
  const pid = String((sock.handshake.auth && sock.handshake.auth.pid) || '').slice(0, 64) || null;
  let room = roomOfPid(pid);
  if (room) { const s = room.seats.find(x => x && x.pid === pid); if (s.timer) { clearTimeout(s.timer); s.timer = null; } s.id = sock.id; s.away = false; push(room); }
  else sock.emit('noRoom');
  const leave = () => {
    if (!room) return;
    const r = room, i = seatOf(r, sock.id); room = null;
    if (i < 0) return;
    // tell a human opponent why they're back at shinobi select
    const other = r.seats[1 - i], os = other && !other.cpu && other.id && io.sockets.sockets.get(other.id);
    if (os) os.emit('notice', r.game && !r.game.over ? `${r.seats[i].name} left the match.` : `${r.seats[i].name} left the room.`);
    dropSeat(r, i);
  };
  const away = () => {
    if (!room) return;
    const r = room, i = seatOf(r, sock.id); if (i < 0) return;
    const s = r.seats[i]; s.away = true; s.id = null;
    s.timer = setTimeout(() => { if (r.seats[i] === s && s.away) dropSeat(r, i); }, r.cpu ? GRACE_CPU : GRACE_PVP);
    push(r);
  };
  const nm = (n, d) => String(n || '').trim().slice(0, 16) || d;
  sock.on('cpu', ({ name }) => { leave(); room = newRoom(true); room.seats = [{ id: sock.id, pid, name: nm(name, 'Player') }, { cpu: true, name: 'CPU' }]; sock.emit('lobby', lobby(room)); });
  sock.on('create', ({ name }) => { leave(); room = newRoom(false); room.seats[0] = { id: sock.id, pid, name: nm(name, 'Player 1') }; sock.emit('lobby', lobby(room)); });
  sock.on('join', ({ name, code: c }) => {
    const r = rooms.get(String(c || '').toUpperCase());
    if (!r || r.cpu) return sock.emit('err', 'Room not found.');
    if (r === room) return push(r);
    const free = r.seats.findIndex(s => !s);
    if (free < 0) return sock.emit('err', 'That room is full.');
    leave(); room = r;
    r.seats[free] = { id: sock.id, pid, name: nm(name, `Player ${free + 1}`) };
    push(r);
  });
  // star-tier restrictions: set by the room host (or by you in a CPU game) before the battle
  sock.on('tiers', t => {
    if (!room || room.game || seatOf(room, sock.id) !== 0) return;
    room.tiers = clampTiers(t || {});
    room.picks = room.picks.map((p, i) => p && !room.random[i] && !allowed(room, p) ? null : p);
    push(room);
  });
  sock.on('pick', ({ id, random }) => {
    if (!room || room.game) return;
    const i = seatOf(room, sock.id); if (i < 0) return;
    if (!random && !allowed(room, id)) return sock.emit('err', `That shinobi is outside this room's star range (${room.tiers.min}★–${room.tiers.max}★).`);
    if (random) id = randomPick(room);
    room.picks[i] = id; room.random[i] = !!random;
    if (room.cpu) room.picks[1] = randomPick(room);
    if (room.picks.every(Boolean) && room.seats.every(Boolean)) start(room); else push(room);
  });
  sock.on('act', a => {
    if (!room || !room.game || room.game.over || !a) return;
    const i = seatOf(room, sock.id); if (i < 0 || room.pending[i]) return;
    if (a.turn !== room.game.T) return;
    const want = { kind: a.kind, type: a.type, tf: !!a.tf, slot: +a.slot || 0 };
    const legal = E.legalActions(room.game, i).find(l => E.sameAct(l, want));
    if (!legal) return sock.emit('err', 'You can’t do that this turn.');
    room.pending[i] = legal;
    tryResolve(room);
  });
  sock.on('rematch', () => {
    if (!room || !room.game || !room.game.over) return;
    const i = seatOf(room, sock.id); if (i < 0) return;
    room.rematch[i] = true; if (room.cpu) room.rematch[1] = true;
    if (room.rematch.every(Boolean)) start(room); else push(room);
  });
  sock.on('newShinobi', () => { if (!room) return; resetPicks(room); push(room); });
  sock.on('leave', leave);
  sock.on('disconnect', away);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Shinobi VS listening on ${PORT}`));
