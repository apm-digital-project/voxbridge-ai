/* Percakapan tatap muka & diskusi grup, riwayat, dan ringkasan. */
'use strict';
const Atur = { d: { a: '', b: 'auto', konteks: 'santai', mesin: '', bersuara: true, ...Simpan.ambil('atur', {}) }, simpan(o) { Object.assign(this.d, o); Simpan.taruh('atur', this.d); } };
const incognito = () => !!Simpan.ambil('rahasia');
/* Mesin yang tersedia: otomatis (deteksi bahasa), sisi (tombol per orang, gratis dari browser), realtime (satu arah) */
function mesinAda(a, b) {
  const s = Sesi.boot.suara, m = [], bisa = k => k === 'auto' || Bhs.bisaSuara(k);
  if (s.otomatis && window.MediaRecorder && bisa(a) && bisa(b)) m.push('otomatis'); m.push('sisi');
  if (s.realtime && Sesi.punya('realtime') && b !== 'auto' && RT_KELUAR.includes(b)) m.push('realtime'); return m;
}
const MESIN = { otomatis: ['Otomatis', 'Bahasa dan pembicara terdeteksi sendiri', 'sparkles'], sisi: ['Per sisi', 'Tekan mikrofon di sisi yang bicara', 'arrow-up-down'], realtime: ['Real-time', 'Satu arah, suara mengikuti gaya pembicara. Cocok untuk pemandu dan presentasi.', 'zap'] };

/* 3. Pilih konteks */
Router.daftar('konteks', {
  nav: 'konteks', pakaiBoot: 1, mode: 'muka', gambar({ q }) {
    const d = Atur.d; if (!d.a) d.a = Bhs.ambil(Sesi.boot.me.bahasa) ? Sesi.boot.me.bahasa : LANG; const ada = mesinAda(d.a, d.b), m = ada.includes(d.mesin) ? d.mesin : ada[0]; if (q.mode) this.mode = q.mode;
    if (d.b === 'auto' && m !== 'otomatis') d.b = d.a === 'en' ? 'id' : 'en';
    return `<div class="hal" style="padding-bottom:180px">${kepala(L('Pilih Konteks'), L('Gaya terjemahan sesuai situasi'), { kembali: 'beranda' })}
    <div class="tab" role="tablist">${[['muka', 'Tatap Muka'], ['grup', 'Diskusi Grup']].map(x => `<button role="tab" aria-selected="${this.mode === x[0]}" data-aksi="mode" data-m="${x[0]}">${L(x[1])}</button>`).join('')}</div>
    <div class="kartu"><div class="kisi2" style="align-items:end"><label class="isian"><span>${L('Bahasa saya')}</span><select class="masukan" data-ubah="a">${Bhs.opsi(d.a)}</select></label><label class="isian"><span>${L('Lawan bicara')}</span><select class="masukan" data-ubah="b">${Bhs.opsi(d.b, { auto: Sesi.boot.suara.otomatis && !!window.MediaRecorder })}</select></label></div>
      <div class="tab dalam" role="radiogroup" aria-label="${L('Cara mendengar')}">${ada.map(x => `<button role="radio" aria-selected="${x === m}" aria-checked="${x === m}" data-aksi="mesin" data-m="${x}">${L(MESIN[x][0])}</button>`).join('')}</div><p class="kecil redup baris">${ik(MESIN[m][2], 'k')}<span>${L(MESIN[m][1])}</span></p>${[d.a, d.b].some(k => k !== 'auto' && !Bhs.bisaSuara(k)) ? `<p class="kecil baris" style="color:var(--awas-t)">${ik('info', 'k')}<span>${L('Bahasa bertanda "teks" diketik, belum bisa diucapkan.')}</span></p>` : ''}</div>
    ${KONTEKS.map(k => `<button class="kartu ${k[0] === d.konteks ? 'pilih' : ''} ${k[0] === 'medis' ? 'bahaya' : ''}" data-aksi="konteks" data-k="${k[0]}" aria-pressed="${k[0] === d.konteks}" style="padding:14px 16px"><span class="baris"><span class="ikon ${k[0] === d.konteks && k[0] !== 'medis' ? 'penuh' : k[4] === 'penuh' ? '' : k[4]}" style="width:52px;height:52px">${ik(k[3])}</span><span class="isi1"><span style="font-size:1.125rem;color:${k[0] === 'medis' ? 'var(--bahaya-t)' : 'var(--judul)'}" class="tebal">${L(k[1])}</span><span class="kecil redup" style="display:block">${L(k[2])}</span></span></span></button>`).join('')}
    ${d.konteks === 'medis' ? `<p class="kecil galat-t tengah">${L('Terjemahan AI bisa keliru. Dalam keadaan darurat, hubungi layanan darurat setempat.')}</p>` : ''}
    <a class="kartu" href="#/undang" style="padding:14px 16px"><span class="baris"><span class="ikon ungu">${ik('qr-code')}</span><span class="isi1"><span class="tebal">${L('Undang lewat QR')}</span><span class="kecil redup" style="display:block">${L('Lawan bicara cukup memindai, tanpa instal.')}</span></span>${Sesi.punya('qr') ? ik('chevron-right', RTL() ? 'balik' : '') : ik('lock', 'k')}</span></a></div>
    <div class="cta-bawah" style="bottom:calc(68px + var(--aman-b))"><div><button class="btn l" data-aksi="mulai">${ik('mic')}${L('Mulai Percakapan')}</button></div></div>`;
  },
  ubah: { a(s) { Atur.simpan({ a: s.value }); Router.segarkan(); }, b(s) { Atur.simpan({ b: s.value }); Router.segarkan(); } },
  aksi: {
    mode(b) { if (b.dataset.m === 'grup' && !Sesi.punya('diskusi')) { toast(L('Diskusi grup tersedia mulai paket Pro.'), 'awas'); return Router.ke('paket'); } this.mode = b.dataset.m; Router.segarkan(); },
    mesin(b) { Atur.simpan({ mesin: b.dataset.m }); Router.segarkan(); }, konteks(b) { Atur.simpan({ konteks: b.dataset.k }); Router.segarkan(); },
    async mulai() {
      const d = Atur.d; if (d.a === d.b) return toast(L('Pilih dua bahasa yang berbeda.'), 'awas'); if (Sesi.boot.kuota.sisa <= 0) return Dialog.kuota(); Ucap.siapkan();
      if (this.mode === 'grup' && !(await new Promise(r => { let y = false; const g = Dialog.buka({ judul: L('Persetujuan Rekaman Grup'), tengah: true, isi: `<div class="kosong" style="padding:0"><img src="img/voxi-dengar.webp" alt=""><p class="redup">${L('Pastikan semua peserta setuju suaranya diproses untuk diterjemahkan.')}</p><div class="kotak baris" style="text-align:start"><span style="color:var(--utama)">${ik('shield-check')}</span><p class="kecil">${L('Rekaman suara tidak disimpan. Yang disimpan hanya teksnya, dan mode Incognito tidak menyimpan apa pun.')}</p></div></div>`, kaki: `<button class="btn lembut isi1" data-tutup>${L('Batal')}</button><button class="btn isi1" id="stj">${L('Setuju & Mulai')}</button>`, tutup: () => r(y) }); $('#stj', g.el).onclick = () => { y = true; g.tutup(); }; }))) return;
      Obrolan.baru(this.mode); Router.ke('sesi');
    }
  }
});

