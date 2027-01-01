import { Room, $, esc, ls, toast, COLORS } from '../shared/room.js';
import { lobby, wire, btn, seal, put, isCopied } from '../shared/lobby.js';
import { G } from './rules.js';
import { Table, CHIPS, CHIPC } from './scene.js';
import { load, URI, NAMES } from './icons.js';
const zero = () => [0, 0, 0, 0, 0, 0], sum = b => b ? b.reduce((a, x) => a + x, 0) : 0, fm = n => n.toLocaleString('en-US');
let tb, chip = ls.get('chip') || 50, mine = zero(), last = ls.get('bet'), tid = 0, sheet = null, log = [], unread = 0, mute = !!ls.get('mute'), ready = false, disp = {};

/* âm thanh: sứ va nhau, xu chạm, tiếng đàn ngũ cung */
let ac; addEventListener('pointerdown', () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { } });
const tone = (f, d = 0, l = .2, v = .1, ty = 'sine') => { if (mute || !ac || ac.state !== 'running' || document.hidden) return; const t = ac.currentTime + d, o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + l); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + l + .02); };
const SN = { rat: () => { const f = 1900 + Math.random() * 1500; tone(f, 0, .09, .07); tone(f * 2.76, 0, .05, .035); tone(300 + Math.random() * 120, 0, .05, .08, 'triangle'); }, chip: () => { tone(2600, 0, .05, .06); tone(3900, .012, .06, .045); tone(1500, .03, .05, .04); }, lift: () => { tone(1240, 0, .9, .09); tone(3420, 0, .5, .04); tone(5100, 0, .3, .02); }, win: () => [587, 659, 784, 880, 1175].forEach((f, i) => { tone(f, i * .09, .6, .09, 'triangle'); tone(f * 2, i * .09, .4, .03); }), lose: () => [440, 392, 330].forEach((f, i) => tone(f, i * .14, .4, .07, 'triangle')), boom: () => { for (let i = 0; i < 5; i++) { tone(70 + Math.random() * 40, i * .33, .5, .16, 'triangle'); for (let j = 0; j < 7; j++) tone(1500 + Math.random() * 3000, i * .33 + .1 + Math.random() * .4, .07, .025); } }, turn: () => { tone(784, 0, .35, .09, 'triangle'); tone(1175, .13, .5, .09, 'triangle'); } };

