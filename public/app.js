// Shinobi VS client
const PID = (() => { let v = null; try { v = localStorage.getItem('svs-pid'); } catch {}
  if (!v) { v = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)); try { localStorage.setItem('svs-pid', v); } catch {} }
  return v; })();
const socket = io({ auth: { pid: PID }, reconnectionDelayMax: 3000 });
const $ = s => document.querySelector(s);
const TYPE = { S: 'Strike', T: 'Ninja Tool', U: 'Substitute', ST: 'Secret Technique' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let KITS = [], BY = {}, ART = {}, PORT = {}, myPick = null;
let shown = null, lastStats = null, animating = false, queued = null, lastAnimTurn = 0, logTurnsShown = 0, hajime = false;

const screens = ['home', 'room', 'select', 'battle'];
const show = id => { const was = $('#' + id).classList.contains('hidden'); screens.forEach(s => $('#' + s).classList.toggle('hidden', s !== id)); if (was) window.scrollTo(0, 0); };
const nameVal = () => $('#name').value.trim() || 'Shinobi';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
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
$('#search').oninput = renderGrid; $('#typeFilter').onchange = renderGrid;
$('#statsBtn').onclick = () => { if (lastStats) { renderStats(lastStats); $('#statsDlg').showModal(); } };
$('#rematchBtn').onclick = () => socket.emit('rematch');
$('#newBtn').onclick = () => { myPick = null; socket.emit('newShinobi'); };
const leaveMatch = () => { socket.emit('leave'); myPick = null; resetBattle(); show('home'); };
$('#homeBtn').onclick = leaveMatch;
$('#lobbyBtn').onclick = () => socket.emit('toLobby');
$('#roomLeave').onclick = $('#selLeave').onclick = leaveMatch;
$('#beginBtn').onclick = () => socket.emit('begin');
$('#copyCode').onclick = () => { const c = $('#roomCode').textContent; (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(() => toast('Room code copied.'), () => toast('Room code: ' + c)); };
$('#leaveBtn').onclick = () => {
  const live = shown && !shown.over && !shown.spectating;
  if (!live || confirm(shown.cpu ? 'Leave this battle? It will end and won\'t be saved.' : 'Leave this match? Everyone goes back to the lobby.')) leaveMatch();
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
function kitBlock(k) {
  const sg = k.signature, r = k.resource;
  return `<div class="kit">
    <div><b>${esc(r.name)}</b> <span class="kt">Resource · max ${r.max}</span> ${esc(r.text)}</div>
    <div><b>${esc(sg.name)}</b> ${typeTag(sg.type)} <span class="kt">${sg.spendAll ? `all ${esc(r.name)}` : `${sg.cost} ${esc(r.name)}`}</span> ${esc(sg.text)}</div>
    <div><b>${esc(k.passive.name)}</b> <span class="kt">Passive · ${esc(k.passive.boosts)}</span> ${esc(k.passive.text)}</div>
    <div><b>${esc(k.secretTechnique.name)}</b> <span class="tag ST">Secret</span> <span class="kt">${k.maxChakra} Chakra</span> ${esc(k.secretTechnique.text)}</div>
    <div class="fc"><span class="kt">Ninja Tool:</span> ${esc(k.moves.T)} · <span class="kt">Substitute:</span> ${esc(k.moves.U)}</div>
  </div>`;
}
// Versions of the same shinobi (e.g. the three Obitos) share one card; the version is picked on the confirm screen.
function groups() {
  const out = [], seen = {};
  for (const k of KITS) {
    if (!seen[k.group]) { seen[k.group] = { key: k.group, forms: [] }; out.push(seen[k.group]); }
    seen[k.group].forms.push(k);
  }
  for (const g of out) g.main = g.forms.find(f => f.groupDefault) || g.forms[0];
  return out;
}
const kitMatches = (k, q, t) => (!q || [k.name, k.passive.name, k.signature.name, k.resource.name, k.secretTechnique.name].some(x => x.toLowerCase().includes(q))) && (!t || k.signature.type === t);
function renderGrid() {
  $('#randomBtn').classList.toggle('picked', myPick === 'random');
  const q = $('#search').value.toLowerCase(), t = $('#typeFilter').value;
  const list = groups().filter(g => g.forms.some(k => kitMatches(k, q, t)));
  $('#grid').innerHTML = list.map(g => {
    const picked = g.forms.find(f => f.id === myPick), show = picked || g.main, n = g.forms.length;
    return `<div class="card scroll pickCard ${picked ? 'picked' : ''}" data-group="${esc(g.key)}">
      <div class="sprite">${ART[show.id] ? spr(ART[show.id].front, null, 'pimg', frame(show.id, 'base', 'card')) : ''}</div>
      ${n > 1 ? `<span class="formCount" title="${n} versions">${n}</span>` : ''}
      <span class="rosterNo">#${String(show.no).padStart(3, '0')}</span>
      <h3>${esc(show.name)}</h3>
    </div>`;
  }).join('') || '<div class="empty">No shinobi match.</div>';
  document.querySelectorAll('#grid .card').forEach(c => c.onclick = () => {
    const g = groups().find(x => x.key === c.dataset.group);
    const cur = g.forms.find(f => f.id === myPick);
    // open on the version that matches the search/filter, else the one already picked, else the default
    const match = g.forms.filter(k => kitMatches(k, q, t));
    confirmPick((cur || (match.includes(g.main) ? g.main : match[0]) || g.main).id, g);
  });
}
function confirmPick(id, g) {
  g = g || groups().find(x => x.forms.some(f => f.id === id));
  const k = BY[id], a = ART[id];
  let m = $('#confirm'); if (!m) { m = document.createElement('div'); m.id = 'confirm'; document.body.appendChild(m); }
  const picker = g && g.forms.length > 1 ? `<label class="formPick"><span>Version</span><select id="cForm">${
    g.forms.map(f => `<option value="${esc(f.id)}" ${f.id === id ? 'selected' : ''}>#${String(f.no).padStart(3, '0')} · ${esc(f.form || f.name)}</option>`).join('')}</select></label>` : '';
  m.innerHTML = `<div class="cpanel scroll">
    <div class="chead"><div><span class="rosterNo inline">#${String(k.no).padStart(3, '0')}</span><h2>${esc(k.name)}</h2></div><button class="ghost" id="cClose">✕</button></div>
    ${picker}
    <div class="cbody">
      <div class="cprev"><div class="cbig">${a ? spr(a.front, null, 'pimg', frame(id, 'base', 'confirm')) : ''}</div></div>
      <div class="cside"><div class="statline big"><span><b>${k.hp}</b> HP</span><span><b>${k.atk}</b> ATK</span><span><b>${k.maxChakra}</b> Chakra</span></div>
        ${kitBlock(k)}
      </div></div>
    <div class="cfoot"><button class="ghost" id="cCancel">Back</button><button class="primary" id="cOk">Choose ${esc(k.name)}</button></div></div>`;
  const close = () => { m.classList.add('hidden'); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.target.tagName !== 'SELECT') $('#cOk').click(); };
  $('#cClose').onclick = $('#cCancel').onclick = close; m.onclick = e => { if (e.target === m) close(); };
  $('#cOk').onclick = () => { close(); myPick = id; socket.emit('pick', { id }); renderGrid(); };
  if ($('#cForm')) $('#cForm').onchange = e => { document.removeEventListener('keydown', key); confirmPick(e.target.value, g); };
  document.addEventListener('keydown', key); m.classList.remove('hidden'); ($('#cForm') || $('#cOk')).focus();
}
socket.on('err', m => alert(m));
// short message at the bottom of the screen (e.g. your opponent left)
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 4200); }
socket.on('notice', toast);
const conn = document.createElement('div'); conn.id = 'connBar'; conn.className = 'hidden'; document.body.appendChild(conn);
const setConn = txt => { conn.textContent = txt || ''; conn.classList.toggle('hidden', !txt); };
const inMatch = () => ['battle', 'select', 'room'].some(id => !$('#' + id).classList.contains('hidden'));
socket.on('disconnect', () => { if (inMatch()) setConn('Connection lost — reconnecting…'); });
socket.on('connect', () => setConn(''));
const wake = () => { if (document.visibilityState === 'visible' && !socket.connected) { if (inMatch()) setConn('Reconnecting…'); socket.connect(); } };
document.addEventListener('visibilitychange', wake); window.addEventListener('focus', wake); window.addEventListener('online', wake);
socket.on('noRoom', () => { if (!inMatch()) return; setConn(''); myPick = null; resetBattle(); show('home'); alert('That battle is no longer available (the server may have restarted). Start a new one from here.'); });
socket.on('lobby', l => {
  resetBattle(); show('select');
  if (l.myPick !== myPick) myPick = l.myPick || null;
  renderGrid();
  const others = l.players.map(p => p ? `${esc(p.name)}${p.picked ? ' ✓' : ''}` : '<i>waiting…</i>').join(' vs ');
  $('#lobbyInfo').innerHTML = l.cpu ? 'Choose your shinobi. The CPU picks at random.' : `Room <b>${l.code}</b> · ${others}${l.watching ? ` · ${l.watching} watching` : ''}`;
});
// the room lobby: who's in line, and (for spectators) the players choosing shinobi
socket.on('room', r => {
  resetBattle(); myPick = null; show('room');
  $('#roomCode').textContent = r.code;
  const playing = r.phase === 'select';
  $('#roomStatus').innerHTML = playing
    ? `${r.players.map(p => `<b>${esc(p.name)}</b>${p.picked ? ' ✓' : ''}`).join(' and ')} are choosing shinobi. You'll spectate the battle.`
    : r.members.length < 2 ? 'Share the code. The match can start once someone joins.'
    : r.host ? 'The first two in line play. Everyone else spectates and waits their turn.' : 'Waiting for the host to begin. The first two in line play.';
  $('#roomList').innerHTML = r.members.map((m, k) => {
    const badge = playing ? (m.seat >= 0 ? '<span class="badge play">Playing</span>' : '<span class="badge">Watching</span>')
      : k < 2 ? '<span class="badge play">Next match</span>' : '<span class="badge">In line</span>';
    return `<li class="${!playing && k < 2 ? 'next' : ''}"><span class="nm">${esc(m.name)}${m.me ? ' (you)' : ''}${m.host ? ' ★' : ''}</span>${m.away ? '<span class="away">away</span>' : ''}${badge}</li>`;
  }).join('');
  const b = $('#beginBtn'); b.classList.toggle('hidden', !r.host || playing); b.disabled = r.members.length < 2;
});

