(function () {
  /* ================= الإعدادات ================= */
  /* بدايات الأشهر الثابتة رسمياً: ['تاريخ الغرة الميلادي', السنة الهجرية, رقم الشهر]
     أضف سطراً كلما ثبت هلال شهر جديد (الأحدث في الآخر): يُعتمد كمرجع ثم يُكمل التوقع الفلكي تلقائياً لكل ما بعده.
     الشهر 1=محرم ... 12=ذو الحجة. */
  var MONTH_STARTS = [
    ['2026-11-12', 1448, 6]   // غرة جمادى الآخرة 1448
  ];
  var CHANGE_AT_MAGHRIB = false;   // false: يتغيّر التاريخ الهجري عند منتصف الليل (12:00 ص بتوقيت بغداد)؛ true: بعد أذان المغرب
  var MAGHRIB_DELAY_MIN = 17;
  var LAT = 33.3152, LON = 44.3661, TZ = 3;       // بغداد
  var APPROX_SHIFT_DAYS = 1;

  /* ================= الوضع الليلي / النهاري ================= */
  var root = document.documentElement;
  var themeBtn = document.getElementById('themeBtn');
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'dark' ? '#0f1b2b' : '#f4efe2');
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي');
  }
  applyTheme(root.getAttribute('data-theme') || 'light');
  themeBtn.addEventListener('click', function () {
    var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(t);
    try { localStorage.setItem('theme', t); } catch (e) {}
  });

  /* ================= التقويم الهجري ================= */
  var MONTHS = ['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','شهر رمضان','شوال','ذو القعدة','ذو الحجة'];
  var DAY = 86400000;
  var approxFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' });
  var minV = 5.65;                       // 5.65 = رؤية بالعين المجردة، 2 = أو بالمنظار
  try { var sv = parseFloat(localStorage.getItem('hv')); if (sv === 2 || sv === 5.65) minV = sv; } catch (e) {}
  Hilal.init(MONTH_STARTS, minV);

  function fromTable(ts) {
    Hilal.extendTo(ts + 2 * DAY);
    var L = Hilal.months(), best = null;
    for (var i = 0; i < L.length; i++) if (L[i].ts <= ts) best = L[i]; else break;
    if (!best) return null;
    var d = Math.round((ts - best.ts) / DAY) + 1;
    return d >= 1 && d <= 30 ? { day: d, month: best.month, year: best.year, official: best.official } : null;
  }
  function approx(ts) {
    var o = {};
    approxFmt.formatToParts(new Date(ts - APPROX_SHIFT_DAYS * DAY)).forEach(function (x) { o[x.type] = parseInt(x.value, 10); });
    return o;
  }
  /* ضبط يدوي للتاريخ (−1 أو 0 أو +1 يوم) يختاره المستخدم إن خالف إعلان المرجعية الحساب الفلكي؛ يُحفظ على جهازه فقط */
  var shift = 0;
  try { var hsv = parseInt(localStorage.getItem('hs'), 10); if (hsv === -1 || hsv === 1) shift = hsv; } catch (e) {}
  function hijri(ts) { var t = ts + shift * DAY; return fromTable(t) || approx(t); }
  window.__hijri = hijri;
  window.__hshift = shift;

  function sunsetLocalMinutes(ts) {
    var d = new Date(ts), start = Date.UTC(d.getUTCFullYear(), 0, 0);
    var n = Math.floor((ts - start) / DAY);
    var g = 2 * Math.PI / 365 * (n - 1), r = Math.PI / 180;
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var ha = Math.acos(Math.cos(90.833 * r) / (Math.cos(LAT * r) * Math.cos(dec)) - Math.tan(LAT * r) * Math.tan(dec)) / r;
    return 720 - 4 * (LON - ha) - eq + TZ * 60;
  }

  var now = new Date();
  var p = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baghdad', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(now).forEach(function (x) { p[x.type] = parseInt(x.value, 10); });
  var civilTs = Date.UTC(p.year, p.month - 1, p.day, 12);
  var nowMin = p.hour * 60 + p.minute;
  var afterMaghrib = CHANGE_AT_MAGHRIB && nowMin >= sunsetLocalMinutes(civilTs) + MAGHRIB_DELAY_MIN;
  var ts = afterMaghrib ? civilTs + DAY : civilTs;

  function occFor(t) {
    var x = hijri(t), list = (OCCASIONS[x.month + '-' + x.day] || []).slice();
    if (x.day === 29 && hijri(t + DAY).day === 1) list = list.concat(OCCASIONS[x.month + '-30'] || []);
    return list.length ? { h: x, list: list } : null;
  }
  function daysText(n) {
    if (n === 1) return 'غداً';
    if (n === 2) return 'بعد يومين';
    if (n <= 10) return 'بعد ' + n + ' أيام';
    return 'بعد ' + n + ' يوماً';
  }

  var h = hijri(ts);
  var wd = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: 'UTC', weekday: 'long' }).format(new Date(ts));
  var gr = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(civilTs));

  document.getElementById('hDay').textContent = (afterMaghrib ? 'ليلة ' : '') + wd;
  document.getElementById('hDate').textContent = h.day + ' ' + MONTHS[h.month - 1] + ' ' + h.year + ' هـ' + (shift ? ' (معدّل يدوياً)' : h.official === false ? ' (تقدير فلكي)' : '');
  document.getElementById('gDate').textContent = gr + ' م';

  var box = document.getElementById('occasion'), label = document.getElementById('occLabel'),
      text = document.getElementById('occText'), meta = document.getElementById('occMeta');
  var todays = occFor(ts);
  if (todays) {
    label.textContent = afterMaghrib ? 'مناسبة هذه الليلة' : 'مناسبة اليوم';
    text.textContent = todays.list.join(' • ');
    meta.textContent = h.day + ' ' + MONTHS[h.month - 1];
    box.classList.add('is-today');
  } else {
    for (var i = 1; i <= 400; i++) {
      var k = occFor(ts + i * DAY);
      if (k) {
        label.textContent = 'المناسبة القادمة';
        text.textContent = k.list.join(' • ');
        meta.textContent = daysText(i) + ' — ' + k.h.day + ' ' + MONTHS[k.h.month - 1];
        break;
      }
    }
  }
  window.__months = MONTHS;
  window.__occFor = occFor;
  window.__today = { h: h, ts: ts, civilTs: civilTs, afterMaghrib: afterMaghrib };
  window.__DAY = DAY;

  /* ================= العمل دون إنترنت ================= */
  var secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && secure) {
    var hadController = !!navigator.serviceWorker.controller, reloading = false;
    /* بعد قبول التحديث نُعيد التحميل مرة واحدة ليعمل الموقع بالنسخة الجديدة كلها */
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloading) return;
      reloading = true; location.reload();
    });
    var updBar = document.getElementById('updBar'), updBtn = document.getElementById('updBtn');
    function offerUpdate(w) {
      updBar.hidden = false;
      updBtn.onclick = function () { updBtn.disabled = true; w.postMessage('SKIP_WAITING'); };
    }
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(nw);
          });
        });
        /* التطبيق المثبّت قد يبقى مفتوحاً أياماً: نفحص التحديث كلما عاد للواجهة (مرة كل ساعة على الأكثر) */
        var lastCheck = Date.now();
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'visible' && Date.now() - lastCheck > 3600000) { lastCheck = Date.now(); reg.update().catch(function () {}); }
        });
      }).catch(function () {});
    });
  }

  /* ================= نسخ / مشاركة / QR ================= */
  var pageUrl = location.href.split('#')[0];
  var copyBtn = document.getElementById('copyBtn'), shareBtn = document.getElementById('shareBtn');
  function flash(btn, msg) {
    var s = btn.querySelector('span'), old = s.textContent;
    s.textContent = msg; btn.classList.add('done');
    setTimeout(function () { s.textContent = old; btn.classList.remove('done'); }, 1600);
  }
  copyBtn.addEventListener('click', function () {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = pageUrl; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); flash(copyBtn, 'تم النسخ'); } catch (e) { flash(copyBtn, 'تعذّر النسخ'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pageUrl).then(function () { flash(copyBtn, 'تم النسخ'); }, fallback);
    else fallback();
  });
  if (navigator.share) {
    shareBtn.hidden = false;
    shareBtn.addEventListener('click', function () { navigator.share({ title: document.title, url: pageUrl }).catch(function () {}); });
  }
  var dlg = document.getElementById('qrDlg'), qrBox = document.getElementById('qrBox');
  function drawQR() {
    var qr = new QRCode(-1, QRErrorCorrectLevel.M);
    qr.addData(pageUrl); qr.make();
    var n = qr.getModuleCount(), q = 4, size = n + q * 2, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z';
    qrBox.innerHTML = '<svg viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges" role="img" aria-label="رمز QR للصفحة"><rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  document.getElementById('qrBtn').addEventListener('click', function () {
    drawQR();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  });
  function closeQR() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  document.getElementById('qrClose').addEventListener('click', closeQR);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeQR(); });
  /* ================= تثبيت التطبيق على الشاشة الرئيسية ================= */
  var instBtn = document.getElementById('instBtn'), instDlg = document.getElementById('instDlg'),
      instSteps = document.getElementById('instSteps'), instPrompt = null;
  var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isStandalone && secure) {
    if (isIOS) instBtn.hidden = false;      /* iOS لا يدعم beforeinstallprompt: نعرض الخطوات يدوياً */
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); instPrompt = e; instBtn.hidden = false; });
  }
  window.addEventListener('appinstalled', function () { instPrompt = null; instBtn.hidden = true; });
  function showInstHelp() {
    var steps = isIOS
      ? ['اضغط زر المشاركة في شريط المتصفح.', 'اختر «إضافة إلى الشاشة الرئيسية».', 'اضغط «إضافة».']
      : ['افتح قائمة المتصفح (⋮ أو ⋯).', 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', 'أكّد التثبيت.'];
    instSteps.textContent = '';
    steps.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; instSteps.appendChild(li); });
    if (instDlg.showModal) instDlg.showModal(); else instDlg.setAttribute('open', '');
  }
  instBtn.addEventListener('click', function () {
    if (!instPrompt) { showInstHelp(); return; }
    var ev = instPrompt; instPrompt = null;     /* الحدث يُستعمل مرة واحدة */
    ev.prompt();
    ev.userChoice.then(function (c) { if (c && c.outcome === 'accepted') instBtn.hidden = true; }).catch(function () {});
  });
  function closeInst() { if (instDlg.close) instDlg.close(); else instDlg.removeAttribute('open'); }
  document.getElementById('instClose').addEventListener('click', closeInst);
  instDlg.addEventListener('click', function (e) { if (e.target === instDlg) closeInst(); });

  /* ================= رابط تخطي إلى المحتوى (لقارئات الشاشة ولوحة المفاتيح) ================= */
  document.getElementById('skipLink').addEventListener('click', function (e) {
    e.preventDefault();
    var libEl = document.getElementById('lib'), target = libEl.hidden ? document.getElementById('home') : libEl;
    target.setAttribute('tabindex', '-1'); target.focus();
  });
})();
