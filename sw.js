/* مَلاذ الخاشعين — service worker

   كاشان منفصلان:
   1) الواجهة (SHELL_V): تُخزَّن كلها مسبقاً عند التثبيت وتُخدَم من الذاكرة دون تحديث جزئي،
      فلا تختلط نسخ الملفات. رقم النسخة يتغيّر تلقائياً بتشغيل  python3 tools/bump_sw.py  قبل كل نشر.
   2) المحتوى (CONTENT_V): ملفات JSON للنصوص. لا يُمسح عند تحديث الواجهة، ويُحدَّث في الخلفية. */
var SHELL_V = 'nooralimaan-shell-07b9bd5a';
var CONTENT_V = 'nooralimaan-content-v1';
var SHELL = ['./', 'index.html', 'style.css', 'theme.js', 'app.js', 'library.js', 'plan.js', 'hilal.js', 'occasions.js', 'qrcode.js', 'logo-light.webp', 'logo-dark.webp', 'fonts/UthmanTaha-Naskh.woff2', 'fonts/UthmanTaha-Naskh-Bold.woff2', 'manifest.webmanifest', 'search.json'];
var OPTIONAL = ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
var CONTENT_RE = /\/(?:quran|duas|sahifa|ziyarat|ghurar|mafatih|nahj|adab|tafsir|diya|tib|bihar|kafi|tahdhib|istibsar|faqih|ahlam)\/(?:[^\/]+\/)?[^\/]+\.json$/;
var LEGACY_RE = /^nooralimaan-v\d+$/;          /* اسم الكاش في النسخ القديمة */
var MATCH = { ignoreVary: true };
var FRESH_MS = 6 * 3600 * 1000;               /* لا نعيد فحص الملف من الشبكة إن كان عمره أقل من ٦ ساعات */

function offline() { return new Response('', { status: 503, statusText: 'Offline' }); }

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL_V).then(function (c) {
      var req = function (u) { return new Request(u, { cache: 'reload' }); };   /* تجاوز كاش المتصفح (GitHub Pages يضع max-age=600) */
      return c.addAll(SHELL.map(req)).then(function () {
        return Promise.all(OPTIONAL.map(function (u) { return c.add(req(u)).catch(function () {}); }));
      });
    }).then(function () {
      /* ترقية من النسخة القديمة: نفعّل الجديدة فوراً مرة واحدة؛ وما بعدها يظهر للمستخدم زر «تحديث الآن» */
      return caches.keys().then(function (ks) {
        if (ks.some(function (k) { return LEGACY_RE.test(k); })) return self.skipWaiting();
      });
    })
  );
});

/* نقل المحتوى المخزَّن في الكاش القديم إلى كاش المحتوى حتى لا يضيع ما نزّله المستخدم */
function migrate() {
  return caches.keys().then(function (ks) {
    var legacy = ks.filter(function (k) { return LEGACY_RE.test(k); });
    if (!legacy.length) return;
    return caches.open(CONTENT_V).then(function (dst) {
      return Promise.all(legacy.map(function (k) {
        return caches.open(k).then(function (src) {
          return src.keys().then(function (reqs) {
            return Promise.all(reqs.filter(function (q) { return CONTENT_RE.test(new URL(q.url).pathname); }).map(function (q) {
              return dst.match(q, MATCH).then(function (have) {
                if (have) return;
                return src.match(q).then(function (res) { if (res && res.ok) return dst.put(q, res); });
              });
            }));
          });
        });
      }));
    });
  }).catch(function () {});
}
function clean() {
  return caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) {
      return LEGACY_RE.test(k) || (k.indexOf('nooralimaan-shell-') === 0 && k !== SHELL_V);
    }).map(function (k) { return caches.delete(k); }));
  });
}
self.addEventListener('activate', function (e) {
  e.waitUntil(migrate().then(clean).then(function () { return self.clients.claim(); }));
});

self.addEventListener('message', function (e) {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

/* المحتوى: من الذاكرة أولاً، مع تحديث في الخلفية إن كان قديماً */
function content(e, r) {
  return caches.open(CONTENT_V).then(function (c) {
    return c.match(r, MATCH).then(function (hit) {
      if (hit && !hit.ok) { e.waitUntil(c.delete(r).catch(function () {})); hit = null; }   /* ردّ فاشل مخزَّن بالخطأ: يُتجاهل ويُحذف */
      if (hit) {
        var d = hit.headers.get('date');
        if (d && Date.now() - Date.parse(d) < FRESH_MS) return hit;
      }
      var net = fetch(r).then(function (res) {
        if (res && res.status === 200) e.waitUntil(c.put(r, res.clone()).catch(function () {}));
        return res;
      });
      e.waitUntil(net.catch(function () {}));          /* يبقي الـ worker حياً حتى ينتهي التحديث */
      return hit || net.catch(offline);
    });
  });
}
/* الواجهة: من الكاش المسبق فقط؛ وما ليس فيه يُطلب من الشبكة */
function shell(r) {
  return caches.match(r, { ignoreVary: true, ignoreSearch: true }).then(function (hit) {
    return hit || fetch(r).catch(offline);
  });
}
/* التنقل: الصفحة المخزّنة، وإلا الشبكة (فتظهر 404.html عند خطأ حقيقي)، وإلا الرئيسية المخزّنة دون إنترنت */
function page(r) {
  return caches.match(r, { ignoreVary: true, ignoreSearch: true }).then(function (hit) {
    return hit || fetch(r).catch(function () { return caches.match('index.html', MATCH).then(function (h) { return h || offline(); }); });
  });
}
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (CONTENT_RE.test(u.pathname)) e.respondWith(content(e, r));
  else if (r.mode === 'navigate') e.respondWith(page(r));
  else e.respondWith(shell(r));
});
