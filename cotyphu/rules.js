/* Luật chơi Tỷ Phú Boston: thuần dữ liệu, không đụng giao diện hay mạng.
   Máy chủ phòng chạy act(); mọi máy khác chỉ nhận trạng thái. */
export const CONFIG = { salary: 200, bail: 50, auctionMs: 10000, tradeMs: 60000, freeHouse: 2, mortgage: .5, redeem: .55, maxPlayers: 8 };
export const GROUPS = {
  nau: { c: '#9b6a45', house: 50, n: 'Nâu' }, troi: { c: '#6cc6ea', house: 50, n: 'Xanh trời' },
  hong: { c: '#ec6fa9', house: 100, n: 'Hồng' }, cam: { c: '#f59331', house: 100, n: 'Cam' },
  do: { c: '#e2483d', house: 150, n: 'Đỏ' }, vang: { c: '#f6cc33', house: 150, n: 'Vàng' },
  la: { c: '#3fa65a', house: 200, n: 'Xanh lá' }, bien: { c: '#3457c4', house: 200, n: 'Xanh biển' } };
const L = (n, g, p) => ({ k: 'dat', n, g, p }), G = n => ({ k: 'ga', n, p: 200 }), U = (n, i) => ({ k: 'cty', n, p: 150, i });
const CH = { k: 'the', d: 'co', n: 'Cơ hội' }, KV = { k: 'the', d: 'khi', n: 'Khí vận' };
export const TILES = [
  { k: 'goc', n: 'Khởi hành', s: 'Đi ngang nhận $200' }, L('Brockton', 'nau', 60), KV, L('Randolph', 'nau', 60), { k: 'thue', n: 'Đóng thuế', a: 200 },
  G('Ga JFK UMass'), L('Weymouth', 'troi', 100), CH, L('Braintree', 'troi', 100), L('Quincy', 'troi', 120),
  { k: 'goc', n: 'Kẹt xe I-93', s: 'Ghé ngang thì không sao' }, L('Malden', 'hong', 140), U('Công ty Điện', 'dien'), L('Everett', 'hong', 140), L('Revere', 'hong', 160),
  G('Ga North Station'), L('Savin Hill', 'cam', 180), KV, L('Dot Ave', 'cam', 180), L('Fields Corner', 'cam', 200),
  { k: 'goc', n: 'Saigonesee', s: 'Nghỉ chân, hốt hũ tip' }, L('Allston', 'do', 220), CH, L('Somerville', 'do', 220), L('Cambridge', 'do', 240),
  G('Ga Park Street'), L('Southie', 'vang', 260), L('Fenway', 'vang', 260), U('Công ty Nước', 'nuoc'), L('Brookline', 'vang', 280),
  { k: 'goc', n: 'Bão tuyết', s: 'Bị kéo ra I-93' }, L('Chinatown', 'la', 300), L('North End', 'la', 300), KV, L('Seaport', 'la', 320),
  G('Ga South Station'), CH, L('Back Bay', 'bien', 350), { k: 'thue', n: 'Phạt đậu xe', a: 100 }, L('Beacon Hill', 'bien', 400)];
