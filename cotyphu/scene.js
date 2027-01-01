/* Bàn cờ 3D: mọi hình dựng bằng code, không dùng ảnh ngoài. */
import * as T from 'three';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { TILES, GROUPS } from './rules.js';
export const PCOL = ['#e8503a', '#2f7fd8', '#35a853', '#f4b41a', '#8d55cf', '#f27fb2', '#1fb5ad', '#8a5a38'];
export const CHARS = ['Ly cà phê', 'Tàu buồm', 'Vịt con', 'Bánh mì', 'Mèo thần tài', 'Tôm hùm', 'Xe máy', 'Nón lá'];
const INK = '#1d2b45';

/* Gom nhiều khối màu thành một lưới duy nhất để điện thoại chạy nhẹ */
class Kit {
  constructor() { this.g = []; }
  add(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1');
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)));
    g.computeVertexNormals(); const c = new T.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3)); this.g.push(g); return this;
  }
  box(c, x, y, z, w, h, d, ry = 0) { return this.add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, 0, ry); }
  cyl(c, x, y, z, r1, r2, h, n = 10) { return this.add(new T.CylinderGeometry(r1, r2, h, n), c, x, y + h / 2, z); }
  ball(c, x, y, z, r, sx = 1, sy = 1, sz = 1) { return this.add(new T.IcosahedronGeometry(r, 1), c, x, y, z, 0, 0, 0, sx, sy, sz); }
  roof(c, x, y, z, w, h, d, ry = 0) { const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return this.add(g, c, x, y, z, 0, ry); }
  mesh(outline) {
    const geo = mergeGeometries(this.g), m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
    if (outline) { const o = new T.Mesh(mergeGeometries(this.g.map(g => { const q = g.clone(); q.computeBoundingBox(); const c = q.boundingBox.getCenter(new T.Vector3()), s = q.boundingBox.getSize(new T.Vector3()); q.translate(-c.x, -c.y, -c.z); q.scale(1 + outline / Math.max(s.x, .08), 1 + outline / Math.max(s.y, .08), 1 + outline / Math.max(s.z, .08)); q.translate(c.x, c.y, c.z); return q; })), ink); m.add(o); }
    return m;
  }
}
const mat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8 });
const ink = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });

function token(ch) {
  const k = new Kit(), c = PCOL[ch]; k.cyl(c, 0, 0, 0, .46, .52, .14, 18);
  const y = .14;
  if (ch === 0) { k.cyl('#5a3420', 0, y, 0, .3, .22, .62, 14).cyl('#fff3dc', 0, y + .6, 0, .33, .31, .17, 14).cyl('#ffffff', 0, y + .77, 0, .36, .36, .06, 14).cyl(c, .1, y + .7, .05, .035, .035, .5, 6).box(c, 0, y + .2, .2, .3, .22, .1); }
  if (ch === 1) { k.add(new T.CylinderGeometry(.24, .12, .8, 6), '#9a5b33', 0, y + .2, 0, 0, 0, Math.PI / 2, 1, 1, 1).cyl('#6b3f22', 0, y + .25, 0, .03, .03, .95, 6); k.add(new T.ConeGeometry(.34, .75, 3), '#fffaf0', .03, y + .75, .02, 0, .5, 0, 1, 1, .35).box(c, .1, y + 1.1, 0, .24, .12, .03); }
  if (ch === 2) { k.ball('#ffd23e', 0, y + .28, 0, .32, 1, .85, 1.15).ball('#ffd23e', 0, y + .7, .14, .24).add(new T.ConeGeometry(.1, .22, 6), '#f07f22', 0, y + .67, .42, Math.PI / 2).ball(INK, .1, y + .77, .33, .04).ball(INK, -.1, y + .77, .33, .04).ball('#f2b81f', .28, y + .32, -.05, .17, .4, .8, 1.2).ball('#f2b81f', -.28, y + .32, -.05, .17, .4, .8, 1.2); }
  if (ch === 3) { k.ball('#d98a3a', 0, y + .38, 0, .3, 1.75, .8, .85).ball('#7cc04b', 0, y + .5, .1, .25, 1.75, .45, .8).box('#f0785a', 0, y + .5, .2, .7, .07, .14).box('#fff6e0', .1, y + .56, .18, .5, .05, .1).ball('#e6a050', 0, y + .62, -.02, .26, 1.75, .6, .8); }
  if (ch === 4) { k.ball('#fffaf2', 0, y + .32, 0, .32, 1, 1.05, .9).ball('#fffaf2', 0, y + .78, .03, .28).add(new T.ConeGeometry(.1, .2, 4), '#fffaf2', .17, y + 1.04, 0).add(new T.ConeGeometry(.1, .2, 4), '#fffaf2', -.17, y + 1.04, 0).ball('#fffaf2', .32, y + .82, .08, .1, 1, 1.9, 1).cyl('#e0402f', 0, y + .53, .02, .26, .26, .07, 12).ball('#f5c02c', 0, y + .5, .27, .08).ball(INK, .1, y + .82, .28, .035).ball(INK, -.1, y + .82, .28, .035).ball('#f27f8c', 0, y + .74, .31, .03).cyl('#f5c02c', -.08, y + .12, .28, .12, .12, .28, 8); }
  if (ch === 5) { const r = '#e23b2e'; k.ball(r, 0, y + .22, -.05, .24, .9, .7, 1.7).ball(r, .36, y + .34, .34, .17, 1, .6, 1.5).ball(r, -.36, y + .34, .34, .17, 1, .6, 1.5).ball('#c02c22', 0, y + .2, -.45, .2, 1.3, .4, .7).cyl(r, .12, y + .3, .25, .025, .025, .26, 5).cyl(r, -.12, y + .3, .25, .025, .025, .26, 5).ball('#fff', .12, y + .6, .25, .07).ball('#fff', -.12, y + .6, .25, .07).ball(INK, .12, y + .61, .3, .035).ball(INK, -.12, y + .61, .3, .035); }
  if (ch === 6) { for (const z of [.33, -.33]) k.add(new T.CylinderGeometry(.18, .18, .1, 12), INK, 0, y + .18, z, 0, 0, Math.PI / 2); k.box(c, 0, y + .22, -.2, .24, .28, .5).box('#5b3a29', 0, y + .5, -.2, .22, .08, .46).box(c, 0, y + .18, .1, .22, .07, .3).box(c, 0, y + .2, .3, .24, .5, .09).box('#e9eef2', 0, y + .72, .28, .52, .05, .06).ball('#fff3b0', 0, y + .62, .36, .08); }
  if (ch === 7) { k.cyl('#fbe3c4', 0, y + .28, 0, .17, .2, .3, 10).cyl(c, 0, y, 0, .2, .32, .36, 10).ball('#fbd3a8', 0, y + .6, 0, .2).add(new T.ConeGeometry(.5, .36, 16), '#f0d592', 0, y + .88, 0).ball(INK, .07, y + .6, .18, .03).ball(INK, -.07, y + .6, .18, .03); }
  return k.mesh(.05);
}
const house = lv => { const k = new Kit(); if (lv < 5) { for (let i = 0; i < lv; i++) { const x = (i - (lv - 1) / 2) * .44; k.box('#fff4dd', x, 0, 0, .32, .26, .36).roof('#d8432f', x, .26, 0, .42, .24, .44).box('#6b3f22', x, 0, .18, .09, .15, .03); } } else { k.box('#f7e6c0', 0, 0, 0, 1.1, .3, .5).box('#ffcf4a', 0, .3, 0, .62, .8, .42).box('#fff4dd', 0, 1.1, 0, .44, .35, .34).add(new T.ConeGeometry(.26, .5, 4), '#d8432f', 0, 1.7, 0, 0, Math.PI / 4); for (let r = 0; r < 3; r++) for (const x of [-.17, 0, .17]) k.box('#3a6ea8', x, .38 + r * .24, .21, .1, .14, .02); } return k.mesh(.03); };

export const isCorner = i => i % 10 === 0;
export function tileXZ(i) {
  const s = i / 10 | 0, k = i % 10, u = k ? 10 - 2 * k : 10.5;
  return s === 0 ? [u, 10.5] : s === 1 ? [-10.5, u] : s === 2 ? [-u, -10.5] : [10.5, -u];
}
const inward = i => [[0, -1], [1, 0], [0, 1], [-1, 0]][i / 10 | 0];