// ---------- side panels ----------
const kitOpen = { me: null, opp: null };
const wide = () => window.matchMedia('(min-width: 701px) and (min-height: 601px)').matches;
function kitToggle(el) { kitOpen[el.dataset.side] = el.open; }
function kitHTML(s, key) {
  const k = BY[s.id]; if (!k) return '';
  const sg = k.signature, r = k.resource;
  const open = kitOpen[key] ?? (wide() && !matchMedia('(min-width: 1000px) and (min-height: 560px)').matches);
  return `<details class="kitBox" data-side="${key}" ${open ? 'open' : ''} ontoggle="kitToggle(this)"><summary>Kit · ${esc(k.passive.name)} · ${esc(sg.name)}</summary>
    <div><b>${esc(r.name)}</b> <span class="kt">Resource</span><div>${esc(r.text)}</div></div>
    <div><b>${esc(sg.name)}</b> ${typeTag(sg.type)} <span class="kt">${sg.spendAll ? `all ${esc(r.name)}` : `${sg.cost} ${esc(r.name)}`}</span><div>${esc(sg.text)}</div>${s.copied ? `<div class="copied">Can copy: ${esc(s.copied)}</div>` : ''}</div>
    <div><b>${esc(k.passive.name)}</b> <span class="kt">Passive · ${esc(k.passive.boosts)}</span><div>${esc(k.passive.text)}</div></div>
    <div><b>${esc(k.secretTechnique.name)}</b> <span class="tag ST">Secret</span> <span class="kt">${k.maxChakra} Chakra</span><div>${esc(k.secretTechnique.text)}</div></div>
  </details>`;
}
// Hand-drawn status and action icons (inline SVG, 24×24, colored with currentColor)
const svg = (body, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const ICON = {
  // damage over time
  burn: svg('<path fill="currentColor" d="M12 2c1 3.2-.7 4.8-2 6.4C8.6 10.1 7 11.8 7 14.6 7 18.4 9.3 22 12 22s5-3.1 5-6.9c0-2.4-1.1-3.9-2.2-5.2-.2 1.6-.9 2.6-1.8 3 .4-3.6-.1-8-1-10.9z"/><path fill="#ffe08a" d="M12 22c-1.6 0-2.8-1.6-2.8-3.6 0-1.8 1.2-2.8 2.1-4 .2 1.2.8 1.9 1.6 2.2.6-.6.9-1.4.9-2.3 1 1 1.9 2.2 1.9 4 0 2.1-1.5 3.7-3.7 3.7z"/>'),
  poison: svg('<path fill="currentColor" d="M12 3c2.9 4.1 6 7.6 6 11.2A6 6 0 0 1 6 14.2C6 10.6 9.1 7.1 12 3z"/><circle cx="10" cy="14.5" r="1.7" fill="#e9d7ff"/><circle cx="13.6" cy="17.4" r="1.1" fill="#e9d7ff"/><circle cx="17.5" cy="4.5" r="1.6" fill="currentColor"/><circle cx="20" cy="8.3" r="1" fill="currentColor"/>'),
  insects: svg('<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9 5.5 7.2 3.2M15 5.5l1.8-2.3M7.5 11H3.8M16.5 11h3.7M7.6 15l-3 2.4M16.4 15l3 2.4"/></g><ellipse cx="12" cy="8" rx="3.2" ry="2.6" fill="currentColor"/><ellipse cx="12" cy="14.6" rx="4.6" ry="5.8" fill="currentColor"/><path d="M12 9.3v11" stroke="#1a2b12" stroke-width="1.2"/><circle cx="10" cy="13" r=".9" fill="#1a2b12"/><circle cx="14" cy="16" r=".9" fill="#1a2b12"/>'),
  // other effects
  regen: svg('<path d="M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5" fill="none" stroke="#f4f4f4" stroke-width="1.8"/><rect x="3" y="6.5" width="18" height="14" rx="2.2" fill="#f4f4f4"/><path d="M10.4 9.4h3.2v2.5h2.5v3.2h-2.5v2.5h-3.2v-2.5H7.9v-3.2h2.5z" fill="#e0262e"/>'),
  ritual: svg('<circle cx="12" cy="12" r="9.6" fill="#000" stroke="#e0102a" stroke-width="2.2"/><path d="M6.4 8.6h11.2L12 18.2z" fill="none" stroke="#e0102a" stroke-width="1.8" stroke-linejoin="round"/>'),
  charge: svg('<path fill="currentColor" d="M12 3 19 11h-4.5v9h-5v-9H5z"/>'),
  forced: svg('<g fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="2.4"/><circle cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="9"/><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/></g>'),
  sealed: svg('<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 12.5c.8 0 1.2-.6 1-1.2-.3-1-1.6-1.3-2.4-.6-1.2 1-.8 3 .6 3.6 2 .8 4.1-.8 4-3-.1-2.9-3-4.6-5.6-3.6-3.3 1.3-4 5.6-1.6 8 2.8 2.9 8 2 9.4-1.8"/>'),
  lock: svg('<rect x="5" y="10.5" width="14" height="10.5" rx="2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="15.2" r="1.6" fill="#1b120c"/><path d="M12 15.8v2.4" stroke="#1b120c" stroke-width="1.6"/>', 'lockIco'),
  // basic actions
  S: svg('<path fill="currentColor" d="M7.5 9.2V6.8a1.6 1.6 0 0 1 3.2 0v-.9a1.6 1.6 0 0 1 3.2 0v.6a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3 .8v5.2c0 4.1-2.7 7-6.6 7h-1.3c-3 0-5.3-1.7-6.2-4.4L4.6 12a1.7 1.7 0 0 1 2.9-1.7z"/><path d="M10.7 7v3.4M13.9 6.5v3.9M17.1 7.5v3" stroke="#1b120c" stroke-width="1" opacity=".55"/>'),
  T: svg('<path fill="currentColor" d="M20.8 3.2 11.2 9.6l3.2 3.2z"/><path d="M10.6 11.2l2.2 2.2-5.9 5.9-2.2-2.2z" fill="currentColor"/><circle cx="4.6" cy="19.4" r="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8.3 13.7l2 2" stroke="#1b120c" stroke-width="1" opacity=".55"/>'),
  U: svg('<rect x="3" y="8" width="16" height="8" rx="4" fill="currentColor"/><ellipse cx="19" cy="12" rx="2.6" ry="4" fill="#e8c48e" stroke="currentColor" stroke-width="1.2"/><ellipse cx="19" cy="12" rx="1.1" ry="1.8" fill="none" stroke="currentColor" stroke-width=".9"/><path d="M6 10.5h7M8 13.5h6" stroke="#1b120c" stroke-width="1" opacity=".5"/><path d="M2 5.5c1.4-.5 2.4-.1 3 .8M21 18.4c.5 1 .4 1.9-.4 2.6" stroke="currentColor" stroke-width="1.2" fill="none" opacity=".7"/>'),
};
const EFX = ICON;
const actIcon = t => `<span class="aico a-${t}">${ICON[t] || ''}</span>`;
const fxBody = e => (e.id === 'lock' ? `<span class="lockPair">${ICON[e.type] || ''}${ICON.lock}</span>` : `${ICON[e.id] || '•'}${e.n !== undefined ? `<b>${esc(e.n)}</b>` : ''}`)
  + (e.t ? `<span class="fxT" title="turns left">${esc(e.t)}t</span>` : '');
const resPips = r => `<div class="resBar res-${r.icon}" title="${esc(r.name)}: ${r.n}/${r.max}">${Array.from({ length: r.max }, (_, i) => `<i class="${i < r.n ? 'on' : ''}"></i>`).join('')}</div>`;
function sideHTML(s, player, mine) {
  const pct = 100 * s.hp / s.maxHp;
  const ch = `<div class="chakra ${s.chakra >= s.maxChakra ? 'full ready' : ''}"><div class="cfill" style="width:${100 * s.chakra / s.maxChakra}%"></div>${
        Array.from({ length: s.maxChakra }, (_, i) => { const n = i + 1, last = n === s.maxChakra;
          return `<i class="dot ${last ? 'max' : ''} ${n <= s.chakra ? 'on' : ''}" style="left:${100 * n / s.maxChakra}%" ${last ? 'title="Full Chakra: Secret Technique"' : ''}></i>`; }).join('')}</div>`;
  const fx = s.effects.map(e => `<span class="fx ${e.debuff ? 'bad' : 'good'} fx-${e.id}${e.type ? ' a-' + e.type : ''}" data-tip="${esc(e.tip)}" tabindex="0" role="button" aria-label="${esc(e.tip)}">${fxBody(e)}</span>`).join('');
  return `
    <div class="pname">${esc(player)}${mine ? ' (you)' : ''}</div>
    <div class="cname">${esc(s.name)}</div>
    <div class="who"><div class="pwrap ${s.effects.map(e => 'has-' + e.id).join(' ')}">${spr(s.art.img, s.art.fallback, 'portrait pimg', frame(s.id, s.art.v, 'battle'))}<div class="fxs">${fx}</div></div></div>
    <div class="atkTag">ATK <b>${s.atk}</b></div>
    <div class="lbl hpLbl"><span>HP</span><span class="hpnum">${s.hp} / ${s.maxHp}</span></div>
    <div class="hp"><div class="ghost" style="width:${pct}%"></div><div class="fill ${pct <= 30 ? 'low' : pct <= 60 ? 'mid' : ''}" style="width:${pct}%"></div></div>
    <div class="lbl"><span>Chakra</span><span class="mnum">${s.chakra} / ${s.maxChakra}</span></div>
    ${ch}
    <div class="lbl"><span>${esc(s.res.name)}</span><span class="rnum">${s.res.n} / ${s.res.max}</span></div>
    ${resPips(s.res)}
    <div class="subTag">${esc(s.moves.U)}: <b>${s.subCost} Chakra</b>${s.subStreak ? ` (${s.subStreak} in a row)` : ''}</div>
    ${kitHTML(s, mine ? 'me' : 'opp')}`;
}
function drawSides(st) { $('#meSide').innerHTML = sideHTML(st.me, st.names[st.seat], !st.spectating); $('#oppSide').innerHTML = sideHTML(st.opp, st.names[1 - st.seat], false); }
function floatNum(el, diff, slot = '') {
  if (!diff) return; const hp = el.querySelector('.hp'); if (!hp) return;
  const f = document.createElement('div'); f.className = 'floatNum ' + (diff < 0 ? 'loss' : 'gain') + (slot ? ' ' + slot : ''); f.textContent = (diff > 0 ? '+' : '−') + Math.abs(diff);
  const host = el.querySelector('.hpLbl') || hp.parentNode; host.appendChild(f); setTimeout(() => f.remove(), 1900);
}
// a turn can both hurt and heal: show both numbers, but the bar moves once (to the final HP)
function hpFloats(el, from, to) {
  const net = to.hp - from.hp, dmg = to.dmgTurn || 0;
  const heal = Math.max(to.healTurn || 0, net + Math.min(dmg, from.hp)); // also catches revives (Kakuzu's hearts)
  if (dmg > 0 && heal > 0) { floatNum(el, -dmg, 'pairL'); floatNum(el, heal, 'pairR'); }
  else floatNum(el, net);
}
function animateBars(el, from, to) {
  hpFloats(el, from, to);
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
    bar.classList.toggle('full', to.chakra >= to.maxChakra); bar.classList.toggle('ready', to.chakra >= to.maxChakra);
    el.querySelector('.mnum').textContent = `${to.chakra} / ${to.maxChakra}`;
  }
  const rb = el.querySelector('.resBar');
  if (rb && from.res && to.res) {
    rb.querySelectorAll('i').forEach((d, i) => { const on = i < to.res.n, was = d.classList.contains('on'); d.classList.toggle('on', on); if (on && !was) { d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); } });
    el.querySelector('.rnum').textContent = `${to.res.n} / ${to.res.max}`;
  }
}

