/* Inti aplikasi: API, cache data (tampil dulu, segarkan di latar), router, dialog, dan alat bantu tampilan. */
'use strict';
const VERSI = '1.0.0';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ik = (n, k = '') => `<svg class="ik ${k}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const jeda = ms => new Promise(r => setTimeout(r, ms));
const tunda = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const Simpan = {
  ambil(k, d = null) { try { const v = localStorage.getItem('vb_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  taruh(k, v) { try { v == null ? localStorage.removeItem('vb_' + k) : localStorage.setItem('vb_' + k, JSON.stringify(v)); } catch { } }
};
const rupiah = n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID'), dolar = n => '$' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const lama = d => { d = Math.max(0, Math.round(d || 0)); return String(Math.floor(d / 60)).padStart(2, '0') + ':' + String(d % 60).padStart(2, '0'); };
const menit = d => Math.floor((d || 0) / 60);
const tgl = (w, jam) => { try { return new Date(w).toLocaleString(LANG, jam ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } };
const acakId = p => p + Array.from(crypto.getRandomValues(new Uint8Array(12)), x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');

/* ===================== Muat & pesan ===================== */
const Muat = { n: 0, mulai() { if (++this.n === 1) this.t = setTimeout(() => $('#progres').classList.add('on'), 250); }, selesai() { if (--this.n <= 0) { this.n = 0; clearTimeout(this.t); $('#progres').classList.remove('on'); } } };
function toast(m, jenis = '') { const e = document.createElement('div'); e.className = 'toast ' + jenis; e.setAttribute('role', jenis === 'salah' ? 'alert' : 'status'); e.innerHTML = ik(jenis === 'ok' ? 'check' : jenis ? 'triangle-alert' : 'info') + `<span>${esc(m)}</span>`; $('#toast').append(e); setTimeout(() => e.remove(), jenis === 'salah' ? 4800 : 3000); }
function salahkan(er, wadah) {
  if (!er || er.senyap) return; $$('.salah', wadah || document).forEach(x => x.classList.remove('salah'));
  if (wadah && er.fields) Object.keys(er.fields).forEach((k, i) => { const x = $(`[name="${k}"]`, wadah); if (x) { (x.closest('.kolom') || x).classList.add('salah'); if (!i) x.focus(); } });
  if (er.code === 'KUOTA_HABIS') return Dialog.kuota(); toast(L(er.message), 'salah');
}

/* ===================== API ===================== */
class ApiError extends Error { constructor(code, message, fields) { super(message || 'Terjadi kesalahan.'); this.code = code; this.fields = fields; } }
/* Aksi baca: boleh diulang otomatis dan digabung menjadi satu panggilan. */
const BACA = new Set('publik.awal auth.boot berkas.ambil kwitansi.cek usaha.ambil org.ambil org.riwayat sesi.daftar sesi.detail frasa.daftar ruang.daftar ruang.info ruang.pesan pesanan.daftar chat.riwayat bantuan.ambil notif.daftar admin.dash admin.pesanan admin.metode admin.paket admin.grup admin.bantuan admin.bantuanDetail admin.pengguna admin.setelan admin.bahasa'.split(' '));
/* Aksi yang tidak mengubah data yang sedang tampil: cache tidak perlu dianggap basi. */
const RINGAN = /^(tr\.|rt\.|chat\.|ai\.|notif\.kuras|berkas\.|auth\.|ruang\.kirim|ruang\.gabung)/;
const API = {
  putus: false,
  async panggil(action, payload = {}, o = {}) {
    if (!/^https?:/.test(window.APP_CONFIG?.GAS_URL || '')) throw new ApiError('KONFIG', 'Alamat server belum diisi di js/config.js.');
    const req = { action, token: o.token ?? Sesi.token, payload: { ...payload } }; if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    try {
      const res = await this.kirim(req, o, 0);
      if (res.tokenBaru && !o.token) Sesi.simpanToken(res.tokenBaru);
      if (res.nq > 0) kuras();
      if (!res.ok) { const e = res.error || {}; if (e.code === 'AUTH_REQUIRED' && !o.token) Sesi.berakhir(); throw new ApiError(e.code, e.message, e.fields); }
      if (!BACA.has(action) && action !== 'batch') Data.setelahTulis(action, o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    } finally { if (!o.diam) Muat.selesai(); }
  },
  async kirim(req, o, coba) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), o.batas || 45000), baca = BACA.has(req.action) || req.action === 'batch';
    let res;
    try {
      const r = await fetch(window.APP_CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: c.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status); res = JSON.parse(await r.text()); this.putus = false;
    } catch (e) {
      clearTimeout(t); if (baca && coba < 2) { await jeda(600 * (coba + 1)); return this.kirim(req, o, coba + 1); }     // hanya aksi baca yang diulang saat jaringan putus
      this.putus = true; throw new ApiError('JARINGAN', e.name === 'AbortError' ? 'Server lambat merespons. Coba lagi.' : 'Tidak bisa terhubung. Periksa internet Anda.');
    }
    clearTimeout(t);
    if (!res.ok && res.error?.code === 'SERVER_BUSY' && coba < 2) { await jeda(700 * (coba + 1)); return this.kirim(req, o, coba + 1); }
    return res;
  },
  hangatkan() { try { const k = +sessionStorage.vbw || 0; if (Date.now() - k < 24e4 || !/^https?:/.test(APP_CONFIG.GAS_URL)) return; sessionStorage.vbw = Date.now(); fetch(APP_CONFIG.GAS_URL + '?w=buka', { mode: 'no-cors' }).catch(() => { }); } catch { } }
};
const kuras = tunda(() => { if (Sesi.token) API.panggil('notif.kuras', {}, { diam: true }).catch(() => { }); }, 600);

/* ===================== Data: tampil dari cache, segarkan di latar ===================== */
const cap = d => { const s = JSON.stringify(d) || ''; let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };
const Data = {
  c: {}, jalan: {}, epoch: 0, antre: null, SEGAR: 30000,
  k: (a, p) => a + '|' + JSON.stringify(p || {}),
  lihat(a, p) { return this.c[this.k(a, p)]?.d; },
  isi(a, p, d) { this.c[this.k(a, p)] = { d, t: Date.now(), h: cap(d) }; this.simpanSesi(); },
  ambil(a, p, o = {}) {
    const k = this.k(a, p), e = this.c[k];
    if (e && !o.paksa && !e.wajib) { if (e.basi || Date.now() - e.t > (o.ttl ?? this.SEGAR)) this.jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this.jaringan(a, o.paksa ? { ...p, _fresh: 1 } : p, k, !!o.diam);
  },
  jaringan(a, p, k, latar) {
    if (this.jalan[k]) return this.jalan[k];
    const ep = this.epoch;
    return this.jalan[k] = new Promise((ok, ga) => { if (!this.antre) { this.antre = []; setTimeout(() => this.kirim(), 0); } this.antre.push({ a, p: p || {}, ok, ga, latar }); }).then(d => {
      delete this.jalan[k]; if (ep !== this.epoch && latar) return d;
      const l = this.c[k], h = cap(d); this.c[k] = { d, t: Date.now(), h }; this.simpanSesi(); if (a === 'auth.boot') Sesi.terapkan(d);
      if (latar && l && l.h !== h) Router.segarkanDiam(k); return d;
    }, e => { delete this.jalan[k]; if (latar) return this.c[k]?.d ?? null; throw e; });
  },
  async kirim() {
    const q = this.antre; this.antre = null;
    while (q.length) {
      const pk = q.splice(0, 10), diam = pk.every(j => j.latar);
      if (pk.length === 1) { API.panggil(pk[0].a, pk[0].p, { diam }).then(pk[0].ok, pk[0].ga); continue; }
      API.panggil('batch', { calls: pk.map(j => ({ action: j.a, payload: j.p })) }, { diam }).then(h => pk.forEach((j, i) => {
        const r = h[i] || {}; if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru); if (r.ok) return j.ok(r.data);
        if (r.error?.code === 'AUTH_REQUIRED') Sesi.berakhir(); j.ga(new ApiError(r.error?.code, r.error?.message));
      }), e => pk.forEach(j => j.ga(e)));
    }
  },
  /* Setelah menyimpan: data sejenis wajib diambil baru, data lain tetap tampil seketika lalu disegarkan di latar. */
  setelahTulis(aksi, minta, hasil) {
    if (!RINGAN.test(aksi)) { this.epoch++; const awal = aksi.split('.')[0]; Object.keys(this.c).forEach(k => { this.c[k].basi = true; if (k.startsWith(awal + '.')) this.c[k].wajib = true; }); }
    (hasil || []).forEach((r, i) => { if (r?.ok && minta[i]) { this.isi(minta[i][0], minta[i][1], r.data); if (minta[i][0] === 'auth.boot') Sesi.terapkan(r.data); } });
  },
  siap(daftar, segera) { const f = () => daftar.forEach(([a, p]) => { const k = this.k(a, p); if (!this.c[k] && !this.jalan[k]) this.jaringan(a, p, k, true); }); segera ? f() : (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 800)); },
  simpanSesi: tunda(() => { try { const o = {}; Object.keys(Data.c).filter(k => !k.startsWith('berkas') && !k.startsWith('ruang.pesan')).sort((a, b) => Data.c[b].t - Data.c[a].t).slice(0, 30).forEach(k => o[k] = Data.c[k]); sessionStorage.setItem('vbd_' + Sesi.uid, JSON.stringify(o)); } catch { } }, 900),
  pulihkan() { try { const o = JSON.parse(sessionStorage.getItem('vbd_' + Sesi.uid) || '{}'); Object.keys(o).forEach(k => { this.c[k] = { ...o[k], basi: true }; }); } catch { } },
  kosongkan() { this.c = {}; this.jalan = {}; this.epoch++; try { Object.keys(sessionStorage).filter(k => k.startsWith('vbd_')).forEach(k => sessionStorage.removeItem(k)); } catch { } }
};
const Q = (a, p, o) => Data.ambil(a, p, o);
/* Simpan: sekaligus meminta data halaman ini yang terbaru, jadi cukup satu panggilan. */
const T = (a, p, o = {}) => API.panggil(a, p, { sesudah: o.sesudah ?? Router.kebutuhan(), ...o });

/* ===================== Sesi pengguna ===================== */
const Sesi = {
  token: Simpan.ambil('token', ''), uid: Simpan.ambil('uid', ''), boot: null, awal: Simpan.ambil('awal'),
  simpanToken(t) { this.token = t; Simpan.taruh('token', t); },
  terapkan(b) { if (!b) return; this.boot = b; this.uid = b.me.id; Simpan.taruh('uid', b.me.id); Simpan.taruh('boot', b); this.merek(b.setelan); Kerangka.lencana(); },
  merek(s) { if (!s) return; this.awal = { ...(this.awal || {}), setelan: s }; document.title = s.NAMA_PLATFORM || 'VoxBridge AI'; },
  set(k) { return this.awal?.setelan?.[k] || { NAMA_PLATFORM: 'VoxBridge AI', PEMILIK: 'Anca By APM Digital', SLOGAN: 'Penerjemah Percakapan Real-Time Dua Arah', WA_ADMIN: '087793887453', EMAIL_ADMIN: 'apmdigital69@gmail.com', BATAS_FRASA: '5', TRIAL_MENIT: '30' }[k] || ''; },
  async muatAwal() { const d = await Q('publik.awal', {}); this.awal = d; Simpan.taruh('awal', d); Bhs.siapkan(d.bahasa); this.merek(d.setelan); return d; },
  punya(f) { return !!this.boot?.kuota.fitur.includes(f); }, admin() { return this.boot?.me.peran === 'Admin'; },
  async masuk(res) { Data.kosongkan(); this.simpanToken(res.data.token); const b = res.sesudah?.[0]; if (b?.ok) { Data.isi('auth.boot', {}, b.data); this.terapkan(b.data); } else this.terapkan(await Q('auth.boot', {})); const t = Simpan.ambil('tujuan'); Simpan.taruh('tujuan', null); Router.ke(t || (this.admin() ? 'admin' : 'beranda'), true); },
  bersih() { this.token = ''; this.boot = null; ['token', 'uid', 'boot', 'tunda'].forEach(k => Simpan.taruh(k, null)); Data.kosongkan(); Berkas.kosongkan(); },
  berakhir() { if (!this.token) return; this.bersih(); toast(L('Sesi berakhir. Silakan masuk kembali.'), 'awas'); Router.ke('masuk', true); }
};

/* ===================== Berkas gambar (foto, logo, QRIS, bukti) ===================== */
const Berkas = {
  m: {}, async ambil(id) {
    if (this.m[id]) return this.m[id];
    try { const c = await caches.open('vb-berkas'), r = await c.match('/vb-berkas/' + id); if (r) return this.m[id] = await r.text(); } catch { }
    const d = await Q('berkas.ambil', { id }, { ttl: 1e9 }); this.m[id] = d.url; try { (await caches.open('vb-berkas')).put('/vb-berkas/' + id, new Response(d.url)); } catch { } return d.url;
  },
  isi(r = document) { $$('img[data-berkas]', r).forEach(i => { const id = i.dataset.berkas; delete i.dataset.berkas; i.removeAttribute('data-berkas'); if (this.m[id]) { i.src = this.m[id]; return; } this.ambil(id).then(u => { i.src = u; }).catch(() => { i.alt = L('Gambar gagal dimuat'); }); }); },
  kosongkan() { this.m = {}; try { caches.delete('vb-berkas'); } catch { } },
  /* Kecilkan gambar di HP sebelum dikirim. o: { maks, potong (persegi), png } */
  async kecilkan(f, o = {}) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) throw new ApiError('V', 'Berkas harus berupa gambar JPG atau PNG.'); if (f.size > 12e6) throw new ApiError('V', 'Ukuran gambar terlalu besar.');
    const u = URL.createObjectURL(f), i = new Image(); await new Promise((a, b) => { i.onload = a; i.onerror = () => b(new ApiError('V', 'Gambar tidak bisa dibaca.')); i.src = u; });
    const m = o.maks || 1000, c = document.createElement('canvas'), g = c.getContext('2d'); let w = i.naturalWidth, h = i.naturalHeight;
    if (o.potong) { const s = Math.min(w, h), z = o.potong.z || 1, k = s / z, x = (w - k) * (o.potong.x ?? .5), y = (h - k) * (o.potong.y ?? .5); c.width = c.height = Math.min(m, k); g.drawImage(i, x, y, k, k, 0, 0, c.width, c.width); }
    else { const s = Math.min(1, m / Math.max(w, h)); c.width = Math.round(w * s); c.height = Math.round(h * s); if (!o.png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(i, 0, 0, c.width, c.height); }
    URL.revokeObjectURL(u); return c.toDataURL(o.png ? 'image/png' : 'image/jpeg', .85);
  }
};
const foto = (u, w = 48) => u?.foto_id ? `<img class="foto" style="width:${w}px;height:${w}px" data-berkas="${esc(u.foto_id)}" alt="">` : `<span class="foto" style="width:${w}px;height:${w}px;font-size:${w * .42}px" aria-hidden="true">${esc((u?.nama || '?').trim()[0] || '?').toUpperCase()}</span>`;
const logo = (u, w = 48) => u?.logo_id ? `<img class="logo-k" style="width:${w}px;height:${w}px" data-berkas="${esc(u.logo_id)}" alt="">` : `<span class="logo-k" style="width:${w}px;height:${w}px">${ik('briefcase')}</span>`;

/* ===================== Dialog ===================== */
const Dialog = {
  buka({ judul, isi, kaki = '', tengah, tutup }) {
    const l = document.createElement('div'), f = document.activeElement; l.className = 'lapis' + (tengah ? ' t' : '');
    l.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-label="${esc(judul)}"><div class="baris"><h2 class="isi1">${esc(judul)}</h2><button class="bulat kc datar" data-tutup aria-label="${L('Tutup')}">${ik('x')}</button></div>${isi}${kaki ? `<div class="baris lipat">${kaki}</div>` : ''}</div>`;
    const selesai = () => { if (!l.isConnected) return; l.remove(); document.removeEventListener('keydown', tombol); tutup?.(); f?.focus?.(); };
    const tombol = e => { if (e.key === 'Escape' && l === $$('.lapis').at(-1)) selesai(); if (e.key === 'Tab') { const a = $$('button,input,select,textarea,a[href]', l).filter(x => !x.disabled && x.offsetParent); if (!a.length) return; if (e.shiftKey && document.activeElement === a[0]) { e.preventDefault(); a.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === a.at(-1)) { e.preventDefault(); a[0].focus(); } } };
    l.addEventListener('click', e => { if (e.target === l || e.target.closest('[data-tutup]')) selesai(); }); document.addEventListener('keydown', tombol); document.body.append(l); Berkas.isi(l);
    ($('[autofocus]', l) || $('.dialog button:not([data-tutup]),.dialog input', l) || $('[data-tutup]', l)).focus({ preventScroll: true }); return { el: l, tutup: selesai };
  },
  tanya(judul, isi, ya, o = {}) {
    return new Promise(r => { let h = null; const d = this.buka({ judul, tengah: true, isi: `<p class="redup">${isi}</p>` + (o.alasan ? `<label class="isian"><span>${esc(o.alasan)}</span><textarea class="masukan" name="alasan" autofocus></textarea></label>` : '') + (o.sandi ? `<label class="isian"><span>${L('Kata sandi admin')}</span><input class="masukan" type="password" name="sandi" autocomplete="current-password" autofocus></label>` : ''), kaki: `<button class="btn lembut isi1" data-tutup>${L('Batal')}</button><button class="btn isi1 ${o.bahaya ? 'merah' : ''}" data-ya>${esc(ya)}</button>`, tutup: () => r(h) }); $('[data-ya]', d.el).onclick = () => { const a = $('[name=alasan],[name=sandi]', d.el); if (a && !a.value.trim()) { a.classList.add('salah'); a.focus(); return; } h = a ? a.value.trim() : true; d.tutup(); }; });
  },
  kuota() { if ($('#dk')) return; const d = this.buka({ judul: L('Kuota menit habis'), tengah: true, isi: `<div class="kosong" id="dk" style="padding:0"><img src="img/voxi-dengar.webp" alt=""><p class="redup">${L('Top-up atau pilih paket untuk melanjutkan percakapan.')}</p></div>`, kaki: `<a class="btn l" href="#/paket" data-tutup>${L('Lihat paket')}</a>` }); return d; },
  bahasa() {
    const d = this.buka({ judul: L('Bahasa aplikasi'), isi: `<div class="kisi2">${BAHASA_UI.map(k => `<button class="kartu ${k === LANG ? 'pilih' : ''}" data-b="${k}" style="border-radius:20px;box-shadow:none;background:var(--kartu-2)"><span class="baris">${Bhs.bendera(k)}<span class="tebal potong" lang="${k}">${Bhs.dunia[k].asli}</span></span></button>`).join('')}</div>` });
    d.el.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) { d.tutup(); gantiBahasa(b.dataset.b); } });
  }
};
function gantiBahasa(k) { aturBahasa(k); if (Sesi.boot && Sesi.boot.me.bahasa !== k) { Sesi.boot.me.bahasa = k; API.panggil('profil.simpan', { bahasa: k }, { diam: true }).catch(() => { }); } Kerangka.jenis = ''; Router.buka(); }
async function sibuk(b, fn) { if (!b || b.getAttribute('aria-busy') === 'true') return; const h = b.innerHTML, w = b.offsetWidth; b.setAttribute('aria-busy', 'true'); b.style.minWidth = w + 'px'; b.innerHTML = '<span class="putar"></span>'; try { return await fn(); } catch (e) { salahkan(e, b.closest('form,.dialog')); if (!(e instanceof ApiError)) console.error(e); } finally { if (b.isConnected) { b.innerHTML = h; b.removeAttribute('aria-busy'); b.style.minWidth = ''; } } }

