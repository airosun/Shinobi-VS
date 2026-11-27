// Shinobi VS client
const PID = (() => { let v = null; try { v = localStorage.getItem('svs-pid'); } catch {}
  if (!v) { v = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)); try { localStorage.setItem('svs-pid', v); } catch {} }
  return v; })();
const socket = io({ auth: { pid: PID }, reconnectionDelayMax: 3000 });
const $ = s => document.querySelector(s);
const TYPE = { A: 'Attack', C: 'Counter', G: 'Grab', ST: 'Secret Technique', D: 'Substitute' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let KITS = [], BY = {}, ART = {}, PORT = {}, myPick = null, tiers = { min: 1, max: 5 }, isHost = true;
let shown = null, lastStats = null, animating = false, queued = null, lastAnimTurn = 0, logTurnsShown = 0, hajime = false;

const screens = ['home', 'select', 'battle'];
const show = id => { const was = $('#' + id).classList.contains('hidden'); screens.forEach(s => $('#' + s).classList.toggle('hidden', s !== id)); if (was) window.scrollTo(0, 0); };
const nameVal = () => $('#name').value.trim() || 'Shinobi';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const stars = n => `<span class="stars s${n}">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
const typeTag = t => `<span class="tag ${t}">${t}</span>`;
// a sprite with a fallback (a transformation whose art hasn't been added yet shows the base sprite)
// portrait framing from the Portrait Studio: zoom + focus per shinobi, per variant (base / tf), per place it's shown
const frame = (id, v, ctx) => ART[id] ? `style="${PF.style(PF.get(PORT[id], ART[id], v, ctx))}"` : '';
const spr = (src, fb, cls = '', st = '') => `<img class="${cls}" ${st} src="sprites/${src}" alt="" ${fb ? `onerror="this.onerror=null;this.src='sprites/${fb}'"` : 'onerror="this.style.visibility=\'hidden\'"'}>`;
const face = id => ART[id] ? `<div class="faceWrap">${spr(ART[id].front, null, 'pimg', frame(id, 'base', 'face'))}</div>` : '';

fetch('/api/kits').then(r => r.json()).then(d => {
  KITS = d.kits.slice(); BY = Object.fromEntries(KITS.map(k => [k.id, k])); ART = d.art; renderGrid();
});
fetch('/api/portraits').then(r => r.json()).then(p => { PORT = p || {}; renderGrid(); if (shown && !animating) drawSides(shown); }).catch(() => {});
$('#name').value = localStorage.getItem('svs-name') || '';
$('#name').addEventListener('change', () => localStorage.setItem('svs-name', $('#name').value));
$('#cpuBtn').onclick = () => socket.emit('cpu', { name: nameVal() });
$('#createBtn').onclick = () => socket.emit('create', { name: nameVal() });
$('#joinBtn').onclick = () => socket.emit('join', { name: nameVal(), code: $('#code').value });
$('#howBtn').onclick = () => $('#how').showModal();
$('#randomBtn').onclick = () => { myPick = 'random'; socket.emit('pick', { random: true }); renderGrid(); };
$('#search').oninput = renderGrid; $('#typeFilter').onchange = renderGrid; $('#starFilter').onchange = renderGrid;
$('#statsBtn').onclick = () => { if (lastStats) { renderStats(lastStats); $('#statsDlg').showModal(); } };
$('#rematchBtn').onclick = () => socket.emit('rematch');
$('#newBtn').onclick = () => { myPick = null; socket.emit('newShinobi'); };
const leaveMatch = () => { socket.emit('leave'); myPick = null; resetBattle(); show('home'); };
$('#homeBtn').onclick = leaveMatch;
$('#leaveBtn').onclick = () => {
  const live = shown && !shown.over;
  if (!live || confirm(shown.cpu ? 'Leave this battle? It will end and won\'t be saved.' : 'Leave this match? Your opponent will be sent back to shinobi select.')) leaveMatch();
};
$('#logToggle').onclick = () => { const c = $('#logBox').classList.toggle('collapsed'); $('#logToggle').textContent = c ? 'Show full log ▾' : 'Hide full log ▴'; };
let logWasCollapsed = true;
function setLogPopped(on) {
  const box = $('#logBox');
  if (on) { logWasCollapsed = box.classList.contains('collapsed'); box.classList.remove('collapsed'); } else box.classList.toggle('collapsed', logWasCollapsed);
  box.classList.toggle('popped', on); $('#logShade').classList.toggle('on', on);
  $('#logPop').textContent = on ? '⤡ Collapse' : '⤢ Pop out'; $('#logToggle').classList.toggle('hidden', on);
}
$('#logPop').onclick = () => setLogPopped(!$('#logBox').classList.contains('popped'));
$('#logShade').onclick = () => setLogPopped(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#logBox').classList.contains('popped')) setLogPopped(false); });
function resetBattle() { shown = null; queued = null; animating = false; lastAnimTurn = 0; logTurnsShown = 0; hajime = false; $('#log').innerHTML = ''; }

// ---------- shinobi select ----------
const inTier = k => k.stars >= tiers.min && k.stars <= tiers.max;
function kitBlock(k) {
  const fc = k.fullChakra;
  return `<div class="kit">
    <div><b>${esc(k.nature.name)}</b> <span class="kt">Nature</span> ${esc(k.nature.text)}</div>
    <div><b>${esc(k.specialJutsu.name)}</b> ${typeTag(k.specialJutsu.type)} <span class="kt">${k.specialJutsu.cost} Chakra</span> ${esc(k.specialJutsu.text)}</div>
    <div><b>${esc(k.secretTechnique.name)}</b> <span class="tag ST">Secret</span> ${esc(k.secretTechnique.text)}</div>
    <div class="fc"><b>${fc.kind === 'transformation' ? esc(fc.name) : 'Chakra Charge'}</b> <span class="kt">${fc.kind === 'transformation' ? `Transformation · ATK ${fc.atk} · ${fc.turns} turns` : 'Damage ×1.3 · 4 turns'}</span></div>
  </div>`;
}
function renderGrid() {
  $('#randomBtn').classList.toggle('picked', myPick === 'random');
  const q = $('#search').value.toLowerCase(), t = $('#typeFilter').value, s = +$('#starFilter').value;
  const list = KITS.filter(k => (!q || k.name.toLowerCase().includes(q) || k.nature.name.toLowerCase().includes(q)) && (!t || k.specialJutsu.type === t) && (!s || k.stars === s));
  $('#grid').innerHTML = list.map(k => `
    <div class="card scroll ${myPick === k.id ? 'picked' : ''} ${inTier(k) ? '' : 'out'}" data-id="${k.id}">
      <div class="cardTop"><div class="sprite">${ART[k.id] ? spr(ART[k.id].front, null, 'pimg', frame(k.id, 'base', 'card')) : ''}</div>
        <div class="cardHead"><h3>${esc(k.name)}</h3>${stars(k.stars)}
          <div class="statline"><span><b>${k.hp}</b> HP</span><span><b>${k.atk}</b> ATK</span><span><b>${k.maxChakra}</b> Chakra</span></div></div></div>
      ${kitBlock(k)}
    </div>`).join('') || '<div class="empty">No shinobi match.</div>';
  document.querySelectorAll('#grid .card').forEach(c => c.onclick = () => {
    if (c.classList.contains('out')) return alert(`Outside this room's star range (${tiers.min}★–${tiers.max}★).`);
    confirmPick(c.dataset.id);
  });
}
function confirmPick(id) {
  const k = BY[id], fc = k.fullChakra, a = ART[id];
  let m = $('#confirm'); if (!m) { m = document.createElement('div'); m.id = 'confirm'; document.body.appendChild(m); }
  m.innerHTML = `<div class="cpanel scroll">
    <div class="chead"><div><h2>${esc(k.name)}</h2>${stars(k.stars)}</div><button class="ghost" id="cClose">✕</button></div>
    <div class="cbody">
      <div class="cprev"><div class="cbig">${spr(a.front, null, 'pimg', frame(id, 'base', 'confirm'))}</div>${fc.kind === 'transformation' ? `<div class="cform"><div class="csmall">${spr(a.tf || a.front, a.front, 'pimg', frame(id, a.tf ? 'tf' : 'base', 'confirm'))}</div><small>${esc(fc.name)}</small></div>` : ''}</div>
      <div class="cside"><div class="statline big"><span><b>${k.hp}</b> HP</span><span><b>${k.atk}</b> ATK</span><span><b>${k.maxChakra}</b> Chakra</span></div>
        ${kitBlock(k)}
        ${fc.kind === 'transformation' ? `<div class="kit formKit"><div class="clabel">${esc(fc.name)} · ATK ${fc.atk} · ${fc.turns} turns</div>
          <div><b>${esc(fc.nature.name)}</b> <span class="kt">Nature</span> ${esc(fc.nature.text)}</div>
          <div><b>${esc(fc.specialJutsu.name)}</b> ${typeTag(fc.specialJutsu.type)} <span class="kt">${fc.specialJutsu.cost} Chakra</span> ${esc(fc.specialJutsu.text)}</div>
          <div><b>${esc(fc.secretTechnique.name)}</b> <span class="tag ST">Secret</span> ${esc(fc.secretTechnique.text)}</div></div>` : ''}
      </div></div>
    <div class="cfoot"><button class="ghost" id="cCancel">Cancel</button><button class="primary" id="cOk">Choose ${esc(k.name)}</button></div></div>`;
  const close = () => { m.classList.add('hidden'); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'Enter') $('#cOk').click(); };
  $('#cClose').onclick = $('#cCancel').onclick = close; m.onclick = e => { if (e.target === m) close(); };
  $('#cOk').onclick = () => { close(); myPick = id; socket.emit('pick', { id }); renderGrid(); };
  document.addEventListener('keydown', key); m.classList.remove('hidden'); $('#cOk').focus();
}
function drawTiers(l) {
  tiers = l.tiers; isHost = l.host;
  const opt = (v, sel) => [1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n === sel ? 'selected' : ''}>${n}★</option>`).join('');
  $('#tierBox').innerHTML = isHost
    ? `<span>Stars allowed</span><select id="tMin">${opt(1, tiers.min)}</select><span>to</span><select id="tMax">${opt(5, tiers.max)}</select>`
    : `<span>Stars allowed: <b>${tiers.min}★–${tiers.max}★</b></span>`;
  if (isHost) $('#tMin').onchange = $('#tMax').onchange = () => socket.emit('tiers', { min: +$('#tMin').value, max: +$('#tMax').value });
}

socket.on('err', m => alert(m));
// short message at the bottom of the screen (e.g. your opponent left)
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 4200); }
socket.on('notice', toast);
const conn = document.createElement('div'); conn.id = 'connBar'; conn.className = 'hidden'; document.body.appendChild(conn);
const setConn = txt => { conn.textContent = txt || ''; conn.classList.toggle('hidden', !txt); };
const inMatch = () => !$('#battle').classList.contains('hidden') || !$('#select').classList.contains('hidden');
socket.on('disconnect', () => { if (inMatch()) setConn('Connection lost — reconnecting…'); });
socket.on('connect', () => setConn(''));
const wake = () => { if (document.visibilityState === 'visible' && !socket.connected) { if (inMatch()) setConn('Reconnecting…'); socket.connect(); } };
document.addEventListener('visibilitychange', wake); window.addEventListener('focus', wake); window.addEventListener('online', wake);
socket.on('noRoom', () => { if (!inMatch()) return; setConn(''); myPick = null; resetBattle(); show('home'); alert('That battle is no longer available (the server may have restarted). Start a new one from here.'); });
socket.on('lobby', l => {
  resetBattle(); show('select'); drawTiers(l);
  if (l.myPick !== myPick) myPick = l.myPick || null;
  renderGrid();
  const others = l.players.map(p => p ? `${esc(p.name)}${p.picked ? ' ✓' : ''}` : '<i>waiting…</i>').join(' vs ');
  $('#lobbyInfo').innerHTML = l.cpu ? 'Choose your shinobi. The CPU picks at random within the star range.' : `Room <b>${l.code}</b> · ${others} · share the code with a friend`;
});

// ---------- side panels ----------
const kitOpen = { me: null, opp: null };
const wide = () => window.matchMedia('(min-width: 701px) and (min-height: 601px)').matches;
function kitToggle(el) { kitOpen[el.dataset.side] = el.open; }
function kitHTML(s, key) {
  const k = BY[s.id]; if (!k) return '';
  const fk = s.form && !s.form.charge ? k.fullChakra : null;
  const nat = fk ? fk.nature : k.nature;
  const sjs = [s.sj, s.sj2].filter(Boolean);
  const open = kitOpen[key] ?? wide();
  return `<details class="kitBox" data-side="${key}" ${open ? 'open' : ''} ontoggle="kitToggle(this)"><summary>Kit · ${esc(nat.name)} · ${esc(s.sj.name)}</summary>
    <div class="${s.nature.off ? 'off' : ''}"><b>${esc(nat.name)}</b> <span class="kt">Nature${s.nature.off ? ' · OFF (Genjutsu)' : ''}</span><div>${esc(nat.text)}</div></div>
    ${sjs.map(j => `<div class="${j.copied ? 'copiedKit' : ''}"><b>${j.copied ? 'Copied: ' : ''}${esc(j.name)}</b> ${typeTag(TYPE[j.type])} <span class="kt">${j.cost} Chakra</span><div>${esc(j.text)}</div></div>`).join('')}
    <div><b>${esc(s.st.name)}</b> <span class="tag ST">Secret</span> <span class="kt">8 Chakra</span><div>${esc(s.st.text)}</div></div>
  </details>`;
}
const EFX = { burn: '🔥', poison: '☠', freeze: '❄', weaken: '↓', genjutsu: '🌀', stagger: '💫', paralyze: '⚡', lock: '🔒', charge: '↑', armor: '🛡', mirror: '❖', mark: '🐾' };
function sideHTML(s, player, mine) {
  const pct = 100 * s.hp / s.maxHp;
  const ch = s.chakra === null ? `<div class="hiddenMeter">Chakra hidden (${esc(s.hiddenBy)})</div>`
    : `<div class="chakra ${s.chakra >= s.maxChakra ? 'full' : ''} ${s.tfReady ? 'ready' : ''}"><div class="cfill" style="width:${100 * s.chakra / s.maxChakra}%"></div>${
        Array.from({ length: s.maxChakra }, (_, i) => { const n = i + 1, last = n === s.maxChakra;
          return `<i class="dot ${last ? 'max' : ''} ${n === 8 && !last ? 'st' : ''} ${n <= s.chakra ? 'on' : ''}" style="left:${100 * n / s.maxChakra}%" ${last ? 'title="Full Chakra: transform / Chakra Charge"' : n === 8 ? 'title="8 Chakra: Secret Technique"' : ''}></i>`; }).join('')}</div>`;
  const fx = s.effects.map(e => `<span class="fx ${e.debuff ? 'bad' : 'good'} fx-${e.id}" title="${esc(e.tip)}">${EFX[e.id] || '•'}${e.n !== undefined ? `<b>${e.id === 'lock' ? e.n : e.n}</b>` : ''}</span>`).join('');
  const form = s.form ? `<div class="formBar ${s.form.charge ? 'charge' : ''}"><b>${esc(s.form.name)}</b><span>${s.form.left} turn${s.form.left > 1 ? 's' : ''} left</span><div class="pips">${Array.from({ length: s.form.total }, (_, i) => `<i class="${i < s.form.left ? 'on' : ''}"></i>`).join('')}</div></div>`
    : `<div class="formBar idle ${s.formUsed ? 'used' : ''}"><b>${esc(s.fullName)}</b><span>${s.formUsed ? 'used' : s.chakra !== null && s.chakra >= s.maxChakra ? 'READY' : 'at full Chakra'}</span></div>`;
  const tr = s.trackers.map(t => `<span class="trk ${t.used >= t.max ? 'used' : ''}" title="${esc(t.what)}">${esc(t.label)} ${t.max > 1 ? `${t.max - t.used}/${t.max}` : t.used ? '✗' : '✓'}</span>`).join('');
  return `
    <div class="pname">${esc(player)}${mine ? ' (you)' : ''}</div>
    <div class="cname">${esc(s.name)} ${stars(s.stars)}</div>
    <div class="who"><div class="pwrap ${s.form ? (s.form.charge ? 'charged' : 'formed') : ''} ${s.aura ? 'aura-' + s.aura : ''} ${s.effects.map(e => 'has-' + e.id).join(' ')}">${spr(s.art.img, s.art.fallback, 'portrait pimg', frame(s.id, s.art.v, 'battle'))}<div class="fxs">${fx}</div></div></div>
    <div class="atkTag">ATK <b>${s.atk}</b>${s.form && s.form.charge ? ' ×1.3' : ''}</div>
    ${kitHTML(s, mine ? 'me' : 'opp')}
    <div class="lbl"><span>HP</span><span class="hpnum">${s.hp} / ${s.maxHp}</span></div>
    <div class="hp"><div class="ghost" style="width:${pct}%"></div><div class="fill ${pct <= 30 ? 'low' : pct <= 60 ? 'mid' : ''}" style="width:${pct}%"></div></div>
    <div class="lbl"><span>Chakra</span><span class="mnum">${s.chakra === null ? '?' : `${s.chakra} / ${s.maxChakra}`}</span></div>
    ${ch}
    ${form}
    ${tr ? `<div class="trks">${tr}</div>` : ''}`;
}
function drawSides(st) { $('#meSide').innerHTML = sideHTML(st.me, st.names[st.seat], true); $('#oppSide').innerHTML = sideHTML(st.opp, st.names[1 - st.seat], false); }
function floatNum(el, diff) {
  if (!diff) return; const hp = el.querySelector('.hp'); if (!hp) return;
  const f = document.createElement('div'); f.className = 'floatNum ' + (diff < 0 ? 'loss' : 'gain'); f.textContent = (diff > 0 ? '+' : '−') + Math.abs(diff);
  hp.parentNode.insertBefore(f, hp); setTimeout(() => f.remove(), 1900);
}
function animateBars(el, from, to) {
  floatNum(el, to.hp - from.hp);
  const pct = 100 * to.hp / to.maxHp, fill = el.querySelector('.hp .fill'), ghost = el.querySelector('.hp .ghost');
  fill.className = `fill ${pct <= 30 ? 'low' : pct <= 60 ? 'mid' : ''}`;
  fill.style.width = pct + '%'; ghost.style.width = pct + '%';
  if (to.hp > from.hp) el.querySelector('.hp').classList.add('heal');
  el.querySelector('.hpnum').textContent = `${to.hp} / ${to.maxHp}`;
  const bar = el.querySelector('.chakra');
  if (bar && to.chakra !== null && from.chakra !== null) {
    const fill = bar.querySelector('.cfill'); fill.style.width = (100 * to.chakra / to.maxChakra) + '%';
    bar.classList.remove('gain', 'spent'); void bar.offsetWidth;
    if (to.chakra > from.chakra) bar.classList.add('gain'); else if (to.chakra < from.chakra) bar.classList.add('spent');
    bar.querySelectorAll('.dot').forEach((d, i) => { const on = i + 1 <= to.chakra, was = d.classList.contains('on'); d.classList.toggle('on', on); if (on && !was) { d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); } });
    bar.classList.toggle('full', to.chakra >= to.maxChakra); bar.classList.toggle('ready', !!to.tfReady);
    el.querySelector('.mnum').textContent = `${to.chakra} / ${to.maxChakra}`;
  }
}

// ---------- center stage ----------
function cardBack(el, locked) { const b = el.querySelector('.back'); b.innerHTML = `<img class="leafImg" src="img/konoha-orange.png" alt="">${locked ? '<span class="lk">LOCKED IN</span>' : ''}`; b.classList.toggle('locked', locked); }
function cardFront(el, act, art, id) {
  const f = el.querySelector('.front');
  f.className = `face front ${act.type} ${act.tf ? 'tf' : ''}`;
  f.innerHTML = `${act.type === 'D' ? '<div class="log">🪵</div>' : `<div class="faceWrap">${spr(art.img, art.fallback, 'pimg', frame(id, art.v || 'base', 'face'))}</div>`}<div class="t">${esc(act.title)}</div><div class="s">${esc(act.sub)}</div>`;
}
function resetStage(st) {
  $('#resultBanner').classList.add('hidden'); document.querySelector('.cards').classList.remove('ended');
  for (const k of ['me', 'opp']) { $(`#${k}Slot`).className = 'slot'; $(`#${k}Card`).classList.remove('flipped'); }
  cardBack($('#meCard'), !!st.waiting); cardBack($('#oppCard'), !!st.oppReady);
  $('#burst').className = ''; $('#burst').textContent = '';
}
function callout(a) {
  const c = document.createElement('div'); c.className = 'callout ' + a.side; c.textContent = a.text;
  $(a.side === 'me' ? '#meSide' : '#oppSide').appendChild(c); setTimeout(() => c.remove(), 2600);
}
function burst(txt, cls = '') { const b = $('#burst'); b.textContent = txt; b.className = ''; void b.offsetWidth; b.className = 'go ' + cls; }

