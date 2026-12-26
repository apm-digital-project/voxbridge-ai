/* PDF dan QR dibuat langsung di HP pengguna. Halaman digambar di kanvas supaya semua aksara (Jepang, Arab, dan lainnya) tampil benar. */
'use strict';
const Pdf = {
  W: 1240, H: 1754, M: 96,
  baru(o) { this.hal = []; this.o = o; this.tambah(); return this; },
  tambah() { const c = document.createElement('canvas'); c.width = this.W; c.height = this.H; const g = this.g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.textBaseline = 'top'; this.hal.push(c); this.y = this.M; if (this.hal.length > 1) this.kop(true); },
  ruang(h) { if (this.y + h > this.H - this.M - 40) this.tambah(); },
  kop(lanjut) { const g = this.g; g.fillStyle = '#2563EB'; g.fillRect(0, 0, this.W, 14); g.font = '700 26px Nunito,sans-serif'; g.fillStyle = '#1E3A8A'; g.textAlign = 'left'; if (lanjut) { g.fillText(this.o.merek, this.M, 44); this.y = 100; } },
  pecah(t, w) { const g = this.g, out = []; String(t).split('\n').forEach(p => { let l = ''; const s = /[\u3040-\u9fff\u0e00-\u0e7f]/.test(p) ? [...p] : p.split(/(?<= )/); s.forEach(k => { if (g.measureText(l + k).width > w && l) { out.push(l.trimEnd()); l = k; } else l += k; }); out.push(l); }); return out; },
  teks(t, { uk = 27, tebal = 400, warna = '#0F172A', x = 0, w, jarak = 10, font = 'Inter', tengah } = {}) {
    w = w || this.W - this.M * 2 - x; const f = `${tebal} ${uk}px ${font},"Noto Sans Arabic","Noto Sans CJK SC",system-ui,sans-serif`, rtl = /[\u0590-\u08ff]/.test(t); this.g.font = f;
    this.pecah(t, w).forEach(l => { this.ruang(uk * 1.45); const g = this.g; g.font = f; g.fillStyle = warna; g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = tengah ? 'center' : rtl ? 'right' : 'left'; g.fillText(l, tengah ? this.W / 2 : rtl ? this.M + x + w : this.M + x, this.y); this.y += uk * 1.45; }); this.y += jarak; return this;
  },
  garis() { this.ruang(30); this.y += 8; this.g.fillStyle = '#E2E8F0'; this.g.fillRect(this.M, this.y, this.W - this.M * 2, 2); this.y += 22; return this; },
  async gambar(u, x, y, w) { const i = new Image(); await new Promise(r => { i.onload = r; i.onerror = r; i.src = u; }); if (i.naturalWidth) { const s = Math.min(w / i.naturalWidth, w / i.naturalHeight); this.g.drawImage(i, x, y, i.naturalWidth * s, i.naturalHeight * s); } },
  unduh(nama) {
    this.hal.forEach((c, i) => { const g = c.getContext('2d'); g.direction = 'ltr'; g.textAlign = 'left'; g.font = '400 20px Inter,sans-serif'; g.fillStyle = '#64748B'; g.fillText(this.o.kaki || this.o.merek, this.M, this.H - 70); g.textAlign = 'right'; g.fillText(`${i + 1} / ${this.hal.length}`, this.W - this.M, this.H - 70); });
    const en = new TextEncoder(), bag = [], pos = []; let n = 0; const tul = x => { const b = typeof x === 'string' ? en.encode(x) : x; bag.push(b); n += b.length; }, obj = (i, x) => { pos[i] = n; tul(`${i} 0 obj\n`); [].concat(x).forEach(tul); tul('\nendobj\n'); };
    tul('%PDF-1.4\n%\u00ff\n'); const H = this.hal.length; obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${H}/Kids[${this.hal.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
    this.hal.forEach((c, i) => { const j = Uint8Array.from(atob(c.toDataURL('image/jpeg', .86).split(',')[1]), q => q.charCodeAt(0)), a = 3 + i * 3, isi = 'q 595 0 0 842 0 0 cm /G Do Q'; obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</G ${a + 1} 0 R>>>>/Contents ${a + 2} 0 R>>`); obj(a + 1, [`<</Type/XObject/Subtype/Image/Width ${this.W}/Height ${this.H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`, j, '\nendstream']); obj(a + 2, `<</Length ${isi.length}>>\nstream\n${isi}\nendstream`); });
    const x = n, m = 3 + H * 3; tul(`xref\n0 ${m}\n0000000000 65535 f \n` + pos.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${m}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(bag, { type: 'application/pdf' })); a.download = nama.replace(/[^\p{L}\p{N} ._-]/gu, '') + '.pdf'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
};
const qrSvg = t => { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges" role="img" aria-label="QR"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><path d="${d}" fill="#0F172A"/></svg>`; };
async function pdfRingkasan(d) {
  await document.fonts.ready; const s = Sesi.set.bind(Sesi), p = Pdf.baru({ merek: d.usaha?.nama || s('NAMA_PLATFORM'), kaki: s('NAMA_PLATFORM') + ' · ' + s('PEMILIK') }); p.kop();
  const lg = d.usaha?.logo_id || s('LOGO_ID'); let x = 0; if (lg) try { await p.gambar(await Berkas.ambil(lg), p.M, p.y, 90); x = 114; } catch { }
  p.teks(p.o.merek, { uk: 34, tebal: 800, warna: '#1E3A8A', font: 'Nunito', x, jarak: 0 }).teks(L('Ringkasan percakapan'), { uk: 24, warna: '#475569', x, jarak: 24 }); p.garis();
  p.teks(d.judul || d.ringkasan?.judul || L('Percakapan'), { uk: 40, tebal: 800, warna: '#1E3A8A', font: 'Nunito', jarak: 4 }).teks([tgl(d.mulai, true), lama(d.detik), Bhs.nama(d.a) + ' ↔ ' + Bhs.nama(d.b), L(KONTEKS.find(k => k[0] === d.konteks)?.[1] || '')].filter(Boolean).join('  ·  '), { uk: 23, warna: '#475569', jarak: 24 });
  if (d.ringkasan?.poin?.length) { p.teks(L('Poin penting'), { uk: 28, tebal: 700, warna: '#2563EB' }); d.ringkasan.poin.forEach(q => { p.ruang(50); const y = p.y; p.g.fillStyle = '#2563EB'; p.g.beginPath(); p.g.arc(p.M + 10, y + 18, 5, 0, 7); p.g.fill(); p.teks(q, { x: 34, jarak: 8 }); }); p.garis(); }
  p.teks(L('Isi percakapan'), { uk: 28, tebal: 700, warna: '#2563EB' }); (d.baris || []).forEach(b => { p.ruang(110); p.teks((b.n || L(b.s === 'a' ? 'Saya' : 'Lawan bicara')) + ' · ' + Bhs.nama(b.l), { uk: 20, tebal: 650, warna: b.s === 'a' ? '#2563EB' : '#047857', jarak: 0 }).teks(b.t, { uk: 26, jarak: 0 }); if (b.x) p.teks(b.x, { uk: 24, warna: '#475569', jarak: 16 }); else p.y += 12; });
  p.unduh('Ringkasan - ' + (d.judul || d.ringkasan?.judul || tgl(d.mulai)));
}
async function pdfKwitansi(o) {
  await document.fonts.ready; const s = Sesi.set.bind(Sesi), p = Pdf.baru({ merek: s('NAMA_PLATFORM'), kaki: s('PEMILIK') + ' · WA ' + s('WA_ADMIN') + ' · ' + s('EMAIL_ADMIN') }), no = o.kwitansi.split('.')[0]; p.kop();
  p.teks(s('NAMA_PLATFORM'), { uk: 40, tebal: 800, warna: '#1E3A8A', font: 'Nunito', jarak: 0 }).teks(s('PEMILIK'), { uk: 24, warna: '#475569', jarak: 20 }); p.garis(); p.teks(L('Kwitansi Pembayaran'), { uk: 44, tebal: 800, warna: '#1E3A8A', font: 'Nunito', jarak: 24 });
  [[L('Nomor'), no], [L('Tanggal'), tgl(o.diputus_pada, true)], [L('Diterima dari'), Sesi.boot.me.nama], [L('Paket'), `${o.paket} · ${o.menit} ${L('menit')} · ${o.hari} ${L('hari')}`], [L('Kode pesanan'), o.kode], [L('Metode'), o.metode || '-'], [L('Status'), L('Lunas')]].forEach(([a, b]) => { const y = p.y; p.teks(a, { uk: 26, warna: '#475569', w: 300, jarak: 0 }); const y2 = p.y; p.y = y; p.teks(b, { uk: 26, tebal: 600, x: 320, jarak: 0 }); p.y = Math.max(y2, p.y) + 14; });
  p.garis(); p.teks(L('Total'), { uk: 28, warna: '#475569', jarak: 0 }).teks(o.mata_uang === 'USD' ? dolar(o.usd) : rupiah(o.idr), { uk: 60, tebal: 800, warna: '#2563EB', font: 'Nunito', jarak: 40 });
  await p.gambar('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qrSvg(alamat('kwitansi?k=' + o.kwitansi)).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260"')), p.M, p.y, 260); p.y += 280; p.teks(L('Pindai untuk memeriksa keaslian kwitansi ini.'), { uk: 22, warna: '#475569' }); p.unduh('Kwitansi ' + no);
}
const alamat = h => location.origin + location.pathname + '#/' + h;