/* ===================== Potongan tampilan ===================== */
const kepala = (judul, sub, o = {}) => `<header class="kepala">${o.kembali ? `<a class="bulat" href="#/${o.kembali === true ? 'beranda' : o.kembali}" aria-label="${L('Kembali')}">${ik('arrow-left', RTL() ? 'balik' : '')}</a>` : ''}${o.kiri || ''}<div class="isi1"><h1>${esc(judul)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div><div class="kunci-kanan">${o.kanan || ''}${o.tanpaGlobe ? '' : globe()}</div></header>`;
const globe = () => `<button class="pil" data-aksi="bahasa" aria-label="${L('Bahasa aplikasi')}">${ik('globe', 'k')}${LANG.toUpperCase()}</button>`;
const kosong = (t, aksi = '', gb = 'sapa') => `<div class="kartu kosong"><img src="img/voxi-${gb}.webp" alt=""><p class="redup">${esc(t)}</p>${aksi}</div>`;
const rangka = n => `<div class="hal">${'<div class="rangka"></div>'.repeat(n || 1)}<div class="rangka t"></div><div class="rangka"></div></div>`;
const isian = (label, name, o = {}) => `<label class="isian"><span>${esc(label)}</span>${o.pilih ? `<select class="masukan" name="${name}">${o.pilih}</select>` : o.panjang ? `<textarea class="masukan" name="${name}" maxlength="${o.maks || 500}" placeholder="${esc(o.ph || '')}">${esc(o.nilai)}</textarea>` : `<div class="kolom">${o.ikon ? `<span class="ikon penuh">${ik(o.ikon, 'k')}</span>` : ''}<input name="${name}" type="${o.tipe || 'text'}" value="${esc(o.nilai)}" placeholder="${esc(o.ph || '')}" ${o.maks ? `maxlength="${o.maks}"` : ''} ${o.attr || ''} style="${o.ikon ? '' : 'padding-inline-start:12px'}">${o.tipe === 'password' ? `<button type="button" data-aksi="lihatSandi" aria-label="${L('Tampilkan kata sandi')}">${ik('eye')}</button>` : ''}</div>`}${o.bantu ? `<small>${esc(o.bantu)}</small>` : ''}</label>`;
const sakelar = (aksi, on, label) => `<span class="sakelar"><input type="checkbox" data-ubah="${aksi}" ${on ? 'checked' : ''} aria-label="${esc(label)}"><i></i></span>`;
const STATUS = { Menunggu: 'emas', 'Belum Dibayar': 'emas', Disetujui: 'hijau', Diterima: 'hijau', Aktif: 'hijau', Selesai: 'hijau', Ditolak: 'merah', Terbuka: 'merah', Blokir: 'merah', 'Menunggu Pengguna': 'emas' };
const lencana = s => `<span class="lencana ${STATUS[s] || 'abu'}">${esc(L(s))}</span>`;
const dataForm = f => { const o = {}; new FormData(f).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; };
async function salinTeks(t) { try { await navigator.clipboard.writeText(t); toast(L('Tersalin'), 'ok'); } catch { const d = Dialog.buka({ judul: L('Salin'), isi: `<input class="masukan" readonly value="${esc(t)}">` }); $('input', d.el).select(); } }
const waTaut = (no, t) => 'https://wa.me/' + String(no).replace(/\D/g, '').replace(/^0/, '62') + '?text=' + encodeURIComponent(t);

