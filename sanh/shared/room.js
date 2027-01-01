/* Khung phòng chơi dùng chung cho mọi game trong sảnh.
   Máy chủ phòng giữ trạng thái và chạy luật (G.act, G.tick); máy khác nhận trạng thái qua kênh mã hoá.
   Chủ phòng rớt: người có mặt kế tiếp tự giữ phòng. Một game chỉ cần khai báo:
   G = { id, name, max, min, opts, options, bots, late, init(S), join(S,p), act(S,id,a,api), tick(S,now,api), claim(S,cũ,mới) } */
import { Net } from './net.js';
export const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
export const ls = { get(k) { try { return JSON.parse(localStorage.getItem('sanh.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('sanh.' + k, JSON.stringify(v)); } catch { } } };
export const rid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');
export const rnd = n => { const a = new Uint32Array(1), m = 4294967296 - 4294967296 % n; do crypto.getRandomValues(a); while (a[0] >= m); return a[0] % n; };
export const COLORS = ['#e8432f', '#2f7fd8', '#2fa35a', '#f2b01e', '#8a52cf', '#ee6fa6', '#18a9a4', '#a0623a', '#f07f2a', '#5a6bd8', '#8fb52e', '#c9b38a'];
let tt; export const toast = m => { $('#toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('#toast').textContent = '', 2600); };
const BOTS = ['Tí', 'Tèo', 'Bưởi', 'Mận', 'Cam', 'Dừa', 'Ổi', 'Mít', 'Sen', 'Cúc', 'Lựu'];

export class Room {
  constructor(G, ui) { this.G = G; this.ui = ui; let me = ls.get('id'); if (!me) ls.set('id', me = rid(12)); this.me = me; this.prof = ls.get('me') || { name: '', ch: -1 }; this.reset(); this.done = new Map(); this.wait = new Map(); this.last = Date.now(); this.hbAt = this.hiAt = 0; setInterval(() => this.beat(), 250); document.addEventListener('visibilitychange', () => { if (!document.hidden) { this.hiAt = 0; ui.render(); } }); addEventListener('hashchange', () => { const c = this.hash(); if (c && c !== this.code) { this.connect(c); ui.render(); } }); }
  hash() { const c = location.hash.slice(1).toUpperCase(); return /^[A-Z2-9]{8}$/.test(c) ? c : ''; }
  reset() { Object.assign(this, { net: null, code: '', S: null, V: null, host: false, off: 0, hold: 0, joined: false, seen: {}, q: [], ev: null, lastHost: Date.now() }); }
  get link() { return location.origin + location.pathname + '#' + this.code; }
  P(id, S = this.V) { return S?.players.find(p => p.id === id); }
  name(id, S) { return id === this.me ? 'Bạn' : this.P(id, S)?.name ?? '?'; }
  left() { const d = this.V?.dl; return d ? Math.max(0, d + (this.host ? 0 : this.off) - Date.now()) : 0; }
  connect(c) { this.net?.close(); this.reset(); this.code = c; history.replaceState(null, '', '#' + c); this.net = new Net(this.G.id, c, this.me, o => this.recv(o), () => { if (this.net?.up) this.hi(); this.ui.render(); }); }
  hi(want) { this.net?.send({ t: 'hi', name: this.prof.name, ch: this.prof.ch, join: this.joined, want: want || !this.S }); }
  join() { this.joined = true; this.hi(); }
  create() { this.connect(rid(8)); this.joined = true; this.host = true; this.S = { term: 1, rev: 1, host: this.me, phase: 'lobby', players: [], opts: { ...this.G.opts }, ev: [], evn: 0 }; this.add(this.me, this.prof.name, this.prof.ch); this.commit(); }
  leave() { this.net?.close(); this.reset(); this.wait.clear(); history.replaceState(null, '', location.pathname + location.search); }
  add(id, nm, ch, bot) { const S = this.S; if (S.players.length >= this.G.max) return false; const used = S.players.map(p => p.ch); if (!(ch >= 0 && ch < this.G.max) || used.includes(ch)) ch = [...Array(this.G.max).keys()].find(i => !used.includes(i)); const p = { id, name: String(nm || 'Khách').slice(0, 14), ch, bot: bot ? 1 : 0, on: true }; S.players.push(p); this.seen[id] = Date.now(); if (S.phase !== 'lobby') this.G.join?.(S, p); return true; }
  commit() { const S = this.S; S.rev++; ls.set('room.' + this.G.id, { code: this.code, S, at: Date.now() }); this.push(); this.show(structuredClone(S)); }
  push() { this.net.send({ t: 'st', s: this.S, now: Date.now() }); }
  emit(k, o) { const S = this.S; S.ev.push({ i: ++S.evn, k, ...o }); if (S.ev.length > 20) S.ev.shift(); }
  recv(o) {
    const S = this.S;
    if (o.t === 'st') { const s = o.s; if (!s || !Array.isArray(s.players)) return; if (S && S.host === s.host) this.lastHost = Date.now(); const nw = !S || s.term > S.term || (s.term === S.term && (s.host === S.host ? s.rev > S.rev : s.host < S.host)); if (!nw) { if (this.host && s.host !== this.me) this.push(); return; } this.host = false; this.S = s; this.off = Date.now() - o.now; this.lastHost = Date.now(); if (this.P(this.me, s)) this.joined = true; ls.set('room.' + this.G.id, { code: this.code, S: s, at: Date.now() }); this.show(structuredClone(s)); }
    else if (o.t === 'hb') { if (!S || o.term > S.term || (o.term === S.term && o.host === S.host && o.rev > S.rev)) this.hi(true); if (S && o.term >= S.term && o.host === S.host) this.lastHost = Date.now(); if (this.host && (o.term < S.term || (o.term === S.term && this.me < o.host))) this.push(); }
    else if (o.t === 'hi' && this.host) { const p = this.P(o.f, S); let ch = false; if (p) { this.seen[o.f] = Date.now(); if (!p.on) { p.on = true; ch = true; } } else if (o.join && (S.phase === 'lobby' || this.G.late)) ch = this.add(o.f, o.name, o.ch); if (ch) this.commit(); else if (o.want) this.push(); }
    else if (o.t === 'ac' && this.host) { this.seen[o.f] = Date.now(); let r = this.done.get(o.id); if (r === undefined) { r = this.apply(o.f, o.a) || ''; this.done.set(o.id, r); if (this.done.size > 200) this.done.delete(this.done.keys().next().value); } this.net.send({ t: 'ok', id: o.id, e: r }); }
    else if (o.t === 'ok') { if (this.wait.delete(o.id)) { if (o.e) toast(o.e); setTimeout(() => this.ui.render(), 200); } }
    else if (o.t === 'ch') { const p = S && this.P(o.f, S); if (p) this.ui.chat?.(p.name, String(o.x).slice(0, 120), p); }
  }
  send(a) { if (this.host) { const e = this.apply(this.me, a); if (e) toast(e); return; } const id = this.me + Date.now() + Math.random(), go = n => { if (n && !this.wait.has(id)) return; if (n > 3) { this.wait.delete(id); toast('Mạng chậm, bấm lại giúp nhé'); return this.ui.render(); } this.net?.send({ t: 'ac', id, a }); setTimeout(() => go(n + 1), 1700); }; this.wait.set(id, a.k); this.ui.render(); go(0); }
  say(x) { x = x.trim(); if (!x) return; this.net.send({ t: 'ch', x }); this.ui.chat?.('Bạn', x, this.P(this.me)); }
  apply(id, a) {
    if (!a || typeof a !== 'object') return 'Không hợp lệ'; const S = this.S, G = this.G, p = this.P(id, S), boss = id === S.host, lob = S.phase === 'lobby';
    if (a.k === 'me' && p && lob) { p.name = String(a.name || p.name).slice(0, 14); if (a.ch >= 0 && a.ch < G.max && !S.players.some(q => q !== p && q.ch === a.ch)) p.ch = a.ch; this.commit(); return ''; }
    if (a.k === 'claim') { const q = this.P(a.id, S); if (p || !q || q.bot || q.on) return 'Chỗ này đang có người'; const old = q.id; q.id = id; q.on = true; this.seen[id] = Date.now(); G.claim?.(S, old, id); this.commit(); return ''; }
    if (['bot', 'kick', 'opt', 'start', 'again'].includes(a.k)) {
      if (!boss) return 'Chỉ chủ phòng làm được';
      if (a.k === 'bot') { if (!G.bots) return 'Game này không có máy'; const n = BOTS.find(x => !S.players.some(q => q.name === x + ' (máy)')); if (!this.add('bot' + rid(5), n + ' (máy)', -1, true)) return 'Phòng đã đủ người'; }
      if (a.k === 'kick') { if (a.id === this.me) return ''; G.gone?.(S, a.id); S.players = S.players.filter(q => q.id !== a.id); }
      if (a.k === 'opt') { if (!lob || !(a.n in S.opts)) return ''; S.opts[a.n] = a.v; }
      if (a.k === 'start') { if (!lob) return ''; if (S.players.length < G.min) return `Cần ít nhất ${G.min} người`; G.init(S, this); }
      if (a.k === 'again') { S.phase = 'lobby'; S.dl = 0; }
      this.commit(); return '';
    }
    if (lob) return 'Ván chưa bắt đầu'; if (!p) return 'Bạn chưa vào bàn'; delete a.auto; const e = G.act(S, id, a, this); if (e) return e; this.commit(); return '';
  }
  beat() {
    const n = Date.now(), gap = n - this.last; this.last = n; if (!this.net) return;
    if (gap > 5000) { this.lastHost = n; this.hold = n + 4500; this.hiAt = 0; if (this.host) for (const k in this.seen) this.seen[k] = n; } /* máy vừa thức dậy: nghe ngóng trước */
    if (n - this.hiAt > (this.S ? 5000 : 2500)) { this.hiAt = n; if (!this.host) this.hi(); }
    const S = this.S;
    if (this.host) { if (n - this.hbAt > 2500) { this.hbAt = n; this.net.send({ t: 'hb', term: S.term, rev: S.rev, host: this.me }); } if (n < this.hold) return; let ch = false; for (const p of S.players) if (!p.bot && p.id !== this.me && p.on && n - (this.seen[p.id] || 0) > 16000) { p.on = false; ch = true; } if (S.phase !== 'lobby' && this.G.tick(S, n, this)) ch = true; if (ch) this.commit(); }
    else if (this.net.up && n > this.hold) { const sv = ls.get('room.' + this.G.id), src = S || (sv?.code === this.code ? sv.S : null); if (src && src.players.some(p => p.id === this.me && !p.bot)) { const q = src.players.filter(p => !p.bot && p.id !== src.host && (p.on || p.id === this.me)).map(p => p.id), k = Math.max(0, q.indexOf(this.me)); if (n - this.lastHost > (!S && src.host === this.me ? 5000 : 13000 + k * 5000)) { this.S = src; if (src.dl) src.dl = n + 12000; src.term++; src.host = this.me; this.host = this.joined = true; this.off = 0; src.players.forEach(p => this.seen[p.id] = n); this.G.resume?.(src, n); if (S) toast('Chủ phòng rớt mạng, máy bạn giữ phòng tiếp'); this.commit(); } } }
  }
  /* hàng đợi hoạt cảnh: diễn xong sự kiện mới cập nhật giao diện */
  show(s) { const evs = this.ev === null || s.phase === 'lobby' ? [] : s.ev.filter(e => e.i > this.ev); this.ev = s.evn; this.q.push({ s, evs }); this.run(); }
  async run() { if (this.busy || !this.ui.ready) return; this.busy = true; while (this.q.length) { const { s, evs } = this.q.shift(); if (!document.hidden && this.q.length < 6) for (const e of evs) try { await this.ui.play(e, s); } catch (x) { console.error(x); } if (!this.net) break; const old = this.V; this.V = s; try { this.ui.state(s, old); } catch (x) { console.error(x); } this.ui.render(); } this.busy = false; this.ui.render(); }
}
