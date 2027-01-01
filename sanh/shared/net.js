/* Kênh chung của phòng. Tin nhắn mã hoá AES-GCM bằng khoá sinh từ mã phòng,
   gửi song song qua hai trạm MQTT công cộng: một trạm nghẽn thì còn trạm kia. */
const q = new URLSearchParams(location.search).get('mqtt'), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && q;
const BROKERS = local ? [q] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const te = new TextEncoder(), td = new TextDecoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export class Net {
  constructor(game, code, me, onmsg, onstat) { Object.assign(this, { game, me, onmsg, onstat, seen: new Set(), n: 0, cl: [] }); this.ready = this.open(code); }
  async open(code) {
    const raw = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: te.encode('sanh-saigonesee-' + this.game), iterations: 150000, hash: 'SHA-256' }, raw, 384));
    this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); this.topic = 'sanhsgs/' + hex(bits.slice(32)); if (this.dead) return;
    for (const u of BROKERS) { const c = mqtt.connect(u, { clientId: 'tpb_' + hex(crypto.getRandomValues(new Uint8Array(8))), keepalive: 20, reconnectPeriod: 2000, connectTimeout: 9000, clean: true, queueQoSZero: false }); c.on('connect', () => c.subscribe(this.topic, { qos: 0 }, () => { c.ok = true; this.onstat(); })); c.on('close', () => { c.ok = false; this.onstat(); }); c.on('error', () => { }); c.on('message', (_, m) => this.recv(m)); this.cl.push(c); }
  }
  get up() { return this.cl.some(c => c.ok); }
  async send(o) { await this.ready; const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, te.encode(JSON.stringify({ ...o, f: this.me, i: this.me + '.' + (this.n++) + '.' + Math.random().toString(36).slice(2, 7) })))), b = new Uint8Array(12 + ct.length); b.set(iv); b.set(ct, 12); for (const c of this.cl) if (c.ok) c.publish(this.topic, b); }
  async recv(m) { let o; try { const b = new Uint8Array(m); o = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, this.key, b.slice(12)))); } catch { return; } if (o.f === this.me || this.seen.has(o.i)) return; this.seen.add(o.i); if (this.seen.size > 600) this.seen.delete(this.seen.values().next().value); this.onmsg(o); }
  close() { this.dead = true; this.cl.forEach(c => c.end(true)); }
}