export const JAIL = 10;
const MUL = [1, 4.5, 13, 30, 40, 50];
export const groupOf = i => TILES.map((t, j) => j).filter(j => TILES[i].g ? TILES[j].g === TILES[i].g : TILES[j].k === TILES[i].k);
export const canOwn = i => !!TILES[i].p;
export const rentAt = (i, lv) => { const b = Math.round(TILES[i].p ** 2 / 3300 + 3); return lv ? Math.round(b * MUL[lv] / 5) * 5 : b; };
export const CARDS = {
  co: [
    { t: 'Quán được lên báo Globe. Nhận $150.', m: 150 }, { t: 'Trúng vé số cào mua ở trạm xăng. Nhận $100.', m: 100 },
    { t: 'Chạy quá tốc độ trên đường 3. Nộp phạt $50.', m: -50 }, { t: 'Ghé Saigonesee uống cà phê muối, tiện tay hốt hũ tip.', go: 20 },
    { t: 'Có khách hẹn xem nhà ở Beacon Hill. Đi tới đó ngay.', go: 39 }, { t: 'Lên tàu Red Line tới ga kế tiếp.', near: 'ga' },
    { t: 'Quên tắt bếp! Lùi lại 3 ô.', back: 3 }, { t: 'Lộn đường vô I-93 giờ tan sở. Kẹt cứng.', jail: 1 },
    { t: 'Người quen chỉ đường tắt. Giữ thẻ này để thoát kẹt xe một lần.', free: 1 }, { t: 'Sửa ống nước mùa đông: $25 mỗi nhà, $110 mỗi toà Landmark.', fix: [25, 110] },
    { t: 'Chạy một mạch về Khởi hành, lãnh lương.', go: 0 }, { t: 'Cuối tuần đi ăn ở Fields Corner.', go: 19 }],
  khi: [
    { t: 'Tới sinh nhật bạn. Mỗi người mừng $20.', each: 20 }, { t: 'Lì xì đầu năm cho cả bàn, mỗi người $15.', each: -15 },
    { t: 'Sở thuế hoàn tiền. Nhận $120.', m: 120 }, { t: 'Xúc tuyết trượt chân, tiền bác sĩ $80.', m: -80 },
    { t: 'Bán hết bánh mì trước 10 giờ sáng. Nhận $90.', m: 90 }, { t: 'Xe bị kéo vì đậu chỗ quét tuyết. Trả $120.', m: -120 },
    { t: 'Chơi hụi tới lượt hốt. Nhận $200.', m: 200 }, { t: 'Máy pha cà phê hư, sửa hết $60.', m: -60 },
    { t: 'Cảnh sát chỉ cho đường vòng. Giữ thẻ này để thoát kẹt xe một lần.', free: 1 }, { t: 'Bão tuyết chặn đường, kẹt luôn trên I-93.', jail: 1 },
    { t: 'Sơn sửa mặt tiền: $20 mỗi nhà, $90 mỗi toà Landmark.', fix: [20, 90] }, { t: 'Khách quen trả nợ cũ. Nhận $50.', m: 50 }] };

let rnd = n => { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] % n; };
export const setRandom = f => { rnd = f; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };

export const P = (S, id) => S.players.find(p => p.id === id);
export const cur = S => S.players[S.cur];
export const alive = S => S.players.filter(p => !p.out);
export const ownsSet = (S, id, i) => groupOf(i).every(j => S.own[j]?.o === id);
export const owned = (S, id) => Object.keys(S.own).map(Number).filter(i => S.own[i].o === id);
export const worth = (S, p) => p.out ? 0 : p.cash + owned(S, p.id).reduce((a, i) => a + (S.own[i].m ? TILES[i].p * .5 : TILES[i].p) + S.own[i].lv * (GROUPS[TILES[i].g]?.house || 0), 0);
export const evDur = e => ({ roll: 1500, move: 190 * (e.n || 0) + 300, jump: 900, card: 2800, pay: 600, auc: 300, sold: 1000, buy: 700, build: 500, bust: 1500, jail: 500, pot: 800 })[e.k] || 150;

const ev = (S, k, o) => { S.ev.push({ i: ++S.evn, k, ...o }); if (S.ev.length > 24) S.ev.shift(); };
const phase = (S, f) => { S.phase = f; S.step++; };

