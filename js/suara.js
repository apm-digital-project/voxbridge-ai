/* Suara: mikrofon + deteksi bicara, pengenalan suara browser, pembacaan hasil, suara real-time, dan perangkat Bluetooth. */
'use strict';
const Perangkat = {
  pola: /bluetooth|airpod|buds|headset|headphone|earphone|hands-?free|wh-\d|tws|jabra|sony|bose/i,
  set: { mik: '', spk: '', cepat: 1, suara: {}, ...Simpan.ambil('perangkat', {}) },
  simpan(o) { Object.assign(this.set, o); Simpan.taruh('perangkat', this.set); },
  bisaPilihSpeaker: () => 'setSinkId' in HTMLMediaElement.prototype && !/iPad|iPhone|iPod/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  async daftar() { try { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind !== 'videoinput'); } catch { return []; } },
  async headset() { return (await this.daftar()).find(d => this.pola.test(d.label)) || null; },
  async arahkan(a) { if (this.set.spk && this.bisaPilihSpeaker()) try { await a.setSinkId(this.set.spk); } catch { } return a; }
};
async function bukaMik() {
  if (!navigator.mediaDevices?.getUserMedia) throw new ApiError('MIK', 'Browser ini tidak mendukung mikrofon. Pakai Chrome atau Safari terbaru.');
  const dasar = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };
  try { return await navigator.mediaDevices.getUserMedia({ audio: Perangkat.set.mik ? { ...dasar, deviceId: { exact: Perangkat.set.mik } } : dasar }); }
  catch (e) {
    if (Perangkat.set.mik && /NotFound|Overconstrained/.test(e.name)) { Perangkat.simpan({ mik: '' }); return bukaMik(); }
    throw new ApiError('MIK', e.name === 'NotAllowedError' ? 'Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan browser.' : 'Mikrofon tidak bisa dibuka. Tutup aplikasi lain yang memakai mikrofon.');
  }
}
/* Perekam: mendengarkan terus, memotong per ucapan. Batas hening menyesuaikan gaya bicara, jadi bicara lambat tidak terpotong. */
class Perekam {
  constructor(o) { this.o = o; this.dijeda = false; }
  async mulai() {
    this.stream = await bukaMik(); if (this.selesai) return this.lepas(); this.ac = new (window.AudioContext || window.webkitAudioContext)(); await this.ac.resume?.(); if (this.selesai) return this.lepas();
    this.an = this.ac.createAnalyser(); this.an.fftSize = 1024; this.ac.createMediaStreamSource(this.stream).connect(this.an);
    this.buf = new Float32Array(1024); this.lantai = .006; this.jedaMaks = 0; this.mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
    this.rekam(); this.timer = setInterval(() => this.cek(), 50); this.stream.getAudioTracks()[0].addEventListener('ended', () => this.o.putus?.());
  }
  rekam() { const r = new MediaRecorder(this.stream, { mimeType: this.mime || undefined, audioBitsPerSecond: 32000 }), b = []; r.ondataavailable = e => e.data.size && b.push(e.data); r.onstop = () => { if (r.pakai) this.o.ucapan(new Blob(b, { type: r.mimeType || 'audio/webm' }), r.pakai); }; r.start(); this.r = r; this.t0 = performance.now(); this.bicara = false; this.akhir = 0; }
  cek() {
    if (this.dijeda) return; const n = performance.now(); let s = 0; this.an.getFloatTimeDomainData(this.buf); for (const x of this.buf) s += x * x; const v = Math.sqrt(s / 1024), ambang = Math.max(.011, this.lantai * 2.8);
    this.o.level?.(Math.min(1, v * 9));
    if (v > ambang) {
      this.naik = (this.naik || 0) + 1;
      if (!this.bicara && this.naik >= 2) { this.bicara = true; this.mulaiB = n; this.jedaMaks = 0; this.o.bicara?.(true); }
      if (this.bicara && this.akhir && n - this.akhir > 250) this.jedaMaks = Math.max(this.jedaMaks, n - this.akhir); this.akhir = n;
    } else { this.naik = 0; if (!this.bicara) this.lantai = this.lantai * .95 + v * .05; }
    if (this.bicara) {
      const durasi = this.akhir - this.mulaiB, hening = Math.min(1700, Math.max(durasi < 1200 ? 1000 : 750, this.jedaMaks * 1.6));
      if (n - this.akhir > hening || n - this.mulaiB > 25000) { const layak = durasi > 280; this.o.bicara?.(false); this.potong(layak ? durasi : 0); }
    } else if (n - this.t0 > 4000) this.potong(0);             // hening: buang rekaman agar tidak dikirim
  }
  potong(pakai) { const r = this.r; r.pakai = pakai; if (r.state !== 'inactive') r.stop(); if (!this.selesai) this.rekam(); }
  jeda() { this.dijeda = true; this.o.level?.(0); if (this.r?.state === 'recording') { this.r.pakai = 0; this.r.stop(); } }
  lanjut() { if (!this.dijeda || this.selesai) return; this.dijeda = false; this.rekam(); }
  lepas() { this.stream?.getTracks().forEach(t => t.stop()); if (this.ac && this.ac.state !== 'closed') this.ac.close(); }
  berhenti() { this.selesai = true; clearInterval(this.timer); if (this.bicara && !this.dijeda && this.akhir - this.mulaiB > 280) this.r.pakai = this.akhir - this.mulaiB; else if (this.r) this.r.pakai = 0; if (this.r?.state !== 'inactive') this.r?.stop(); setTimeout(() => this.lepas(), 150); this.o.level?.(0); }
}
const keBase64 = b => new Promise((r, g) => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.onerror = g; f.readAsDataURL(b); });