/* ===================== Mesin percakapan ===================== */
const WARNA = ['sA', 'sB', 'sC'];
const Obrolan = {
  s: null,
  baru(mode) {
    const d = Atur.d, ada = mesinAda(d.a, d.b), m = mode === 'grup' && d.mesin === 'realtime' ? ada[0] : ada.includes(d.mesin) ? d.mesin : ada[0];
    this.s = { id: acakId('S'), mode, konteks: d.konteks, a: d.a, b: d.b, bTerakhir: d.b === 'auto' ? '' : d.b, mesin: m, baris: [], antre: [], detik: 0, sisa: Sesi.boot.kuota.sisa, mulai: new Date().toISOString(), rahasia: incognito(), bersuara: Atur.d.bersuara, arah: 'a', status: 'diam', frasa: {},
      orang: mode === 'grup' ? [{ n: Sesi.boot.me.nama.split(' ')[0], l: d.a }, { n: L('Pembicara {n}', { n: 'B' }), l: d.b }, { n: L('Pembicara {n}', { n: 'C' }), l: d.b }] : null, kini: 0 };
    Nyala.on(); return this.s;
  },
  lawan() { const s = this.s; return s.b === 'auto' ? s.bTerakhir || '' : s.b; },
  riwayat() { return this.s.baris.slice(-4).map(b => b.t); },
  /* Kirim teks untuk diterjemahkan (dari browser, ketikan, atau frasa) */
  async teks(sisi, t, o = {}) {
    const s = this.s, dr = sisi === 'a' ? s.a : o.l || this.lawan() || 'auto', ke = sisi === 'a' ? o.ke || this.lawan() || (s.a === 'en' ? 'id' : 'en') : s.a, b = { s: sisi, l: dr, t, x: o.arti || '', k: ke, w: Date.now(), n: o.n, tunggu: !o.arti }; s.baris.push(b); this.ui();
    try { if (!o.arti) { const r = await API.panggil('tr.teks', { teks: t, dari: dr, ke, konteks: s.konteks, riwayat: this.riwayat().slice(0, -1), rahasia: s.rahasia, catatan: LANG }, { diam: true }); b.x = r.terjemahan; b.c = r.catatan; s.detik += r.detik; s.sisa = r.sisa; } b.tunggu = false; await this.beres(b); }
    catch (e) { s.baris.splice(s.baris.indexOf(b), 1); this.ui(); salahkan(e); if (e.code === 'KUOTA_HABIS') this.berhentiMik(); }
  },
  /* Kirim rekaman satu ucapan: server mengenali bahasa, siapa yang bicara, dan menerjemahkan dalam satu panggilan */
  async suara(blob) {
    const s = this.s; if (!s) return; this.proses = (this.proses || 0) + 1; this.ui();
    try {
      const org = s.orang?.[s.kini], sisi = s.orang && s.kini && org.l !== 'auto' ? 'b' : undefined;
      const r = await API.panggil('tr.suara', { audio: await keBase64(blob), mime: blob.type, a: s.a, b: sisi && org.l !== 'auto' ? org.l : s.b, bTerakhir: s.bTerakhir, konteks: s.konteks, riwayat: this.riwayat(), rahasia: s.rahasia, catatan: LANG }, { diam: true });
      if (this.s !== s) return; s.sisa = r.sisa; if (r.kosong) return; s.detik += r.detik; if (r.sisi === 'b' && Bhs.ambil(r.bahasa)) s.bTerakhir = r.bahasa;
      const b = { s: r.sisi, l: r.bahasa, t: r.teks, x: r.terjemahan, k: r.ke, c: r.catatan, w: Date.now() };
      if (s.orang) { let i = r.sisi === 'a' ? 0 : s.orang.findIndex((o, j) => j && o.l === r.bahasa); if (i < 0) i = s.kini || 1; if (r.sisi === 'b' && s.orang[i].l === 'auto') s.orang[i].l = r.bahasa; b.n = s.orang[i].n; b.i = i; }
      s.baris.push(b); this.ui(); await this.beres(b);
    } catch (e) { salahkan(e); if (e.code === 'KUOTA_HABIS') this.berhentiMik(); } finally { this.proses--; this.ui(); }
  },
  async beres(b) {
    const s = this.s; if (!s) return; s.antre.push({ s: b.s, n: b.n, l: b.l, t: b.t, x: b.x, k: b.k, w: b.w }); this.ui(); Frasa.hitung(b); if (s.antre.length >= 6) this.simpan();
    if (s.sisa <= 60 && !s.tipis) { s.tipis = 1; toast(L('Kuota tinggal sekitar 1 menit.'), 'awas'); } if (s.bersuara && b.x && Bhs.bisaSuara(b.k)) await this.ucapkan(b.x, b.k);
  },
  /* Mikrofon dijeda selama terjemahan dibacakan supaya tidak mendengar dirinya sendiri */
  async ucapkan(t, k) { this.bicara = (this.bicara || 0) + 1; this.rek?.jeda(); const kn = this.kenal; kn?.berhenti(); await Ucap.baca(t, k); if (--this.bicara) return; await jeda(200); this.rek?.lanjut(); if (kn && this.kenal === kn) kn.mulai(); },
  ui: () => Router.kini?.segar?.(), level(v) { aturGelombang($('.sisi.aktif .gelombang') || $('.gelombang'), v); },
  async mulaiMik(sisi) {
    const s = this.s; Ucap.siapkan(); this.berhentiMik(true); if (s.sisa <= 0) return Dialog.kuota(); if (navigator.vibrate) navigator.vibrate(12);
    s.status = 'siap'; s.arah = sisi || s.arah; this.ui();
    try {
      if (s.mesin === 'otomatis') { this.rek = new Perekam({ ucapan: b => this.suara(b), level: v => this.level(v), bicara: v => { s.bicara = v; this.ui(); }, putus: () => this.putus() }); await this.rek.mulai(); }
      else if (s.mesin === 'realtime') { this.rt = new Realtime({ ke: s.arah === 'a' ? this.lawan() : s.a, dekat: !!(await Perangkat.headset()), level: v => this.level(v), sementara: (t, x) => { s.sementara = { sisi: s.arah, t, x }; this.ui(); }, baris: (t, x) => { s.sementara = null; const b = { s: s.arah, l: s.arah === 'a' ? s.a : this.lawan(), t, x, k: s.arah === 'a' ? this.lawan() : s.a, w: Date.now() }; s.baris.push(b); const v = s.bersuara; s.bersuara = false; this.beres(b); s.bersuara = v; }, sisa: v => { s.sisa = v; this.ui(); }, habis: () => { this.berhentiMik(); Dialog.kuota(); }, putus: () => { this.berhentiMik(); toast(L('Sambungan suara terputus. Ketuk mikrofon untuk menyambung lagi.'), 'awas'); } }); await this.rt.mulai(); this.rtT = Date.now(); }
      else {
        const org = s.orang?.[s.kini], bh = s.orang ? (s.kini ? org.l : s.a) : s.arah === 'a' ? s.a : this.lawan(), ss = s.orang ? (s.kini ? 'b' : 'a') : s.arah;
        if (!Bhs.bisaSuara(bh)) throw new ApiError('MIK', bh && bh !== 'auto' ? 'Bahasa ini belum bisa didengar browser. Ketik saja pesannya.' : 'Pilih dulu bahasa lawan bicara.');
        if (KenalSuara) { this.kenal = new Kenali({ bahasa: bh, final: t => { s.sementara = null; this.teks(ss, t, { l: bh, n: org?.n, ke: s.orang && !s.kini ? s.orang.slice(1).map(o => o.l).find(l => l !== 'auto' && l !== s.a) : undefined }); }, sementara: t => { s.sementara = t ? { sisi: ss, t } : null; this.ui(); this.level(t ? .5 + Math.random() * .4 : .1); }, bicara: v => { s.bicara = v; this.level(v ? .5 : 0); }, galat: e => { this.berhentiMik(); salahkan(e); } }); this.kenal.mulai(); }
        else if (Sesi.boot.suara.otomatis) { const a = s.a, l = bh; this.rek = new Perekam({ ucapan: async b => { try { const r = await API.panggil('tr.suara', { audio: await keBase64(b), mime: b.type, a, b: ss === 'b' ? l : this.lawan() || 'auto', sisi: ss, hanyaTeks: 1 }, { diam: true }); if (r.teks) { s.detik += r.detik; this.teks(ss, r.teks, { l, n: org?.n }); } } catch (e) { salahkan(e); } }, level: v => this.level(v), putus: () => this.putus() }); await this.rek.mulai(); }
        else throw new ApiError('MIK', 'Browser ini tidak bisa mengenali suara. Pakai Chrome, atau ketik pesannya.');
      }
      if (this.s !== s) return this.berhentiMik(true); s.status = 'dengar';
    } catch (e) { this.berhentiMik(true); s.status = 'diam'; salahkan(e); } this.ui();
  },
  berhentiMik(diam) { const s = this.s; if (this.rt && this.rtT) s.detik += (Date.now() - this.rtT) / 1000; this.rek?.berhenti(); this.kenal?.berhenti(); const r = this.rt; this.rt = this.rek = this.kenal = null; r?.berhenti(); this.rtT = 0; if (s) { s.status = 'diam'; s.sementara = null; s.bicara = false; } if (!diam) this.ui(); this.level(0); },
  putus() { if (this.s?.status !== 'dengar') return; this.berhentiMik(); Ucap.diam(); toast(L('Headset atau mikrofon terputus. Percakapan dijeda.'), 'awas'); },
  /* Riwayat disimpan di latar, tidak menahan percakapan. Bila internet putus, disimpan di HP lalu dikirim ulang. */
  paket() { const s = this.s, p = { id: s.id, mode: s.mode, konteks: s.konteks, a: s.a, b: this.lawan() || s.b, detik: Math.round(s.detik), mulai: s.mulai, baris: s.antre.splice(0) }; return p; },
  async simpan(akhir) { const s = this.s; if (!s || s.rahasia || (!s.antre.length && !akhir) || !s.baris.length) return; const p = this.paket(); try { await API.panggil('sesi.catat', p, { diam: true, sesudah: akhir ? [['auth.boot', {}], ['sesi.daftar', {}]] : undefined }); } catch (e) { const t = Simpan.ambil('tunda', []); t.push(p); Simpan.taruh('tunda', t.slice(-20)); } },
  async kirimTunda() { const t = Simpan.ambil('tunda', []); if (!t.length || !Sesi.token) return; Simpan.taruh('tunda', null); for (const p of t) try { await API.panggil('sesi.catat', p, { diam: true }); } catch (e) { if (e.code === 'JARINGAN') { const x = Simpan.ambil('tunda', []); x.push(p); Simpan.taruh('tunda', x); } } },
  selesai() {
    const s = this.s; if (!s) return null; this.berhentiMik(true); Ucap.diam(); Nyala.off(); Frasa.kirim();
    if (s.rahasia || !s.baris.length) { this.s = null; return null; }
    const d = { id: s.id, judul: '', mode: s.mode, konteks: s.konteks, a: s.a, b: this.lawan() || s.b, mulai: s.mulai, detik: Math.round(s.detik), ringkasan: null, baris: s.baris.filter(b => !b.tunggu).map(b => ({ s: b.s, n: b.n, l: b.l, t: b.t, x: b.x, k: b.k, w: b.w })), usaha: null };
    this.simpan(true); this.s = null; const l = Data.lihat('sesi.daftar', {}); Data.isi('sesi.daftar', {}, [{ ...d, baris: d.baris.length }, ...(l || []).filter(x => x.id !== d.id)]); Data.isi('sesi.detail', { id: d.id }, d); return d.id;
  }
};
/* Kalimat yang sama dipakai minimal 5 kali → otomatis masuk "Sering Dipakai", dua arah. Hitungan disimpan di HP. */
const Frasa = {
  tambah: {}, norma: t => String(t).toLowerCase().replace(/[.,!?;:"'“”‘’¿¡。、！？…()]/g, '').replace(/\s+/g, ' ').trim(),
  semua: () => Data.lihat('frasa.daftar', {}) || [],
  cari(l, k, t) { const n = this.norma(t); return this.semua().find(f => f.dari === l && f.ke === k && this.norma(f.teks) === n); },
  hitung(b) {
    if (incognito() || Obrolan.s?.rahasia || !b.x || b.t.length > 160 || !Bhs.ambil(b.l) || !Bhs.ambil(b.k)) return; const ada = this.cari(b.l, b.k, b.t); if (ada) { this.tambah[ada.id] = (this.tambah[ada.id] || 0) + 1; return; }
    const kk = 'fr_' + Sesi.uid, m = Simpan.ambil(kk, {}), k = b.l + '|' + b.k + '|' + this.norma(b.t), batas = Math.max(2, +Sesi.set('BATAS_FRASA') || 5); m[k] = (m[k] || 0) + 1;
    if (m[k] >= batas) { const n = m[k]; delete m[k]; API.panggil('frasa.simpan', { dari: b.l, ke: b.k, teks: b.t, arti: b.x, arah: b.s === 'a' ? 'saya' : 'lawan', n }, { diam: true, sesudah: [['frasa.daftar', {}]] }).then(() => { toast(L('Kalimat ini disimpan ke Sering Dipakai.'), 'ok'); Router.kini?.frasaS?.(); }).catch(() => { }); }
    const ks = Object.keys(m); if (ks.length > 400) ks.sort((x, y) => m[x] - m[y]).slice(0, 100).forEach(x => delete m[x]); Simpan.taruh(kk, m);
  },
  kirim() { const t = this.tambah; this.tambah = {}; if (Object.keys(t).length) API.panggil('frasa.simpan', { tambahan: t }, { diam: true }).catch(() => { }); },
  /* Saran cepat: milik pengguna dulu, lalu frasa siap pakai sesuai konteks */
  saran(konteks, a, b) { const p = this.semua().filter(f => f.dari === a && f.ke === b).slice(0, 6).map(f => ({ t: f.teks, x: f.arti })), s = BAHASA_UI.includes(a) ? FRASA_SIAP[konteks].map(t => ({ t: Lb(a, t), x: BAHASA_UI.includes(b) ? Lb(b, t) : '' })) : []; return p.concat(s.filter(x => !p.some(y => this.norma(y.t) === this.norma(x.t)))).slice(0, 10); }
};

/* 4 & 5. Layar percakapan */
Router.daftar('sesi', {
  pakaiBoot: 1, mandiri: 1, muat: () => [['frasa.daftar', {}]],
  gambar() {
    const s = Obrolan.s; if (!s) return '<div></div>'; const k = KONTEKS.find(x => x[0] === s.konteks), tegak = Simpan.ambil('tegak'), wkt = `<span class="lencana hijau" id="hs" hidden>${ik('headphones')}</span><button class="bulat kc" data-aksi="bahasa" aria-label="${L('Bahasa aplikasi')}">${ik('globe', 'k')}</button><button class="bulat kc" data-aksi="bunyi" aria-label="${L('Bacakan terjemahan')}" id="bn"></button><span class="pil" style="min-height:42px;padding:0 12px;gap:6px"><span class="titik" style="background:var(--ok)"></span><b id="wk" style="font-variant-numeric:tabular-nums"></b></span>`;
    const batang = `<div class="baris" style="justify-content:space-between;gap:8px"><span class="pil" style="min-height:42px;padding:0 12px 0 6px;min-width:0;flex:0 1 auto"><img src="img/voxi-dengar.webp" alt="" width="30" height="30" style="border-radius:50%;flex:none"><span class="potong nama-k">${L(k[1]).split(" / ")[0]}</span>${s.rahasia ? ik('eye-off', 'k') : ''}</span><span class="baris rapat" style="flex:none;gap:6px">${wkt}</span></div>`;
    const kendali = `<div class="gulir" id="sr"></div><div class="kendali"><button class="bulat datar" style="width:56px;height:56px" data-aksi="tulis" aria-label="${L('Ketik pesan')}">${ik('message-square')}</button><button class="mik" id="mk" data-aksi="mik"></button><button class="henti" data-aksi="henti" aria-label="${L('Selesai')}">${ik('square')}</button></div>`;
    if (s.mode === 'grup') return `<div class="obrolan">${batang}<div class="gulir" id="or"></div><div class="pesan-l" id="ls" style="overflow:auto;padding:4px 2px" aria-live="polite"></div><div class="kartu" style="padding:12px 14px">${gelombang()}${kendali}</div></div>`;
    return `<div class="obrolan"><section class="sisi lawan ${tegak ? 'tegak' : ''}" data-s="b" aria-label="${L('Lawan bicara')}"><div class="baris"><span id="tb"></span><button class="chip kanan" data-aksi="ulang" data-s="b">${ik('volume-2', 'k')}<span id="ub" class="potong"></span></button></div><div class="layar-t" id="lb" aria-live="polite"></div><div class="baris">${gelombang().replace('gelombang', 'gelombang isi1')}<button class="mik kc" id="mb" data-aksi="mikB" hidden aria-label="${L('Mikrofon lawan bicara')}">${ik('mic')}</button></div></section>${batang}<section class="sisi" data-s="a" aria-label="${L('Saya')}"><div class="baris"><span class="lencana" style="min-height:36px">${ik('languages')}${esc(Bhs.nama(s.a))}</span><button class="bulat kc datar kanan" data-aksi="balik" aria-label="${L('Balik layar atas')}">${ik('flip-vertical-2', 'k')}</button><button class="chip" data-aksi="ulang" data-s="a">${ik('volume-2', 'k')}<span class="potong">${L('Putar Ulang')}</span></button></div><div class="layar-t" id="la" aria-live="polite"></div>${gelombang()}${kendali}</section></div>`;
  },
  pasang(el, c) {
    if (!Obrolan.s) return Router.ke('konteks', true); this.segar(); this.jam = setInterval(() => this.waktu(), 1000); this.auto = setInterval(() => Obrolan.simpan(), 25000);
    const hs = async () => { const h = await Perangkat.headset(), x = $('#hs'); if (x) { x.hidden = !h; if (h) x.title = h.label; } if (this.ada && !h) Obrolan.putus(); this.ada = !!h; }; hs(); navigator.mediaDevices?.addEventListener?.('devicechange', hs);
    const pergi = () => { if (document.hidden) Obrolan.simpan(); else Nyala.on(); }; document.addEventListener('visibilitychange', pergi);
    c.keluar(() => { clearInterval(this.jam); clearInterval(this.auto); navigator.mediaDevices?.removeEventListener?.('devicechange', hs); document.removeEventListener('visibilitychange', pergi); if (Obrolan.s) Obrolan.selesai(); });
  },
  waktu() { const s = Obrolan.s, w = $('#wk'); if (s && w) w.textContent = lama(s.detik + (Obrolan.rtT ? (Date.now() - Obrolan.rtT) / 1000 : 0)) + ' / ' + menit(s.sisa) + 'm'; },
  segar() {
    const s = Obrolan.s, mk = $('#mk'); if (!s || !mk) return; this.waktu(); $('.obrolan').classList.toggle('berisi', !!s.baris.length); const d = s.status === 'dengar', lw = Obrolan.lawan(), pakaiB = s.mesin !== 'otomatis';
    mk.className = 'mik' + (d && (s.arah === 'a' || !pakaiB || s.orang) ? ' dengar' : ''); mk.innerHTML = s.status === 'siap' ? '<span class="putar"></span>' : ik(d && (s.arah === 'a' || !pakaiB || s.orang) ? 'pause' : 'mic'); mk.setAttribute('aria-label', L(d ? 'Jeda' : 'Bicara')); $('#bn').innerHTML = ik(s.bersuara ? 'volume-2' : 'volume-x', 'k');
    const sr = $('#sr'), kf = s.a + lw + Frasa.semua().length; if (sr.dataset.k !== kf) { sr.dataset.k = kf; this.sr = lw ? Frasa.saran(s.konteks, s.a, lw) : []; sr.innerHTML = this.sr.map((f, i) => `<button class="chip" data-aksi="saran" data-i="${i}">${esc(f.t)}</button>`).join(''); sr.hidden = !this.sr.length; }
    if (s.orang) return this.grup(s, d);
    const mb = $('#mb'); mb.hidden = !pakaiB; mb.className = 'mik kc' + (d && s.arah === 'b' ? ' dengar' : ''); mb.innerHTML = ik(d && s.arah === 'b' ? 'pause' : 'mic'); $$('.sisi').forEach(x => x.classList.toggle('aktif', d && (pakaiB ? x.dataset.s === s.arah : !!s.bicara && x.dataset.s === 'a')));
    const ub = lw && BAHASA_UI.includes(lw) ? lw : 'en'; $('#tb').innerHTML = `<span class="lencana ungu" style="min-height:36px">${ik('sparkles')}${esc(s.b === 'auto' ? (lw ? L('Terdeteksi: {b}', { b: Bhs.nama(lw) }) : L('Deteksi otomatis')) : Bhs.ambil(s.b).asli || Bhs.nama(s.b))}</span>`; $('#ub').textContent = Lb(ub, 'Putar Ulang');
    const gb = (sisi) => { const r = s.baris.slice(-3), ak = r.at(-1), t = b => b.s === sisi ? b.t : b.x, sm = s.sementara, arb = x => /[\u0590-\u08ff]/.test(x) ? 'dir="rtl"' : 'dir="ltr"'; let h = ''; if (r.length > 1 && t(r.at(-2))) h += `<p class="lalu-t" ${arb(t(r.at(-2)))}>${esc(t(r.at(-2)))}</p>`; if (ak) h += ak.tunggu && ak.s !== sisi ? '<div class="mengetik"><i></i><i></i><i></i></div>' : `<p class="utama-t ${t(ak).length > 130 ? 'pj2' : t(ak).length > 60 ? 'pj' : ''}" ${arb(t(ak))}>${esc(t(ak))}</p>`; if (ak?.c && sisi === 'a') h += `<p class="kecil baris redup">${ik('lightbulb', 'k')}<span>${esc(ak.c)}</span></p>`; if (sm) { const x = sm.sisi === sisi ? sm.t : sm.x; if (x) h += `<p class="sementara" ${arb(x)}>${esc(x)}…</p>`; } if (Obrolan.proses) h += '<div class="mengetik"><i></i><i></i><i></i></div>';
      return h || `<p class="redup tengah">${esc(sisi === 'a' ? L(d ? 'Silakan bicara…' : 'Ketuk mikrofon lalu bicara') : Lb(ub, 'Silakan bicara. Terjemahan muncul di sini.'))}</p>`; };
    for (const x of ['a', 'b']) { const e = $('#l' + x), h = gb(x); if (e._h !== h) { e._h = h; e.innerHTML = h; const ut = $('.utama-t', e); e.scrollTop = ut && !$('.sementara', e) ? ut.offsetTop - e.offsetTop : e.scrollHeight; } }
  },
  grup(s, d) {
    $('#or').innerHTML = s.orang.map((o, i) => `<button class="chip" aria-pressed="${s.kini === i}" data-aksi="orang" data-i="${i}" style="${s.kini === i ? `background:${['#2563EB', '#047857', '#B45309'][i % 3]}` : ''}">${'ABCDEF'[i]} · ${esc(o.n)} <span class="mini">${esc(o.l === 'auto' ? '?' : o.l.toUpperCase())}</span></button>`).join('') + `<button class="chip" data-aksi="aturOrang">${ik('pencil', 'k')}${L('Atur')}</button>`;
    const e = $('#ls'), bawah = e.scrollHeight - e.scrollTop - e.clientHeight < 80; e.innerHTML = (s.baris.map(b => `<div class="balon ${b.s === 'a' ? 'saya' : ''}"><span class="nm ${WARNA[(b.i || (b.s === 'a' ? 0 : 1)) % 3]}">${esc(b.n || L(b.s === 'a' ? 'Saya' : 'Lawan bicara'))} · ${esc(Bhs.nama(b.l))}</span><b dir="auto">${esc(b.s === 'a' ? b.t : b.x || b.t)}</b><span class="kecil redup" dir="auto">${b.tunggu ? '…' : esc(b.s === 'a' ? b.x : b.t)}</span></div>`).join('') + (s.sementara ? `<div class="balon kirim sementara">${esc(s.sementara.t)}…</div>` : '') + (Obrolan.proses ? '<div class="balon"><div class="mengetik"><i></i><i></i><i></i></div></div>' : '')) || `<p class="redup tengah" style="margin:auto">${L(s.mesin === 'otomatis' ? 'Ketuk mikrofon. Pembicara dikenali dari bahasanya, atau ketuk namanya sebelum bicara.' : 'Ketuk nama pembicara, lalu ketuk mikrofon.')}</p>`; if (bawah) e.scrollTop = e.scrollHeight;
  },
  aksi: {
    mik() { const s = Obrolan.s; if (s.status === 'siap') return; s.status === 'dengar' && (s.arah === 'a' || s.mesin === 'otomatis' || s.orang) ? Obrolan.berhentiMik() : Obrolan.mulaiMik('a'); },
    mikB() { const s = Obrolan.s; if (s.status === 'siap') return; if (!Obrolan.lawan()) return toast(L('Pilih dulu bahasa lawan bicara.'), 'awas'); s.status === 'dengar' && s.arah === 'b' ? Obrolan.berhentiMik() : Obrolan.mulaiMik('b'); },
    async henti(b) { const ada = Obrolan.s?.baris.length; Obrolan.berhentiMik(true); if (Obrolan.proses) await sibuk(b, async () => { for (let i = 0; i < 30 && Obrolan.proses; i++) await jeda(200); }); const id = Obrolan.selesai(); if (!id && ada) toast(L('Mode Incognito: percakapan tidak disimpan.')); Router.ke(id ? 'riwayat?id=' + id : 'beranda', true); },
    ulang(b) { const l = Obrolan.s.baris.filter(x => !x.tunggu).at(-1); if (!l) return; const x = b.dataset.s; Obrolan.ucapkan(l.s === x ? l.t : l.x, l.s === x ? l.l : l.k); },
    bunyi() { const s = Obrolan.s; s.bersuara = !s.bersuara; Atur.simpan({ bersuara: s.bersuara }); if (!s.bersuara) Ucap.diam(); toast(L(s.bersuara ? 'Terjemahan dibacakan.' : 'Terjemahan tidak dibacakan.')); this.segar(); },
    balik(b) { const t = !Simpan.ambil('tegak'); Simpan.taruh('tegak', t); $('.sisi.lawan').classList.toggle('tegak', t); },
    saran(b) { const f = this.sr[b.dataset.i], s = Obrolan.s; Obrolan.teks('a', f.t, { arti: f.x || undefined, n: s.orang?.[0].n }); },
    orang(b) { const s = Obrolan.s, h = s.status === 'dengar'; s.kini = +b.dataset.i; if (h && s.mesin === 'sisi') Obrolan.mulaiMik('a'); this.segar(); },
    aturOrang() { const s = Obrolan.s, d = Dialog.buka({ judul: L('Atur pembicara'), isi: s.orang.map((o, i) => `<div class="baris"><b class="nm ${WARNA[i % 3]}">${'ABCDEF'[i]}</b><input class="masukan isi1" data-n="${i}" value="${esc(o.n)}" maxlength="30" aria-label="${L('Nama')}">${i ? `<select class="masukan isi1" data-l="${i}" aria-label="${L('Bahasa')}">${Bhs.opsi(o.l, { auto: s.mesin === 'otomatis' })}</select>` : ''}</div>`).join(''), kaki: `${s.orang.length < 6 ? `<button class="btn lembut isi1" id="to">${ik('plus', 'k')}${L('Tambah')}</button>` : ''}<button class="btn isi1" data-tutup>${L('Simpan')}</button>`, tutup: () => { $$('[data-n]', d.el).forEach(x => { s.orang[x.dataset.n].n = x.value.trim() || 'ABCDEF'[x.dataset.n]; }); $$('[data-l]', d.el).forEach(x => { s.orang[x.dataset.l].l = x.value; }); if (tb) { s.orang.push({ n: L('Pembicara {n}', { n: 'ABCDEF'[s.orang.length] }), l: s.b }); this.aksi.aturOrang.call(this); } this.segar(); } }); let tb = false; const t = $('#to', d.el); if (t) t.onclick = () => { tb = true; d.tutup(); }; },
    /* F-18 & F-16: ketik ke lawan bicara, atau tanya Voxi tanpa menghentikan sesi */
    tulis() {
      const s = Obrolan.s, lw = Obrolan.lawan(); let tab = 'a'; const isi = () => tab === 'v' ? `<div id="vj" class="kotak kecil" hidden></div><form class="tulis" style="box-shadow:none;background:var(--kartu-2)"><textarea name="t" rows="1" placeholder="${L('Tanya arti kata atau cara mengucapkan…')}" aria-label="${L('Tanya Voxi')}"></textarea><button class="mik kc" style="width:46px;height:46px" aria-label="${L('Kirim')}">${ik('send')}</button></form>` : `<form class="tulis" style="box-shadow:none;background:var(--kartu-2)"><textarea name="t" rows="1" dir="auto" placeholder="${L('Tulis dalam {b}…', { b: Bhs.nama(tab === 'a' ? s.a : lw || 'en') })}" aria-label="${L('Ketik pesan')}"></textarea><button class="mik kc" style="width:46px;height:46px" aria-label="${L('Kirim')}">${ik('send')}</button></form>`;
      const d = Dialog.buka({ judul: L('Ketik pesan'), isi: `<div class="tab dalam">${[['a', L('Saya')], ['b', L('Lawan bicara')], ['v', L('Tanya Voxi')]].map(x => `<button data-t="${x[0]}" aria-selected="${x[0] === tab}">${x[1]}</button>`).join('')}</div><div id="ti" class="tumpuk">${isi()}</div>` }), fokus = () => $('textarea', d.el).focus(); fokus();
      d.el.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; $$('[data-t]', d.el).forEach(x => x.setAttribute('aria-selected', x === b)); $('#ti', d.el).innerHTML = isi(); fokus(); } const u = e.target.closest('[data-u]'); if (u) Obrolan.ucapkan(u.dataset.u, u.dataset.k); });
      d.el.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && e.target.name === 't') { e.preventDefault(); e.target.form.requestSubmit(); } });
      d.el.addEventListener('submit', async e => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; if (tab !== 'v') { d.tutup(); return Obrolan.teks(tab, t, { l: tab === 'b' ? lw || 'auto' : undefined, n: s.orang?.[tab === 'a' ? 0 : s.kini || 1].n }); } const j = $('#vj', d.el); j.hidden = false; j.innerHTML = '<div class="mengetik"><i></i><i></i><i></i></div>'; e.target.t.value = ''; try { const r = await API.panggil('chat.ai', { teks: t, bahasa: LANG, rahasia: s.rahasia }, { diam: true }); j.innerHTML = esc(r.t) + (r.u ? `<br><button class="chip" data-u="${esc(r.u)}" data-k="${esc(r.k)}" style="margin-top:8px">${ik('volume-2', 'k')}${L('Dengarkan')}</button>` : ''); } catch (er) { j.textContent = L(er.message); } });
    }
  }
});

