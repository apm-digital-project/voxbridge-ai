/* Menyalakan aplikasi: tema, bahasa, data awal, router, dan pemasangan di HP. */
'use strict';
['admin', 'admin-bayar', 'admin-metode', 'admin-harga', 'admin-grup', 'admin-chat', 'admin-pengguna', 'admin-ai', 'admin-bahasa', 'admin-identitas', 'admin-setelan'].forEach(h => Router.daftar(h, { admin: 1 }));
let _adm; const muatAdmin = () => window.AiSetup ? Promise.resolve() : _adm = _adm || Promise.all(['js/ai-setup.js', 'js/hal-admin.js'].map(u => new Promise((r, g) => { const s = document.createElement('script'); s.src = u + '?v=' + VERSI; s.async = false; s.onload = r; s.onerror = () => { _adm = null; g(new Error(u)); }; document.head.append(s); })));
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.vbPasang = e; });
window.addEventListener('hashchange', () => Router.buka());
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => aturTema());
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button][data-aksi]')) { e.preventDefault(); e.target.click(); } });
window.addEventListener('online', () => Obrolan.kirimTunda()); window.addEventListener('offline', () => toast(L('Anda sedang offline. Frasa darurat tetap bisa dibuka.'), 'awas'));
/* Cek ringan notifikasi hanya saat aplikasi terlihat */
let gerak = Date.now(); ['pointerdown', 'keydown'].forEach(v => document.addEventListener(v, () => { gerak = Date.now(); }, { passive: true }));
let cekT = Date.now(); setInterval(() => { if (document.hidden || !Sesi.token || Obrolan.s || Date.now() - cekT < (Date.now() - gerak > 120000 ? 240000 : 75000)) return; cekT = Date.now(); Data.jaringan('auth.boot', {}, Data.k('auth.boot', {}), true); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Sesi.token && !Obrolan.s && Date.now() - cekT > 45000) { cekT = Date.now(); Data.jaringan('auth.boot', {}, Data.k('auth.boot', {}), true); } });
(function nyala() {
  aturBahasa(Simpan.ambil('bahasa') || (navigator.languages || [navigator.language || 'id']).map(x => x.slice(0, 2).toLowerCase()).find(x => BAHASA_UI.includes(x)) || 'en', true);
  Bhs.siapkan(Sesi.awal?.bahasa); Sesi.merek(Sesi.awal?.setelan); aturTema(); if (Sesi.awal) Data.c[Data.k('publik.awal', {})] = { d: Sesi.awal, t: 0, h: cap(Sesi.awal), basi: true };
  /* Buka instan: pakai data terakhir dulu, lalu segarkan di latar */
  const b = Simpan.ambil('boot'); if (Sesi.token && b) { Sesi.boot = b; Data.pulihkan(); Data.c[Data.k('auth.boot', {})] = { d: b, t: 0, h: cap(b), basi: true }; }
  Router.buka(); if (/^https?:/.test(window.APP_CONFIG?.GAS_URL || '')) Sesi.muatAwal().then(() => { if (['masuk', 'mulai'].includes(Router.baca().id) && !$('#isi input')?.value) Router.segarkanDiam(); }).catch(() => { }); else if (Router.baca().id === 'masuk') toast('Alamat server belum diisi di js/config.js.', 'salah');
  API.hangatkan(); setTimeout(() => { Obrolan.kirimTunda(); if (Sesi.token) Data.siap([['sesi.daftar', {}], ['frasa.daftar', {}], ['chat.riwayat', {}]]); }, 1800);
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