/* Pengenalan suara bawaan browser (gratis). Teks muncul saat bicara. */
const KenalSuara = window.SpeechRecognition || window.webkitSpeechRecognition;
class Kenali {
  constructor(o) { this.o = o; }
  mulai() {
    this.hidup = true; const r = this.r = new KenalSuara(); r.lang = Bhs.lokal(this.o.bahasa); r.continuous = true; r.interimResults = true;
    r.onresult = e => { let s = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) { const t = x[0].transcript.trim(); if (t) this.o.final(t); } else s += x[0].transcript; } this.o.sementara?.(s.trim()); };
    r.onspeechstart = () => this.o.bicara?.(true); r.onspeechend = () => this.o.bicara?.(false);
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.hidup = false; this.o.galat?.(new ApiError('MIK', 'Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan browser.')); } else if (e.error === 'language-not-supported') { this.hidup = false; this.o.galat?.(new ApiError('MIK', 'Bahasa ini belum bisa didengar browser. Ketik saja pesannya.')); } else if (e.error === 'network') { this.hidup = false; this.o.galat?.(new ApiError('MIK', 'Pengenalan suara butuh internet.')); } };
    r.onend = () => { if (this.hidup) setTimeout(() => { if (this.hidup) try { r.start(); } catch { } }, 120); }; r.start();
  }
  berhenti() { this.hidup = false; try { this.r?.stop(); } catch { } this.o.bicara?.(false); }
}

/* Membacakan terjemahan dengan suara sistem perangkat */
const Ucap = {
  daftar: [], muatSuara() { this.daftar = window.speechSynthesis?.getVoices() || []; },
  untuk(k) { const l = Bhs.lokal(k).toLowerCase(), d = l.split('-')[0]; return this.daftar.filter(v => { const x = v.lang.toLowerCase().replace('_', '-'); return x === l || x.split('-')[0] === d; }).sort((a, b) => (b.lang.toLowerCase().replace('_', '-') === l) - (a.lang.toLowerCase().replace('_', '-') === l)); },
  siapkan() { if (this.siap || !window.speechSynthesis) return; this.siap = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); },   // iPhone: suara harus dibuka lewat sentuhan pertama
  baca(teks, k) {
    return new Promise(r => {
      if (!window.speechSynthesis || !teks) return r(false); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(teks), v = this.untuk(k), p = v.find(x => x.voiceURI === Perangkat.set.suara[k]) || v[0]; u.lang = Bhs.lokal(k); if (p) u.voice = p; u.rate = Perangkat.set.cepat;
      let s = false; const ok = x => { if (!s) { s = true; clearTimeout(t); r(x); } }, t = setTimeout(() => ok(false), 4000 + teks.length * 160); u.onend = () => ok(true); u.onerror = () => ok(false); speechSynthesis.speak(u);
    });
  },
  diam() { window.speechSynthesis?.cancel(); }
};
if (window.speechSynthesis) { Ucap.muatSuara(); speechSynthesis.addEventListener?.('voiceschanged', () => Ucap.muatSuara()); }