function boardTexture(max) {
  const N = Math.min(3072, max), c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), U = N / 24; x.scale(U, U);
  const F = (s, w = 800) => `${w} ${s}px "Baloo 2",sans-serif`;
  x.fillStyle = '#7cc46a'; x.fillRect(0, 0, 24, 24);
  for (let i = 0; i < 260; i++) { x.fillStyle = i % 2 ? '#74bd62' : '#86cc73'; x.beginPath(); x.ellipse(3.5 + Math.random() * 17, 3.5 + Math.random() * 17, .5, .3, 0, 0, 7); x.fill(); }
  const text = (s, X, Y, w, size, col = INK) => { x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(1, 800); const m = x.measureText(s).width; const z = Math.min(size, w / m); x.font = F(z, 800); x.fillText(s, X, Y); };
  const two = (s, X, Y, w, size, col) => { const p = s.split(' '); if (p.length < 2 || s.length < 8) return text(s, X, Y, w, size, col); let b = 1, d = 99; for (let i = 1; i < p.length; i++) { const q = Math.abs(p.slice(0, i).join(' ').length - p.slice(i).join(' ').length); if (q < d) { d = q; b = i; } } text(p.slice(0, b).join(' '), X, Y - size * .48, w, size, col); text(p.slice(b).join(' '), X, Y + size * .48, w, size, col); };
  TILES.forEach((t, i) => {
    const [cx, cz] = tileXZ(i), s = i / 10 | 0, cr = isCorner(i), w = cr ? 3 : s % 2 ? 3 : 2, h = cr ? 3 : s % 2 ? 2 : 3, X = cx + 12 - w / 2, Y = cz + 12 - h / 2, mx = X + w / 2, my = Y + h / 2;
    x.fillStyle = t.k === 'dat' ? '#fff6e3' : t.k === 'ga' ? '#dfe7ef' : t.k === 'the' ? (t.d === 'co' ? '#ffd9a8' : '#cfe9f7') : t.k === 'thue' ? '#f4cfc8' : t.k === 'cty' ? '#e6f0c8' : ['#ffcf4a', '#b9c0c9', '#f0a25a', '#cfe4f5'][s]; x.fillRect(X, Y, w, h);
    let ax = mx, ay = my, aw = w - .24;
    if (t.g) { const [ix, iz] = inward(i), B = .72; x.fillStyle = GROUPS[t.g].c; x.strokeStyle = INK; x.lineWidth = .07; const r = ix ? [ix > 0 ? X + w - B : X, Y, B, h] : [X, iz > 0 ? Y + h - B : Y, w, B]; x.fillRect(...r); x.strokeRect(...r); ax -= ix * B / 2; ay -= iz * B / 2; aw -= Math.abs(ix) * B; }
    if (t.k === 'dat') { two(t.n, ax, ay - .2, aw, .5); text('$' + t.p, ax, ay + .62, aw, .44, '#8a4b1f'); }
    else {
      const I = (dx, dy, z) => { x.save(); x.translate(ax + dx, ay + dy); x.scale(z, z); x.lineWidth = .09; x.strokeStyle = INK; x.lineJoin = 'round'; }, O = () => x.restore(), fs = f => { x.fillStyle = f; x.fill(); x.stroke(); };
      if (t.k === 'ga') { I(0, -.5 + (s % 2 ? .12 : 0), s % 2 ? .62 : .85); x.beginPath(); x.roundRect(-.5, -.5, 1, .95, .2); fs('#d8352a'); x.beginPath(); x.roundRect(-.36, -.34, .72, .36, .06); fs('#bfe6f7'); for (const q of [-.28, .28]) { x.beginPath(); x.arc(q, .25, .09, 0, 7); fs('#fff3b0'); } O(); two(t.n.replace('Ga ', ''), ax, ay + (s % 2 ? .35 : .42), aw, .38); if (!(s % 2)) text('$200', ax, ay + 1.15, aw, .36, '#8a4b1f'); }
      if (t.k === 'cty') { I(0, s % 2 ? -.5 : -.55, s % 2 ? .6 : .8); x.beginPath(); if (t.i === 'dien') { x.moveTo(.12, -.55); x.lineTo(-.34, .1); x.lineTo(-.02, .1); x.lineTo(-.12, .55); x.lineTo(.34, -.12); x.lineTo(.04, -.12); x.closePath(); fs('#ffd02e'); } else { x.moveTo(0, -.55); x.bezierCurveTo(.6, .15, .4, .5, 0, .5); x.bezierCurveTo(-.4, .5, -.6, .15, 0, -.55); fs('#45a7e6'); } O(); if (s % 2) { text(t.n, ax, ay + .18, aw, .42); text('$150', ax, ay + .66, aw, .38, '#8a4b1f'); } else { two(t.n, ax, ay + .4, aw, .38); text('$150', ax, ay + 1.15, aw, .36, '#8a4b1f'); } }
      if (t.k === 'the') { I(0, -.28, s % 2 ? .75 : 1); x.rotate(-.12); x.beginPath(); x.roundRect(-.42, -.6, .84, 1.15, .12); fs(t.d === 'co' ? '#f0762e' : '#2d86c9'); x.fillStyle = '#fff'; x.font = F(.95); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t.d === 'co' ? '?' : '!', 0, .03); O(); text(t.n, ax, ay + (s % 2 ? .62 : .85), aw, .44); }
      if (t.k === 'thue') { two(t.n, ax, ay - .35, aw, .46); text('-$' + t.a, ax, ay + .65, aw, .5, '#c0281c'); }
      if (cr) {
        if (s === 0) { I(0, -.3, 1.3); x.beginPath(); x.moveTo(.7, -.2); x.lineTo(0, -.2); x.lineTo(0, -.5); x.lineTo(-.75, 0); x.lineTo(0, .5); x.lineTo(0, .2); x.lineTo(.7, .2); x.closePath(); fs('#e2483d'); O(); text(t.n, ax, ay + .7, 2.7, .58); text('+$200', ax, ay + 1.17, 2.4, .42, '#8a4b1f'); }
        if (s === 1) { x.fillStyle = '#596372'; x.fillRect(X, Y + .35, w, 1.5); x.fillStyle = '#ffe27a'; for (let q = 0; q < 4; q++) x.fillRect(X + .2 + q * .75, Y + 1.05, .4, .09);[['#e2483d', .3, .5], ['#3fa65a', 1.25, .5], ['#f6cc33', 2.1, .5], ['#6cc6ea', .7, 1.25], ['#fff', 1.7, 1.25]].forEach(([f, a, b]) => { x.beginPath(); x.roundRect(X + a, Y + b, .7, .42, .12); x.lineWidth = .06; x.strokeStyle = INK; x.fillStyle = f; x.fill(); x.stroke(); }); text(t.n, ax, ay + .88, 2.7, .5); }
        if (s === 2) { text(t.n, ax, ay - 1, 2.7, .56); text('Nghỉ chân', ax, ay + .85, 2.5, .42, '#8a3d12'); text('hốt hũ tip', ax, ay + 1.22, 2.5, .36, '#8a3d12'); I(0, -.05, .75); x.beginPath(); x.moveTo(-.45, -.6); x.lineTo(.45, -.6); x.lineTo(.3, .6); x.lineTo(-.3, .6); x.closePath(); fs('#5a3420'); x.beginPath(); x.roundRect(-.52, -.72, 1.04, .34, .12); fs('#fff8ea'); O(); }
        if (s === 3) { I(0, -.35, 1.1); x.lineWidth = .13; x.strokeStyle = '#3c7fb5'; for (let q = 0; q < 3; q++) { x.save(); x.rotate(q * Math.PI / 3); x.beginPath(); x.moveTo(0, -.75); x.lineTo(0, .75); for (const v of [-1, 1]) { x.moveTo(-.2, v * .7); x.lineTo(0, v * .48); x.lineTo(.2, v * .7); } x.stroke(); x.restore(); } O(); text(t.n, ax, ay + .8, 2.7, .56); text('ra I-93 đứng', ax, ay + 1.2, 2.4, .36, '#2a5b86'); }
      }
    }
    x.strokeStyle = INK; x.lineWidth = .08; x.strokeRect(X, Y, w, h);
  });
  x.strokeStyle = INK; x.lineWidth = .14; x.strokeRect(3, 3, 18, 18);
  /* vịnh, đường, sân đổ xúc xắc */
  x.fillStyle = '#4fb3d3'; x.strokeStyle = '#f4e3b4'; x.lineWidth = .35; x.beginPath(); x.moveTo(21, 6); x.bezierCurveTo(17, 7, 18, 10, 16, 11.4); x.bezierCurveTo(15, 13, 18, 14, 17.5, 16); x.bezierCurveTo(17.4, 18, 19, 19, 21, 19); x.closePath(); x.save(); x.clip(); x.fill(); x.stroke(); x.restore();
  x.strokeStyle = '#8f98a3'; x.lineWidth = .75; x.beginPath(); x.moveTo(3.1, 11.8); x.bezierCurveTo(8, 11, 12, 12.6, 15.4, 11.6); x.moveTo(8, 3.1); x.bezierCurveTo(8.6, 7, 7.4, 10, 8.4, 11.6); x.stroke(); x.strokeStyle = '#ffe27a'; x.lineWidth = .07; x.setLineDash([.35, .35]); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#f3dfb5'; x.strokeStyle = INK; x.lineWidth = .1; x.beginPath(); x.ellipse(10.2, 16.4, 5.6, 3.3, 0, 0, 7); x.fill(); x.stroke(); x.strokeStyle = '#d9b97c'; x.lineWidth = .08; x.beginPath(); x.ellipse(10.2, 16.4, 5.1, 2.9, 0, 0, 7); x.stroke();
  text('TỶ PHÚ BOSTON', 10.2, 18.35, 6.4, .8, '#c9a05a');
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function decor() {
  const k = new Kit(), win = (x, y, z, w, h, c = '#9fd3ea') => k.box(c, x, y, z, w, h, .04);
  const tower = (x, z, w, d, h, c, wc) => { k.box(c, x, 0, z, w, h, d); for (let y = .35; y < h - .3; y += .5) for (let u = -w / 2 + .25; u < w / 2 - .1; u += .36) win(x + u, y, z + d / 2, .2, .28, wc); };
  tower(-1.2, -6.1, 1.5, 1.1, 3.1, '#3f7fae', '#a8e0f5'); tower(.8, -5.5, 1.4, 1.2, 2.7, '#8c98a6'); k.box('#c9d1d8', .8, 2.7, -5.5, .8, .35, .7).cyl('#e2483d', .8, 3, -5.5, .03, .05, .9, 5);
  tower(2.6, -6, 1.2, 1.1, 2.2, '#c77b58', '#ffe9a8'); tower(-2.9, -5.2, 1.1, 1, 2.2, '#dcb88a', '#7f5a3c');
  k.box('#e8dcc0', 1.9, 0, -3.5, 1.5, .8, 1).box('#e8dcc0', 1.9, .8, -3.5, .7, 1.7, .7).add(new T.ConeGeometry(.55, .9, 4), '#4f8f86', 1.9, 2.95, -3.5, 0, Math.PI / 4).cyl('#fff', 1.9, 1.9, -3.14, .24, .24, .02, 12); k.add(new T.CylinderGeometry(.24, .24, .05, 14), '#fffbe8', 1.9, 2.05, -3.14, Math.PI / 2);
  /* dãy nhà gạch */
  ['#b5523b', '#c96a4a', '#a8483a', '#d08a5c', '#b85f45'].forEach((c, i) => { const x = -7.9 + i * .78; k.box(c, x, 0, -2.2, .74, 1.15 + (i % 2) * .2, .8).box('#5a3b30', x, 1.15 + (i % 2) * .2, -2.2, .78, .1, .86).box('#3b2a24', x, 0, -1.79, .18, .36, .03); for (const y of [.5, .85]) for (const u of [-.18, .18]) win(x + u, y, -1.79, .16, .2, '#ffe9a8'); });
  /* nhà ba tầng kiểu Dorchester */
  [['#7fb7d6', -7.6], ['#f0d27a', -6.4], ['#9cc68a', -5.2]].forEach(([c, x]) => { k.box(c, x, 0, -5.6, .85, 1.5, .9).box('#fff', x, 1.5, -5.6, 1, .1, 1.05).box('#fff', x, .45, -5.05, .8, .06, .3).box('#fff', x, .95, -5.05, .8, .06, .3); for (const u of [-.36, .36]) k.box('#fff', x + u, 0, -4.93, .06, 1.5, .06); for (const y of [.1, .6, 1.08]) win(x, y, -5.14, .3, .28, '#5f4636'); });
  /* quán Saigonesee */
  k.box('#f6ead0', -7, 0, 1.3, 1.9, .95, 1.3).box('#8a3d12', -7, .95, 1.3, 2.05, .14, 1.45).box('#4a2c1a', -7.5, 0, 1.96, .34, .62, .04); win(-6.7, .25, 1.96, .8, .42); for (let i = 0; i < 6; i++) k.add(new T.BoxGeometry(.33, .05, .5), i % 2 ? '#fff6e3' : '#d8432f', -7.83 + i * .33, .78, 2.16, .45);
  k.cyl('#5a3420', -7, 1.09, 1.3, .3, .2, .55, 12).cyl('#fff3dc', -7, 1.6, 1.3, .33, .31, .16, 12); k.cyl('#c98a4b', -5.7, 0, 2.3, .25, .25, .04, 10).cyl('#6b4a33', -5.7, 0, 2.3, .03, .03, .35, 5).cyl('#c98a4b', -5.7, .33, 2.3, .24, .24, .05, 10).cyl('#6b4a33', -5.7, .33, 2.3, .02, .02, .5, 5).add(new T.ConeGeometry(.5, .24, 8), '#e2483d', -5.7, .9, 2.3);
  /* cầu dây văng */
  for (const x of [4.9, 7.3]) { for (const v of [-.35, .35]) k.add(new T.BoxGeometry(.14, 2.1, .14), '#f4f1e8', x, 1.05, -2 + v, v > 0 ? -.3 : .3); k.add(new T.ConeGeometry(.12, .5, 4), '#f4f1e8', x, 2.25, -2); for (let i = 1; i < 5; i++) for (const d of [-1, 1]) { const dx = d * i * .28, l = Math.hypot(dx, 1.7 - i * .08); k.add(new T.CylinderGeometry(.012, .012, l, 3), '#fff', x + dx / 2, 1.1, -2, 0, 0, Math.atan2(dx, 1.7)); } } k.box('#8f98a3', 6.1, .32, -2, 5.6, .12, .8);
  /* cây, thuyền thiên nga, hải đăng */
  const tree = (x, z, s = 1, c = '#3f9a4c') => { k.cyl('#7a4e2c', x, 0, z, .05 * s, .07 * s, .35 * s, 5).ball(c, x, .6 * s, z, .34 * s).ball(c, x + .15 * s, .85 * s, z, .22 * s); };
  [[-8.3, -.4], [-4.9, -.9, .9], [-3.3, -3, 1.1, '#e08a2e'], [-4.4, -3.4, .9, '#d8553a'], [-2.3, -2.4, .9], [-.9, -3, 1.1, '#e0a52e'], [.1, -2.2, .8], [-8.3, 3.6], [-7.8, 7.6, 1.1], [-8.3, 6.2, .8, '#e08a2e'], [3.9, -4.3, .9], [4.3, 7.9, .9], [3, 8.2, .8, '#d8553a'], [-8.2, -7.6, .9], [-3.9, -7.4, 1], [4.6, -7.5, 1.1], [7.9, -7.4, .9], [6.2, -7.8, .8]].forEach(a => tree(...a));
  k.cyl('#fff8ea', 7.6, 0, 7.5, .26, .36, 1.3, 10).cyl('#e2483d', 7.6, .45, 7.5, .32, .34, .28, 10).cyl('#ffe27a', 7.6, 1.3, 7.5, .2, .2, .25, 8).add(new T.ConeGeometry(.3, .28, 8), '#e2483d', 7.6, 1.69, 7.5);
  return k.mesh();
}