const note = x => { log.push(x); if (log.length > 120) log.shift(); }, say = (x, ms = 3600) => { const d = document.createElement('div'); d.textContent = x; $('#say').append(d); while ($('#say').children.length > 3) $('#say').firstChild.remove(); setTimeout(() => d.remove(), ms); };
const ui = {
  ready: false,
  chat(n, x) { note(n + ': ' + x); say(n + ': ' + x, 6000); if (sheet !== 'chat') unread++; SN.chip(); render(); },
  async play(e, s) {
    if (e.k === 'shake') { $('#rs').innerHTML = ''; tb.clear(); if (R.V) R.V.phase = 'wait'; render(); note(`${R.name(e.p, s)} xóc bát`); await tb.shake(SN.rat); }
    if (e.k === 'open') {
      if (!R.V) return; showBets(e.b, s); R.V.phase = 'wait'; render(); await tb.open(e.d, SN.lift); const me = R.P(R.me, s), all = new Set(e.d).size === 1, d = me?.d || 0;
      $('#rs').innerHTML = `<div id="res"><div>${e.d.map(k => `<img src="${URI[k]}" alt="${NAMES[k]}">`).join('')}</div>${all ? '<b style="color:#ffd76a">Bão!</b>' : ''}${me && (d || e.b[R.me]) ? `<b class="${d >= 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${fm(d)}</b>` : ''}</div>`;
      note(`Ra ${e.d.map(k => NAMES[k]).join(', ')}`); if (all) { tb.show(7); SN.boom(); } if (d > 0) { SN.win(); if (d >= 300 && !all) tb.show(3); } else if (d < 0) SN.lose(); tb.kt = all ? .5 : .12; await tb.payout(e.d, R.me); for (const p of s.players) disp[p.id] = p.d;
    }
  },
  state(s, old) {
    if (s.phase === 'shake' && old?.round !== s.round) { mine = zero(); ready = false; disp = {}; $('#rs').innerHTML = ''; tb.clear(); tb.cover(); for (const id of s.li || []) { say(`${R.name(id, s)} hết xu, được lì xì 500`); } if (s.sk === R.me) { SN.turn(); try { navigator.vibrate?.(50); } catch { } } }
    if (s.phase === 'bet' && !tid) mine = (s.bets[R.me] || zero()).slice(); ready = !!s.rdy?.[R.me];
    if (s.phase === 'bet' || s.phase === 'open') { if (!old) tb.cover(true); const n = sum(Object.values(s.bets).map(sum)); if (n !== ui.n && old) SN.chip(); ui.n = n; showBets(s.bets, s); }
    if (s.phase === 'over' && old?.phase !== 'over') { sheet = 'rank'; tb.show(6); SN.win(); } if (s.phase === 'lobby') { sheet = null; tb.clear(); tb.cover(true); $('#rs').innerHTML = ''; }
  },
  render: () => render()
};
const R = new Room(G, ui), showBets = (b, s) => { const o = s.players.filter(p => p.id === R.me || sum(b[p.id])).map(p => p.id); tb.setBets({ ...b, ...(s.phase === 'bet' ? { [R.me]: mine } : {}) }, id => COLORS[R.P(id, s).ch], o); };
function push() { clearTimeout(tid); tid = setTimeout(() => { tid = 0; R.send({ k: 'bet', b: mine.slice() }); }, 220); SN.chip(); showBets(R.V.bets, R.V); render(); }
const can = () => R.V?.phase === 'bet' && R.P(R.me) && R.V.bk !== R.me, left = () => (R.P(R.me)?.cash || 0) - sum(mine);
function put1(k) { const V = R.V; if (!V) return; if (!can()) { if (V.phase === 'shake') toast(V.sk === R.me ? 'Xóc bát trước đã' : 'Chờ xóc bát xong'); else if (V.bk === R.me && V.phase === 'bet') toast('Ván này bạn làm cái'); return; } const a = Math.min(chip, Math.floor(left() / 10) * 10); if (a < 10) return toast('Hết xu để đặt rồi'); mine[k] += a; push(); }