/* 7. Riwayat & ringkasan */
Router.daftar('riwayat', {
  nav: 'riwayat', cari: '', muat: q => q.id ? [['sesi.detail', { id: q.id }]] : [['sesi.daftar', {}]],
  gambar({ q }, d) {
    if (q.id) return this.detail(d); const a = d[0];
    return `<div class="hal">${kepala(L('Riwayat'), L('Percakapan dan ringkasan Anda'))}${d.length ? `<label class="kolom" style="background:var(--kartu)"><span class="ikon penuh">${ik('search', 'k')}</span><input id="cr" value="${esc(this.cari)}" placeholder="${L('Cari topik, bahasa, atau tanggal…')}" aria-label="${L('Cari')}"></label>${a.ringkasan ? `<section class="kartu"><div class="baris"><span class="lencana">${L('Ringkasan terbaru')}</span><span class="ikon emas kanan">${ik('sparkles')}</span></div><h2>${esc(a.judul || a.ringkasan.judul)}</h2><ul class="poin kotak" style="padding-inline-start:30px">${a.ringkasan.poin.slice(0, 3).map(p => `<li class="kecil">${esc(p)}</li>`).join('')}</ul><a class="btn l" href="#/riwayat?id=${a.id}">${L('Buka')}</a></section>` : ''}<h2>${L('Semua percakapan')}</h2><div class="tumpuk" id="dr">${this.daftarS(d)}</div>` : kosong(L('Belum ada percakapan. Mulai yang pertama!'), `<a class="btn" href="#/konteks">${ik('mic')}${L('Mulai Percakapan')}</a>`)}</div>`;
  },
  daftarS(d) { const c = this.cari.toLowerCase(), r = d.filter(s => !c || [s.judul, s.ringkasan?.judul, s.ringkasan?.poin?.join(' '), Bhs.nama(s.a), Bhs.nama(s.b), tgl(s.mulai), L(KONTEKS.find(k => k[0] === s.konteks)?.[1] || '')].join(' ').toLowerCase().includes(c)); return r.slice(0, 60).map(kartuSesi).join('') || `<p class="redup tengah">${L('Tidak ada yang cocok.')}</p>`; },
  detail(d) {
    const pdf = Sesi.punya('pdf');
    return `<div class="hal">${kepala(d.judul || d.ringkasan?.judul || L(KONTEKS.find(k => k[0] === d.konteks)?.[1] || 'Percakapan'), `${tgl(d.mulai, true)} · ${lama(d.detik)} · ${Bhs.nama(d.a)} ↔ ${Bhs.nama(d.b)}`, { kembali: 'riwayat', tanpaGlobe: 1, kanan: `<button class="bulat merah" data-aksi="hapus" aria-label="${L('Hapus')}">${ik('trash-2')}</button>` })}
    <section class="kartu"><div class="baris"><h2 class="isi1">${L('Poin penting')}</h2><span class="ikon emas">${ik('sparkles')}</span></div>${d.ringkasan ? `<ul class="poin">${d.ringkasan.poin.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : `<p class="redup kecil">${L('Voxi bisa merangkum percakapan ini menjadi poin penting.')}</p><button class="btn l lembut" data-aksi="ringkas">${ik('sparkles')}${L('Buat Ringkasan')}</button>`}<button class="btn l" data-aksi="pdf">${ik(pdf ? 'file-down' : 'lock')}${L('Unduh PDF')}</button></section>
    <h2>${L('Isi percakapan')}</h2><div class="tumpuk">${d.baris.map(b => `<div class="balon ${b.s === 'a' ? 'saya' : ''}"><span class="nm ${b.s === 'a' ? '' : 'sB'}">${esc(b.n || L(b.s === 'a' ? 'Saya' : 'Lawan bicara'))} · ${esc(Bhs.nama(b.l))}</span><b dir="auto">${esc(b.t)}</b><span class="redup kecil" dir="auto">${esc(b.x)}</span></div>`).join('')}</div></div>`;
  },
  pasang(el) { const c = $('#cr', el); if (c) c.oninput = tunda(() => { this.cari = c.value; $('#dr', el).innerHTML = this.daftarS(Data.lihat('sesi.daftar', {})); }, 120); },
  aksi: {
    ringkas: (b, c) => sibuk(b, async () => { const r = await API.panggil('sesi.ringkas', { id: c.q.id, bahasa: LANG }, { sesudah: [['sesi.detail', { id: c.q.id }], ['sesi.daftar', {}]] }); if (r) Router.segarkan(); }),
    pdf(b, c) { if (!Sesi.punya('pdf')) { toast(L('Unduh PDF tersedia mulai paket Pro.'), 'awas'); return Router.ke('paket'); } return sibuk(b, () => pdfRingkasan(Data.lihat('sesi.detail', { id: c.q.id }))); },
    async hapus(b, c) { if (await Dialog.tanya(L('Hapus percakapan'), L('Percakapan dan ringkasannya dihapus permanen.'), L('Hapus'), { bahaya: 1 })) await sibuk(b, async () => { await API.panggil('sesi.hapus', { id: c.q.id }, { sesudah: [['sesi.daftar', {}]] }); toast(L('Percakapan dihapus.'), 'ok'); Router.ke('riwayat', true); }); }
  }
});
