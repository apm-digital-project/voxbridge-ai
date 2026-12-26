/* Katalog bahasa: 10 bahasa aplikasi, bahasa dunia, dan bahasa daerah per provinsi beserta status dukungannya. */
'use strict';
/* [kode, nama asli, nama (kunci terjemahan), kode suara browser, bendera] */
const BAHASA_DUNIA = [
  ['id', 'Indonesia', 'Indonesia', 'id-ID', 'h:#DC2626,#fff'], ['en', 'English', 'Inggris', 'en-US', 'uk'], ['zh', '中文', 'Mandarin', 'zh-CN', 'cn'], ['ja', '日本語', 'Jepang', 'ja-JP', 'o:#fff,#DC2626'], ['ko', '한국어', 'Korea', 'ko-KR', 'kr'],
  ['ar', 'العربية', 'Arab', 'ar-SA', 'sa'], ['es', 'Español', 'Spanyol', 'es-ES', 'h:#C60B1E,#FFC400,#FFC400,#C60B1E'], ['fr', 'Français', 'Prancis', 'fr-FR', 'v:#1D4ED8,#fff,#DC2626'], ['de', 'Deutsch', 'Jerman', 'de-DE', 'h:#111827,#DC2626,#FBBF24'], ['ru', 'Русский', 'Rusia', 'ru-RU', 'h:#fff,#2563EB,#DC2626'],
  ['ms', 'Melayu', 'Melayu', 'ms-MY', 'my'], ['th', 'ไทย', 'Thai', 'th-TH', 'h:#DC2626,#fff,#1E3A8A,#1E3A8A,#fff,#DC2626'], ['vi', 'Tiếng Việt', 'Vietnam', 'vi-VN', 'o:#DC2626,#FACC15'], ['hi', 'हिन्दी', 'Hindi', 'hi-IN', 'h:#F97316,#fff,#16A34A'], ['it', 'Italiano', 'Italia', 'it-IT', 'v:#16A34A,#fff,#DC2626'],
  ['pt', 'Português', 'Portugis', 'pt-BR', 'o:#16A34A,#FACC15'], ['nl', 'Nederlands', 'Belanda', 'nl-NL', 'h:#DC2626,#fff,#1D4ED8'], ['tr', 'Türkçe', 'Turki', 'tr-TR', 'o:#DC2626,#fff'], ['tl', 'Filipino', 'Filipina', 'fil-PH', 'h:#1D4ED8,#DC2626']
];
const BAHASA_UI = ['id', 'en', 'zh', 'ja', 'ko', 'ar', 'es', 'fr', 'de', 'ru'];
/* Bahasa keluaran suara real-time dan bahasa yang dikenali mesin suara (Whisper) */
const RT_KELUAR = ['id', 'en', 'zh', 'ja', 'ko', 'es', 'fr', 'de', 'ru', 'pt', 'it', 'vi', 'hi'];
const PROVINSI = ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Sumatera Selatan', 'Kepulauan Bangka Belitung', 'Bengkulu', 'Lampung', 'Banten', 'DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Maluku', 'Maluku Utara', 'Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan'];
/* [kode, nama, provinsi (boleh lebih dari satu, dipisah |), status]. suara = bicara & dengar · teks = ketik & baca · belum = belum didukung.
   Status di sini adalah bawaan; Admin bisa mengubahnya di menu Bahasa setelah diuji penutur asli. */