/* ===================== Kerangka & router ===================== */
const Kerangka = {
  jenis: '',
  pasang(j) {
    if (this.jenis === j) return; this.jenis = j; document.body.className = j === 'nav' ? 'ber-nav' : j === 'admin' ? 'admin' : '';
    const a = $('#app');
    if (j === 'admin') a.innerHTML = Admin.kerangka();
    else a.innerHTML = `<main id="isi"></main>` + (j === 'nav' ? `<nav class="nav" aria-label="${L('Menu utama')}"><div>${[['beranda', 'house', 'Beranda'], ['riwayat', 'history', 'Riwayat'], ['konteks', 'mic', ''], ['chat', 'message-circle', 'Chat'], ['akun', 'user', 'Akun']].map(([h, i, t]) => t ? `<a href="#/${h}" data-nav="${h}">${ik(i)}<span>${L(t)}</span></a>` : `<a class="mik" href="#/${h}" data-nav="${h}" aria-label="${L('Mulai Percakapan')}">${ik(i, 'b')}</a>`).join('')}</div></nav>` : '');
    this.lencana();
  },
  tandai(n) { $$('[data-nav]').forEach(a => a.dataset.nav === n ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); },
  lencana() {
    const b = Sesi.boot; if (!b) return; const s = (sel, n) => { const e = $(sel); if (!e) return; $('.angka', e)?.remove(); if (n > 0) e.insertAdjacentHTML('beforeend', `<span class="angka">${n > 99 ? '99+' : n}</span>`); };
    s('.nav [data-nav=chat]', b.bantuan + b.belumBaca); if (b.admin) { s('[data-nav=admin-bayar]', b.admin.pesanan); s('[data-nav=admin-grup]', b.admin.grup); s('[data-nav=admin-chat]', b.admin.bantuan); }
  }
};
const Router = {
  hal: {}, seq: 0, kini: null, ctx: null,
  daftar(id, d) { this.hal[id] = d; },
  ke(h, ganti) { const u = '#/' + h; if (location.hash === u) return this.buka(); if (ganti) { history.replaceState(null, '', u); this.buka(); } else location.hash = u; },
  baca() { const [p, q] = location.hash.replace(/^#\/?/, '').split('?'); return { id: p || '', q: Object.fromEntries(new URLSearchParams(q || '')) }; },
  kebutuhan() { const d = this.kini; return d && !d.publik ? [['auth.boot', {}], ...(d.muat ? d.muat(this.ctx?.q || {}) : [])].slice(0, 6) : []; },
  async buka(diam) {
    let { id, q } = this.baca(), d = this.hal[id];
    if (!d) { id = Sesi.token ? 'beranda' : Simpan.ambil('bahasa') ? 'masuk' : 'mulai'; return this.ke(id, true); }
    if (!d.publik && !Sesi.token) { Simpan.taruh('tujuan', location.hash.slice(2)); return this.ke(Simpan.ambil('bahasa') ? 'masuk' : 'mulai', true); }
    if (d.admin && Sesi.boot && !Sesi.admin()) return this.ke('beranda', true);
    const my = ++this.seq; if (!diam) { this.ctx?.tutup?.forEach(f => f()); $$('.lapis').forEach(x => x.remove()); }
    if (d.admin) { try { await muatAdmin(); } catch { return toast(L('Tidak bisa terhubung. Periksa internet Anda.'), 'salah'); } if (my !== this.seq) return; d = this.hal[id]; }
    Kerangka.pasang(d.admin ? 'admin' : d.nav ? 'nav' : 'polos'); Kerangka.tandai(typeof d.nav === 'string' ? d.nav : id);
    const wadah = $('#isi'), t = diam ? 0 : setTimeout(() => { if (my === this.seq) { wadah.innerHTML = d.admin ? Admin.rangka(d) : rangka(d.rangka); window.scrollTo(0, 0); } }, 90);
    const ctx = { q, id, tutup: diam ? this.ctx?.tutup || [] : [], keluar(f) { this.tutup.push(f); }, basi: () => my !== this.seq };
    try {
      const minta = d.publik && !d.pakaiBoot ? (d.muat ? d.muat(q) : []) : [...(Sesi.token ? [['auth.boot', {}]] : []), ...(d.muat ? d.muat(q) : [])];
      const h = await Promise.all(minta.map(([a, p]) => Q(a, p))); if (my !== this.seq) return; if (minta[0]?.[0] === 'auth.boot') { Sesi.terapkan(h[0]); h.shift(); if (d.admin && !Sesi.admin()) return this.ke('beranda', true); }
      clearTimeout(t); this.kini = d; this.ctx = ctx; ctx.data = h;
      const gulir = window.scrollY; document.documentElement.classList.toggle('diam', !!diam); wadah.innerHTML = d.gambar(ctx, ...h); Berkas.isi(wadah); d.pasang?.(wadah, ctx, ...h); window.scrollTo(0, diam ? gulir : 0);
    } catch (e) {
      clearTimeout(t); if (my !== this.seq) return; if (!(e instanceof ApiError)) console.error(e); if (e.code === 'AUTH_REQUIRED') return;
      wadah.innerHTML = (d.admin ? '<div class="adm-isi">' : '<div class="hal penuh">') + kosong(L(e.message), `<button class="btn" data-aksi="ulangi">${ik('refresh-cw')}${L('Coba lagi')}</button><a class="tautan" href="#/beranda">${L('Kembali ke Beranda')}</a>`, 'dengar') + '</div>';
    }
  },
  /* Data berubah di latar: gambar ulang tanpa kedip, kecuali pengguna sedang mengetik atau halaman mengurus sendiri. */
  segarkanDiam: tunda(function () { const d = Router.kini, a = document.activeElement; if (!d || d.mandiri || $('.lapis') || (a && $('#isi')?.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return; Router.buka(true); }, 120),
  segarkan() { return this.buka(true); }
};
/* Aksi umum lewat data-aksi="nama" (halaman bisa punya aksi sendiri) */
const Aksi = {
  bahasa: () => Dialog.bahasa(), ulangi: () => Router.buka(), salin: b => salinTeks(b.dataset.teks),
  lihatSandi(b) { const i = $('input', b.parentNode); i.type = i.type === 'password' ? 'text' : 'password'; b.innerHTML = ik(i.type === 'password' ? 'eye' : 'eye-off'); },
  pasang: async () => { if (!window.vbPasang) return Dialog.buka({ judul: L('Pasang di HP'), isi: `<ol class="poin"><li><b>Android (Chrome)</b>: ${L('buka menu titik tiga, lalu pilih Instal aplikasi.')}</li><li><b>iPhone (Safari)</b>: ${L('ketuk tombol Bagikan, lalu Tambahkan ke Layar Utama.')}</li></ol>` }); window.vbPasang.prompt(); await window.vbPasang.userChoice; window.vbPasang = null; }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-aksi]'); if (!b || b.disabled) return; const n = b.dataset.aksi, f = Router.kini?.aksi?.[n] || Aksi[n]; if (f) { if (b.tagName === 'A') e.preventDefault(); f.call(Router.kini, b, Router.ctx, e); } });
document.addEventListener('change', e => { const b = e.target.closest('[data-ubah]'); if (b) Router.kini?.ubah?.[b.dataset.ubah]?.call(Router.kini, b, Router.ctx); });
document.addEventListener('submit', e => { const f = e.target.closest('form[data-kirim]'); if (!f) return; e.preventDefault(); const h = Router.kini?.kirim?.[f.dataset.kirim]; if (h) sibuk(e.submitter || $('button[type=submit],button:not([type=button])', f), () => h.call(Router.kini, dataForm(f), f, Router.ctx)); });
/* Ambil data lebih dulu saat jari/kursor menyentuh tautan menu */
const niat = {}; ['pointerover', 'touchstart', 'focusin'].forEach(v => document.addEventListener(v, e => { const a = e.target.closest?.('a[href^="#/"]'); if (!a || !Sesi.token) return; const [i, q] = a.getAttribute('href').slice(2).split('?'), d = Router.hal[i], k = i + q; if (!d?.muat || Date.now() - (niat[k] || 0) < 30000) return; niat[k] = Date.now(); Data.siap(d.muat(Object.fromEntries(new URLSearchParams(q || ''))), true); }, { passive: true }));