/* Suara real-time: HP tersambung langsung ke mesin suara dengan kunci sementara dari server. Suara hasil mengikuti gaya pembicara. */
class Realtime {
  constructor(o) { this.o = o; }
  async mulai() {
    this.stream = await bukaMik(); if (this.selesai) return this.lepas(); const h = await API.panggil('rt.mulai', { ke: this.o.ke, dekat: this.o.dekat }); this.id = h.id; if (this.selesai) return this.lepas();
    const pc = this.pc = new RTCPeerConnection(); this.audio = new Audio(); this.audio.autoplay = true; await Perangkat.arahkan(this.audio);
    pc.ontrack = e => { this.audio.srcObject = e.streams[0]; this.audio.play().catch(() => { }); }; this.stream.getAudioTracks().forEach(t => pc.addTrack(t, this.stream));
    const d = pc.createDataChannel('oai-events'); d.onmessage = e => { let x; try { x = JSON.parse(e.data); } catch { return; } if (x.type === 'session.output_transcript.delta') this.tambah('x', x.delta); else if (x.type === 'session.input_transcript.delta') this.tambah('t', x.delta); else if (x.type === 'error') console.warn('realtime', x.error?.message); };
    pc.onconnectionstatechange = () => { if (/failed|disconnected/.test(pc.connectionState) && !this.selesai) { this.berhenti(); this.o.putus?.(); } };
    await pc.setLocalDescription(await pc.createOffer()); const r = await fetch(h.url, { method: 'POST', headers: { Authorization: 'Bearer ' + h.kunci, 'Content-Type': 'application/sdp' }, body: pc.localDescription.sdp });
    if (!r.ok) { this.berhenti(); throw new ApiError('RT', 'Suara real-time gagal tersambung. Pakai mode Otomatis dulu.'); }
    const sdp = await r.text(); if (this.selesai) return this.lepas(); await pc.setRemoteDescription({ type: 'answer', sdp });
    this.ac = new (window.AudioContext || window.webkitAudioContext)(); const an = this.ac.createAnalyser(), b = new Float32Array(512); an.fftSize = 512; this.ac.createMediaStreamSource(this.stream).connect(an); this.lv = setInterval(() => { an.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; this.o.level?.(Math.min(1, Math.sqrt(s / 512) * 9)); }, 80);
    this.detak = setInterval(() => API.panggil('rt.detak', { id: this.id }, { diam: true }).then(x => { this.o.sisa?.(x.sisa); if (x.henti) { this.berhenti(); this.o.habis?.(); } }).catch(() => { }), 15000);
  }
  tambah(k, d) { this.b = this.b || { t: '', x: '' }; this.b[k] += d || ''; this.o.sementara?.(this.b.t.trim(), this.b.x.trim()); clearTimeout(this.kt); this.kt = setTimeout(() => this.kunci(), 1400); }
  kunci() { clearTimeout(this.kt); const b = this.b; this.b = null; if (b && (b.x.trim() || b.t.trim())) this.o.baris?.(b.t.trim(), b.x.trim()); }
  berhenti() { if (this.selesai) return; this.selesai = true; clearInterval(this.detak); clearInterval(this.lv); this.kunci(); this.o.level?.(0); this.lepas(); }
  lepas() { this.stream?.getTracks().forEach(t => t.stop()); this.pc?.close(); if (this.ac && this.ac.state !== 'closed') this.ac.close(); if (this.audio) this.audio.srcObject = null; if (this.id && !this.tutup) { this.tutup = true; API.panggil('rt.detak', { id: this.id, akhir: 1 }, { diam: true }).then(x => this.o.sisa?.(x.sisa)).catch(() => { }); } }
}
const gelombang = () => `<div class="gelombang" aria-hidden="true">${'<i></i>'.repeat(9)}</div>`;
function aturGelombang(el, v) { if (!el) return; $$('i', el).forEach((b, i) => { b.style.transform = `scaleY(${Math.max(.18, Math.min(1, v * (.55 + .45 * Math.abs(Math.sin(i * 1.7 + performance.now() / 160)))))})`; }); }
/* Layar tetap menyala selama percakapan */
const Nyala = { async on() { try { this.k = await navigator.wakeLock?.request('screen'); } catch { } }, off() { this.k?.release?.().catch(() => { }); this.k = null; } };