const BAHASA_DAERAH = [
  ['jv', 'Jawa', 'Jawa Tengah|DI Yogyakarta|Jawa Timur|Banten|Lampung', 'suara'], ['su', 'Sunda', 'Jawa Barat|Banten', 'suara'],
  ['ban', 'Bali', 'Bali|Nusa Tenggara Barat', 'teks'], ['bug', 'Bugis', 'Sulawesi Selatan', 'teks'], ['mak', 'Makassar', 'Sulawesi Selatan', 'teks'], ['min', 'Minangkabau', 'Sumatera Barat|Riau', 'teks'], ['ace', 'Aceh', 'Aceh', 'teks'], ['bjn', 'Banjar', 'Kalimantan Selatan|Kalimantan Tengah|Kalimantan Timur', 'teks'], ['mad', 'Madura', 'Jawa Timur', 'teks'], ['bbc', 'Batak Toba', 'Sumatera Utara', 'teks'], ['nij', 'Dayak Ngaju', 'Kalimantan Tengah', 'teks'],
  ['gay', 'Gayo', 'Aceh'], ['btx', 'Batak Karo', 'Sumatera Utara'], ['btm', 'Batak Mandailing', 'Sumatera Utara'], ['nia', 'Nias', 'Sumatera Utara'], ['mwv', 'Mentawai', 'Sumatera Barat'], ['zlm-ri', 'Melayu Riau', 'Riau'], ['zlm-kr', 'Melayu Kepulauan Riau', 'Kepulauan Riau'], ['jax', 'Melayu Jambi', 'Jambi'], ['kvr', 'Kerinci', 'Jambi'],
  ['mui', 'Palembang (Musi)', 'Sumatera Selatan'], ['kge', 'Komering', 'Sumatera Selatan'], ['mfb', 'Melayu Bangka', 'Kepulauan Bangka Belitung'], ['rej', 'Rejang', 'Bengkulu'], ['pse', 'Serawai', 'Bengkulu'], ['ljp', 'Lampung Api', 'Lampung'], ['abl', 'Lampung Nyo', 'Lampung'], ['bac', 'Sunda Baduy', 'Banten'], ['bew', 'Betawi', 'DKI Jakarta|Banten|Jawa Barat'], ['jv-cb', 'Jawa Cirebon', 'Jawa Barat'], ['osi', 'Osing', 'Jawa Timur'], ['tes', 'Tengger', 'Jawa Timur'],
  ['sas', 'Sasak', 'Nusa Tenggara Barat'], ['smw', 'Sumbawa', 'Nusa Tenggara Barat'], ['bhp', 'Bima', 'Nusa Tenggara Barat'], ['aoz', 'Dawan', 'Nusa Tenggara Timur'], ['mqy', 'Manggarai', 'Nusa Tenggara Timur'], ['xbr', 'Kambera (Sumba)', 'Nusa Tenggara Timur'], ['slp', 'Lamaholot', 'Nusa Tenggara Timur'], ['iba', 'Iban', 'Kalimantan Barat'], ['knx', 'Kendayan', 'Kalimantan Barat'], ['mhy', "Ma'anyan", 'Kalimantan Tengah'], ['vkt', 'Kutai', 'Kalimantan Timur'], ['tid', 'Tidung', 'Kalimantan Utara'],
  ['tdn', 'Tondano', 'Sulawesi Utara'], ['sxn', 'Sangihe', 'Sulawesi Utara'], ['mog', 'Mongondow', 'Sulawesi Utara'], ['gor', 'Gorontalo', 'Gorontalo'], ['lew', 'Kaili', 'Sulawesi Tengah'], ['pmf', 'Pamona', 'Sulawesi Tengah'], ['mdr', 'Mandar', 'Sulawesi Barat'], ['sda', 'Toraja', 'Sulawesi Selatan'], ['lbw', 'Tolaki', 'Sulawesi Tenggara'], ['mnb', 'Muna', 'Sulawesi Tenggara'], ['abs', 'Melayu Ambon', 'Maluku'], ['kei', 'Kei', 'Maluku'], ['tft', 'Ternate', 'Maluku Utara'], ['tlb', 'Tobelo', 'Maluku Utara'],
  ['set', 'Sentani', 'Papua'], ['bhw', 'Biak', 'Papua'], ['wad', 'Wandamen', 'Papua Barat'], ['mxn', 'Moi', 'Papua Barat Daya'], ['ayz', 'Maybrat', 'Papua Barat Daya'], ['ekg', 'Mee', 'Papua Tengah'], ['dnw', 'Dani', 'Papua Pegunungan'], ['yli', 'Yali', 'Papua Pegunungan'], ['mrz', 'Marind', 'Papua Selatan'], ['asc', 'Asmat', 'Papua Selatan']
];
const Bhs = {
  dunia: {}, daerah: {}, urutD: [],
  siapkan(ubahan) {
    this.dunia = {}; this.daerah = {};
    BAHASA_DUNIA.forEach(b => { this.dunia[b[0]] = { id: b[0], asli: b[1], nama: b[2], suara: b[3], bendera: b[4], status: 'suara' }; });
    BAHASA_DAERAH.forEach(b => { this.daerah[b[0]] = { id: b[0], nama: b[1], prov: b[2].split('|'), status: b[3] || 'belum', daerah: true }; });
    (ubahan || []).forEach(u => { if (this.dunia[u.id]) return; const l = this.daerah[u.id]; this.daerah[u.id] = { id: u.id, nama: u.nama, prov: u.provinsi ? u.provinsi.split('|').map(x => x.trim()) : (l ? l.prov : []), status: u.status, daerah: true }; });
    const p = { suara: 0, teks: 1, frasa: 2, belum: 3 };
    this.urutD = Object.values(this.daerah).sort((a, b) => p[a.status] - p[b.status] || a.nama.localeCompare(b.nama));
  },
  ambil(k) { return this.dunia[k] || this.daerah[k] || null; },
  nama(k) { if (k === 'auto') return L('Otomatis'); const b = this.ambil(k); return b ? (b.daerah ? b.nama : L(b.nama)) : (k || '-'); },
  bisaSuara(k) { const b = this.ambil(k); return !!b && b.status === 'suara'; },
  lokal(k) { const b = this.dunia[k]; return b ? b.suara : k === 'jv' ? 'jv-ID' : k === 'su' ? 'su-ID' : 'id-ID'; },
  /* <option> untuk pemilih bahasa: dunia + daerah yang siap */
  opsi(pilih, o = {}) {
    const op = b => `<option value="${b.id}" ${b.id === pilih ? 'selected' : ''}>${esc(b.daerah ? b.nama + (b.status === 'teks' ? ' (' + L('teks') + ')' : '') : L(b.nama) + (b.asli !== L(b.nama) ? ' · ' + b.asli : ''))}</option>`;
    return (o.auto ? `<option value="auto" ${pilih === 'auto' ? 'selected' : ''}>${L('Deteksi otomatis')}</option>` : '') + `<optgroup label="${L('Bahasa dunia')}">${Object.values(this.dunia).map(op).join('')}</optgroup>` +
      (o.tanpaDaerah ? '' : `<optgroup label="${L('Bahasa daerah Indonesia')}">${this.urutD.filter(b => b.status === 'suara' || b.status === 'teks').map(op).join('')}</optgroup>`);
  },
  bendera(k) {
    const b = this.dunia[k]; if (!b) return `<span class="bendera" style="display:grid;place-items:center;background:var(--lembut);color:var(--utama)">${ik('map-pin', 'k')}</span>`;
    const w = 34, h = 24, s = b.bendera, m = s.slice(0, 2), c = s.slice(2).split(',');
    let g = '';
    if (m === 'h:') g = c.map((x, i) => `<rect y="${i * h / c.length}" width="${w}" height="${h / c.length + .5}" fill="${x}"/>`).join('');
    else if (m === 'v:') g = c.map((x, i) => `<rect x="${i * w / c.length}" width="${w / c.length + .5}" height="${h}" fill="${x}"/>`).join('');
    else if (m === 'o:') g = `<rect width="${w}" height="${h}" fill="${c[0]}"/><circle cx="17" cy="12" r="6.5" fill="${c[1]}"/>`;
    else if (s === 'uk') g = `<rect width="34" height="24" fill="#1E3A8A"/><path d="M0 0l34 24M34 0L0 24" stroke="#fff" stroke-width="5"/><path d="M0 0l34 24M34 0L0 24" stroke="#DC2626" stroke-width="2"/><path d="M17 0v24M0 12h34" stroke="#fff" stroke-width="8"/><path d="M17 0v24M0 12h34" stroke="#DC2626" stroke-width="4"/>`;
    else if (s === 'cn') g = `<rect width="34" height="24" fill="#DC2626"/><path d="M8 4l1.3 3.8H13l-3 2.3 1.1 3.6L8 11.5l-3.1 2.2L6 10.1 3 7.8h3.7z" fill="#FACC15"/>`;
    else if (s === 'kr') g = `<rect width="34" height="24" fill="#fff"/><path d="M11 12a6 6 0 0112 0" fill="#DC2626"/><path d="M11 12a6 6 0 0012 0" fill="#1D4ED8"/>`;
    else if (s === 'sa') g = `<rect width="34" height="24" fill="#15803D"/><path d="M8 16h18M10 8h14" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`;
    else if (s === 'my') g = `<rect width="34" height="24" fill="#fff"/><path d="M0 2h34M0 8h34M0 14h34M0 20h34" stroke="#DC2626" stroke-width="3"/><rect width="17" height="13" fill="#1E3A8A"/><circle cx="8" cy="6.5" r="4" fill="#FACC15"/>`;
    return `<svg class="bendera" viewBox="0 0 34 24" preserveAspectRatio="none" aria-hidden="true">${g}</svg>`;
  }
};
/* Frasa siap pakai (terjemahannya sudah ada di kamus 10 bahasa, jadi bisa dipakai tanpa internet dan tanpa kuota). */
const FRASA_SIAP = {
  santai: ['Bisa ulangi lebih pelan?', 'Berapa harganya?', 'Terima kasih banyak', 'Di mana toilet?', 'Boleh minta foto bersama?'],
  bisnis: ['Bisa ulangi lebih pelan?', 'Kapan bisa dikirim?', 'Apakah harganya bisa dinegosiasikan?', 'Terima kasih banyak'],
  kuliner: ['Apakah ada menu tanpa kacang?', 'Apakah ini halal?', 'Tolong jangan pedas', 'Minta tagihannya', 'Berapa harganya?'],
  transportasi: ['Di mana stasiun terdekat?', 'Tolong antar ke alamat ini', 'Berapa lama perjalanannya?', 'Berapa harganya?'],
  medis: ['Tolong panggil ambulans', 'Saya butuh dokter', 'Saya alergi obat ini', 'Sakitnya di sini', 'Saya sulit bernapas']
};
const KONTEKS = [['santai', 'Santai / Turis', 'Bahasa kasual, ramah, dan penjelasan slang', 'compass', 'penuh'], ['bisnis', 'Bisnis', 'Nada formal untuk rapat dan negosiasi', 'briefcase', ''], ['kuliner', 'Kuliner', 'Nama hidangan, tingkat pedas, halal, dan alergi', 'utensils', 'emas'], ['transportasi', 'Transportasi', 'Penunjuk arah, tiket, taksi, dan bandara', 'train-front', 'hijau'], ['medis', 'Medis Darurat', 'Gejala dan obat diterjemahkan apa adanya', 'heart-pulse', 'merah']];