const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, IC = { chat: svg('<path d="M4 4h16v12H11l-5 4v-4H4z"/>'), menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>') };
function render() {
  if (!tb) return; if (lobby(R)) { put('#modal', ''); tb.pad = [0, 0]; if (tb.pk !== 'l') { tb.pk = 'l'; tb.size(); } return; }
  const V = R.V, me = R.P(R.me), ph = V.phase, sk = V.sk === R.me, oth = V.players.filter(p => p.id !== R.me);
  put('#top', `<div class="bar">${btn('menu', IC.menu, 'ib', 'aria-label="Menu"')}${btn('chat', IC.chat, 'ib' + (unread ? ' n' : ''), 'aria-label="Trò chuyện"')}<div class="hs" aria-label="Kết quả các ván trước">${(V.hist || []).slice(0, ph === 'wait' ? undefined : undefined).slice(-6).map(d => `<span>${d.map(k => `<img src="${URI[k]}" alt="${NAMES[k]}">`).join('')}</span>`).join('')}</div></div>${oth.length ? `<div class="pl">${oth.map(p => `<div class="p ${p.id === V.sk ? 'sk' : ''} ${p.on ? '' : 'of'} ${V.rdy?.[p.id] && ph === 'bet' ? 'rd' : ''}">${seal(p)}<em>${esc(p.name)}${p.id === V.bk ? ' (cái)' : ''}</em><b class="${disp[p.id] > 0 ? 'up' : disp[p.id] < 0 ? 'dn' : ''}">${fm(p.cash - (ph === 'bet' || ph === 'open' ? sum(V.bets[p.id]) : 0))}</b></div>`).join('')}</div>` : ''}`);
  const nm = esc(R.name(V.sk)), T = ph === 'over' ? 'Kết thúc ván chơi' : ph === 'shake' ? (sk ? 'Tới lượt bạn xóc!' : `${nm} chuẩn bị xóc…`) : ph === 'bet' ? (!me ? 'Cả bàn đang đặt cược' : V.bk === R.me ? 'Bạn làm cái, chờ mọi người đặt' : ready ? 'Đã xong, chờ mọi người…' : sum(mine) ? 'Chạm ô để đặt thêm' : 'Chạm vào con bạn muốn đặt') : ph === 'open' ? (sk ? 'Hết giờ đặt, mở bát đi!' : `Chờ ${nm} mở bát…`) : ph === 'show' ? `Ra ${V.dice.map(k => NAMES[k]).join(', ')}` : 'Xem bát nào…';
  const w = R.wait.size ? 'disabled' : '', bet = ph === 'bet' && me && V.bk !== R.me;
  put('#ctl', `<div class="ms"><div class="t">${T}</div>${me ? `<div class="m">${fm(ph === 'bet' || ph === 'open' ? left() : me.cash)}<small>${sum(mine) && (ph === 'bet' || ph === 'open') ? 'đang đặt ' + fm(sum(mine)) : 'xu của bạn'}</small></div>` : ''}</div><div style="margin-top:8px">${ph === 'over' ? `<div class="wide">${btn('rank', 'Xem bảng điểm', 'go')}</div>` : sk && ph === 'shake' ? `<div class="wide">${btn('shake', 'Xóc bát', 'go', w)}</div>` : sk && ph === 'open' ? `<div class="wide">${btn('open', 'Mở bát', 'go', w)}</div>` : me ? `<div class="ch">${CHIPS.map((v, i) => `<button class="k ${chip === v ? 's' : ''}" style="--k:${CHIPC[i]}" data-a="chip" data-i="${v}" aria-label="Xu ${v}" aria-pressed="${chip === v}">${v}</button>`).join('')}${sum(mine) && bet ? btn('undo', 'Gỡ', 'sm') : btn('same', 'Như cũ', 'sm', bet && last && sum(last) <= left() ? '' : 'disabled')}${btn('ready', 'Xong', 'sm go', bet && !ready && sum(mine) ? w : 'disabled')}</div>` : ''}</div>`);
  const pad = [Math.round($('#top').offsetHeight - 14), Math.round($('#bot').offsetHeight - 20)], k = pad.join(); if (tb.pk !== k) { tb.pk = k; tb.pad = pad; tb.size(); }
  modal();
}
const box = (t, h) => `<div class="bg" data-a="bg"><div class="sh" role="dialog" aria-label="${t}"><div class="hd"><h2>${t}</h2><button class="sm x" data-a="bg2" aria-label="Đóng">×</button></div>${h}</div></div>`;
function modal() {
  const V = R.V; if (!sheet) return put('#modal', ''); if (sheet === 'chat' && document.activeElement?.id === 'msg') { $('#log').innerHTML = log.map(x => `<div>${esc(x)}</div>`).join(''); $('#log').scrollTop = 1e6; return; } let h = '';
  if (sheet === 'chat') { unread = 0; h = box('Trò chuyện', `<div id="log">${log.map(x => `<div>${esc(x)}</div>`).join('') || 'Chưa có tin nào.'}</div>${R.P(R.me) ? `<div class="r">${['Chúc mừng năm mới!', 'Mở bát đi', 'Theo cua!', 'Đỏ quá', 'Cháy túi'].map(x => btn('quick', x, 'sm')).join('')}</div><form class="g2"><input id="msg" maxlength="120" placeholder="Nhắn cả bàn" aria-label="Nhắn cả bàn" autocomplete="off"><button class="go">Gửi</button></form>` : ''}`); }
  if (sheet === 'menu') h = box('Phòng ' + esc(R.code), `${btn('copy', isCopied() ? 'Đã chép link' : 'Chép link phòng', 'go')}${btn('rules', 'Luật chơi')}${btn('rank', 'Bảng điểm')}${btn('mute', mute ? 'Bật âm thanh' : 'Tắt âm thanh')}${V.host === R.me && V.phase !== 'over' ? btn('end', 'Kết ván, tính điểm') : ''}${btn('leave', 'Rời bàn')}`);
  if (sheet === 'rules') h = box('Luật chơi', `<p>Đặt xu vào con bạn đoán. Ba xúc xắc ra con đó bao nhiêu lần thì được thưởng bấy nhiêu lần số xu đã đặt. Không ra thì mất xu ở ô đó.</p><p>Ví dụ: đặt 50 vào Cua, ra hai cua thì được 100.</p><p>Ba con giống nhau gọi là bão, được thưởng gấp ba.</p><p>Mỗi ván một người được xóc và mở bát. Kết quả chỉ được tính lúc mở, nên không ai biết trước.</p><p>${V.opts.bank === 'xoay' ? 'Phòng này xoay vòng làm cái: người làm cái ăn phần thua và trả phần thắng của cả bàn.' : 'Phòng này máy làm cái.'}</p><p>Hết xu thì được lì xì 500 để chơi tiếp. Đây là xu ảo, không đổi ra tiền.</p>`);
  if (sheet === 'rank') h = box(V.phase === 'over' ? 'Ai đỏ nhất?' : 'Bảng điểm', [...V.players].sort((a, b) => b.cash - b.loan * 500 - a.cash + a.loan * 500).map((p, i) => `<div class="rk"><b>${i + 1}</b>${seal(p)}<span>${esc(R.name(p.id))}${p.loan ? `<small style="display:block;font-weight:500;color:var(--mut)">đã trừ ${p.loan * 500} xu lì xì</small>` : ''}</span><b>${fm(p.cash - p.loan * 500)}</b></div>`).join('') + (V.phase === 'over' ? (V.host === R.me ? btn('again', 'Chơi lại từ đầu', 'go') : '<p class="ce">Chờ chủ phòng mở ván mới.</p>') : ''));
  put('#modal', h); const l = $('#log'); if (l) l.scrollTop = 1e6;
}
const open = k => () => { sheet = k; };
wire(R, {
  bg: open(null), bg2: open(null), chat: open('chat'), menu: open('menu'), rules: open('rules'), rank: open('rank'), chip(v) { chip = +v; ls.set('chip', chip); }, shake() { R.send({ k: 'shake' }); }, open() { R.send({ k: 'open' }); },
  undo() { mine = zero(); push(); }, same() { mine = last.slice(); push(); }, ready() { last = mine.slice(); ls.set('bet', last); clearTimeout(tid); tid = 0; R.send({ k: 'bet', b: mine.slice() }); R.send({ k: 'ready' }); }, end() { sheet = null; R.send({ k: 'end' }); }, mute() { mute = !mute; ls.set('mute', mute); }, quick(_, b) { R.say(b.textContent); }, onleave() { sheet = null; log = []; tb.clear(); tb.cover(true); $('#rs').innerHTML = ''; }
}, render);
addEventListener('submit', e => { e.preventDefault(); const m = $('#msg'); if (m) { const x = m.value; m.value = ''; R.say(x); } });
addEventListener('keydown', e => { if (e.key === 'Escape') { sheet = null; render(); } if (/INPUT|SELECT/.test(e.target.tagName)) return; if (/^[1-6]$/.test(e.key) && R.V) put1(+e.key - 1); });
setInterval(() => { const V = R.V, i = $('#tm i'); if (!V || V.phase === 'lobby') return; const T = V.phase === 'bet' ? V.opts.secs * 1000 : V.phase === 'shake' ? 10000 : 9000; i.style.width = V.dl && ['bet', 'shake', 'open'].includes(V.phase) ? Math.min(100, R.left() / T * 100) + '%' : '0'; if (R.net && !R.net.up && !$('#toast').textContent) toast('Mất kết nối, đang nối lại…'); }, 150);
(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('400 40px "Yeseva One"', 'Bầu Cua Gà Tôm Lì xì'), document.fonts.load('800 40px "Be Vietnam Pro"', '10 50'), document.fonts.load('700 16px "Be Vietnam Pro"', 'Đặt cược')]), new Promise(r => setTimeout(r, 4000))]); } catch { }
  try { tb = new Table($('#cv'), await load()); } catch (e) { console.error(e); $('#home').innerHTML = '<div class="c ce"><b>Trình duyệt này không mở được đồ hoạ 3D. Thử Safari hoặc Chrome bản mới nhé.</b></div>'; return; }
  tb.oncell = put1; tb.onbowl = () => { const V = R.V; if (V?.sk === R.me && !R.wait.size) { if (V.phase === 'shake') R.send({ k: 'shake' }); if (V.phase === 'open') R.send({ k: 'open' }); } };
  ui.ready = true; window.game = { R, tb, put1 }; const c = R.hash(); if (c) R.connect(c); render(); R.run();
})();