// ---------- center stage ----------
function cardBack(el, locked) { const b = el.querySelector('.back'); b.innerHTML = `<img class="leafImg" src="img/konoha-orange.png" alt="">${locked ? '<span class="lk">LOCKED IN</span>' : ''}`; b.classList.toggle('locked', locked); }
function cardFront(el, act, art, id) {
  const f = el.querySelector('.front');
  f.className = `face front ${act.type}`;
  f.innerHTML = `${act.sig ? '<div class="sigTag">SIGNATURE</div>' : ''}<div class="faceWrap">${spr(art.img, art.fallback, 'pimg', frame(id, art.v || 'base', 'face'))}</div><div class="t">${esc(act.title)}</div><div class="s">${esc(act.sub)}</div>`;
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
  const acts = st.over ? [] : st.actions;
  $('#actions').innerHTML = acts.map((a, i) => `<button class="${a.type} ${a.kind} ${a.blocked ? 'blocked' : ''}" data-i="${i}" ${st.waiting || a.blocked ? 'disabled' : ''}>
      <span class="btnTitle">${a.kind === 'st' ? '' : actIcon(a.type)}${esc(a.title)}</span><small>${a.blocked ? `<span class="lockSmall">${ICON.lock}</span>` + esc(a.blocked) : esc(a.sub)}</small></button>`).join('');
  document.querySelectorAll('#actions button').forEach(b => b.onclick = () => {
    const a = acts[+b.dataset.i]; if (a.blocked) return;
    socket.emit('act', { kind: a.kind, type: a.type, turn: st.turn });
    document.querySelectorAll('#actions button').forEach(x => (x.disabled = true));
    cardBack($('#meCard'), true);
  });
  const spec = !!st.spectating;
  $('#actions').classList.toggle('hidden', spec);
  if (spec) $('#status').innerHTML = `<span class="specBadge">Spectating</span>` + esc(st.over ? (st.winner === -1 ? 'Hikiwake: a draw.' : `${st.names[st.winner]} wins!`)
    : `${st.names[0]} vs ${st.names[1]}` + (st.waiting && st.oppReady ? '' : st.waiting ? ` · ${st.names[0]} locked in` : st.oppReady ? ` · ${st.names[1]} locked in` : ''));
  else $('#status').textContent = st.over ? (st.winner === -1 ? 'Hikiwake: a draw.' : st.winner === st.seat ? 'Victory!' : 'Defeat.')
    : st.away && st.away[1 - st.seat] ? `${st.names[1 - st.seat]} disconnected — holding their spot for a few minutes…`
    : st.waiting ? 'Locked in — waiting for your opponent…' : st.oppReady ? 'Your opponent has locked in.' : 'Choose your action.';
  $('#after').classList.toggle('hidden', !st.over);
  $('#leaveBtn').classList.toggle('hidden', !!st.over && !spec);
  $('#leaveBtn').textContent = spec || !st.cpu ? '⟵ Leave room' : '⟵ Leave match';
  for (const id of ['#rematchBtn', '#newBtn']) $(id).classList.toggle('hidden', spec);
  $('#lobbyBtn').classList.toggle('hidden', spec || !!st.cpu);
  $('#homeBtn').textContent = st.cpu ? 'Leave' : 'Leave room';
  $('#homeBtn').classList.toggle('hidden', spec);
  const rb = $('#resultBanner'); rb.classList.toggle('hidden', !st.over);
  document.querySelector('.cards').classList.toggle('ended', !!st.over);
  if (st.over) {
    const n = i => { const f = i === st.seat ? st.me : st.opp; return st.me.name === st.opp.name ? `${st.names[i]}'s ${f.name}` : f.name; };
    rb.className = st.winner === -1 ? 'draw' : st.winner === st.seat || spec ? 'mine' : 'theirs';
    rb.querySelector('.rbJp').textContent = st.winner === -1 ? '引き分け' : '勝負あり';
    rb.querySelector('.rbTop').textContent = st.winner === -1 ? 'Hikiwake!' : 'Shobu Ari!';
    rb.querySelector('.rbWho').textContent = st.winner === -1 ? 'Draw' : `${n(st.winner)} wins!`;
    requestAnimationFrame(() => fitResult(rb));
  }
  $('#rematchBtn').textContent = st.rematch && st.rematch[st.seat] ? 'Waiting for rematch…' : 'Rematch';
}
const SKILL_LINE = /spends \d+ [A-Za-z ]+ on |SECRET TECHNIQUE|Sage Mode/;
const HL = /wins the exchange|CLASH|Shobu Ari|Hikiwake|Substitution!|can't be dodged/;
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
  const meB = { ...prev.me, hp: rv.before.hp[0], chakra: rv.before.chakra[0], art: rv.before.art[0], res: { ...st.me.res, n: rv.before.res[0] } };
  const oppB = { ...prev.opp, hp: rv.before.hp[1], chakra: rv.before.chakra[1], art: rv.before.art[1], res: { ...st.opp.res, n: rv.before.res[1] } };
  drawSides({ ...st, me: meB, opp: oppB });
  $('#turn').textContent = `TURN ${rv.turn}`;
  $('#actions').innerHTML = ''; $('#after').classList.add('hidden');
  $('#status').textContent = 'Reveal!';
  resetStage({ waiting: true, oppReady: true });
  cardFront($('#meCard'), rv.acts[0], rv.before.art[0], prev.me.id); cardFront($('#oppCard'), rv.acts[1], rv.before.art[1], prev.opp.id);
  await wait(350);
  $('#meCard').classList.add('flipped'); $('#oppCard').classList.add('flipped');
  await wait(750);
  if (rv.kind === 'win') {
    const w = rv.winner === 'me' ? '#meSlot' : '#oppSlot', l = rv.winner === 'me' ? '#oppSlot' : '#meSlot';
    $(w).classList.add('win'); $(l).classList.add('lose'); burst(rv.winner === 'me' ? 'READ!' : 'READ!');
  } else if (rv.kind === 'clash') { $('#meSlot').classList.add('clash'); $('#oppSlot').classList.add('clash'); burst('CLASH!'); }
  else if (rv.kind === 'whiff') burst('WHIFF');
  else if (rv.kind === 'st') burst(rv.acts.find(a => a.type === 'ST').title.toUpperCase() + '!', 'st');
  await wait(1100);
  for (const a of rv.announce || []) { callout(a); await wait(1300); }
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
    ['Signature moves', p => p.skillUses, p => p.skillUses ? `${p.skillWins} won (${pct(p.skillWins, p.skillUses)})` : ''],
    ['Secret Techniques', p => p.stUses, p => p.stDamage ? `${p.stDamage} damage` : ''],
    ['Chakra gained', p => p.chakraGained], ['Chakra spent', p => p.chakraSpent],
  ];
  const statRows = rows.map(([label, f, sub, lowGood]) => {
    const a = f(P[me]), b = f(P[op]), m = Math.max(a, b, 1);
    const leads = (v, o) => lowGood ? v < o : v >= o && v > 0;
    const cell = (v, p, side) => `<div class="sv ${side}"><div class="sbar ${leads(v, side === 'l' ? b : a) ? 'lead' : ''}" style="width:${100 * v / m}%"></div><b>${v}</b>${sub && sub(p) ? `<small>${esc(sub(p))}</small>` : ''}</div>`;
    return `<div class="srow">${cell(a, P[me], 'l')}<div class="slabel">${label}</div>${cell(b, P[op], 'r')}</div>`;
  }).join('');
  const mix = p => { const t = p.acts.S + p.acts.T + p.acts.U + p.skillUses + p.stUses || 1;
    const seg = (n, c, l) => n ? `<div class="mseg ${c}" style="flex:${n}" title="${l}: ${n}">${Math.round(100 * n / t) >= 12 ? l[0] : ''}</div>` : '';
    return `<div class="mix">${seg(p.acts.S, 'S', 'Strike')}${seg(p.acts.T, 'T', 'Tool')}${seg(p.acts.U, 'U', 'Substitute')}${seg(p.skillUses, 'SK', 'Signature')}${seg(p.stUses, 'ST', 'Secret')}</div>
      <div class="mixLegend">Strike ${p.acts.S} · Ninja Tool ${p.acts.T} · Substitute ${p.acts.U} · Signature ${p.skillUses} · Secret ${p.stUses}</div>`; };
  const T = S.timeline, W = 640, H = 200, pad = 30, maxHp = Math.max(sides[0].maxHp, sides[1].maxHp);
  const x = i => pad + (W - pad - 10) * i / Math.max(1, T.length - 1), y = v => 10 + (H - 40) * (1 - v / maxHp);
  const line = (k, cls) => `<polyline class="${cls}" points="${T.map((t, i) => `${x(i)},${y(t.hp[k])}`).join(' ')}"/>`;
  const grid = [0, .25, .5, .75, 1].map(f => Math.round(f * maxHp)).map(v => `<line x1="${pad}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="2" y="${y(v) + 4}" class="gt">${v}</text>`).join('');
  const ticks = T.filter((_, i) => i % Math.ceil(T.length / 10) === 0).map(t => `<text x="${x(t.turn)}" y="${H - 8}" class="gt" text-anchor="middle">${t.turn}</text>`).join('');
  const mech = (p, s, n) => { const u = Object.entries(p.unique || {}).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
    const rn = s.res && s.res.name ? s.res.name : 'Resource';
    const flow = `<div class="mrow res"><span>${esc(rn)} gained</span><b>${p.resGained || 0}</b></div><div class="mrow res"><span>${esc(rn)} spent</span><b>${p.resSpent || 0}</b></div>`;
    return `<div class="mech"><div class="mechHead">${face(s.id)}<div><div class="pname">${esc(n)}</div><b>${esc(s.name)}</b></div></div>${flow}${u.length ? u.map(([k, v]) => `<div class="mrow"><span>${esc(k)}</span><b>${v}</b></div>`).join('') : '<div class="small">No other special mechanics came into play.</div>'}</div>`; };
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