// ---------- controls & log ----------
function drawControls(st) {
  $('#turn').textContent = st.over ? 'SHOBU ARI' : `TURN ${st.turn}`;
  const tf = st.canTransform && !st.waiting;
  $('#tfPick').classList.toggle('hidden', !tf);
  if (tf) { $('#tfName').textContent = st.transformName === 'Chakra Charge' ? 'Chakra Charge' : `Transform: ${st.transformName}`;
    $('#tfSub').textContent = st.transformName === 'Chakra Charge' ? 'spend all your Chakra with a basic action: ×1.3 damage for 4 turns (once per battle)' : 'spend all your Chakra with a basic action: new kit for 4 turns (once per battle)'; }
  else $('#tfBox').checked = false;
  const acts = st.over ? [] : st.actions;
  $('#actions').innerHTML = acts.map((a, i) => `<button class="${a.type} ${a.kind} ${a.blocked ? 'blocked' : ''}" data-i="${i}" ${st.waiting || a.blocked ? 'disabled' : ''}>
      ${esc(a.title)}<small>${a.blocked ? '🔒 ' + esc(a.blocked) : esc(a.sub)}</small></button>`).join('');
  document.querySelectorAll('#actions button').forEach(b => b.onclick = () => {
    const a = acts[+b.dataset.i]; if (a.blocked) return;
    const useTf = a.kind === 'basic' && tf && $('#tfBox').checked;
    socket.emit('act', { kind: a.kind, type: a.type, slot: a.slot || 0, tf: useTf, turn: st.turn });
    $('#tfBox').checked = false;
    document.querySelectorAll('#actions button').forEach(x => (x.disabled = true));
    cardBack($('#meCard'), true);
  });
  $('#actions').classList.toggle('tfOn', tf && $('#tfBox').checked);
  $('#tfBox').onchange = () => $('#actions').classList.toggle('tfOn', $('#tfBox').checked);
  $('#status').textContent = st.over ? (st.winner === -1 ? 'Hikiwake: a draw.' : st.winner === st.seat ? 'Victory!' : 'Defeat.')
    : st.away && st.away[1 - st.seat] ? `${st.names[1 - st.seat]} disconnected — holding their spot for a few minutes…`
    : st.waiting ? 'Locked in — waiting for your opponent…' : st.oppReady ? 'Your opponent has locked in.' : 'Choose your action.';
  $('#after').classList.toggle('hidden', !st.over);
  $('#leaveBtn').classList.toggle('hidden', !!st.over);
  const rb = $('#resultBanner'); rb.classList.toggle('hidden', !st.over);
  document.querySelector('.cards').classList.toggle('ended', !!st.over);
  if (st.over) {
    const n = i => { const f = i === st.seat ? st.me : st.opp; return st.me.name === st.opp.name ? `${st.names[i]}'s ${f.name}` : f.name; };
    rb.className = st.winner === -1 ? 'draw' : st.winner === st.seat ? 'mine' : 'theirs';
    rb.querySelector('.rbJp').textContent = st.winner === -1 ? '引き分け' : '勝負あり';
    rb.querySelector('.rbTop').textContent = st.winner === -1 ? 'Hikiwake!' : 'Shobu Ari!';
    rb.querySelector('.rbWho').textContent = st.winner === -1 ? 'Draw' : `${n(st.winner)} wins!`;
  }
  $('#rematchBtn').textContent = st.rematch && st.rematch[st.seat] ? 'Waiting for rematch…' : 'Rematch';
}
const SKILL_LINE = /spends \d+ Chakra on |SECRET TECHNIQUE|transforms|Chakra Charge/;
const HL = /wins the exchange|CLASH|Shobu Ari|Hikiwake|Priority|was read|before the Substitution|Substitution!/;
function drawLog(st, upTo) {
  const entries = st.log.filter(e => e.turn <= upTo);
  if (entries.length === logTurnsShown) return;
  const fresh = entries.length > logTurnsShown;
  $('#log').innerHTML = entries.slice().reverse().map((e, idx) => `<div class="lturn ${idx === 0 && fresh ? 'new' : ''}"><h4>${e.turn ? `TURN ${e.turn}` : 'HAJIME'}</h4>
    ${e.lines.map(l => `<div class="${l.startsWith('★ ') ? 'ann' : SKILL_LINE.test(l) ? 'skl-line' : HL.test(l) ? 'hl' : ''}">${esc(l)}</div>`).join('')}</div>`).join('');
  logTurnsShown = entries.length;
}

