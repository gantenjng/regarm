/*!
 * REGARM-MART · Seasonal Theme v1.1 (Glassmorphism & Auto-Palette Edition)
 * Nuansa web otomatis berganti saat hari raya, aktif mulai H-14.
 *
 * PASANG: taruh file ini di folder utama web, lalu tambahkan sebelum </body>:
 *   <script src="/seasonal-theme.js" defer></script>
 *
 * UJI TAMPILAN (tanpa menunggu hari raya), tambahkan di URL:
 *   ?tema=natal | ramadan | lebaran | iduladha | hijriyah | tahunbaru | imlek | kemerdekaan
 *   ?tema=off           (matikan)
 *   ?tanggal=2027-03-10 (simulasi tanggal hari ini)
 */
(function (root) {
  'use strict';

  /* ================= PENGATURAN (boleh diubah) ================= */
  var CONFIG = {
    timezone: 'Asia/Jakarta',

    // Geser hasil hitungan kalender Hijriah (hari). Default 0.
    // Kalau pemerintah biasanya 1 hari lebih lambat dari hitungan ini, isi 1.
    hijriOffsetDays: 0,

    // Isi TANGGAL MASEHI hari H setelah pengumuman resmi (sidang isbat).
    // Format 'YYYY-MM-DD'. Yang diisi akan menggantikan hitungan otomatis.
    overrides: {},

    // Otomatis menyelaraskan variabel warna utama web regarmz.shop
    siteVars: {
      '--accent-color': 'accent',
      '--accent-2': 'accent2'
    },

    zIndex: 9990,          // naikkan kalau efek tertutup elemen web
    particlesDesktop: 70,  // jumlah partikel maksimum di layar besar
    particlesMobile: 30    // jumlah partikel maksimum di HP
  };

  /* ================= DAFTAR HARI RAYA ================= */
  var EVENTS = [
    { id: 'natal',       cal: 'fixed',  m: 12, d: 25, before: 14, after: 1,  prio: 80, theme: 'natal',       label: 'Natal' },
    { id: 'lebaran',     cal: 'hijri',  m: 10, d: 1,  before: 7,  after: 6,  prio: 70, theme: 'lebaran',     label: 'Lebaran' },
    { id: 'ramadan',     cal: 'hijri',  m: 9,  d: 1,  before: 14, after: 29, prio: 65, theme: 'ramadan',     label: 'Ramadan' },
    { id: 'iduladha',    cal: 'hijri',  m: 12, d: 10, before: 14, after: 3,  prio: 60, theme: 'iduladha',    label: 'Idul Adha' },
    { id: 'tahunbaru',   cal: 'fixed',  m: 1,  d: 1,  before: 14, after: 2,  prio: 55, theme: 'tahunbaru',   label: 'Tahun Baru {y}' },
    { id: 'imlek',       cal: 'chinese',m: 1,  d: 1,  before: 14, after: 15, prio: 55, theme: 'imlek',       label: 'Imlek' },
    { id: 'kemerdekaan', cal: 'fixed',  m: 8,  d: 17, before: 14, after: 1,  prio: 55, theme: 'kemerdekaan', label: 'HUT RI ke-{age}' },
    { id: 'tahunbaruislam', cal: 'hijri', m: 1, d: 1,  before: 14, after: 1,  prio: 40, theme: 'hijriyah',    label: 'Tahun Baru Islam' },
    { id: 'maulid',      cal: 'hijri',  m: 3,  d: 12, before: 14, after: 1,  prio: 40, theme: 'hijriyah',    label: 'Maulid Nabi' }
  ];

  /* ================= LOGIKA TANGGAL ================= */
  var MS_DAY = 86400000;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymdToDn(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / MS_DAY); }
  function dnToDate(dn) { return new Date(dn * MS_DAY); }
  function dnToKey(dn) {
    var d = dnToDate(dn);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function keyToDn(k) {
    var p = String(k).split('-');
    return ymdToDn(+p[0], +p[1], +p[2]);
  }
  function todayDn() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: CONFIG.timezone, year: 'numeric', month: 'numeric', day: 'numeric'
    }).formatToParts(new Date());
    var y, m, d;
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].type === 'year') y = +parts[i].value;
      if (parts[i].type === 'month') m = +parts[i].value;
      if (parts[i].type === 'day') d = +parts[i].value;
    }
    return ymdToDn(y, m, d);
  }

  var scanCache = {};
  function scan(cal, y0, y1) {
    var ck = cal + y0 + '-' + y1;
    if (scanCache[ck]) return scanCache[ck];
    var out = {};
    scanCache[ck] = out;
    var fmt;
    var tz = cal === 'chinese' ? 'Asia/Shanghai' : CONFIG.timezone;
    var sampleMs = (cal === 'chinese' ? 4 : 5) * 3600000;
    try {
      fmt = new Intl.DateTimeFormat('en-u-ca-' + cal + '-nu-latn', {
        timeZone: tz, month: 'numeric', day: 'numeric'
      });
      if (fmt.resolvedOptions().calendar !== cal) return out;
    } catch (e) { return out; }
    var start = ymdToDn(y0, 1, 1), end = ymdToDn(y1, 12, 31);
    for (var dn = start; dn <= end; dn++) {
      var parts = fmt.formatToParts(new Date(dn * MS_DAY + sampleMs));
      var m = '', d = '';
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'month') m = parts[i].value;
        if (parts[i].type === 'day') d = parts[i].value;
      }
      var key = m + '/' + d;
      (out[key] = out[key] || []).push(dn);
    }
    return out;
  }

  var IMLEK = {
    2026: '2026-02-17', 2027: '2027-02-06', 2028: '2028-01-26', 2029: '2029-02-13',
    2030: '2030-02-03', 2031: '2031-01-23', 2032: '2032-02-11', 2033: '2033-01-31',
    2034: '2034-02-19', 2035: '2035-02-08', 2036: '2036-01-28', 2037: '2037-02-15',
    2038: '2038-02-04', 2039: '2039-01-24', 2040: '2040-02-12'
  };

  function occurrences(ev, yNow) {
    var list = [], y;
    if (ev.cal === 'chinese') {
      for (y = yNow - 1; y <= yNow + 1; y++) if (IMLEK[y]) list.push(keyToDn(IMLEK[y]));
    }
    if (ev.cal === 'fixed') {
      for (y = yNow - 1; y <= yNow + 1; y++) list.push(ymdToDn(y, ev.m, ev.d));
    } else if (ev.cal === 'hijri' || !list.length) {
      var calName = ev.cal === 'hijri' ? 'islamic-umalqura' : 'chinese';
      var arr = scan(calName, yNow - 1, yNow + 1)[ev.m + '/' + ev.d] || [];
      for (var i = 0; i < arr.length; i++) {
        list.push(arr[i] + (ev.cal === 'hijri' ? CONFIG.hijriOffsetDays : 0));
      }
    }
    for (var k in CONFIG.overrides) {
      if (!Object.prototype.hasOwnProperty.call(CONFIG.overrides, k)) continue;
      if (k.indexOf(ev.id + '-') !== 0) continue;
      var oy = +k.split('-').pop();
      var odn = keyToDn(CONFIG.overrides[k]);
      var replaced = false;
      for (var j = 0; j < list.length; j++) {
        if (dnToDate(list[j]).getUTCFullYear() === oy) { list[j] = odn; replaced = true; }
      }
      if (!replaced) list.push(odn);
    }
    return list.sort(function (a, b) { return a - b; });
  }

  function getActive(tdn) {
    var yNow = dnToDate(tdn).getUTCFullYear();
    var best = null;
    for (var i = 0; i < EVENTS.length; i++) {
      var ev = EVENTS[i], occ = occurrences(ev, yNow);
      for (var j = 0; j < occ.length; j++) {
        var dn = occ[j];
        if (tdn >= dn - ev.before && tdn <= dn + ev.after) {
          var cand = { ev: ev, dn: dn, diff: tdn - dn };
          if (!best || Math.abs(cand.diff) < Math.abs(best.diff) ||
              (Math.abs(cand.diff) === Math.abs(best.diff) && ev.prio > best.ev.prio)) best = cand;
        }
      }
    }
    return best;
  }

  function upcoming(n, fromDn) {
    var t = fromDn == null ? todayDn() : fromDn, yNow = dnToDate(t).getUTCFullYear(), rows = [];
    for (var i = 0; i < EVENTS.length; i++) {
      var occ = occurrences(EVENTS[i], yNow);
      for (var j = 0; j < occ.length; j++) {
        if (occ[j] + EVENTS[i].after >= t) {
          rows.push({ event: EVENTS[i].id, hariH: dnToKey(occ[j]), mulaiAktif: dnToKey(occ[j] - EVENTS[i].before) });
        }
      }
    }
    rows.sort(function (a, b) { return a.hariH < b.hariH ? -1 : 1; });
    return rows.slice(0, n || 8);
  }

  /* ================= TEMA ================= */
  var THEMES = {
    natal: {
      a: '#e11d48', b: '#10b981', g: '#fbbf24',
      pre: '{n} hari lagi Natal', on: 'Selamat Natal 🎄', post: 'Selamat Natal, semoga damai dan sukacita menyertai',
      fx: { type: 'snow', colors: ['#bae6fd', '#e0f2fe', '#93c5fd'], density: 1 },
      strand: 'bulbs', ground: 'pines'
    },
    ramadan: {
      a: '#10b981', b: '#f59e0b', g: '#fbbf24',
      pre: '{n} hari lagi Ramadan', on: 'Marhaban ya Ramadan', post: 'Hari ke-{k} Ramadan · selamat berpuasa',
      fx: { type: 'stars', colors: ['#fbbf24', '#fcd34d', '#34d399'], density: 0.6 },
      ground: 'mosque'
    },
    lebaran: {
      a: '#10b981', b: '#eab308', g: '#facc15',
      pre: '{n} hari lagi Lebaran', on: 'Selamat Idul Fitri · mohon maaf lahir dan batin', post: 'Taqabbalallahu minna wa minkum',
      fx: { type: 'confetti', colors: ['#10b981', '#34d399', '#facc15', '#fde047'], density: 0.8 },
      ground: 'mosque'
    },
    iduladha: {
      a: '#14b8a6', b: '#f59e0b', g: '#fbbf24',
      pre: '{n} hari lagi Idul Adha', on: 'Selamat Idul Adha', post: 'Selamat Idul Adha, semoga berkah',
      fx: { type: 'stars', colors: ['#fbbf24', '#2dd4bf'], density: 0.55 },
      ground: 'mosque'
    },
    hijriyah: {
      a: '#3b82f6', b: '#f59e0b', g: '#fbbf24',
      pre: '{n} hari lagi {label}', on: 'Selamat {label}', post: 'Selamat {label}',
      fx: { type: 'stars', colors: ['#60a5fa', '#fbbf24'], density: 0.5 },
      ground: 'mosque'
    },
    tahunbaru: {
      a: '#8b5cf6', b: '#f59e0b', g: '#fbbf24',
      pre: '{n} hari lagi tahun baru {y}', on: 'Selamat Tahun Baru {y} 🎆', post: 'Selamat tahun baru {y}, semoga makin lancar',
      fx: { type: 'fireworks', colors: ['#a78bfa', '#fbbf24', '#f472b6', '#34d399'], density: 0.35 }
    },
    imlek: {
      a: '#ef4444', b: '#f59e0b', g: '#fbbf24',
      pre: '{n} hari lagi Imlek', on: 'Gong Xi Fa Cai · Selamat Tahun Baru Imlek', post: 'Gong Xi Fa Cai, semoga rezeki berlimpah',
      fx: { type: 'coins', colors: ['#ef4444', '#fbbf24', '#fde047'], density: 0.7 }
    },
    kemerdekaan: {
      a: '#ef4444', b: '#e2e8f0', g: '#94a3b8',
      pre: '{n} hari lagi HUT RI ke-{age}', on: 'Dirgahayu Republik Indonesia ke-{age}', post: 'Dirgahayu Indonesia, merdeka!',
      fx: { type: 'confetti', colors: ['#ef4444', '#ffffff', '#dc2626'], density: 0.7 },
      strand: 'flags'
    }
  };

  /* ================= ORNAMEN SVG ================= */
  function svgStar(c) {
    return '<svg width="30" height="30" viewBox="0 0 40 40"><path d="M20 3 L24.5 14.5 L37 15 L27 23 L30.5 35 L20 28 L9.5 35 L13 23 L3 15 L15.5 14.5Z" fill="' + c + '" stroke="rgba(0,0,0,.18)" stroke-width="1"/></svg>';
  }
  function svgBauble(c) {
    return '<svg width="30" height="42" viewBox="0 0 30 40"><rect x="11" y="0" width="8" height="7" rx="1.5" fill="#fbbf24"/><circle cx="15" cy="25" r="13" fill="' + c + '"/><path d="M7 22 Q9 14 17 13" stroke="#fff" stroke-opacity=".55" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  }
  function svgCrescent(c) {
    return '<svg width="34" height="34" viewBox="0 0 40 40"><path d="M28 6 A16 16 0 1 0 28 34 A15 15 0 0 1 28 6Z" fill="' + c + '"/><path d="M33 15.5 l1.5 3.3 3.6.3-2.7 2.4.9 3.5-3.3-1.9-3.3 1.9.9-3.5-2.7-2.4 3.6-.3z" fill="' + c + '"/></svg>';
  }
  function svgKetupat(c1, c2) {
    return '<svg width="34" height="52" viewBox="0 0 34 52"><path d="M17 0 V6" stroke="#fbbf24" stroke-width="1.2"/><path d="M17 6 L32 21 L17 36 L2 21Z" fill="' + c1 + '"/><path d="M9.5 13.5 L24.5 28.5 M24.5 13.5 L9.5 28.5 M17 6 V36 M2 21 H32" stroke="' + c2 + '" stroke-width="1.4" opacity=".7" fill="none"/><path d="M12 36 V50 M17 36 V52 M22 36 V50" stroke="#fbbf24" stroke-width="1.6"/></svg>';
  }
  function svgFanous(body, gold) {
    return '<svg width="36" height="64" viewBox="0 0 36 64"><path d="M18 0 V6" stroke="' + gold + '" stroke-width="1.2"/><path d="M10 14 Q18 2 26 14Z" fill="' + gold + '"/><path d="M9 14 H27 L31 42 H5Z" fill="' + body + '" opacity=".92"/><path d="M18 14 V42 M13 14 L10 42 M23 14 L26 42" stroke="' + gold + '" stroke-width="1.2" fill="none"/><ellipse class="rz-glow" cx="18" cy="30" rx="5" ry="8" fill="#ffe9a8"/><rect x="4" y="42" width="28" height="4" rx="1" fill="' + gold + '"/><path d="M9 46 H27 L23 58 H13Z" fill="' + gold + '"/><circle cx="18" cy="61" r="2.2" fill="' + gold + '"/></svg>';
  }
  function svgLantern(red, gold) {
    return '<svg width="40" height="76" viewBox="0 0 40 76"><rect x="15" y="0" width="10" height="6" rx="1" fill="' + gold + '"/><ellipse cx="20" cy="28" rx="18" ry="21" fill="' + red + '"/><path d="M20 7 Q8 28 20 49 M20 7 Q32 28 20 49" fill="none" stroke="' + gold + '" stroke-opacity=".5" stroke-width="1.2"/><rect x="13" y="47" width="14" height="5" rx="1" fill="' + gold + '"/><path d="M20 52 V70 M16 52 V66 M24 52 V66" stroke="' + gold + '" stroke-width="1.8"/><text x="20" y="34" text-anchor="middle" font-size="17" font-weight="700" fill="' + gold + '" font-family="serif">福</text></svg>';
  }
  function svgTag(text) {
    return '<svg width="58" height="40" viewBox="0 0 58 40"><rect x="2" y="8" width="54" height="30" rx="6" fill="rgba(15,16,24,.88)" stroke="#fbbf24" stroke-width="1.5"/><circle cx="29" cy="8" r="3" fill="#fbbf24"/><text x="29" y="29" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="15" fill="#fbbf24">' + text + '</text></svg>';
  }

  var HANG = {
    natal: function (i) { var P = ['#e11d48', '#10b981', '#fbbf24', '#38bdf8']; return i % 3 === 0 ? svgStar('#fbbf24') : svgBauble(P[i % P.length]); },
    ramadan: function (i) { var B = ['#059669', '#0284c7']; return i % 3 === 1 ? svgCrescent('#fbbf24') : svgFanous(B[i % 2], '#fbbf24'); },
    lebaran: function (i) { return i % 3 === 0 ? svgKetupat('#10b981', '#a7f3d0') : i % 3 === 1 ? svgCrescent('#fbbf24') : svgStar('#fde047'); },
    iduladha: function (i) { return i % 3 === 0 ? svgCrescent('#fbbf24') : i % 3 === 1 ? svgFanous('#0d9488', '#fbbf24') : svgStar('#fbbf24'); },
    hijriyah: function (i) { return i % 3 === 0 ? svgCrescent('#fbbf24') : i % 3 === 1 ? svgFanous('#2563eb', '#fbbf24') : svgStar('#fbbf24'); },
    tahunbaru: function (i, ctx) { return i === 1 ? svgTag(ctx.year) : svgStar(i % 2 ? '#e2e8f0' : '#fbbf24'); },
    imlek: function (i) { return svgLantern(i % 2 ? '#ef4444' : '#dc2626', '#fbbf24'); }
  };

  function strandSvg(w, kind, mobile) {
    var seg = mobile ? 46 : 60, n = Math.ceil(w / seg), step = w / n, d = 'M0 4', items = '', i;
    var pal = kind === 'bulbs' ? ['#f43f5e', '#fbbf24', '#10b981', '#38bdf8'] : ['#ef4444', '#ffffff'];
    for (i = 0; i < n; i++) {
      var x1 = (i + 1) * step, mx = i * step + step / 2, c = pal[i % pal.length];
      d += ' Q' + mx + ' 18 ' + x1 + ' 4';
      if (kind === 'bulbs') {
        items += '<g class="rz-bulb" style="animation-delay:' + ((i % 5) * 0.4) + 's"><rect x="' + (mx - 2) + '" y="9" width="4" height="4" fill="#64748b"/><ellipse cx="' + mx + '" cy="18" rx="4" ry="6" fill="' + c + '"/></g>';
      } else {
        items += '<path d="M' + (mx - 12) + ' 9 L' + (mx + 12) + ' 9 L' + mx + ' 32Z" fill="' + c + '" stroke="rgba(0,0,0,.25)" stroke-width="1"/>';
      }
    }
    return '<svg class="rz-strand" width="' + w + '" height="40" viewBox="0 0 ' + w + ' 40"><path d="' + d + '" fill="none" stroke="rgba(148,163,184,0.6)" stroke-width="1.2"/>' + items + '</svg>';
  }

  function groundSvg(kind) {
    var d = '', i, k;
    if (kind === 'mosque') {
      for (k = 0; k < 4; k++) {
        var o = k * 300;
        d += 'M' + o + ' 120V86H' + (o + 300) + 'V120Z';
        d += 'M' + (o + 90) + ' 86A60 60 0 0 1 ' + (o + 210) + ' 86Z';
        d += 'M' + (o + 148) + ' 28V10H' + (o + 152) + 'V28Z';
        var mins = [30, 254];
        for (i = 0; i < 2; i++) {
          var mx = o + mins[i];
          d += 'M' + mx + ' 86V34H' + (mx + 16) + 'V86Z';
          d += 'M' + mx + ' 34A8 8 0 0 1 ' + (mx + 16) + ' 34Z';
          d += 'M' + (mx + 7) + ' 28V14H' + (mx + 9) + 'V28Z';
        }
      }
    } else {
      var x = 10; i = 0;
      while (x < 1200) {
        var h = 50 + ((i * 47) % 7) * 9, w = h * 0.34;
        d += 'M' + (x - w) + ' 120L' + x + ' ' + (120 - h) + 'L' + (x + w) + ' 120Z';
        x += w * 1.3 + 8; i++;
      }
    }
    return '<svg viewBox="0 0 1200 120" preserveAspectRatio="xMidYMax slice" width="100%" height="100%"><path d="' + d + '" fill="currentColor"/></svg>';
  }

  /* ================= MESIN PARTIKEL ================= */
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function Engine(canvas, fx) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = 1, parts = [], sparks = [], raf = 0, running = false, last = 0, nextBurst = 600;

    function target() {
      return Math.round((W < 640 ? CONFIG.particlesMobile : CONFIG.particlesDesktop) * fx.density);
    }
    function resize() {
      dpr = Math.min(root.devicePixelRatio || 1, 2);
      W = root.innerWidth; H = root.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = target();
      while (parts.length < n) parts.push(spawn(true));
      if (parts.length > n) parts.length = n;
    }
    function spawn(init) {
      var t = fx.type, p = {};
      p.x = Math.random() * W;
      p.y = init ? Math.random() * H : -20 - Math.random() * 60;
      p.color = pick(fx.colors);
      p.phase = Math.random() * 6.28; p.dp = 0.01 + Math.random() * 0.03;
      p.rot = Math.random() * 6.28; p.vr = (Math.random() - 0.5) * 0.04;
      p.a = 0.55 + Math.random() * 0.4; p.vx = 0; p.sway = 0.3;
      if (t === 'snow') {
        p.kind = 'flake'; p.size = 3 + Math.random() * 7; p.vy = 0.4 + p.size * 0.09;
      } else if (t === 'stars') {
        p.kind = Math.random() < 0.18 ? 'crescent' : 'star'; p.size = 4 + Math.random() * 6;
        p.vy = 0.12 + Math.random() * 0.35; p.sway = 0.25; p.tw = true;
      } else if (t === 'coins' && Math.random() < 0.55) {
        p.kind = 'coin'; p.size = 6 + Math.random() * 4; p.vy = 0.8 + Math.random() * 0.9;
        p.color = '#fbbf24'; p.dp = 0.03 + Math.random() * 0.04;
      } else {
        p.kind = 'confetti'; p.w = 5 + Math.random() * 5; p.h = 8 + Math.random() * 6;
        p.vy = 0.7 + Math.random() * 1.1; p.vx = (Math.random() - 0.5) * 0.3; p.sway = 0.5;
        p.dp = 0.04 + Math.random() * 0.05;
        if (t === 'fireworks') p.color = '#fbbf24';
      }
      return p;
    }
    function addBurst() {
      var cx = W * (0.15 + Math.random() * 0.7), cy = H * (0.1 + Math.random() * 0.35);
      var col = pick(fx.colors), n = W < 640 ? 18 : 30;
      for (var i = 0; i < n; i++) {
        var ang = (i / n) * 6.283 + Math.random() * 0.2, sp = 1.2 + Math.random() * 2.6;
        sparks.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 1, decay: 0.012 + Math.random() * 0.008, color: col });
      }
    }
    function drawStar(s) {
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var r = i % 2 ? s * 0.45 : s, a = -Math.PI / 2 + i * Math.PI / 5;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
    }
    function draw(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = p.tw ? p.a * (0.6 + 0.4 * Math.sin(p.phase * 2)) : p.a;
      ctx.fillStyle = p.color; ctx.strokeStyle = p.color;
      if (p.kind === 'flake') {
        ctx.rotate(p.rot);
        if (p.size < 5) { ctx.beginPath(); ctx.arc(0, 0, p.size * 0.6, 0, 6.283); ctx.fill(); }
        else {
          ctx.lineWidth = Math.max(1, p.size / 5); ctx.lineCap = 'round'; ctx.beginPath();
          for (var a = 0; a < 3; a++) {
            var ang = a * Math.PI / 3;
            ctx.moveTo(Math.cos(ang) * p.size, Math.sin(ang) * p.size);
            ctx.lineTo(-Math.cos(ang) * p.size, -Math.sin(ang) * p.size);
          }
          ctx.stroke();
        }
      } else if (p.kind === 'star') {
        ctx.rotate(p.rot * 0.3); drawStar(p.size);
      } else if (p.kind === 'crescent') {
        var s = p.size; ctx.rotate(-0.5);
        ctx.beginPath(); ctx.arc(0, 0, s, 0, 6.283); ctx.clip();
        ctx.beginPath(); ctx.rect(-s * 2, -s * 2, s * 4, s * 4);
        ctx.arc(s * 0.45, -s * 0.1, s * 0.78, 0, 6.283); ctx.fill('evenodd');
      } else if (p.kind === 'coin') {
        ctx.scale(Math.max(0.15, Math.abs(Math.cos(p.phase))), 1);
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, 6.283); ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = '#b45309'; ctx.stroke();
        ctx.strokeRect(-p.size * 0.28, -p.size * 0.28, p.size * 0.56, p.size * 0.56);
      } else {
        ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.phase));
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        if (p.color === '#ffffff') { ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1; ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      }
      ctx.restore();
    }
    function frame(now) {
      if (!running) return;
      raf = root.requestAnimationFrame(frame);
      var dt = Math.min(3, (now - last) / 16.667 || 1); last = now;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.phase += p.dp * dt; p.rot += p.vr * dt;
        p.x += (p.vx + Math.sin(p.phase) * p.sway) * dt; p.y += p.vy * dt;
        if (p.x < -25) p.x = W + 25; else if (p.x > W + 25) p.x = -25;
        if (p.y > H + 25) parts[i] = spawn(false);
        draw(p);
      }
      if (fx.type === 'fireworks') {
        nextBurst -= dt * 16.667;
        if (nextBurst <= 0) { addBurst(); nextBurst = 900 + Math.random() * 1000; }
        ctx.lineCap = 'round'; ctx.lineWidth = 2;
        for (var j = sparks.length - 1; j >= 0; j--) {
          var s = sparks[j];
          s.vx *= 0.99; s.vy = s.vy * 0.99 + 0.03 * dt;
          s.x += s.vx * dt; s.y += s.vy * dt; s.life -= s.decay * dt;
          if (s.life <= 0) { sparks.splice(j, 1); continue; }
          ctx.globalAlpha = s.life; ctx.strokeStyle = s.color;
          ctx.beginPath(); ctx.moveTo(s.x - s.vx * 2.5, s.y - s.vy * 2.5); ctx.lineTo(s.x, s.y); ctx.stroke();
        }
      }
    }
    return {
      resize: resize,
      start: function () { if (running) return; running = true; last = root.performance.now(); raf = root.requestAnimationFrame(frame); },
      stop: function () { running = false; root.cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); }
    };
  }

  /* ================= PEMASANGAN KE HALAMAN (GLASSMORPHISM UI) ================= */
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function lsGet(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { root.localStorage.setItem(k, v); } catch (e) {} }
  function ssGet(k) { try { return root.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { root.sessionStorage.setItem(k, v); } catch (e) {} }

  function css(z) {
    return [
      '#rz-sz{position:fixed;inset:0;z-index:' + z + ';pointer-events:none;overflow:hidden;font-family:"Plus Jakarta Sans",system-ui,-apple-system,sans-serif}',
      '#rz-sz .rz-tint{position:absolute;inset:0;opacity:0;transition:opacity 2s ease}',
      '#rz-sz.rz-in .rz-tint{opacity:1}',
      '#rz-sz .rz-ground{position:absolute;left:0;right:0;bottom:0;height:clamp(75px,11vw,140px);opacity:0;color:var(--a);transition:opacity 2s ease}',
      '#rz-sz.rz-in .rz-ground{opacity:.20}',
      '#rz-sz .rz-fx{position:absolute;top:0;left:0}',
      '#rz-sz .rz-garland{position:absolute;top:0;left:0;width:100%;height:0}',
      '#rz-sz .rz-drop{position:absolute;top:0;width:40px;margin-left:-20px;transform:translateY(-115%);transition:transform 1.1s cubic-bezier(.2,.9,.3,1.12);transition-delay:calc(var(--i) * 90ms)}',
      '#rz-sz.rz-in .rz-drop{transform:none}',
      '#rz-sz .rz-hang{transform-origin:50% 0;animation:rz-swing var(--d) ease-in-out infinite alternate;animation-delay:var(--dl)}',
      '#rz-sz .rz-hang i{display:block;width:1px;height:var(--len);background:var(--g);margin:0 auto;opacity:.8}',
      '#rz-sz .rz-hang svg{display:block;margin:0 auto;overflow:visible;filter:drop-shadow(0 4px 8px rgba(0,0,0,.28))}',
      '#rz-sz .rz-strand{position:absolute;top:0;left:0;transform:translateY(-110%);transition:transform 1s ease}',
      '#rz-sz.rz-in .rz-strand{transform:none}',
      '#rz-sz .rz-bulb{animation:rz-blink 1.8s ease-in-out infinite}',
      '#rz-sz .rz-glow{animation:rz-blink 2.6s ease-in-out infinite}',
      '@keyframes rz-swing{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}',
      '@keyframes rz-blink{0%,100%{opacity:1}50%{opacity:.4}}',
      
      /* GLASSMORPHISM BADGE (Menyesuaikan Dark & Light Mode regarmz.shop) */
      '#rz-sz .rz-badge{position:absolute;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));pointer-events:auto;max-width:calc(100vw - 32px);box-sizing:border-box;background:rgba(15,16,24,.78);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#efedf5;border:1px solid rgba(255,255,255,.14);border-radius:14px;box-shadow:0 16px 36px -10px rgba(0,0,0,.65);padding:11px 74px 11px 15px;transform:translateY(16px);opacity:0;font-size:12.5px;line-height:1.45;transition:opacity .5s ease 1.2s,transform .5s ease 1.2s}',
      '[data-theme="light"] #rz-sz .rz-badge{background:rgba(255,251,246,.86);color:#21170f;border:1px solid rgba(90,50,20,.14);box-shadow:0 16px 36px -10px rgba(120,60,20,.22)}',
      '#rz-sz.rz-in .rz-badge{opacity:1;transform:none}',
      '#rz-sz .rz-badge-t{font-weight:800;letter-spacing:.1em;color:var(--a);font-size:10.5px;text-transform:uppercase}',
      '#rz-sz .rz-badge-m{margin-top:2px;font-weight:500;opacity:.92}',
      
      /* TOMBOL KONTROL MODERN */
      '#rz-sz .rz-btn{position:absolute;top:50%;transform:translateY(-50%);width:28px;height:28px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:inherit;cursor:pointer;font:inherit;font-size:13px;display:flex;align-items:center;justify-content:center;transition:background .2s}',
      '[data-theme="light"] #rz-sz .rz-btn{border-color:rgba(0,0,0,.1);background:rgba(0,0,0,.04)}',
      '#rz-sz .rz-btn:hover{background:rgba(255,255,255,.16)}',
      '[data-theme="light"] #rz-sz .rz-btn:hover{background:rgba(0,0,0,.09)}',
      '#rz-sz .rz-fx-toggle{right:40px}',
      '#rz-sz .rz-close{right:8px}',
      
      /* FLOATING ACTION BUTTON (FAB) */
      '#rz-sz .rz-fab{display:none;position:absolute;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));pointer-events:auto;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:rgba(15,16,24,.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:var(--a);cursor:pointer;font-size:17px;box-shadow:0 10px 25px -5px rgba(0,0,0,.5);align-items:center;justify-content:center;transition:transform .2s}',
      '[data-theme="light"] #rz-sz .rz-fab{background:rgba(255,251,246,.9);border-color:rgba(90,50,20,.15);box-shadow:0 10px 25px -5px rgba(120,60,20,.2)}',
      '#rz-sz .rz-fab:hover{transform:scale(1.06)}',
      '#rz-sz.rz-badge-hide .rz-badge{display:none}',
      '#rz-sz.rz-badge-hide .rz-fab{display:flex}',
      
      '#rz-sz.rz-off .rz-tint,#rz-sz.rz-off .rz-ground,#rz-sz.rz-off .rz-garland,#rz-sz.rz-off .rz-fx{display:none}',
      '@media (prefers-reduced-motion:reduce){#rz-sz .rz-hang,#rz-sz .rz-bulb,#rz-sz .rz-glow{animation:none}#rz-sz .rz-drop,#rz-sz .rz-strand,#rz-sz .rz-badge,#rz-sz .rz-tint,#rz-sz .rz-ground{transition:none}}'
    ].join('\n');
  }

  var mounted = null;

  function fill(tpl, ctx) {
    return tpl
      .replace(/\{n\}/g, ctx.n).replace(/\{k\}/g, ctx.k).replace(/\{y\}/g, ctx.y)
      .replace(/\{age\}/g, ctx.age).replace(/\{label\}/g, ctx.label);
  }

  function message(act, th) {
    var date = dnToDate(act.dn), y = date.getUTCFullYear();
    var ctx = { n: Math.max(0, -act.diff), k: act.diff + 1, y: y, age: y - 1945, label: '' };
    ctx.label = fill(act.ev.label, ctx);
    var tpl = act.diff < 0 ? th.pre : act.diff === 0 ? th.on : th.post;
    var text = fill(tpl, ctx);
    if (act.diff === -1) text = text.replace(/^1 hari lagi /, 'Besok ');
    return { text: text, stamp: 'EDISI ' + ctx.label.toUpperCase(), year: y };
  }

  function mount(act) {
    var th = THEMES[act.ev.theme];
    if (!th || mounted) return;
    var msg = message(act, th);
    var reduced = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var style = document.createElement('style');
    style.id = 'rz-sz-style';
    style.textContent = css(CONFIG.zIndex);
    document.head.appendChild(style);

    var el = document.createElement('div');
    el.id = 'rz-sz';
    el.style.setProperty('--a', th.a); el.style.setProperty('--b', th.b); el.style.setProperty('--g', th.g);
    el.innerHTML =
      '<div class="rz-tint" aria-hidden="true"></div>' +
      '<div class="rz-ground" aria-hidden="true"></div>' +
      '<canvas class="rz-fx" aria-hidden="true"></canvas>' +
      '<div class="rz-garland" aria-hidden="true"></div>' +
      '<div class="rz-badge" role="status">' +
        '<div class="rz-badge-t">' + msg.stamp + '</div>' +
        '<div class="rz-badge-m">' + msg.text + '</div>' +
        '<button type="button" class="rz-btn rz-fx-toggle" aria-label="Matikan efek" title="Matikan / nyalakan efek">✨</button>' +
        '<button type="button" class="rz-btn rz-close" aria-label="Tutup" title="Tutup">✕</button>' +
      '</div>' +
      '<button type="button" class="rz-fab" aria-label="Tampilkan info edisi spesial" title="Edisi spesial">✨</button>';
    document.body.appendChild(el);
    document.body.setAttribute('data-season', act.ev.theme);
    document.body.classList.add('rz-season-' + act.ev.theme);

    var map = { accent: th.a, accent2: th.b, gold: th.g };
    for (var v in CONFIG.siteVars) {
      if (Object.prototype.hasOwnProperty.call(CONFIG.siteVars, v) && map[CONFIG.siteVars[v]]) {
        document.documentElement.style.setProperty(v, map[CONFIG.siteVars[v]]);
      }
    }

    var tint = el.querySelector('.rz-tint');
    tint.style.background =
      'radial-gradient(ellipse 70% 45% at 0% 0%,' + rgba(th.a, 0.16) + ',transparent 70%),' +
      'radial-gradient(ellipse 70% 45% at 100% 0%,' + rgba(th.b, 0.18) + ',transparent 70%),' +
      'linear-gradient(to top,' + rgba(th.a, 0.08) + ',transparent 25%)';

    var garland = el.querySelector('.rz-garland');
    var ground = el.querySelector('.rz-ground');
    var canvas = el.querySelector('.rz-fx');
    var toggle = el.querySelector('.rz-fx-toggle');
    var engine = (!reduced && canvas.getContext) ? Engine(canvas, th.fx) : null;
    if (!engine) canvas.style.display = 'none';
    var lastW = 0;

    function buildStatic() {
      var w = root.innerWidth, mobile = w < 640, html = '', i;
      if (th.strand) html += strandSvg(w, th.strand, mobile);
      var hang = HANG[act.ev.theme];
      if (hang) {
        var count = Math.max(3, Math.round(w / (mobile ? 120 : 170))), step = w / count;
        var minLen = act.ev.theme === 'natal' ? 36 : 14;
        for (i = 0; i < count; i++) {
          var len = minLen + ((i * 53 + 7) % 6) * 9;
          html += '<div class="rz-drop" style="left:' + (step * (i + 0.5)) + 'px;--i:' + i + '">' +
                  '<div class="rz-hang" style="--len:' + len + 'px;--d:' + (3 + (i % 3) * 0.6) + 's;--dl:-' + ((i % 4) * 0.7) + 's"><i></i>' +
                  hang(i, { year: msg.year }) + '</div></div>';
        }
      }
      garland.innerHTML = html;
      ground.innerHTML = th.ground ? groundSvg(th.ground) : '';
      lastW = w;
    }
    buildStatic();

    function fxOn() { return !el.classList.contains('rz-off'); }
    function setFx(on) {
      el.classList.toggle('rz-off', !on);
      toggle.setAttribute('aria-label', on ? 'Matikan efek' : 'Nyalakan efek');
      toggle.style.opacity = on ? '1' : '.45';
      if (engine) { if (on) { engine.resize(); engine.start(); } else engine.stop(); }
      lsSet('rz-sz-off', on ? '0' : '1');
    }
    if (engine) engine.resize();
    if (lsGet('rz-sz-off') === '1') setFx(false); else if (engine) engine.start();

    toggle.addEventListener('click', function () { setFx(!fxOn()); });
    el.querySelector('.rz-close').addEventListener('click', function () { el.classList.add('rz-badge-hide'); ssSet('rz-sz-badge', '1'); });
    el.querySelector('.rz-fab').addEventListener('click', function () { el.classList.remove('rz-badge-hide'); ssSet('rz-sz-badge', '0'); });
    if (ssGet('rz-sz-badge') === '1') el.classList.add('rz-badge-hide');

    var timer;
    function onResize() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (Math.abs(root.innerWidth - lastW) > 40) buildStatic();
        if (engine && fxOn()) engine.resize();
      }, 200);
    }
    function onVis() {
      if (!engine || !fxOn()) return;
      if (document.hidden) engine.stop(); else engine.start();
    }
    root.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);

    root.requestAnimationFrame(function () { root.requestAnimationFrame(function () { el.classList.add('rz-in'); }); });

    mounted = {
      el: el, style: style,
      destroy: function () {
        if (engine) engine.stop();
        root.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVis);
        el.parentNode && el.parentNode.removeChild(el);
        style.parentNode && style.parentNode.removeChild(style);
        document.body.removeAttribute('data-season');
        document.body.classList.remove('rz-season-' + act.ev.theme);
        mounted = null;
      }
    };
  }

  function fakeActive(themeKey, tdn) {
    var yNow = dnToDate(tdn).getUTCFullYear();
    for (var i = 0; i < EVENTS.length; i++) {
      if (EVENTS[i].theme !== themeKey) continue;
      var occ = occurrences(EVENTS[i], yNow), dn = tdn;
      for (var j = 0; j < occ.length; j++) { if (occ[j] >= tdn) { dn = occ[j]; break; } }
      return { ev: EVENTS[i], dn: dn, diff: 0 };
    }
    return null;
  }

  function run() {
    var q = new root.URLSearchParams(root.location.search);
    var tema = q.get('tema');
    if (tema === 'off') return;
    var tdn;
    try { tdn = q.get('tanggal') ? keyToDn(q.get('tanggal')) : todayDn(); } catch (e) { return; }
    var act = null;
    try { act = (tema && THEMES[tema]) ? fakeActive(tema, tdn) : getActive(tdn); } catch (e) { act = null; }
    if (act) mount(act);
  }

  var api = {
    config: CONFIG,
    events: EVENTS,
    themes: Object.keys(THEMES),
    upcoming: upcoming,
    getActive: getActive,
    preview: function (themeKey) {
      if (mounted) mounted.destroy();
      var a = fakeActive(themeKey, todayDn());
      if (a) mount(a);
    },
    clear: function () { if (mounted) mounted.destroy(); },
    _util: { ymdToDn: ymdToDn, dnToKey: dnToKey, keyToDn: keyToDn, occurrences: occurrences }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    root.RegarmzSeasonal = api;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
  }
})(typeof window !== 'undefined' ? window : globalThis);
