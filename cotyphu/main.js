import * as R from './rules.js?v=2';
import { Board, avatars, PCOL, CHARS } from './scene.js?v=2';
import { Net } from './net.js?v=2';
const { TILES, GROUPS } = R, $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), money = n => (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US');
const ls = { get(k) { try { return JSON.parse(localStorage.getItem('tpb.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('tpb.' + k, JSON.stringify(v)); } catch { } } };
const rid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');
let me = ls.get('id'); if (!me) ls.set('id', me = rid(12));
let prof = ls.get('me') || { name: '', ch: -1 }, mute = !!ls.get('mute');
let code = '', net = null, S = null, V = null, host = false, off = 0, lastHost = 0, lastSeen = {}, joined = false, unread = 0, sheet = null, log = [], board, av = [], copied = false;

/* ───────── âm thanh ───────── */
let ac; addEventListener('pointerdown', () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { } });
function snd(k) {
  if (mute || !ac || ac.state !== 'running' || document.hidden) return; const t = ac.currentTime, n = (f, d, l, ty = 'triangle', v = .12) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t + d); g.gain.setValueAtTime(v, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + l); o.connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + l); };
  ({ roll: () => { for (let i = 0; i < 7; i++) n(180 + Math.random() * 260, i * .11, .05, 'square', .06); }, step: () => n(420 + Math.random() * 60, 0, .06, 'sine', .1), pay: () => { n(520, 0, .1); n(390, .09, .16); }, gain: () => { n(660, 0, .09); n(880, .08, .09); n(1180, .16, .2); }, buy: () => { n(520, 0, .1); n(780, .1, .2); }, build: () => { n(240, 0, .06, 'square', .08); n(300, .1, .06, 'square', .08); n(700, .2, .15); }, turn: () => { n(740, 0, .12); n(990, .13, .25); }, card: () => { n(500, 0, .07, 'sine'); n(750, .07, .12, 'sine'); }, bad: () => { n(260, 0, .18, 'sawtooth', .07); n(170, .17, .35, 'sawtooth', .07); }, bid: () => n(880, 0, .08), win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => n(f, i * .14, .25)) })[k]?.();
}
let tt; const toast = m => { $('#toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('#toast').textContent = '', 2600); };
const name = id => R.P(S, id)?.name ?? '?', N = id => id === me ? 'Bạn' : name(id);

/* ───────── mạng & chủ phòng ───────── */
const H = { dl: 0, busy: 0, think: 0, hold: 0, done: new Map() };
function connect(c) {
  net?.close(); code = c; S = V = null; host = false; joined = false; lastHost = Date.now(); qv = []; log = []; seenEv = null; history.replaceState(null, '', '#' + c);
  net = new Net(c, me, recv, () => { if (net.up) hi(); render(); });
}
const hi = () => net?.send({ t: 'hi', name: prof.name, ch: prof.ch, join: joined, want: !S });
function create() { const c = rid(8); connect(c); joined = true; S = { term: 1, rev: 1, host: me, phase: 'lobby', players: [], opts: { cash: 1500, secs: 60, mins: 0, auction: true, pot: true }, ev: [], evn: 0, step: 0, trades: [] }; host = true; addPlayer(me, prof.name, prof.ch); commit(); }
function addPlayer(id, nm, ch, bot) { if (S.players.length >= R.CONFIG.maxPlayers) return false; const used = S.players.map(p => p.ch); if (!(ch >= 0 && ch < 8) || used.includes(ch)) ch = [...Array(8).keys()].find(i => !used.includes(i)); S.players.push({ id, name: String(nm || 'Khách').slice(0, 14), ch, bot: bot ? 1 : 0, on: true }); lastSeen[id] = Date.now(); return true; }
function commit() { S.rev++; ls.set('room', { code, S, at: Date.now() }); pushState(); show(structuredClone(S)); }
const pushState = () => net.send({ t: 'st', s: S, now: Date.now() });
const newer = (a, b) => !b || a.term > b.term || (a.term === b.term && (a.host === b.host ? a.rev > b.rev : a.host < b.host));
function recv(o) {
  if (o.t === 'st') { const s = o.s; if (!s || !Array.isArray(s.players)) return; if (S && S.host === s.host) lastHost = Date.now(); if (!newer(s, S)) { if (host && s.host !== me) pushState(); return; } if (host) { host = false; } S = s; off = Date.now() - o.now; lastHost = Date.now(); if (S.players.some(p => p.id === me)) joined = true; ls.set('room', { code, S, at: Date.now() }); show(structuredClone(S)); }
  else if (o.t === 'hb') { if (!S || o.term > S.term || (o.term === S.term && o.host === S.host && o.rev > S.rev)) net.send({ t: 'hi', name: prof.name, ch: prof.ch, join: joined, want: true }); if (S && o.term >= S.term && o.host === S.host) lastHost = Date.now(); if (host && (o.term < S.term || (o.term === S.term && me < o.host))) pushState(); }
  else if (o.t === 'hi' && host) {
    const p = R.P(S, o.f); let ch = false; if (p) { lastSeen[o.f] = Date.now(); if (!p.on) { p.on = true; ch = true; } }
    else if (S.phase === 'lobby' && o.join) ch = addPlayer(o.f, o.name, o.ch);
    if (ch) commit(); else if (o.want) pushState();
  }
  else if (o.t === 'ac' && host) { lastSeen[o.f] = Date.now(); let r = H.done.get(o.id); if (r === undefined) { r = apply(o.f, o.a) || ''; H.done.set(o.id, r); if (H.done.size > 200) H.done.delete(H.done.keys().next().value); } net.send({ t: 'ok', id: o.id, e: r }); }
  else if (o.t === 'ok') { const w = wait.get(o.id); if (w) { wait.delete(o.id); if (o.e) toast(o.e); setTimeout(render, 250); } }
  else if (o.t === 'ch') { const p = S && R.P(S, o.f); if (p) chat(p.name, o.x); }
}
const wait = new Map();
function send(a) {
  if (host) { const e = apply(me, a); if (e) toast(e); return; }
  const id = me + Date.now() + Math.random(), go = n => { if (n && !wait.has(id)) return; if (n > 3) { wait.delete(id); toast('Mạng chậm, bấm lại giúp nhé'); return render(); } net.send({ t: 'ac', id, a }); setTimeout(() => go(n + 1), 1700); };
  wait.set(id, a.k); render(); go(0);
}
function apply(id, a) { /* chạy trên máy chủ phòng */
  if (!a || typeof a !== 'object') return 'Không hợp lệ';
  const p = R.P(S, id), boss = id === S.host;
  if (S.phase === 'lobby' || S.phase === 'over') {
    if (a.k === 'me' && p && S.phase === 'lobby') { p.name = String(a.name || p.name).slice(0, 14); if (a.ch >= 0 && a.ch < 8 && !S.players.some(q => q !== p && q.ch === a.ch)) p.ch = a.ch; commit(); return ''; }
    if (!boss) return 'Chỉ chủ phòng làm được';
    if (a.k === 'bot') { const n = ['Tí (máy)', 'Tèo (máy)', 'Bưởi (máy)', 'Mận (máy)', 'Cam (máy)', 'Dừa (máy)', 'Ổi (máy)'].find(x => !S.players.some(p => p.name === x)); if (!addPlayer('bot' + rid(5), n, -1, true)) return 'Phòng đã đủ 8 người'; commit(); return ''; }
    if (a.k === 'kick' && a.id !== me) { S.players = S.players.filter(q => q.id !== a.id); commit(); return ''; }
    if (a.k === 'opt' && a.n in S.opts) { S.opts[a.n] = a.v; commit(); return ''; }
    if (a.k === 'start' && S.phase === 'lobby') { if (S.players.length < 2) return 'Cần ít nhất 2 người (hoặc thêm máy)'; R.startGame(S); timers(1500); commit(); return ''; }
    if (a.k === 'again') { S.phase = 'lobby'; S.win = null; S.own = {}; S.players.forEach(p => { p.out = 0; p.pos = 0; }); S.step++; commit(); return ''; }
    return 'Không hợp lệ';
  }
  if (a.k === 'claim') { const q = R.P(S, a.id); if (p || !q || q.bot || q.on || q.out) return 'Chỗ này đang có người'; const old = q.id; q.id = id; q.on = true; lastSeen[id] = Date.now(); for (const i in S.own) if (S.own[i].o === old) S.own[i].o = id; S.trades = S.trades.filter(t => t.a !== old && t.b !== old); S.debts.forEach(d => { if (d.to === old) d.to = id; }); if (S.auc) { if (S.auc.by === old) S.auc.by = id; S.auc.off = S.auc.off.map(x => x === old ? id : x); } commit(); return ''; }
  const st = S.step, n0 = S.evn, bids = S.auc?.bid, e = R.act(S, id, a); if (e) return e;
  const dur = S.ev.filter(v => v.i > n0).reduce((s, v) => s + R.evDur(v), 0);
  if (S.step !== st) timers(dur); else if (S.auc && S.auc.bid !== bids) S.dl = Date.now() + R.CONFIG.auctionMs; else if (a.k === 'offer' && S.dl && (S.ext = (S.ext || 0) + 1) < 4) S.dl = Math.max(S.dl, Date.now() + 25000);
  if (a.k === 'offer') S.trades.at(-1).x = Date.now() + R.CONFIG.tradeMs;
  H.think = Math.max(H.busy, Date.now()) + 700 + Math.random() * 500; commit(); return '';
}
function timers(d) { const n = Date.now(); H.busy = Math.max(H.busy, n) + d; S.busy = H.busy; S.dl = S.phase === 'auction' ? H.busy + R.CONFIG.auctionMs : S.opts.secs && S.phase !== 'over' ? H.busy + S.opts.secs * 1000 : 0; H.think = H.busy + 800; }
let lastTick = Date.now(), hbAt = 0, hiAt = 0;
setInterval(() => {
  const n = Date.now(), gap = n - lastTick; lastTick = n; if (!net) return;
  if (gap > 5000) { lastHost = n; H.hold = n + 4500; hiAt = 0; if (host) for (const k in lastSeen) lastSeen[k] = n; } /* máy vừa thức dậy: nghe ngóng trước khi làm gì */
  if (n - hiAt > (S ? 5000 : 2500)) { hiAt = n; if (!host) hi(); }
  if (host) { if (n - hbAt > 2500) { hbAt = n; net.send({ t: 'hb', term: S.term, rev: S.rev, host: me }); } if (n > H.hold) tick(n); }
  else if (net.up && n > H.hold) {
    const src = S || (ls.get('room')?.code === code ? ls.get('room').S : null);
    if (src && src.players.some(p => p.id === me && !p.bot)) { const q = src.players.filter(p => !p.bot && p.id !== src.host && (p.on || p.id === me)).map(p => p.id), k = Math.max(0, q.indexOf(me)); if (n - lastHost > (!S && src.host === me ? 5000 : 13000 + k * 5000)) takeover(src); }
  }
}, 300);
function takeover(src) { const n = Date.now(); S = src; if (S.dl) S.dl = n + 20000; S.trades.forEach(t => t.x = n + 30000); S.term++; S.host = me; host = true; joined = true; S.players.forEach(p => { lastSeen[p.id] = n; }); off = 0; H.busy = n; H.think = n + 1500; S.busy = n; toast('Chủ phòng rớt mạng, máy bạn giữ phòng tiếp'); commit(); }
function tick(n) {
  let ch = false; for (const p of S.players) if (!p.bot && p.id !== me && p.on && n - (lastSeen[p.id] || 0) > 16000) { p.on = false; ch = true; } if (ch) commit();
  if (S.phase === 'lobby' || S.phase === 'over') return;
  for (const t of [...S.trades]) { const b = R.P(S, t.b); if (n > t.x) { apply(t.a, { k: 'no', id: t.id }); return; } if (b.bot && n > t.x - R.CONFIG.tradeMs + 2500 && S.phase !== 'auction') { apply(b.id, { k: R.botTrade(S, t) ? 'yes' : 'no', id: t.id }); return; } }
  if (n < H.think) return;
  if (S.phase === 'auction') {
    if (n > S.dl) { const n0 = S.evn; R.endAuction(S); timers(S.ev.filter(v => v.i > n0).reduce((s, v) => s + R.evDur(v), 0)); return commit(); }
    const b = R.alive(S).filter(p => (p.bot || !p.on) && p.id !== S.auc.by && !S.auc.off.includes(p.id)); if (b.length) { const p = b[Math.random() * b.length | 0]; apply(p.id, p.bot ? R.botBid(S, p.id) : { k: 'fold' }); } return;
  }
  const p = R.cur(S), idle = !p.bot && (!p.on ? n > H.busy + 6000 : S.dl && n > S.dl); if (p.bot || idle) { if (S.trades.some(t => t.a === p.id || t.b === p.id) && !p.bot) return; apply(p.id, R.botAct(S, p.id, idle)); }
}

/* ───────── hàng đợi hoạt cảnh ───────── */
let qv = [], running = false, seenEv = null;
function show(s) { const d = Date.now(); const fresh = seenEv === null; const evs = fresh || s.phase === 'lobby' ? [] : s.ev.filter(e => e.i > seenEv); seenEv = s.evn; qv.push({ s, evs, at: d }); run(); }
async function run() { if (running || !board) return; running = true; while (qv.length) { const { s, evs } = qv.shift(); if (!document.hidden && qv.length < 7) for (const e of evs) { try { await play(e, s); } catch (x) { console.error(x); } } else evs.forEach(e => line(e, s)); const pt = V && V.phase !== 'lobby' && R.cur(V)?.id, old = V; V = s; board.sync(V); const c = V.phase !== 'lobby' && V.phase !== 'over' ? R.cur(V).id : null; board.turn(c); if (c === me && (pt !== me) && V.phase === 'roll') { snd('turn'); try { navigator.vibrate?.(60); } catch { } } if (old?.phase === 'lobby' && V.phase !== 'lobby') { sheet = null; board.auto = true; } render(); } running = false; render(); }
const zz = ms => new Promise(r => setTimeout(r, ms));
const say = (h, ms = 3800) => { const d = document.createElement('div'); d.textContent = h; $('#say').append(d); while ($('#say').children.length > 3) $('#say').firstChild.remove(); setTimeout(() => d.remove(), ms); };
function note(x) { log.push(x); if (log.length > 150) log.shift(); }
function chat(n, x) { x = String(x).slice(0, 120); note(n + ': ' + x); say(n + ': ' + x, 6000); if (sheet?.k !== 'chat') unread++; render(); snd('bid'); }
function line(e, s) {
  const nm = id => id === me ? 'Bạn' : R.P(s, id)?.name ?? '?', T = TILES[e.t]?.n;
  const m = { start: () => 'Ván mới bắt đầu!', roll: () => `${nm(e.p)} đổ được ${e.d[0]} và ${e.d[1]}`, gain: () => `${nm(e.p)} nhận ${money(e.a)} (${e.w})`, pay: () => `${nm(e.p)} trả ${money(e.a)}${e.to ? ' cho ' + (e.to === me ? 'bạn' : nm(e.to)) : ''} (${e.w})`, pot: () => `${nm(e.p)} hốt hũ tip ${money(e.a)}`, buy: () => `${nm(e.p)} mua ${T} giá ${money(e.a)}`, auc: () => `Đấu giá ${T}`, bid: () => `${nm(e.p)} trả ${money(e.a)}`, sold: () => e.p ? `${nm(e.p)} thắng đấu giá ${T} với ${money(e.a)}` : `Không ai mua ${T}`, build: () => `${nm(e.p)} xây ${e.l === 5 ? 'Landmark' : 'nhà thứ ' + e.l} ở ${T}`, sell: () => `${nm(e.p)} bán bớt nhà ở ${T}`, mort: () => `${nm(e.p)} cầm cố ${T}`, redeem: () => `${nm(e.p)} chuộc lại ${T}`, jail: () => `${nm(e.p)} kẹt xe trên I-93`, out: () => `${nm(e.p)} thoát kẹt xe`, offer: () => `${nm(e.p)} gửi đề nghị trao đổi cho ${e.to === me ? 'bạn' : nm(e.to)}`, deal: () => `${nm(e.p)} và ${e.to === me ? 'bạn' : nm(e.to)} đã trao đổi xong`, deny: () => `${nm(e.p)} từ chối trao đổi`, bust: () => `${nm(e.p)} phá sản`, win: () => `${nm(e.p)} thắng ván này!`, card: () => `${nm(e.p)} rút thẻ: ${R.CARDS[e.d][e.c].t}` }[e.k]?.(); if (m) { note(m); return m; }
}
async function play(e, s) {
  const m = line(e, s); if (m && !['card', 'win'].includes(e.k)) say(m);
  if (V && !V.own) V.own = {};
  switch (e.k) {
    case 'start': board.sync(s); board.arrange(s.players.map(p => ({ ...p, pos: 0 }))); V = { ...s, players: s.players.map(p => ({ ...p, pos: 0 })) }; break;
    case 'turn': board.turn(e.p); await zz(250); break;
    case 'roll': snd('roll'); await board.roll(e.d); await zz(300); break;
    case 'move': if (V) board.arrange(V.players, e.p); await board.move(e.p, e.f, e.n, e.b, () => snd('step')); setPos(e.p, (e.f + (e.b ? -e.n : e.n) + 40) % 40); await zz(150); break;
    case 'jump': await board.jump(e.p, e.to); setPos(e.p, e.to); break;
    case 'card': { const d = document.createElement('div'); d.innerHTML = `<h3 class="${e.d === 'khi' ? 'khi' : ''}">${e.d === 'khi' ? 'Khí vận' : 'Cơ hội'}</h3><p>${esc(R.CARDS[e.d][e.c].t)}</p>`; $('#card').replaceChildren(d); snd('card'); await zz(2500); d.remove(); break; }
    case 'pay': snd('pay'); cash(e.p, -e.a); if (e.to) cash(e.to, e.a); await zz(450); break;
    case 'gain': case 'pot': snd('gain'); cash(e.p, e.a); await zz(350); break;
    case 'buy': snd('buy'); await zz(350); break; case 'sold': snd(e.p ? 'buy' : 'bad'); await zz(600); break; case 'build': snd('build'); break; case 'bid': snd('bid'); break;
    case 'jail': case 'bust': snd('bad'); await zz(e.k === 'bust' ? 1200 : 300); break; case 'win': snd('win'); break; case 'offer': if (e.to === me) snd('turn'); break; case 'deal': snd('gain'); break;
  }
}
const setPos = (id, i) => { const p = V && R.P(V, id); if (p) p.pos = i; };
const cash = (id, a) => { const p = V && R.P(V, id); if (p && p.cash != null) { p.cash += a; players(); } };

/* ───────── giao diện ───────── */
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, IC = { map: svg('<path d="M3 3h18v18H3zM8 3v18M16 3v18M3 8h18M3 16h18"/>'), eye: svg('<circle cx="12" cy="12" r="3.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'), chat: svg('<path d="M4 4h16v12H11l-5 4v-4H4z"/>'), menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>') };
const btn = (a, t, c = '', x = '') => `<button data-a="${a}" class="${c}" ${x}>${t}</button>`, sw = i => `<i class="sw" style="background:${TILES[i].g ? GROUPS[TILES[i].g].c : TILES[i].k === 'ga' ? '#c9281f' : '#3d9bd6'}"></i>`;
const mine = () => V && R.P(V, me), left = () => V?.dl ? Math.max(0, V.dl + (host ? 0 : off) - Date.now()) : 0;
let html = {}; const put = (id, h) => { if (html[id] !== h) { html[id] = h; $(id).innerHTML = h; } };
function players() {
  if (!V || V.phase === 'lobby') return put('#pl', ''); const c = V.phase === 'over' ? null : R.cur(V).id;
  put('#pl', V.players.map(p => `<button class="p ${p.id === c ? 'on' : ''} ${p.out ? 'dead' : p.on ? '' : 'off'}" data-a="who" data-i="${esc(p.id)}"><img src="${av[p.ch]}" alt=""><i>${p.id === me ? 'Bạn' : esc(p.name.replace(' (máy)', ''))}</i><b>${p.out ? 'Phá sản' : money(p.cash)}</b>${p.out ? '' : !p.on ? '<u>vắng</u>' : p.jail ? '<u>kẹt xe</u>' : ''}</button>`).join(''));
}
function render() {
  if (!board) return; players(); home(); panel(); modal(); const t = board.auto; put('#tools', V && V.phase !== 'lobby' ? `${btn('view', board.ov ? IC.eye : IC.map, '', `aria-label="${board.ov ? 'Nhìn theo quân cờ' : 'Nhìn toàn bàn'}"`)}${btn('chat', IC.chat, unread ? 'n' : '', 'aria-label="Trò chuyện và nhật ký"')}${btn('menu', IC.menu, '', 'aria-label="Menu"')}` : '');
}
function home() {
  const el = $('#home'), play = V && V.phase !== 'lobby'; el.hidden = !!play; $('#app').inert = !play; if (play) return;
  if (document.activeElement?.closest?.('#home') && /INPUT|SELECT/.test(document.activeElement.tagName) && html['#home.k'] === key()) return; html['#home.k'] = key();
  const used = V ? V.players.filter(p => p.id !== me).map(p => p.ch) : [], pm = V && R.P(V, me), sel = pm ? pm.ch : prof.ch;
  const chars = `<div class="ch">${CHARS.map((n, i) => `<button data-a="ch" data-i="${i}" class="${sel === i ? 's' : ''}" ${used.includes(i) ? 'disabled' : ''}><img src="${av[i]}" alt="">${n}</button>`).join('')}</div>`, nm = `<input id="nm" maxlength="14" placeholder="Tên của bạn" aria-label="Tên của bạn" autocomplete="nickname" value="${esc(prof.name)}">`;
  let h;
  if (!net) { const r = ls.get('room'), fresh = r && Date.now() - r.at < 864e5 * 2 && r.S.phase !== 'over'; h = `<h1>Tỷ Phú Boston</h1><div class="c">${nm}${chars}${btn('create', 'Tạo phòng mới', 'go')}${fresh ? btn('resume', 'Vào lại phòng ' + esc(r.code), 'ok') : ''}<div style="display:grid;grid-template-columns:1fr auto;gap:8px"><input id="cd" maxlength="8" placeholder="Mã phòng" aria-label="Mã phòng" autocapitalize="characters" autocomplete="off">${btn('enter', 'Vào')}</div></div>`; }
  else if (!V) h = `<h1>Tỷ Phú Boston</h1><div class="c" style="text-align:center"><b>${net.up ? 'Đang tìm phòng ' + esc(code) + '…' : 'Đang kết nối…'}</b><p>${net.up ? 'Nếu chờ lâu, nhờ chủ phòng mở lại trang game.' : 'Vài giây là xong.'}</p>${btn('leave', 'Về trang đầu')}</div>`;
  else if (!pm) h = `<h1>Tỷ Phú Boston</h1><div class="c"><b>Phòng ${esc(code)} đang có ${V.players.length}/8 người</b>${V.players.length >= 8 ? '<p>Phòng đủ người rồi. Bạn vẫn xem được khi ván bắt đầu.</p>' : nm + chars + btn('join', joined ? 'Đang vào…' : 'Vào phòng', 'go', joined ? 'disabled' : '')}</div>`;
  else { const b = V.host === me, o = V.opts, opt = (n, t, l) => `<label class="f">${t}<select data-o="${n}" id="o-${n}" ${b ? '' : 'disabled'}>${l.map(([v, x]) => `<option value="${v}" ${o[n] === v ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
    h = `<div class="c"><div class="hd"><h2>Phòng chờ ${V.players.length}/8</h2>${btn('leave', 'Thoát', 'sm')}</div><div class="code">${esc(code)}</div><div class="r">${navigator.share ? btn('share', 'Gửi link mời', 'go') : ''}${btn('copy', copied ? 'Đã chép link' : 'Chép link', navigator.share ? '' : 'go')}</div>
<div class="ps">${V.players.map(p => `<div class="row"><img src="${av[p.ch]}" alt=""><span>${esc(p.name)}${p.id === V.host ? ' (chủ)' : ''}${p.on ? '' : ' (vắng)'}</span>${b && p.id !== me ? `<button class="sm x" data-a="kick" data-i="${esc(p.id)}" aria-label="Mời ${esc(p.name)} ra">×</button>` : ''}</div>`).join('')}${V.players.length < 8 ? `<div class="row e">${b ? btn('bot', 'Thêm máy', 'sm') : 'Còn ' + (8 - V.players.length) + ' chỗ'}</div>` : ''}</div>
<details ${html.det ? 'open' : ''} data-d><summary><b>Đổi tên, đổi quân cờ</b></summary><div style="display:grid;gap:8px;margin-top:8px">${nm}${chars}</div></details>
<details ${html.det2 ? 'open' : ''} data-d2><summary><b>Luật phòng</b></summary><div style="display:grid;gap:6px;margin-top:8px">${opt('cash', 'Tiền khởi đầu', [[1000, '$1,000'], [1500, '$1,500'], [2500, '$2,500']])}${opt('secs', 'Giờ mỗi lượt', [[30, '30 giây'], [60, '60 giây'], [120, '2 phút'], [0, 'Không giới hạn']])}${opt('mins', 'Độ dài ván', [[0, 'Tới cùng'], [45, '45 phút'], [90, '90 phút']])}${opt('auction', 'Không mua thì', [[true, 'Đấu giá'], [false, 'Bỏ qua']])}${opt('pot', 'Hũ tip Saigonesee', [[true, 'Có'], [false, 'Không']])}</div></details>
${b ? btn('start', 'Bắt đầu', 'go', V.players.length < 2 ? 'disabled' : '') : '<b style="text-align:center">Chờ chủ phòng bấm bắt đầu…</b>'}</div>`; }
  put('#home', h);
}
const key = () => [!!net, net?.up, !!V, V && !!R.P(V, me), V?.players.length, V?.phase].join();
function panel() {
  if (!V || V.phase === 'lobby') return; const p = mine(), c = R.cur(V), my = c?.id === me, busy = running || wait.size, t = TILES[c?.pos ?? 0]; let h = '';
  const nav = `<div class="r nav">${btn('assets', 'Tài sản', 'sm')}${btn('trade', 'Trao đổi', 'sm', !p || p.out ? 'disabled' : '')}${btn('rules', 'Luật', 'sm')}</div>`;
  if (V.phase === 'over') h = `<div class="t">${esc(N(V.win))} là tỷ phú Boston!</div><div class="r">${btn('result', 'Xem kết quả', 'ok')}</div>`;
  else if (!p) h = `<div class="t">Bạn đang xem. Lượt của ${esc(c.name)}.</div><div class="r">${V.players.filter(q => !q.on && !q.bot && !q.out).map(q => btn('claim', 'Tôi là ' + esc(q.name), 'ok', `data-i="${esc(q.id)}"`)).join('')}</div>`;
  else if (running && !(V.phase === 'auction')) h = `<div class="t">${my ? 'Lượt của bạn' : 'Lượt của ' + esc(c.name)}</div>`;
  else if (V.phase === 'auction') { const A = V.auc, can = !p.out && !A.off.includes(me) && A.by !== me; h = `<div class="t">Đấu giá ${esc(TILES[A.t].n)} (giá gốc ${money(TILES[A.t].p)}): ${A.by ? esc(N(A.by)) + ' đang trả ' + money(A.bid) : 'chưa ai trả'}</div><div class="r">${can ? [10, 50, 100].map(x => btn('bid', money(A.bid + x), 'ok', `data-i="${A.bid + x}" ${p.cash < A.bid + x || wait.size ? 'disabled' : ''}`)).join('') + btn('fold', 'Bỏ') : `<b>${A.by === me ? 'Bạn đang dẫn giá' : 'Bạn đã dừng, chờ kết quả'}</b>`}</div>`; }
  else if (!my) h = `<div class="t">${p.out ? 'Bạn đã phá sản, ở lại xem nhé. ' : ''}Lượt của ${esc(c.name)}${c.on ? '' : ' (vắng mặt, máy đánh thay)'}</div>`;
  else {
    const d = busy ? 'disabled' : '';
    if (V.phase === 'roll') h = p.jail ? `<div class="t">Bạn đang kẹt xe (lần ${p.jail}/3). Đổ đôi để thoát, hoặc:</div><div class="r">${btn('roll', 'Đổ xúc xắc', 'go', d)}${btn('bail', 'Trả $50', 'ok', p.cash < 50 ? 'disabled' : d)}${p.free ? btn('free', 'Dùng thẻ thoát', 'ok', d) : ''}</div>` : `<div class="t">${V.dbl ? 'Đổ đôi! Đi thêm lần nữa.' : 'Tới lượt bạn!'}</div><div class="r">${btn('roll', 'Đổ xúc xắc', 'go', d)}</div>`;
    if (V.phase === 'buy') h = `<div class="t">${esc(t.n)} chưa có chủ. Giá ${money(t.p)}, bạn có ${money(p.cash)}.</div><div class="r">${btn('buy', 'Mua ' + money(t.p), 'go', p.cash < t.p ? 'disabled' : d)}${btn('pass', V.opts.auction ? 'Đem đấu giá' : 'Bỏ qua', '', d)}${btn('tile', 'Xem giá thuê', '', `data-i="${p.pos}"`)}</div>`;
    if (V.phase === 'debt') h = `<div class="t">Thiếu tiền! Cần ${money(V.debts[0].a)} (${esc(V.debts[0].w)}), đang có ${money(p.cash)}. Bán nhà, cầm đất hoặc trao đổi.</div><div class="r">${btn('assets', 'Xoay tiền', 'go')}${btn('bust', 'Phá sản', '', d)}</div>`;
    if (V.phase === 'end') h = `<div class="t">Xây nhà hoặc trao đổi, rồi qua lượt.</div><div class="r">${btn('end', 'Xong lượt', 'go', d)}</div>`;
  }
  put('#act', `<div id="bar"></div>${h}${V.phase === 'over' ? '' : nav}`);
}
setInterval(() => { const b = $('#bar'); if (!b || !V) return; const l = left(), T = V.phase === 'auction' ? R.CONFIG.auctionMs : V.opts.secs * 1000; b.style.width = l && T && !(running && V.phase !== 'auction') ? Math.min(100, l / T * 100) + '%' : 0; const u = net && !net.up && V.phase !== 'lobby'; if (u && !$('#toast').textContent) toast('Mất kết nối, đang nối lại…'); }, 200);

const box = (t, h) => `<div class="bg" data-a="bg"><div class="sh" role="dialog" aria-label="${esc(t)}"><div class="hd"><h2>${t}</h2><button class="sm x" data-a="close" aria-label="Đóng">×</button></div>${h}</div></div>`;
function tileRow(i, btns) { const o = V.own[i], t = TILES[i]; return `<div class="row">${sw(i)}<span><b>${esc(t.n)}</b><small>${o?.m ? 'Đang cầm cố, không thu tiền' : `Thu ${t.k === 'cty' ? 'theo xúc xắc' : money(R.rentOf(V, i))}${o?.lv ? (o.lv === 5 ? ', Landmark' : `, ${o.lv} nhà`) : ''}`}</small></span>${btns || ''}</div>`; }
function manage(i) {
  const o = V.own[i], t = TILES[i], c = R.cur(V)?.id === me && !running, be = c && ['roll', 'end'].includes(V.phase), sl = c && V.phase !== 'auction', d = `data-i="${i}" ${wait.size ? 'disabled' : ''}`; if (!c || o?.o !== me) return '';
  let b = ''; if (be && t.k === 'dat' && !R.canBuild(V, me, i)) b += btn('build', (o.lv === 4 ? 'Landmark ' : 'Xây ') + money(GROUPS[t.g].house), 'sm ok', d); if (sl && o.lv) b += btn('sell', 'Bán nhà +' + money(GROUPS[t.g].house / 2), 'sm', d); if (sl && !o.lv && !o.m) b += btn('mort', 'Cầm +' + money(Math.round(t.p * .5)), 'sm', d); if (be && o.m) b += btn('redeem', 'Chuộc ' + money(Math.round(t.p * .55)), 'sm ok', d); return b;
}
function modal() {
  const el = $('#modal'); if (!V || V.phase === 'lobby') { put('#modal', ''); sheet = null; return; }
  const inc = !running && V.trades.find(t => t.b === me); if (inc && sheet?.k !== 'inc') sheet = { k: 'inc', back: sheet }; if (!inc && sheet?.k === 'inc') sheet = null;
  if (!sheet) return put('#modal', ''); if (sheet.k === 'chat' && document.activeElement?.id === 'msg') { const l = $('#log'); if (l) { l.innerHTML = log.map(x => `<div>${esc(x)}</div>`).join(''); l.scrollTop = 1e6; } return; } if (sheet.k === 'trade' && document.activeElement?.closest?.('.two') && document.activeElement.tagName === 'INPUT') return;
  const top = el.querySelector('.sh')?.scrollTop; let h = ''; const p = mine();
  if (sheet.k === 'tile') { const i = sheet.i, t = TILES[i], o = V.own[i]; h = t.p ? `<div style="display:flex;gap:10px;align-items:center">${sw(i)}<b>Giá ${money(t.p)}</b><span>${o ? 'Chủ: ' + esc(N(o.o)) + (o.m ? ' (đang cầm cố)' : '') : 'Chưa có chủ'}</span></div><div class="rt">${t.k === 'dat' ? ['Đất trống', '1 nhà', '2 nhà', '3 nhà', '4 nhà', 'Landmark'].map((n, l) => `<span>${n}</span><b>${money(R.rentAt(i, l))}</b>`).join('') + `<span>Xây mỗi cấp</span><b>${money(GROUPS[t.g].house)}</b>` : t.k === 'ga' ? [1, 2, 3, 4].map(n => `<span>Có ${n} ga</span><b>${money(25 * 2 ** (n - 1))}</b>`).join('') : '<span>Có 1 công ty</span><b>4 × xúc xắc</b><span>Có cả 2 công ty</span><b>10 × xúc xắc</b>'}</div>${t.k === 'dat' ? `<p>Đủ bộ ${R.groupOf(i).map(j => esc(TILES[j].n)).join(', ')}: đất trống thu gấp đôi, xây được tới Landmark. Chưa đủ bộ thì xây tối đa 2 nhà.</p>` : ''}<div class="r">${manage(i)}</div>` : `<p>${esc(t.s || (t.k === 'thue' ? 'Trả ' + money(t.a) + (V.opts.pot ? ' vào hũ tip ở Saigonesee.' : ' cho ngân hàng.') : 'Rút một thẻ và làm theo.'))}${i === 20 && V.opts.pot ? ' Trong hũ đang có ' + money(V.pot) + '.' : ''}</p>`; h = box(esc(t.n), h); }
  if (sheet.k === 'assets') { const id = sheet.id || me, q = R.P(V, id); if (!q) sheet = null; else { const l = R.owned(V, id).sort((a, b) => a - b); h = box(id === me ? 'Tài sản của bạn' : 'Tài sản của ' + esc(q.name), `<div class="rt"><span>Tiền mặt</span><b>${money(q.cash)}</b><span>Tổng tài sản</span><b>${money(R.worth(V, q))}</b>${q.free ? `<span>Thẻ thoát kẹt xe</span><b>${q.free}</b>` : ''}</div>${l.map(i => tileRow(i, id === me ? manage(i) : '')).join('') || '<p>Chưa có ô đất nào.</p>'}${id === me && l.length && R.cur(V)?.id !== me ? '<p>Tới lượt bạn mới xây, bán hoặc cầm cố được.</p>' : ''}${id !== me && p && !p.out && !q.out ? btn('trade', 'Trao đổi với ' + esc(q.name), 'ok', `data-i="${esc(id)}"`) : ''}`); } }
  if (sheet.k === 'trade') { const s = sheet, os = R.alive(V).filter(q => q.id !== me); if (!os.some(q => q.id === s.b)) { s.b = os[0]?.id; s.gb = []; } const q = R.P(V, s.b), col = (id, k, c) => { const l = R.owned(V, id), ok = l.filter(i => !V.own[i].lv); s[k] = s[k].filter(i => ok.includes(i)); return `<div><b>${id === me ? 'Bạn đưa' : esc(name(id)) + ' đưa'}</b><input id="${c}" type="number" inputmode="numeric" min="0" max="${R.P(V, id).cash}" step="10" value="${s[c] || ''}" placeholder="Tiền, tối đa ${money(R.P(V, id).cash)}" aria-label="Tiền" style="margin:5px 0 8px">${ok.map(i => `<button class="chip ${s[k].includes(i) ? 's' : ''}" data-a="pick" data-k="${k}" data-i="${i}">${sw(i)}<span>${esc(TILES[i].n)}${V.own[i].m ? ' (đang cầm)' : ''}</span></button>`).join('') || '<p>Không có đất trống để đổi.</p>'}</div>`; };
    h = q ? box('Trao đổi', `<div class="r">${os.map(x => btn('with', esc(x.name), 'sm ' + (x.id === s.b ? 'ok' : ''), `data-i="${esc(x.id)}"`)).join('')}</div><div class="two">${col(me, 'ga', 'ca')}${col(s.b, 'gb', 'cb')}</div>${btn('offer', 'Gửi đề nghị', 'go', wait.size ? 'disabled' : '')}`) : ''; }
  if (sheet.k === 'inc') { const t = inc, side = (l, c) => l.map(i => tileRow(i)).join('') + (c ? `<div class="row"><b>${money(c)}</b></div>` : '') || '<p>Không có gì</p>'; h = box(esc(name(t.a)) + ' muốn trao đổi', `<div class="two"><div style="display:grid;gap:6px;align-content:start"><b>Bạn nhận</b>${side(t.ga, t.ca)}</div><div style="display:grid;gap:6px;align-content:start"><b>Bạn đưa</b>${side(t.gb, t.cb)}</div></div><div class="r">${btn('yes', 'Đồng ý', 'go', `data-i="${t.id}" ${wait.size ? 'disabled' : ''}`)}${btn('no', 'Từ chối', '', `data-i="${t.id}" ${wait.size ? 'disabled' : ''}`)}</div>`); }
  if (sheet.k === 'chat') { unread = 0; h = box('Trò chuyện', `<div id="log">${log.map(x => `<div>${esc(x)}</div>`).join('')}</div>${p ? `<div class="r">${['Nhanh lên!', 'Cho xin đi mà', 'Đổi đất không?', 'Haha!', 'Đen quá'].map(x => btn('quick', x, 'sm')).join('')}</div><form id="cf" style="display:grid;grid-template-columns:1fr auto;gap:8px"><input id="msg" maxlength="120" placeholder="Nhắn cả bàn" aria-label="Nhắn cả bàn" autocomplete="off"><button class="ok">Gửi</button></form>` : ''}`); }
  if (sheet.k === 'menu') h = box('Phòng ' + esc(code), `${btn('copy', copied ? 'Đã chép link' : 'Chép link phòng', 'ok')}${btn('mute', mute ? 'Bật âm thanh' : 'Tắt âm thanh')}<p>Lỡ đóng trang thì mở lại link là vào đúng chỗ cũ.</p>${p && !p.out && V.phase !== 'over' ? btn('quit', sheet.sure ? 'Bấm lần nữa để bỏ cuộc' : 'Bỏ cuộc', sheet.sure ? 'go' : '') : ''}${btn('leave', 'Về trang đầu')}`);
  if (sheet.k === 'rules') h = box('Luật nhanh', `<p>Còn lại một mình là thắng. Nếu phòng đặt giờ, hết giờ ai nhiều tài sản nhất thắng.</p><p><b>Mua:</b> dừng ở ô trống thì mua, không mua thì cả bàn đấu giá.</p><p><b>Xây:</b> có đất là xây được 2 nhà. Đủ bộ màu thì xây tới Landmark. Xây trước khi đổ hoặc trước khi qua lượt.</p><p><b>Đổ đôi:</b> được đi thêm. Ba lần đôi liên tiếp thì kẹt xe.</p><p><b>Kẹt xe I-93:</b> đổ đôi, trả $50 hoặc dùng thẻ để thoát. Lần thứ ba thì bắt buộc trả $50.</p><p><b>Hũ tip:</b> tiền thuế và tiền phạt dồn vào hũ, ai dừng ở Saigonesee hốt hết.</p><p><b>Cầm cố:</b> nhận nửa giá đất, chuộc lại 55%. Đất đang cầm không thu tiền.</p><p><b>Rớt mạng hoặc hết giờ:</b> máy đánh thay ở mức tối thiểu, quay lại là chơi tiếp.</p>`);
  if (sheet.k === 'result') { const l = [...V.players].sort((a, b) => (b.id === V.win) - (a.id === V.win) || (a.out ? 1 : 0) - (b.out ? 1 : 0) || (a.out ? b.out - a.out : R.worth(V, b) - R.worth(V, a))); h = box('Kết quả', `<img src="${av[R.P(V, V.win)?.ch ?? 0]}" alt="" style="width:130px;margin:auto"><div class="big">${esc(N(V.win))} thắng!</div>${l.map((q, i) => `<div class="row"><b>${i + 1}</b><img src="${av[q.ch]}" alt="" width="36"><span><b>${esc(N(q.id))}</b></span><b>${q.out ? 'Phá sản' : money(R.worth(V, q))}</b></div>`).join('')}${V.host === me ? btn('again', 'Chơi ván nữa', 'go') : '<p>Chờ chủ phòng mở ván mới.</p>'}`); }
  put('#modal', h); const sh = el.querySelector('.sh'); if (sh && top) sh.scrollTop = top; if (sheet?.k === 'chat') { const l = $('#log'); if (l) l.scrollTop = 1e6; }
}
let overShown = false; setInterval(() => { if (V?.phase === 'over' && !running) { if (!overShown) { overShown = true; sheet = { k: 'result' }; board.auto = false; board.overview(); render(); } } else if (V?.phase !== 'over') overShown = false; }, 500);

const link = () => location.origin + location.pathname + '#' + code;
const keep = () => { const i = $('#nm'); if (i) prof.name = i.value.trim(); ls.set('me', prof); };
const named = () => { keep(); if (!prof.name) { toast('Nhập tên trước nhé'); $('#nm')?.focus(); return false; } return true; };
function leave() { net?.close(); net = null; S = V = null; host = false; joined = false; sheet = null; html = {}; history.replaceState(null, '', location.pathname + location.search); $('#act').innerHTML = ''; for (const id in board.tok) { board.s.remove(board.tok[id]); } board.tok = {}; board.curTok = null; board.sync({ players: [], own: {} }); board.overview(); render(); }
const openSheet = s => { sheet = s; render(); };
addEventListener('click', async ev => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, i = b.dataset.i, n = +i;
  if (a === 'bg') { if (ev.target === b && sheet?.k !== 'inc') openSheet(null); return; }
  if (['roll', 'bail', 'free', 'buy', 'pass', 'end'].includes(a)) { sheet = null; board.auto = true; return send({ k: a, s: V.step }); }
  if (['build', 'sell', 'mort', 'redeem'].includes(a)) return send({ k: a, t: n });
  ({
    create() { if (named()) create(); }, enter() { const c = $('#cd').value.trim().toUpperCase(); if (!/^[A-Z2-9]{8}$/.test(c)) return toast('Mã phòng có 8 ký tự'); keep(); connect(c); render(); }, resume() { keep(); connect(ls.get('room').code); render(); },
    join() { if (named()) { joined = true; hi(); render(); } }, leave, ch() { prof.ch = n; keep(); if (V && R.P(V, me)) send({ k: 'me', name: prof.name, ch: n }); render(); },
    share() { navigator.share({ title: 'Tỷ Phú Boston', text: 'Vào phòng cờ tỷ phú với mình nhé!', url: link() }).catch(() => { }); }, async copy() { try { await navigator.clipboard.writeText(link()); copied = true; setTimeout(() => { copied = false; render(); }, 2500); } catch { toast(link()); } render(); },
    bot() { send({ k: 'bot' }); }, kick() { send({ k: 'kick', id: i }); }, start() { send({ k: 'start' }); }, again() { sheet = null; send({ k: 'again' }); }, claim() { send({ k: 'claim', id: i }); },
    view() { if (board.ov) { board.auto = true; const t = board.curTok?.position; if (t) board.near(t.x, t.z); } else { board.auto = false; board.overview(); } render(); },
    chat() { openSheet({ k: 'chat' }); }, menu() { openSheet({ k: 'menu' }); }, rules() { openSheet({ k: 'rules' }); }, result() { openSheet({ k: 'result' }); }, close() { if (sheet?.k === 'inc') send({ k: 'no', id: V.trades.find(t => t.b === me)?.id }); openSheet(null); },
    assets() { openSheet({ k: 'assets' }); }, who() { openSheet({ k: 'assets', id: i }); }, tile() { openSheet({ k: 'tile', i: n }); }, trade() { openSheet({ k: 'trade', b: i, ga: [], gb: [], ca: 0, cb: 0 }); }, with() { sheet.b = i; sheet.gb = []; sheet.cb = 0; render(); },
    pick() { const l = sheet[b.dataset.k], j = l.indexOf(n); j < 0 ? l.push(n) : l.splice(j, 1); document.activeElement?.blur?.(); render(); }, offer() { send({ k: 'offer', b: sheet.b, ga: sheet.ga, gb: sheet.gb, ca: sheet.ca | 0, cb: sheet.cb | 0 }); if (sheet.ga.length + sheet.gb.length) openSheet(null); },
    yes() { send({ k: 'yes', id: n }); }, no() { send({ k: 'no', id: n }); }, bid() { send({ k: 'bid', a: n }); }, fold() { send({ k: 'fold' }); }, bust() { if (b.dataset.y) send({ k: 'bust', s: V.step }); else { b.dataset.y = 1; b.textContent = 'Bấm lần nữa để phá sản'; } },
    mute() { mute = !mute; ls.set('mute', mute); render(); }, quit() { if (sheet.sure) { sheet = null; send({ k: 'quit' }); } else { sheet.sure = true; render(); } }, quick() { say1(b.textContent); }
  })[a]?.();
});
const say1 = x => { x = x.trim(); if (!x) return; net.send({ t: 'ch', x }); chat('Bạn', x); };
addEventListener('submit', e => { e.preventDefault(); const m = $('#msg'); if (m) { const x = m.value; m.value = ''; say1(x); } });
addEventListener('input', e => { if (sheet?.k === 'trade' && ['ca', 'cb'].includes(e.target.id)) sheet[e.target.id] = Math.max(0, Math.min(+e.target.max, Math.floor(+e.target.value) || 0)); });
addEventListener('change', e => { const o = e.target.dataset?.o; if (o) { const v = e.target.value; e.target.blur(); send({ k: 'opt', n: o, v: v === 'true' ? true : v === 'false' ? false : +v }); } if (e.target.id === 'nm') { keep(); if (V && R.P(V, me) && prof.name) send({ k: 'me', name: prof.name, ch: prof.ch }); } });
addEventListener('toggle', e => { if (e.target.dataset?.d !== undefined) html.det = e.target.open; if (e.target.dataset?.d2 !== undefined) html.det2 = e.target.open; }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') openSheet(null); });
addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z2-9]{8}$/.test(c) && c !== code) { connect(c); render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { hiAt = 0; render(); } });
document.addEventListener('gesturestart', e => e.preventDefault());

(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('400 40px "Yeseva One"', 'Bão tuyết Kẹt xe'), document.fonts.load('800 40px "Be Vietnam Pro"', 'Cơ hội Đóng thuế')]), zz(3500)]); } catch { }
  try { av = avatars(); board = new Board($('#cv')); } catch (e) { console.error(e); $('#home').innerHTML = '<div class="c"><b>Trình duyệt này không mở được đồ hoạ 3D. Thử Safari hoặc Chrome bản mới nhé.</b></div>'; return; }
  board.auto = true; board.ontile = i => { if (V && V.phase !== 'lobby') openSheet({ k: 'tile', i }); }; board.onfree = () => { if (html.free !== board.ov) { html.free = board.ov; render(); } };
  window.game = { get state() { return V; }, get real() { return S; }, get host() { return host; }, get busy() { return running; }, board, me, send };
  const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z2-9]{8}$/.test(c)) connect(c); render(); run();
})();