// status tooltips: hover on desktop, tap on touch screens
(() => {
  const pop = document.createElement('div'); pop.className = 'tipPop'; pop.hidden = true; document.body.appendChild(pop);
  let cur = null, timer = 0;
  const show = el => { cur = el; pop.textContent = el.dataset.tip; pop.hidden = false;
    const r = el.getBoundingClientRect(), w = Math.min(260, innerWidth - 16); pop.style.maxWidth = w + 'px';
    const pr = pop.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(innerWidth - pr.width - 8, r.left + r.width / 2 - pr.width / 2)) + 'px';
    pop.style.top = (r.top - pr.height - 8 >= 4 ? r.top - pr.height - 8 : r.bottom + 8) + scrollY + 'px';
    clearTimeout(timer); timer = setTimeout(hide, 4000); };
  const hide = () => { pop.hidden = true; cur = null; };
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el) show(el); });
  document.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el && !el.contains(e.relatedTarget)) hide(); });
  document.addEventListener('click', e => { const el = e.target.closest('[data-tip]'); if (el) { e.stopPropagation(); if (cur === el && !pop.hidden && matchMedia('(hover: none)').matches) hide(); else show(el); } else hide(); }, true);
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.tip) { e.preventDefault(); show(e.target); } if (e.key === 'Escape') hide(); });
  addEventListener('scroll', hide, { passive: true });
})();