// ---------- turn reveal ----------
async function playReveal(st) {
  animating = true;
  const rv = st.reveal, prev = shown || st;
  const meB = { ...prev.me, hp: rv.before.hp[0], chakra: rv.before.chakra[0], art: rv.before.art[0] };
  const oppB = { ...prev.opp, hp: rv.before.hp[1], chakra: rv.before.chakra[1], art: rv.before.art[1] };
  drawSides({ ...st, me: meB, opp: oppB });
  $('#turn').textContent = `TURN ${rv.turn}`;
  $('#actions').innerHTML = ''; $('#tfPick').classList.add('hidden'); $('#after').classList.add('hidden');
  $('#status').textContent = 'Reveal!';
  resetStage({ waiting: true, oppReady: true });
  cardFront($('#meCard'), rv.acts[0], rv.before.art[0], prev.me.id); cardFront($('#oppCard'), rv.acts[1], rv.before.art[1], prev.opp.id);
  await wait(350);
  $('#meCard').classList.add('flipped'); $('#oppCard').classList.add('flipped');
  await wait(750);
  if (rv.acts.some(a => a.tf)) {                                   // transformations happen before the exchange
    for (const [k, a] of [['me', rv.acts[0]], ['opp', rv.acts[1]]]) if (a.tf) $(`#${k}Side .pwrap`).classList.add('transforming');
    burst(rv.acts.find(a => a.tf).sub.toUpperCase() + '!', 'tf'); await wait(1100);
    drawSides({ ...st, me: { ...st.me, hp: meB.hp, chakra: meB.chakra }, opp: { ...st.opp, hp: oppB.hp, chakra: oppB.chakra } });
  }
  if (rv.kind === 'win') {
    const w = rv.winner === 'me' ? '#meSlot' : '#oppSlot', l = rv.winner === 'me' ? '#oppSlot' : '#meSlot';
    $(w).classList.add('win'); $(l).classList.add('lose'); burst(rv.winner === 'me' ? 'READ!' : 'READ!');
  } else if (rv.kind === 'clash') { $('#meSlot').classList.add('clash'); $('#oppSlot').classList.add('clash'); burst('CLASH!'); }
  else if (rv.kind === 'whiff') burst('WHIFF');
  else if (rv.kind === 'st') burst(rv.acts.some(a => a.type === 'D') ? 'SUBSTITUTION!' : rv.acts.find(a => a.type === 'ST').title.toUpperCase() + '!', 'st');
  await wait(1100);
  for (const a of rv.announce || []) { if (/transforms|Chakra Charge:/.test(a.text)) continue; callout(a); await wait(1300); }
  animateBars($('#meSide'), meB, st.me); animateBars($('#oppSide'), oppB, st.opp);
  await wait(1400);
  drawLog(st, rv.turn); await wait(300);
  shown = st; animating = false;
  const next = queued; queued = null;
  if (next && next !== st) render(next); else settle(st);
}
function settle(st) {
  lastStats = st.over && st.stats ? st : null;
  $('#statsBtn').classList.toggle('hidden', !lastStats);
  drawSides(st);
  if (!st.over) resetStage(st);
  drawControls(st);
  drawLog(st, Infinity);
}
function render(st) {
  show('battle');
  if (animating) { queued = st; return; }
  if (!shown && !lastAnimTurn && st.reveal) lastAnimTurn = st.reveal.turn;
  if (st.reveal && st.reveal.turn > lastAnimTurn) { lastAnimTurn = st.reveal.turn; playReveal(st); return; }
  shown = st; settle(st);
  if (!hajime && st.turn === 1 && !st.reveal) { hajime = true; burst('HAJIME!', 'st'); }
}
socket.on('state', st => { if (!st.reveal && lastAnimTurn) resetBattle(); render(st); });

