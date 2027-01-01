/* Luật bầu cua. Cược đặt mặt nào, ra bao nhiêu con thì ăn bấy nhiêu lần; trật thì mất. Xu ảo, không đổi ra tiền. */
import { rnd } from '../shared/room.js';
export const SHAKE = 2000, OPEN = 1900, PAY = 3600;
const fresh = (S, p) => { p.cash = S.opts.cash; p.loan = 0; p.d = 0; };
const P = (S, id) => S.players.find(p => p.id === id), sum = b => b ? b.reduce((a, x) => a + x, 0) : 0;
export const bettors = S => S.players.filter(p => p.id !== S.bk);
const pickNext = (S, cur, f) => { const n = S.players.length, i = Math.max(-1, S.players.findIndex(p => p.id === cur)); for (let k = 1; k <= n; k++) { const p = S.players[(i + k) % n]; if (f(p)) return p.id; } return S.players[0].id; };
function round(S, now, wait) { S.round++; S.bets = {}; S.rdy = {}; if (S.opts.bank === 'xoay') S.bk = S.sk = pickNext(S, S.bk, p => p.on); else { S.bk = null; S.sk = pickNext(S, S.sk, p => p.on && !p.bot) || S.players[0].id; } for (const p of S.players) { p.d = 0; if (p.cash < 10) { p.cash += 500; p.loan++; S.li = (S.li || []).concat(p.id); } } S.phase = 'shake'; S.busy = now + wait; S.dl = S.busy + 10000; }
export const G = {
  id: 'baucua', name: 'Bầu Cua', max: 12, min: 1, bots: true, late: true, opts: { cash: 1000, secs: 20, bank: 'may', rounds: 0 },
  options: [['bank', 'Làm cái', [['may', 'Máy làm cái'], ['xoay', 'Xoay vòng']]], ['cash', 'Xu khởi đầu', [[500, '500'], [1000, '1,000'], [5000, '5,000']]], ['secs', 'Giờ đặt cược', [[12, '12 giây'], [20, '20 giây'], [40, '40 giây']]], ['rounds', 'Số ván', [[0, 'Không giới hạn'], [10, '10 ván'], [20, '20 ván']]]],
  init(S) { S.players.forEach(p => fresh(S, p)); Object.assign(S, { round: 0, hist: [], dice: null, sk: null, bk: null, li: [] }); round(S, Date.now(), 600); },
  join: fresh,
  gone(S, id) { delete S.bets?.[id]; if (S.sk === id) S.sk = S.host; if (S.bk === id) S.bk = null; },
  claim(S, a, b) { for (const k of ['bets', 'rdy']) if (S[k]?.[a] !== undefined) { S[k][b] = S[k][a]; delete S[k][a]; } if (S.sk === a) S.sk = b; if (S.bk === a) S.bk = b; },
  act(S, id, a, R) {
    const n = Date.now(), p = P(S, id);
    switch (a.k) {
      case 'shake': if (S.phase !== 'shake' || (S.sk !== id && a.auto !== 1)) return 'Chưa tới lượt xóc'; if (n < S.busy - 400) return 'Chờ một chút'; R.emit('shake', { p: S.sk }); S.li = []; S.phase = 'bet'; S.busy = n + SHAKE; S.dl = S.busy + S.opts.secs * 1000; return '';
      case 'bet': { if (S.phase !== 'bet') return 'Hết giờ đặt'; if (S.bk === id) return 'Bạn đang làm cái'; const b = a.b; if (!Array.isArray(b) || b.length !== 6 || b.some(x => !Number.isInteger(x) || x < 0 || x % 10)) return 'Cược không hợp lệ'; if (sum(b) > p.cash) return 'Không đủ xu'; S.bets[id] = b; delete S.rdy[id]; return ''; }
      case 'ready': if (S.phase !== 'bet') return ''; S.rdy[id] = 1; return '';
      case 'open': {
        if (S.phase !== 'open' || (S.sk !== id && a.auto !== 1)) return 'Chưa tới lúc mở'; const d = S.dice = [rnd(6), rnd(6), rnd(6)]; let bk = 0;
        for (const q of S.players) { const b = S.bets[q.id]; q.d = b ? b.reduce((s, x, k) => s + (x ? x * (d.filter(v => v === k).length || -1) : 0), 0) : 0; q.cash += q.d; bk -= q.d; }
        const B = S.bk && P(S, S.bk); if (B) { B.d = Math.max(-B.cash, bk); B.cash += B.d; } S.hist = [...S.hist, d].slice(-12); R.emit('open', { d, p: S.sk, b: S.bets }); S.phase = 'show'; S.busy = n + OPEN + PAY; S.dl = 0; return '';
      }
      case 'end': if (id !== S.host) return 'Chỉ chủ phòng kết ván'; S.phase = 'over'; S.dl = 0; R.emit('over', {}); return '';
    }
    return 'Không hiểu';
  },
  resume(S, n) { S.busy = n; },
  tick(S, n, R) {
    const sk = P(S, S.sk), auto = !sk || sk.bot || !sk.on;
    if (S.phase === 'shake') { if ((auto && n > S.busy + 1300) || n > S.dl) { this.act(S, S.sk, { k: 'shake', auto: 1 }, R); return true; } }
    else if (S.phase === 'bet') {
      let ch = false; if (n > S.busy + 600) for (const p of bettors(S)) if (p.bot && !S.rdy[p.id] && Math.random() < .09) { const b = S.bets[p.id] || Array(6).fill(0), left = p.cash - sum(b), hot = S.hist.length && Math.random() < .4 ? S.hist.at(-1)[rnd(3)] : rnd(6), a = [10, 20, 50, 100][rnd(left > 800 ? 4 : left > 300 ? 3 : 2)]; if (left >= a) b[hot] += a; S.bets[p.id] = b; if (left < a || Math.random() < .42) S.rdy[p.id] = 1; ch = true; }
      if (n > S.dl || (n > S.busy && bettors(S).every(p => S.rdy[p.id] || !p.on))) { S.phase = 'open'; S.busy = n + 500; S.dl = n + 9000; return true; } return ch;
    }
    else if (S.phase === 'open') { if ((auto && n > S.busy + 1400) || n > S.dl) { this.act(S, S.sk, { k: 'open', auto: 1 }, R); return true; } }
    else if (S.phase === 'show' && n > S.busy) { if (S.opts.rounds && S.round >= S.opts.rounds) { S.phase = 'over'; R.emit('over', {}); } else round(S, n, 300); return true; }
    return false;
  }
};