// desktop: the action buttons (and after-match buttons) live in the middle column, between the two fighters,
// so the fighter panels keep their size when the buttons disappear during the reveal
(() => {
  const mq = matchMedia('(min-width: 1000px) and (min-height: 560px)');
  const place = () => {
    const stage = document.querySelector('#battle .stage'), arena = document.querySelector('#battle .arena');
    const acts = $('#actions'), after = $('#after'); if (!stage || !arena || !acts || !after) return;
    if (mq.matches) { stage.append(acts, after); }
    else { arena.after(acts); acts.after(after); }
  };
  place(); mq.addEventListener('change', place);
})();

// keep each result-banner line on one line inside the middle column, shrinking the font if needed
function fitLine(el, maxW, minPx) {
  el.style.fontSize = ''; const base = parseFloat(getComputedStyle(el).fontSize);
  const r = document.createRange(), cs = getComputedStyle(el);
  const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
  const textW = () => { r.selectNodeContents(el); return r.getBoundingClientRect().width + pad; };
  for (let px = base; px > minPx && textW() > maxW; px -= 1) el.style.fontSize = px + 'px';
}
function fitResult(rb) {
  const box = rb.parentElement.getBoundingClientRect(); const maxW = Math.max(120, box.width - 12);
  fitLine(rb.querySelector('.rbJp'), maxW, 18); fitLine(rb.querySelector('.rbTop'), maxW, 18); fitLine(rb.querySelector('.rbWho'), maxW, 10);
}
// post-game buttons: shrink the text a little if the row would overflow
function fitAfter() {
  const row = $('#after'); if (!row || row.classList.contains('hidden')) return;
  const btns = [...row.querySelectorAll('button')].filter(b => b.offsetParent); btns.forEach(b => (b.style.fontSize = ''));
  let px = parseFloat(getComputedStyle(btns[0] || row).fontSize);
  while (px > 10 && btns.some(b => b.scrollWidth > b.clientWidth + 1)) { px -= .5; btns.forEach(b => (b.style.fontSize = px + 'px')); }
}
new MutationObserver(() => requestAnimationFrame(fitAfter)).observe(document.getElementById('after'), { attributes: true, attributeFilter: ['class'], subtree: true });
addEventListener('resize', () => requestAnimationFrame(fitAfter));