export function startGame(S) {
  shuffle(S.players);
  S.players.forEach(p => Object.assign(p, { cash: S.opts.cash, pos: 0, jail: 0, free: 0, out: 0 }));
  Object.assign(S, { own: {}, pot: 0, cur: 0, dbl: 0, dice: [1, 1], debts: [], auc: null, trades: [], again: false, pend: 0, round: 1, win: null, decks: { co: shuffle([...CARDS.co.keys()]), khi: shuffle([...CARDS.khi.keys()]) }, t0: Date.now() });
  ev(S, 'start', {}); phase(S, 'roll');
}
function finish(S, id) { S.win = id; S.auc = null; S.trades = []; S.debts = []; ev(S, 'win', { p: id }); phase(S, 'over'); }
function nextTurn(S) {
  const a = alive(S);
  if (a.length <= 1) return finish(S, a[0]?.id);
  if (S.opts.mins && Date.now() - S.t0 > S.opts.mins * 6e4) return finish(S, a.sort((x, y) => worth(S, y) - worth(S, x))[0].id);
  do { S.cur++; if (S.cur >= S.players.length) { S.cur = 0; S.round++; } } while (cur(S).out);
  S.dbl = 0; S.again = false; S.debts = []; S.pend = 0; S.ext = 0;
  ev(S, 'turn', { p: cur(S).id }); phase(S, 'roll');
}
const after = S => phase(S, S.again && !cur(S).jail ? 'roll' : 'end');
function toJail(S, p) { p.pos = JAIL; p.jail = 1; S.again = false; ev(S, 'jail', { p: p.id }); ev(S, 'jump', { p: p.id, to: JAIL }); }
const owe = (S, to, a, why) => { if (a > 0) S.debts.push({ to, a, why }); };
function settle(S) {
  const p = cur(S);
  while (S.debts.length) {
    const d = S.debts[0];
    if (p.cash < d.a) { if (S.phase !== 'debt') phase(S, 'debt'); return; }
    p.cash -= d.a; const q = d.to && P(S, d.to);
    if (q && !q.out) q.cash += d.a; else if (S.opts.pot) S.pot += d.a;
    ev(S, 'pay', { p: p.id, to: d.to, a: d.a, w: d.why }); S.debts.shift();
  }
  if (S.pend) { const n = S.pend; S.pend = 0; return move(S, p, n); }
  after(S);
}
function pass0(S, p) { p.cash += CONFIG.salary; ev(S, 'gain', { p: p.id, a: CONFIG.salary, w: 'Qua Khởi hành' }); }
function move(S, p, n) {
  const from = p.pos; p.pos = (from + n + 40) % 40; ev(S, 'move', { p: p.id, f: from, n: Math.abs(n), b: n < 0 });
  if (n > 0 && from + n >= 40) pass0(S, p);
  land(S, p);
}
export function rentOf(S, i, dice) {
  const o = S.own[i], t = TILES[i]; if (!o || o.m) return 0;
  const k = groupOf(i).filter(j => S.own[j]?.o === o.o).length;
  if (t.k === 'ga') return 25 * 2 ** (k - 1);
  if (t.k === 'cty') return (k > 1 ? 10 : 4) * (dice || 7);
  return rentAt(i, o.lv) * (o.lv === 0 && ownsSet(S, o.o, i) ? 2 : 1);
}
function land(S, p) {
  const i = p.pos, t = TILES[i];
  if (i === 30) { toJail(S, p); return settle(S); }
  if (i === 20 && S.opts.pot && S.pot) { p.cash += S.pot; ev(S, 'pot', { p: p.id, a: S.pot }); S.pot = 0; }
  if (t.k === 'thue') owe(S, null, t.a, t.n);
  if (t.p) {
    const o = S.own[i];
    if (!o) return phase(S, 'buy');
    if (o.o !== p.id) owe(S, o.o, rentOf(S, i, S.dice[0] + S.dice[1]), 'Tiền thuê ' + t.n);
  }
  if (t.k === 'the') {
    const dk = S.decks[t.d], c = dk.shift(); dk.push(c); const C = CARDS[t.d][c];
    ev(S, 'card', { p: p.id, d: t.d, c });
    if (C.m > 0) p.cash += C.m; else if (C.m) owe(S, null, -C.m, 'Thẻ ' + t.n);
    if (C.free) p.free++;
    if (C.each > 0) for (const q of alive(S)) if (q !== p) { const a = Math.min(q.cash, C.each); q.cash -= a; p.cash += a; }
    if (C.each < 0) for (const q of alive(S)) if (q !== p) owe(S, q.id, -C.each, 'Lì xì');
    if (C.fix) owe(S, null, owned(S, p.id).reduce((a, j) => a + (S.own[j].lv === 5 ? C.fix[1] : S.own[j].lv * C.fix[0]), 0), 'Sửa nhà');
    if (C.jail) toJail(S, p);
    if (C.back) return move(S, p, -C.back);
    let g = C.go; if (C.near) { g = i; do g = (g + 1) % 40; while (TILES[g].k !== C.near); }
    if (g != null) { const w = g <= i; p.pos = g; ev(S, 'jump', { p: p.id, to: g }); if (w) pass0(S, p); return land(S, p); }
  }
  settle(S);
}
function startAuction(S, i) { S.auc = { t: i, bid: 0, by: null, off: [] }; ev(S, 'auc', { t: i }); phase(S, 'auction'); }
export function endAuction(S) {
  const a = S.auc; S.auc = null;
  if (a.by) { P(S, a.by).cash -= a.bid; S.own[a.t] = { o: a.by, lv: 0, m: 0 }; }
  ev(S, 'sold', { p: a.by, t: a.t, a: a.bid }); after(S);
}
const aucDone = S => { const r = alive(S).filter(p => !S.auc.off.includes(p.id) && p.id !== S.auc.by && p.cash > S.auc.bid); return r.length === 0; };
function bust(S, p, to) {
  const q = to && P(S, to), mine = owned(S, p.id);
  if (q) q.cash += Math.max(0, p.cash);
  for (const i of mine) { const o = S.own[i]; if (q) { q.cash += o.lv * GROUPS[TILES[i].g]?.house / 2 || 0; S.own[i] = { o: q.id, lv: 0, m: o.m }; } else delete S.own[i]; }
  p.cash = 0; p.out = S.players.filter(x => x.out).length + 1; S.trades = S.trades.filter(t => t.a !== p.id && t.b !== p.id);
  ev(S, 'bust', { p: p.id, to });
}
export const canBuild = (S, id, i) => {
  const o = S.own[i], t = TILES[i]; if (!o || o.o !== id || t.k !== 'dat') return 'Không phải đất của bạn';
  if (o.m) return 'Đất đang cầm cố'; if (o.lv >= 5) return 'Đã là Landmark';
  if (o.lv >= CONFIG.freeHouse && !ownsSet(S, id, i)) return 'Cần đủ bộ màu để xây tiếp';
  if (P(S, id).cash < GROUPS[t.g].house) return 'Không đủ tiền'; return '';
};
const tradeErr = (S, t) => {
  const a = P(S, t.a), b = P(S, t.b); if (!a || !b || a === b || a.out || b.out) return 'Người chơi không hợp lệ';
  if (![t.ga, t.gb].every(Array.isArray) || ![t.ca, t.cb].every(c => Number.isInteger(c) && c >= 0)) return 'Đề nghị không hợp lệ';
  if (!t.ga.length && !t.gb.length) return 'Chọn ít nhất một ô đất';
  if (new Set(t.ga).size !== t.ga.length || new Set(t.gb).size !== t.gb.length) return 'Đề nghị không hợp lệ';
  if (a.cash < t.ca || b.cash < t.cb) return 'Một bên không đủ tiền mặt';
  if (t.ga.some(i => S.own[i]?.o !== a.id || S.own[i].lv) || t.gb.some(i => S.own[i]?.o !== b.id || S.own[i].lv)) return 'Đất có nhà thì phải bán nhà trước';
  return '';
};
/* Trả về '' nếu hợp lệ, ngược lại là câu báo lỗi. */
export function act(S, id, a) {
  const p = P(S, id); if (!p || p.out || S.phase === 'over' || S.phase === 'lobby') return 'Không thực hiện được';
  const i = a.t, o = S.own[i];
  switch (a.k) {
    case 'bid': {
      const A = S.auc; if (!A) return 'Đấu giá đã xong';
      if (A.off.includes(id) || A.by === id) return 'Bạn đang không ra giá được';
      if (!Number.isInteger(a.a) || a.a < A.bid + 10) return 'Đã có người trả cao hơn'; if (a.a > p.cash) return 'Không đủ tiền';
      A.bid = a.a; A.by = id; ev(S, 'bid', { p: id, a: a.a }); S.aucN = (S.aucN || 0) + 1; if (aucDone(S)) endAuction(S); return '';
    }
    case 'fold': { const A = S.auc; if (!A) return 'Đấu giá đã xong'; if (A.by === id || A.off.includes(id)) return 'Không bỏ được'; A.off.push(id); if (aucDone(S)) endAuction(S); return ''; }
    case 'offer': {
      if (S.phase === 'auction') return 'Chờ đấu giá xong đã';
      const t = { id: ++S.evn, a: id, b: a.b, ga: a.ga, gb: a.gb, ca: a.ca, cb: a.cb }, e = tradeErr(S, t); if (e) return e;
      S.trades = S.trades.filter(x => x.a !== id); S.trades.push(t); ev(S, 'offer', { p: id, to: a.b }); return '';
    }
    case 'yes': {
      const t = S.trades.find(x => x.id === a.id && x.b === id); if (!t) return 'Đề nghị đã hết hạn'; if (S.phase === 'auction') return 'Chờ đấu giá xong đã';
      const e = tradeErr(S, t); if (e) { S.trades = S.trades.filter(x => x !== t); return e; }
      const q = P(S, t.a); q.cash += t.cb - t.ca; p.cash += t.ca - t.cb; t.ga.forEach(j => S.own[j].o = id); t.gb.forEach(j => S.own[j].o = q.id);
      S.trades = S.trades.filter(x => x !== t); ev(S, 'deal', { p: q.id, to: id }); if (S.phase === 'debt') settle(S); return '';
    }
    case 'no': { const t = S.trades.find(x => x.id === a.id && (x.b === id || x.a === id)); if (!t) return 'Đề nghị đã hết hạn'; S.trades = S.trades.filter(x => x !== t); if (t.b === id) ev(S, 'deny', { p: id, to: t.a }); return ''; }
    case 'quit': {
      const c = cur(S) === p; bust(S, p, null);
      if (S.auc) { if (S.auc.by === id) { S.auc.by = null; S.auc.bid = 0; } }
      if (alive(S).length < 2) finish(S, alive(S)[0]?.id);
      else if (c) { S.auc = null; nextTurn(S); } else if (S.auc && aucDone(S)) endAuction(S);
      return '';
    }
  }
  if (cur(S) !== p) return 'Chưa tới lượt bạn';
  if (['roll', 'bail', 'free', 'buy', 'pass', 'end', 'bust'].includes(a.k) && a.s !== S.step) return 'Lượt đã chuyển';
  switch (a.k) {
    case 'roll': {
      if (S.phase !== 'roll') return 'Chưa được đổ';
      const d = S.dice = [1 + rnd(6), 1 + rnd(6)], n = d[0] + d[1], db = d[0] === d[1]; ev(S, 'roll', { p: id, d });
      if (p.jail) {
        if (db) { p.jail = 0; S.again = false; ev(S, 'out', { p: id }); move(S, p, n); }
        else if (p.jail >= 3) { p.jail = 0; S.again = false; S.pend = n; owe(S, null, CONFIG.bail, 'Phí thoát kẹt xe'); settle(S); }
        else { p.jail++; S.again = false; phase(S, 'end'); }
        return '';
      }
      S.dbl = db ? S.dbl + 1 : 0; S.again = db;
      if (S.dbl === 3) { toJail(S, p); phase(S, 'end'); } else move(S, p, n);
      return '';
    }
    case 'bail': if (S.phase !== 'roll' || !p.jail) return 'Không cần'; if (p.cash < CONFIG.bail) return 'Không đủ tiền'; p.cash -= CONFIG.bail; if (S.opts.pot) S.pot += CONFIG.bail; p.jail = 0; ev(S, 'out', { p: id }); phase(S, 'roll'); return '';
    case 'free': if (S.phase !== 'roll' || !p.jail || !p.free) return 'Không có thẻ'; p.free--; p.jail = 0; ev(S, 'out', { p: id }); phase(S, 'roll'); return '';
    case 'buy': { const t = TILES[p.pos]; if (S.phase !== 'buy') return 'Không mua được'; if (p.cash < t.p) return 'Không đủ tiền'; p.cash -= t.p; S.own[p.pos] = { o: id, lv: 0, m: 0 }; ev(S, 'buy', { p: id, t: p.pos, a: t.p }); after(S); return ''; }
    case 'pass': if (S.phase !== 'buy') return 'Không được'; if (S.opts.auction) startAuction(S, p.pos); else after(S); return '';
    case 'end': if (S.phase !== 'end') return 'Chưa xong lượt'; nextTurn(S); return '';
    case 'build': { if (!['roll', 'end'].includes(S.phase)) return 'Xây lúc đầu hoặc cuối lượt'; const e = canBuild(S, id, i); if (e) return e; p.cash -= GROUPS[TILES[i].g].house; o.lv++; ev(S, 'build', { p: id, t: i, l: o.lv }); return ''; }
    case 'sell': if (!o || o.o !== id || !o.lv || S.phase === 'auction') return 'Không bán được'; o.lv--; p.cash += GROUPS[TILES[i].g].house / 2; ev(S, 'sell', { p: id, t: i }); if (S.phase === 'debt') settle(S); return '';
    case 'mort': if (!o || o.o !== id || o.lv || o.m || S.phase === 'auction') return 'Không cầm được'; o.m = 1; p.cash += Math.round(TILES[i].p * CONFIG.mortgage); ev(S, 'mort', { p: id, t: i }); if (S.phase === 'debt') settle(S); return '';
    case 'redeem': { const c = Math.round(TILES[i]?.p * CONFIG.redeem); if (!o || o.o !== id || !o.m || !['roll', 'end'].includes(S.phase)) return 'Không chuộc được'; if (p.cash < c) return 'Không đủ tiền'; o.m = 0; p.cash -= c; ev(S, 'redeem', { p: id, t: i }); return ''; }
    case 'bust': { if (S.phase !== 'debt') return 'Chưa tới mức đó'; const to = S.debts[0]?.to; bust(S, p, to); S.debts = []; nextTurn(S); return ''; }
  }
  return 'Không hiểu';
}
/* Máy tự đánh. idle = người thật vắng mặt: chỉ làm việc tối thiểu, không xây. */
export function botAct(S, id, idle) {
  const p = P(S, id), s = S.step, mine = owned(S, id), lands = mine.filter(i => TILES[i].k === 'dat');
  if (S.phase === 'debt') {
    const m = mine.filter(i => !S.own[i].lv && !S.own[i].m).sort((a, b) => ownsSet(S, id, a) - ownsSet(S, id, b) || TILES[a].p - TILES[b].p)[0]; if (m != null) return { k: 'mort', t: m };
    const h = lands.filter(i => S.own[i].lv).sort((a, b) => TILES[a].p - TILES[b].p)[0]; if (h != null) return { k: 'sell', t: h };
    return { k: 'bust', s };
  }
  if (!idle && (S.phase === 'roll' || S.phase === 'end')) {
    const b = lands.filter(i => !canBuild(S, id, i) && p.cash - GROUPS[TILES[i].g].house > 220).sort((a, b) => TILES[b].p - TILES[a].p)[0]; if (b != null) return { k: 'build', t: b };
    const r = mine.find(i => S.own[i].m && p.cash > TILES[i].p + 300); if (r != null) return { k: 'redeem', t: r };
  }
  if (S.phase === 'roll') { if (p.jail && p.free) return { k: 'free', s }; if (p.jail && !idle && p.cash > 400 && S.round < 15) return { k: 'bail', s }; return { k: 'roll', s }; }
  if (S.phase === 'buy') { const c = TILES[p.pos].p, full = groupOf(p.pos).every(j => j === p.pos || S.own[j]?.o === id); return !idle && p.cash >= c && (full || p.cash - c > 90) ? { k: 'buy', s } : { k: 'pass', s }; }
  return { k: 'end', s };
}
export function botBid(S, id) {
  const A = S.auc, p = P(S, id), t = TILES[A.t], g = groupOf(A.t), full = g.every(j => j === A.t || S.own[j]?.o === id);
  const cap = Math.min(p.cash - 60, t.p * (full ? 1.6 : .65 + ((A.t * 7 + p.ch * 13) % 10) / 22)), next = A.bid + (A.bid < t.p * .5 ? 20 : 10);
  return next <= cap ? { k: 'bid', a: next } : { k: 'fold' };
}
export function botTrade(S, t) {
  const v = (id, i, other) => { const g = groupOf(i), rest = g.every(j => j === i || S.own[j]?.o === id || (other || []).includes(j)); return TILES[i].p * (S.own[i].m ? .6 : 1) * (rest ? 1.8 : 1.05); };
  const gain = t.ca + t.ga.reduce((a, i) => a + v(t.b, i, t.ga), 0), loss = t.cb + t.gb.reduce((a, i) => a + Math.max(v(t.b, i), v(t.a, i, t.gb)) * 1.1, 0);
  return gain >= loss && P(S, t.b).cash - t.cb > 50;
}