// ---------- battle report ----------
function renderStats(st) {
  const S = st.stats, me = st.seat, op = 1 - me, P = S.players, sides = [st.me, st.opp], idx = [me, op], names = [st.names[me], st.names[op]];
  const pct = (a, b) => (b ? Math.round(100 * a / b) : 0) + '%';
  const exch = p => p.wins + p.losses + p.clashes + p.whiffs;
  const rows = [
    ['Hit damage dealt', p => p.dealt], ['Damage taken', p => p.hitTaken + p.otherTaken, null, true], ['HP healed', p => p.healed],
    ['Biggest hit', p => p.biggest, p => p.biggest ? `${p.biggestWith}, turn ${p.biggestTurn}` : ''],
    ['Exchanges won', p => p.wins, p => `${pct(p.wins, exch(p))} of turns`], ['Longest win streak', p => p.bestStreak],
    ['Special Jutsu', p => p.skillUses, p => p.skillUses ? `${p.skillWins} landed (${pct(p.skillWins, p.skillUses)})` : ''],
    ['Secret Techniques', p => p.stUses, p => p.stDamage ? `${p.stDamage} damage` : ''],
    ['Chakra gained', p => p.chakraGained], ['Chakra spent', p => p.chakraSpent],
  ];
  const statRows = rows.map(([label, f, sub, lowGood]) => {
    const a = f(P[me]), b = f(P[op]), m = Math.max(a, b, 1);
    const leads = (v, o) => lowGood ? v < o : v >= o && v > 0;
    const cell = (v, p, side) => `<div class="sv ${side}"><div class="sbar ${leads(v, side === 'l' ? b : a) ? 'lead' : ''}" style="width:${100 * v / m}%"></div><b>${v}</b>${sub && sub(p) ? `<small>${esc(sub(p))}</small>` : ''}</div>`;
    return `<div class="srow">${cell(a, P[me], 'l')}<div class="slabel">${label}</div>${cell(b, P[op], 'r')}</div>`;
  }).join('');
  const mix = p => { const t = p.acts.A + p.acts.C + p.acts.G + p.skillUses + p.stUses || 1;
    const seg = (n, c, l) => n ? `<div class="mseg ${c}" style="flex:${n}" title="${l}: ${n}">${Math.round(100 * n / t) >= 12 ? l[0] : ''}</div>` : '';
    return `<div class="mix">${seg(p.acts.A, 'A', 'Attack')}${seg(p.acts.C, 'C', 'Counter')}${seg(p.acts.G, 'G', 'Grab')}${seg(p.skillUses, 'SK', 'Jutsu')}${seg(p.stUses, 'ST', 'Secret')}</div>
      <div class="mixLegend">A ${p.acts.A} · C ${p.acts.C} · G ${p.acts.G} · Jutsu ${p.skillUses} · Secret ${p.stUses}${p.transformedOn ? ` · full Chakra on turn ${p.transformedOn}` : ''}</div>`; };
  const T = S.timeline, W = 640, H = 200, pad = 30, maxHp = Math.max(sides[0].maxHp, sides[1].maxHp);
  const x = i => pad + (W - pad - 10) * i / Math.max(1, T.length - 1), y = v => 10 + (H - 40) * (1 - v / maxHp);
  const line = (k, cls) => `<polyline class="${cls}" points="${T.map((t, i) => `${x(i)},${y(t.hp[k])}`).join(' ')}"/>`;
  const grid = [0, .25, .5, .75, 1].map(f => Math.round(f * maxHp)).map(v => `<line x1="${pad}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="2" y="${y(v) + 4}" class="gt">${v}</text>`).join('');
  const ticks = T.filter((_, i) => i % Math.ceil(T.length / 10) === 0).map(t => `<text x="${x(t.turn)}" y="${H - 8}" class="gt" text-anchor="middle">${t.turn}</text>`).join('');
  const mech = (p, s, n) => { const u = Object.entries(p.unique || {}).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
    return `<div class="mech"><div class="mechHead">${face(s.id)}<div><div class="pname">${esc(n)}</div><b>${esc(s.name)}</b></div></div>${u.length ? u.map(([k, v]) => `<div class="mrow"><span>${esc(k)}</span><b>${v}</b></div>`).join('') : '<div class="small">No special mechanics came into play.</div>'}</div>`; };
  $('#statsBody').innerHTML = `
    <div class="shead ${st.winner === me ? 'win' : st.winner === -1 ? '' : 'lose'}"><h2>${st.winner === -1 ? 'Hikiwake' : st.winner === me ? 'Victory!' : 'Defeat'}</h2><span>${S.turns} turns</span></div>
    <div class="sfighters">${[0, 1].map(i => `<div class="sf ${i ? 'r' : ''} ${st.winner === idx[i] ? 'won' : ''}">${face(sides[i].id)}<div><div class="pname">${esc(names[i])}</div><b>${esc(sides[i].name)}</b><div class="small">${sides[i].hp} / ${sides[i].maxHp} HP left</div></div></div>`).join('<div class="svs">VS</div>')}</div>
    <div class="stable">${statRows}</div>
    <h3 class="sh">HP over time</h3>
    <svg class="hpchart" viewBox="0 0 ${W} ${H}">${grid}${ticks}${line(me, 'l1')}${line(op, 'l2')}</svg>
    <div class="legend"><span class="k1"></span>${esc(names[0])} (${esc(sides[0].name)}) <span class="k2"></span>${esc(names[1])} (${esc(sides[1].name)})</div>
    <h3 class="sh">Shinobi mechanics</h3><div class="mechs">${[0, 1].map(i => mech(P[idx[i]], sides[i], names[i])).join('')}</div>
    <h3 class="sh">Action mix</h3><div class="mixes"><div><div class="small">${esc(names[0])}</div>${mix(P[me])}</div><div><div class="small">${esc(names[1])}</div>${mix(P[op])}</div></div>`;
}