export class Board {
  constructor(canvas) {
    this.cv = canvas; const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = T.NoToneMapping;
    const s = this.s = new T.Scene(); s.background = new T.Color('#2a93a6'); s.fog = new T.Fog('#2a93a6', 60, 130);
    s.add(new T.HemisphereLight('#fff8ea', '#8fb0a0', 1.9)); const d = new T.DirectionalLight('#ffe9c4', 2.3); d.position.set(-14, 26, 12); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); Object.assign(d.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 5, far: 60 }); d.shadow.bias = -.0006; d.shadow.normalBias = .03; s.add(d);
    const top = new T.Mesh(new T.PlaneGeometry(24, 24), new T.MeshStandardMaterial({ map: boardTexture(r.capabilities.maxTextureSize), roughness: .9 })); top.rotation.x = -Math.PI / 2; top.position.y = .005; top.receiveShadow = true; s.add(top);
    const base = new Kit().box('#8a5230', 0, -1, 0, 25.2, .96, 25.2).box('#5f3519', 0, -1.3, 0, 26, .3, 26); for (const v of [-12.3, 12.3]) base.box('#a8683c', v, -.2, 0, .6, .34, 25.2).box('#a8683c', 0, -.2, v, 25.2, .34, .6); s.add(base.mesh(), decor());
    /* mặt nước quanh bàn */
    const w = new Kit().box('#2a93a6', 0, -1.7, 0, 200, .3, 200); for (let i = 0; i < 60; i++) { const a = Math.random() * 7, q = 20 + Math.random() * 30; w.box('#5fbccb', Math.cos(a) * q, -1.4, Math.sin(a) * q, 1 + Math.random() * 2, .02, .12); } const wm = w.mesh(); wm.castShadow = false; s.add(wm);
    this.cam = new T.PerspectiveCamera(32, 1, 1, 200); this.tg = new T.Vector3(0, 0, 0); this.to = new T.Vector3(); this.ds = 60; this.dto = 60; this.follow = null; this.tok = {}; this.hs = {}; this.fl = {}; this.anims = new Set(); this.dirty = 3;
    this.hl = new T.Mesh(new T.RingGeometry(.62, .78, 28), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .9 })); this.hl.rotation.x = -Math.PI / 2; this.hl.visible = false; s.add(this.hl);
    this.dice = [0, 1].map(() => { const m = new T.Mesh(new T.BoxGeometry(1.15, 1.15, 1.15), [1, 6, 2, 5, 3, 4].map(n => this.face(n))); m.castShadow = true; s.add(m); return m; }); this.dice[0].position.set(-3, .6, 4); this.dice[1].position.set(-.9, .6, 4.6); this.dice[1].rotation.y = .5;
    this.input(); new ResizeObserver(() => this.size()).observe(canvas.parentElement); this.size(); this.overview(true); let last = performance.now(), fr = 0;
    const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; fr++; for (const f of this.anims) f(dt); const k = 1 - Math.exp(-dt * 5); const mv = this.tg.distanceTo(this.to) + Math.abs(this.ds - this.dto); this.tg.lerp(this.to, k); this.ds += (this.dto - this.ds) * k; const c = this.curTok; if (c && !this.anims.size) { c.position.y = Math.abs(Math.sin(t / 260)) * .16; } if (c) { this.hl.position.set(c.position.x, .03, c.position.z); this.hl.scale.setScalar(c.scale.x * (1 + .08 * Math.sin(t / 200))); }
      if (this.anims.size || mv > .004 || this.dirty > 0 || (c && fr % 2)) { this.dirty--; const e = .98; this.cam.position.set(this.tg.x, this.tg.y + Math.sin(e) * this.ds, this.tg.z + Math.cos(e) * this.ds); this.cam.lookAt(this.tg); r.render(s, this.cam); } }; requestAnimationFrame(loop);
  }
  face(n) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fffdf5'; x.fillRect(0, 0, 128, 128); x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(2, 2, 124, 124); x.fillStyle = n === 1 || n === 4 ? '#d8352a' : INK; const q = [32, 64, 96]; const P = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [0, 2], [2, 0], [2, 2]], 5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }[n]; for (const [a, b] of P) { x.beginPath(); x.arc(q[a], q[b], n === 1 ? 19 : 13, 0, 7); x.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({ map: t, roughness: .5 }); }
  size() { const p = this.cv.parentElement, w = p.clientWidth || 300, h = p.clientHeight || 300; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.full = Math.max(25.5 / (2 * Math.tan(Math.PI * 16 / 180) * Math.min(w / h, 99)) + 4, 47); if (this.ov) this.dto = this.full; this.dirty = 3; }
  overview(now) { this.ov = true; this.to.set(0, 0, .6); this.dto = this.full || 60; if (now) { this.tg.copy(this.to); this.ds = this.dto; } this.dirty = 3; }
  near(x, z) { this.ov = false; const lim = 9.5; this.to.set(Math.max(-lim, Math.min(lim, x * .86)), 0, Math.max(-lim, Math.min(lim, z * .72))); this.dto = Math.max(20, 11 / (2 * Math.tan(Math.PI * 16 / 180) * Math.min(1, this.cam.aspect))); }
  input() {
    const cv = this.cv, ps = new Map(); let moved = 0, pd = 0;
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch { } ps.set(e.pointerId, [e.clientX, e.clientY]); if (ps.size === 1) moved = 0; pd = 0; });
    cv.addEventListener('pointermove', e => { const o = ps.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy); ps.set(e.pointerId, [e.clientX, e.clientY]); if (moved < 7) return; this.ov = false; this.auto = false; this.onfree?.();
      if (ps.size === 1) { const k = this.ds * 2 * Math.tan(Math.PI * 16 / 180) / cv.clientHeight; this.to.x = Math.max(-11, Math.min(11, this.to.x - dx * k)); this.to.z = Math.max(-11, Math.min(11, this.to.z - dy * k * 1.2)); this.tg.copy(this.to); } else { const [a, b] = [...ps.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) this.zoom(pd / d); pd = d; } this.dirty = 2; });
    const up = e => { if (ps.size === 1 && moved < 7 && e.type === 'pointerup') this.pick(e); ps.delete(e.pointerId); pd = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); this.ov = false; this.auto = false; this.onfree?.(); this.zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  }
  zoom(k) { this.dto = this.ds = Math.max(13, Math.min((this.full || 60) * 1.1, this.dto * k)); this.dirty = 2; }
  pick(e) { const b = this.cv.getBoundingClientRect(), v = new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), rc = new T.Raycaster(); rc.setFromCamera(v, this.cam); const p = rc.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3()); if (!p) return; const i = TILES.findIndex((t, i) => { const [x, z] = tileXZ(i), s = i / 10 | 0, w = isCorner(i) || s % 2 ? 1.5 : 1, h = isCorner(i) || !(s % 2) ? 1.5 : 1; return Math.abs(p.x - x) <= w && Math.abs(p.z - z) <= h; }); if (i >= 0) this.ontile?.(i); }
  anim(dur, f) { return new Promise(res => { let t = 0; const g = dt => { t += dt; const k = Math.min(1, t / dur); f(k); if (k === 1) { this.anims.delete(g); this.dirty = 2; res(); } }; this.anims.add(g); }); }
  /* chỗ đứng khi nhiều quân chung một ô */
  spot(i, n, k) { const [x, z] = tileXZ(i); if (n < 2) return [x, z, 1]; const s = i / 10 | 0, tall = isCorner(i) || !(s % 2), cr = isCorner(i); const cols = cr ? 3 : tall ? 2 : 3, rows = Math.ceil(n / cols), w = cr ? .95 : tall ? .9 : .9, h = cr ? .95 : tall ? .7 : .62; return [x + (k % cols - (Math.min(n, cols) - 1) / 2) * w, z + ((k / cols | 0) - (rows - 1) / 2) * h, n > 4 ? .66 : .78]; }
  arrange(pl, skip) { const at = {}; pl.filter(p => !p.out).forEach(p => (at[p.pos] ??= []).push(p)); for (const i in at) at[i].forEach((p, k) => { const m = this.tok[p.id]; if (!m || p.id === skip) return; const [x, z, s] = this.spot(+i, at[i].length, k); m.position.set(x, 0, z); m.scale.setScalar(s); }); this.dirty = 2; }
  sync(S) {
    for (const p of S.players) { if (!this.tok[p.id] || this.tok[p.id].ch !== p.ch) { if (this.tok[p.id]) this.s.remove(this.tok[p.id]); const m = token(p.ch); m.ch = p.ch; this.tok[p.id] = m; this.s.add(m); } this.tok[p.id].visible = !p.out; }
    for (const id in this.tok) if (!S.players.some(p => p.id === id)) { this.s.remove(this.tok[id]); delete this.tok[id]; }
    this.arrange(S.players);
    for (let i = 0; i < 40; i++) {
      const o = S.own?.[i], [x, z] = tileXZ(i), [ix, iz] = inward(i), key = o ? P(S, o.o) + (o.m ? 'm' : '') : ''; 
      if (this.fl[i]?.key !== key) { if (this.fl[i]) this.s.remove(this.fl[i]); delete this.fl[i]; if (o) { const c = PCOL[P(S, o.o)], k = new Kit(); k.box(c, 0, 0, 0, ix ? .26 : 1.84, .16, ix ? 1.84 : .26); if (!o.m) k.cyl('#fff', ix ? 0 : .78, 0, ix ? .78 : 0, .03, .03, .85, 5).box(c, (ix ? 0 : .78) - .22, .55, ix ? .78 : 0, .42, .28, .04); const m = k.mesh(.03); m.position.set(x - ix * 1.34, 0, z - iz * 1.34); m.key = key; this.fl[i] = m; this.s.add(m); } }
      const lv = o?.lv || 0; if ((this.hs[i]?.lv || 0) !== lv) { if (this.hs[i]) this.s.remove(this.hs[i]); delete this.hs[i]; if (lv) { const m = house(lv); m.lv = lv; m.position.set(x + ix * 1.14, 0, z + iz * 1.14); if (ix) m.rotation.y = Math.PI / 2; this.hs[i] = m; this.s.add(m); this.anim(.35, k => m.scale.setScalar(.2 + .8 * k + Math.sin(k * 3.14) * .3)); } }
    }
    this.dirty = 2;
  }
  turn(id) { this.curTok = this.tok[id]; this.hl.visible = !!this.curTok; if (this.curTok) { for (const k in this.tok) this.tok[k].position.y = 0; if (this.auto) this.near(this.curTok.position.x, this.curTok.position.z); } }
  async move(id, from, n, back, onstep) { const m = this.tok[id]; if (!m) return; m.scale.setScalar(.9); for (let k = 1; k <= n; k++) { const i = ((from + (back ? -k : k)) % 40 + 40) % 40, [x, z] = tileXZ(i), a = m.position.clone(); m.rotation.y = Math.atan2(x - a.x, z - a.z); if (this.auto) this.near(x, z); await this.anim(.17, t => { m.position.set(a.x + (x - a.x) * t, Math.sin(t * Math.PI) * .7, a.z + (z - a.z) * t); }); onstep?.(); } m.rotation.y = 0; }
  async jump(id, i) { const m = this.tok[id]; if (!m) return; const [x, z] = tileXZ(i), a = m.position.clone(); if (this.auto) this.near(x, z); await this.anim(.75, t => { m.position.set(a.x + (x - a.x) * t, Math.sin(t * Math.PI) * 5, a.z + (z - a.z) * t); m.rotation.y = t * 6.283; }); m.rotation.y = 0; }
  async roll(d) {
    if (this.auto) { this.ov = false; this.to.set(-1.8, 0, 3.6); this.dto = Math.max(22, 12 / (2 * Math.tan(Math.PI * 16 / 180) * Math.min(1, this.cam.aspect))); }
    const N = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [-1, 0, 0]], up = new T.Vector3(0, 1, 0);
    await Promise.all(this.dice.map((m, j) => { const q = new T.Quaternion().setFromAxisAngle(up, Math.random() * 1.2 - .6).multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(...N[d[j] - 1]), up)), ax = new T.Vector3(Math.random() - .5, .2, Math.random() - .5).normalize(), x1 = -3.1 + j * 2.5 + Math.random() * .5, z1 = 3.6 + Math.random() * 1.2, x0 = x1 + 5, z0 = z1 + 5; return this.anim(.95 + j * .12, t => { const e = 1 - (1 - t) ** 2; m.position.set(x0 + (x1 - x0) * e, .58 + Math.abs(Math.cos(t * 8)) * 4 * (1 - t) ** 2, z0 + (z1 - z0) * e); m.quaternion.setFromAxisAngle(ax, (1 - e) * 16).multiply(q); }); }));
  }
}
const P = (S, id) => S.players.find(p => p.id === id)?.ch ?? 0;
/* Ảnh đại diện: chụp chính quân cờ 3D */
export function avatars() {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(144, 144); const s = new T.Scene(); s.add(new T.HemisphereLight('#fff', '#b9b0a0', 2.2)); const d = new T.DirectionalLight('#fff', 2); d.position.set(-2, 4, 4); s.add(d); const c = new T.PerspectiveCamera(28, 1, .1, 20); c.position.set(.7, 1.7, 3); c.lookAt(0, .58, 0);
  const o = CHARS.map((_, i) => { const m = token(i); m.rotation.y = .25; s.add(m); r.render(s, c); const u = r.domElement.toDataURL(); s.remove(m); return u; }); r.dispose(); r.forceContextLoss(); return o;
}
