(function () {
  var home = document.getElementById('home'), lib = document.getElementById('lib');
  var headEl = document.querySelector('.head'), occEl = document.getElementById('occasion');
  var actBar = document.getElementById('actBar'), offProgEl = document.getElementById('offProg');
  function chrome(show) { headEl.hidden = !show; occEl.hidden = !show; if (actBar) actBar.hidden = !show; if (offProgEl) offProgEl.hidden = !show; }
  var cache = {};
  var MONTHS = window.__months;

  function norm(s) {
    return String(s).replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ک/g, 'ك').replace(/ی/g, 'ي').replace(/\s+/g, ' ').trim();
  }
  function load(url) {
    if (!cache[url]) cache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      /* محاولة ثانية تتجاوز أي نسخة قديمة في المتصفح قبل أن نعلن الفشل */
      .catch(function (e) { if (e && e.message === '503') throw e; return fetch(url, { cache: 'reload' }).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); }); })
      .catch(function (e) { delete cache[url]; throw e; });
    return cache[url];
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function link(href, cls, txt) { var a = el('a', cls, txt); a.href = href; return a; }
  function clear() { lib.textContent = ''; }
  function isOffline(e) { return !navigator.onLine || !!(e && (e.message === '503' || e.name === 'TypeError')); }
  function fail(e) {
    clear();
    lib.appendChild(topbar('#/', 'الرئيسية', ''));
    var off = isOffline(e);
    var m = el('p', 'msg', off
      ? 'هذا المحتوى غير محفوظ على جهازك ولا يوجد اتصال بالإنترنت الآن. اتصل بالإنترنت وافتحه مرة واحدة، أو نزّل كل المحتوى من الصفحة التالية لقراءته دون اتصال.'
      : 'تعذّر تحميل المحتوى. تحقق من الاتصال ثم أعد المحاولة.');
    m.setAttribute('role', 'alert');
    lib.appendChild(m);
    if (off) lib.appendChild(link('#/about', 'more', 'تنزيل المحتوى للعمل دون إنترنت'));
  }
  function tibFile(id) { return 'tib/' + id + '.json'; }
  function diyaFile(id) { return 'diya/' + Math.ceil(+id / 100) + '/' + id + '.json'; }
  function biharFile(id) { return 'bihar/' + Math.ceil(+id / 100) + '/' + id + '.json'; }
  function chunkFile(dir, id) { return dir + '/' + Math.ceil(+id / 100) + '/' + id + '.json'; }
  function reviewNote(key) {
    if (key === 'diya') return el('p', 'note review', 'تنبيه: نُقل هذا الكتاب من نسخة مصوّرة بالتعرف الآلي على الحروف (OCR)، وبلا تشكيل، ومعه تصحيح آلي للأخطاء؛ فقد توجد أخطاء إملائية أو كلمات مغلوطة أو تقطيع في الفقرات. لا تعتمد عليه في القراءة المتعبَّد بها، وقابله بالنسخة المطبوعة أو بمصدر موثوق (ويُشار إلى أرقام صفحات الطبعة المطبوعة تحت عنوان كل فصل).');
    if (key === 'foods') return el('p', 'note review', 'تنبيه: هذه قوائم أغذية تراثية مرتبة بحسب المرض، جُمعت آلياً من كتب الطب ولم تُراجَع مراجعة بشرية كاملة. هي مادة تراثية وليست وصفة طبية؛ استشر الطبيب قبل أي علاج أو تغيير في غذائك، خاصةً مع الأمراض المزمنة والحمل والأدوية.');
    if (key === 'bihar') return el('p', 'note review', 'تنبيه: نص «بحار الأنوار» مأخوذ آلياً من نسخة رقمية (OpenITI عن مكتبة الشيعة) بلا تشكيل ولم يُراجَع بشرياً؛ حُذفت الحواشي وأرقام الإحالة إليها، وقد توجد أخطاء إملائية أو تقطيع في الفقرات، ويشتمل الكتاب على أخبار متفاوتة الدرجة. عناوين الأبواب وترقيمها مستخرجة آلياً وقد تختلف عن الطبعة المطبوعة. قابل ما تنقله بالنسخة المطبوعة أو بمصدر موثوق.');
    if (HADITH[key]) return el('p', 'note review', 'تنبيه: نص «' + BOOKS[key].t + '» مأخوذ آلياً من نسخة رقمية بلا تشكيل ولم يُراجَع بشرياً؛ حُذفت الحواشي وأرقام الإحالة إليها، وقد توجد أخطاء إملائية أو تقطيع في الفقرات، وترقيم الأحاديث والأبواب قد يختلف عن الطبعة المطبوعة. ورود الحديث في الكتاب لا يعني صحته؛ فللعلماء في أسانيده ومتونه نظر، فارجع للمختصين وقابل بالنسخة المطبوعة قبل النقل أو العمل.');
    if (key === 'ahlam') return el('p', 'note review', 'تنبيه: تعبير الرؤيا اجتهاد ورموز تراثية، وليس حكماً شرعياً ولا علماً بالغيب، ولا يُبنى عليه قرار في الصحة أو المال أو الزواج أو غيرها. الرؤيا الصالحة بشرى، وما كان من الشيطان أو حديث النفس فلا يُلتفت إليه. النص مأخوذ من مصادر رقمية ولم يُراجَع بشرياً، فقابله بالمصدر المطبوع.');
    if (key === 'tib') return el('p', 'note review', 'تنبيه: هذه الوصفات مستخرجة آلياً من ستة كتب في الطب (خمسةٌ منها نُقلت بالتعرف الآلي OCR بلا مراجعة بشرية)، وقد حُذفت الكميات غير المقروءة. الأوزان القديمة تقريبية: الدرهم ≈ ٣ غرام، المثقال ≈ ٤٫٢٥ غرام، الأوقية ≈ ٣٠ غرام (أو مل)، الرطل ≈ ٣٦٠–٤٠٠ غرام. هي مادة تراثية وليست وصفة طبية؛ استشر الطبيب قبل أي علاج، وارجع للكتاب الأصلي عبر المصدر المذكور تحت كل وصفة.');
    return el('p', 'note review', 'تنبيه: هذا النص مأخوذ آلياً من مصادر رقمية ولم يُراجَع لغوياً مراجعة بشرية كاملة؛ قد توجد أخطاء إملائية أو تقطيع في بعض المواضع. قابله بنسخة مطبوعة موثوقة عند الحاجة.');
  }
  var backBtn = document.getElementById('backBtn');
  function topbar(backHref, backText, title) {
    backBtn.hidden = false; backBtn.href = backHref; backBtn.setAttribute('aria-label', 'رجوع إلى ' + backText);
    if (!title) return document.createDocumentFragment();
    var b = el('div', 'libbar');
    b.appendChild(el('h2', 'libtitle', title));
    return b;
  }
  function searchBox(ph, onInput) {
    var i = el('input', 'search');
    i.type = 'search'; i.placeholder = ph; i.setAttribute('aria-label', ph); i.autocomplete = 'off';
    var t;
    i.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { onInput(norm(i.value)); }, 120); });
    return i;
  }

  /* تخزين محلي آمن */
  function sget(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function sset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var showTashkeel = sget('tsk', true);
  function T(t) { return showTashkeel ? t : String(t).replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, ''); }

  /* المفضلة وموضع القراءة */
  function favs() { return sget('fav', []); }
  function isFav(h) { return favs().some(function (f) { return f.h === h; }); }
  function favBtn(title) {
    var h = location.hash, b = el('button', 'favbtn'); b.type = 'button';
    function paint() { var on = isFav(h); b.className = 'favbtn' + (on ? ' on' : ''); b.textContent = on ? '★ في المفضلة' : '☆ أضف للمفضلة'; b.setAttribute('aria-pressed', on); }
    b.addEventListener('click', function () {
      var l = favs();
      if (isFav(h)) l = l.filter(function (f) { return f.h !== h; }); else l.unshift({ h: h, t: title });
      sset('fav', l.slice(0, 100)); paint();
    });
    paint(); return b;
  }
  var readerHash = null, saveT;
  function afterRender(title) {
    readerHash = location.hash;
    sset('last', { h: readerHash, t: title });
    var pos = sget('pos', {}), y = pos[readerHash] || 0;
    setTimeout(function () { window.scrollTo(0, y); }, 0);
  }
  window.addEventListener('scroll', function () {
    if (!readerHash || readerHash !== location.hash) return;
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      var pos = sget('pos', {}); pos[readerHash] = Math.round(window.scrollY);
      var ks = Object.keys(pos); if (ks.length > 40) delete pos[ks[0]];
      sset('pos', pos);
    }, 400);
  }, { passive: true });
  function renderHome() {
    var last = sget('last', null), r = document.getElementById('resume'), f = document.getElementById('favs');
    r.textContent = ''; f.textContent = '';
    if (last && last.h && last.t) {
      r.hidden = false; r.appendChild(el('h2', null, 'تابع القراءة'));
      var a = link(last.h, 'item'); a.appendChild(el('span', 't', last.t)); r.appendChild(a);
    } else r.hidden = true;
    var l = favs();
    if (l.length) {
      f.hidden = false; f.appendChild(el('h2', null, 'المفضلة'));
      l.slice(0, 12).forEach(function (x) { var a2 = link(x.h, 'item'); a2.appendChild(el('span', 't', x.t)); f.appendChild(a2); });
    } else f.hidden = true;
    renderToday();
  }

  /* قراءة ليلية وتمرير تلقائي */
  var reading = sget('rd', false), spd = sget('spd', 3), autoRAF = null, autoBtn = null;
  function applyReading() { document.body.classList.toggle('reading', !!reading); }
  applyReading();
  function stopAuto() {
    if (autoRAF) { cancelAnimationFrame(autoRAF); autoRAF = null; }
    window.removeEventListener('wheel', stopAuto); window.removeEventListener('touchstart', stopAuto); window.removeEventListener('keydown', stopAuto);
    if (autoBtn) autoBtn.textContent = 'تمرير تلقائي';
  }
  function startAuto() {
    stopAuto();
    var last = 0, acc = 0;
    function step(t) {
      if (!last) last = t;
      acc += (t - last) / 1000 * spd * 15; last = t;
      var d = Math.floor(acc);
      if (d > 0) { window.scrollBy(0, d); acc -= d; }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) { stopAuto(); return; }
      autoRAF = requestAnimationFrame(step);
    }
    autoRAF = requestAnimationFrame(step);
    window.addEventListener('wheel', stopAuto, { passive: true }); window.addEventListener('touchstart', stopAuto, { passive: true }); window.addEventListener('keydown', stopAuto);
    if (autoBtn) autoBtn.textContent = 'إيقاف التمرير';
  }
  var hs = document.getElementById('homeSearch');
  hs.addEventListener('keydown', function (e) { if (e.key === 'Enter' && hs.value.trim()) location.hash = '#/search/' + encodeURIComponent(hs.value.trim()); });

  /* حجم الخط */
  var fs = 1.45;
  try { var sv = parseFloat(localStorage.getItem('fs')); if (sv >= 1 && sv <= 2.6) fs = sv; } catch (e) {}
  function applyFs() { lib.style.setProperty('--fs', fs + 'rem'); }
  function fontTools(noTsk) {
    var w = el('div', 'fonttools'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'أدوات القراءة');
    [['أ−', -0.15, 'تصغير الخط'], ['أ+', 0.15, 'تكبير الخط']].forEach(function (x) {
      var b = el('button', null, x[0]); b.type = 'button'; b.setAttribute('aria-label', x[2]);
      b.addEventListener('click', function () {
        fs = Math.max(1, Math.min(2.6, +(fs + x[1]).toFixed(2))); applyFs();
        try { localStorage.setItem('fs', fs); } catch (e) {}
      });
      w.appendChild(b);
    });
    var tb = el('button', null, showTashkeel ? 'إخفاء التشكيل' : 'إظهار التشكيل'); tb.type = 'button';
    tb.addEventListener('click', function () { showTashkeel = !showTashkeel; sset('tsk', showTashkeel); route(); });
    if (!noTsk) w.appendChild(tb);
    var rb = el('button', null, reading ? 'إنهاء القراءة الليلية' : 'قراءة ليلية'); rb.type = 'button';
    rb.addEventListener('click', function () { reading = !reading; sset('rd', reading); applyReading(); rb.textContent = reading ? 'إنهاء القراءة الليلية' : 'قراءة ليلية'; });
    w.appendChild(rb);
    var ab = el('button', null, 'تمرير تلقائي'); ab.type = 'button'; autoBtn = ab;
    ab.addEventListener('click', function () { if (autoRAF) stopAuto(); else startAuto(); });
    var sl = el('button', null, '−'), sf = el('button', null, '+'); sl.type = sf.type = 'button';
    sl.setAttribute('aria-label', 'أبطأ'); sf.setAttribute('aria-label', 'أسرع');
    sl.addEventListener('click', function () { spd = Math.max(1, spd - 1); sset('spd', spd); });
    sf.addEventListener('click', function () { spd = Math.min(12, spd + 1); sset('spd', spd); });
    w.appendChild(ab); w.appendChild(sl); w.appendChild(sf);
    return w;
  }

  /* قائمة قابلة للتصفية: items [{href,title,sub,key}] */
  function listView(items, container) {
    var wrap = el('div', 'list');
    items.forEach(function (it) {
      var a = link(it.href, 'row');
      a.appendChild(el('span', 'rt', it.title));
      if (it.sub) a.appendChild(el('small', 'rs', it.sub));
      it.node = a; wrap.appendChild(a);
    });
    container.appendChild(wrap);
    var empty = el('p', 'msg', 'لا نتائج.'); empty.hidden = true; container.appendChild(empty);
    return function (q) {
      var n = 0;
      items.forEach(function (it) { var ok = !q || norm(it.title + ' ' + (it.sub || '')).indexOf(q) > -1; it.node.hidden = !ok; if (ok) n++; });
      empty.hidden = n > 0;
      return n;
    };
  }

  /* عرض نص متدرّج (لقوائم طويلة) */
  function chunked(rows, render, container, step) {
    var pos = 0, more = el('button', 'more', 'عرض المزيد'); more.type = 'button';
    function next() {
      var end = Math.min(rows.length, pos + step), f = document.createDocumentFragment();
      for (; pos < end; pos++) f.appendChild(render(rows[pos]));
      container.insertBefore(f, more);
      more.hidden = pos >= rows.length;
    }
    more.addEventListener('click', next);
    container.appendChild(more); next();
  }

  /* ---------- الأدعية والزيارات ---------- */
  var DFOLDER = { d: 'duas', s: 'sahifa', z: 'ziyarat' };
  function duaUrl(m) { return (DFOLDER[m.c] || 'duas') + '/' + m.id + '.json'; }
  /* الزيارات مرتبة حسب مكان المرقد (العنوان، [معرّفات الزيارات]) */
  var ZIYARA_PLACES = [
    ['المدينة المنورة — الرسول الأعظم (ص)', ['z-nabi', 'z-nabi-2']],
    ['المدينة المنورة — السيدة الزهراء (ع)', ['z-zahra-1', 'z-zahra-2']],
    ['المدينة المنورة — البقيع وأُحُد', ['z-baqi-1', 'z-baqi-2', 'z-fatima-asad', 'z-hamza']],
    ['النجف الأشرف — الإمام علي (ع)', ['z-amin-allah', 'z-ali-1', 'z-ali-2', 'z-ali-3', 'z-ali-4', 'z-ali-5', 'z-ali-6', 'z-ghadir-1', 'z-ghadir-2']],
    ['الكوفة', ['z-muslim', 'z-hani']],
    ['كربلاء المقدسة — الإمام الحسين (ع) وأهل بيته وأصحابه', ['ziyarat-ashura', 'ziyarat-arbaeen', 'ziyarat-warith', 'z-hussain-qadr', 'z-hussain-eid', 'z-hussain-safwan', 'z-hussain-jabir', 'z-hussain-arafa', 'z-hussain-short', 'z-sajjad', 'z-abbas', 'z-shuhada-ashura', 'z-shuhada']],
    ['الكاظمية المقدسة — الإمامان الكاظم والجواد (ع)', ['z-kazim', 'z-jawad', 'z-kazimayn-1', 'z-kazimayn-2']],
    ['سامراء — الإمامان الهادي والعسكري (ع)', ['z-askariyyayn-1', 'z-askariyyayn-2', 'z-askariyyayn-3']],
    ['مشهد المقدسة — الإمام الرضا (ع)', ['z-rida-1', 'z-rida-2', 'z-rida-3']],
    ['الشام — السيدة زينب (ع)', []],
    ['المدائن — سلمان المحمدي (رض)', ['z-salman-1', 'z-salman-2']],
    ['الإمام المهدي (عج) وأمه', ['ziyrat-aale-yasin', 'z-mahdi-1', 'z-mahdi-2', 'z-ummqaim']],
    ['زيارات جامعة للأئمة (ع) والمشاهد', ['ziyarat-jamia-kabira', 'z-aimma', 'z-mashahid', 'z-mashahid-2']]
  ];
  function duaIndex(kind) {
    load('duas/index.json').then(function (idx) {
      clear();
      var isZ = kind === 'ziyarat', isS = kind === 'sahifa';
      lib.appendChild(topbar('#/', 'الرئيسية', isZ ? 'الزيارات' : isS ? 'الصحيفة السجادية' : 'الأدعية'));
      var box = el('div');
      var filters = [];
      var none = el('p', 'msg', 'لا نتائج.'); none.hidden = true;
      var sb = searchBox('ابحث…', function (q) {
        var total = 0;
        filters.forEach(function (f) { total += f(q); });
        none.hidden = total > 0;
      });
      lib.appendChild(sb); lib.appendChild(box); lib.appendChild(none);
      function addGroup(title, items) {
        if (!items.length) return;
        var sec = el('div'); sec.appendChild(el('h3', 'grp', title)); box.appendChild(sec);
        var f = listView(items, sec);
        filters.push(function (q) {
          var n = f(q);
          sec.hidden = n === 0;                       /* نخفي المجموعة كلها (العنوان أيضاً) إن لم يتطابق فيها شيء */
          sec.querySelector('.msg').hidden = true;    /* رسالة «لا نتائج» تظهر مرة واحدة في الأسفل */
          return n;
        });
      }
      function toItem(x) { return { href: '#/' + kind + '/' + x.id, title: x.t }; }
      if (isZ) {
        /* تقسيم الزيارات حسب المكان؛ ما لم يُدرج هنا يظهر في «زيارات أخرى» فلا يضيع شيء */
        var byId = {}, used = {};
        idx.forEach(function (x) { if (x.c === 'z') byId[x.id] = x; });
        ZIYARA_PLACES.forEach(function (g) {
          addGroup(g[0], g[1].filter(function (id) { return byId[id]; }).map(function (id) { used[id] = 1; return toItem(byId[id]); }));
        });
        addGroup('زيارات أخرى', idx.filter(function (x) { return x.c === 'z' && !used[x.id]; }).map(toItem));
      } else {
        var gc = isS ? 's' : 'd';
        addGroup(isS ? 'أدعية الصحيفة السجادية' : 'الأدعية المشهورة', idx.filter(function (x) { return x.c === gc; }).map(toItem));
      }
      if (isZ) lib.appendChild(el('p', 'note', 'زيارات النبي والزهراء والأئمة (ع) وغيرهم؛ نصوص بعضها مأخوذة من المزار الكبير ومصباح المتهجد وتبدأ أحياناً بإسناد الرواية.'));
    }).catch(fail);
  }
  function duaRead(kind, id) {
    load('duas/index.json').then(function (idx) {
      var meta = idx.filter(function (x) { return x.id === id; })[0];
      if (!meta) return fail();
      return load(duaUrl(meta)).then(function (data) { return [idx, data, meta]; });
    }).then(function (r) {
      if (!r) return;
      var meta = r[2];
      clear();
      var back = meta.c === 's' ? 'sahifa' : kind;
      lib.appendChild(topbar('#/' + back, back === 'ziyarat' ? 'الزيارات' : back === 'sahifa' ? 'الصحيفة السجادية' : 'الأدعية', ''));
      lib.appendChild(el('h2', 'rtitle', meta.t));
      if (meta.s) lib.appendChild(el('p', 'subtitle', 'المصدر: ' + meta.s));
      lib.appendChild(favBtn(meta.t));
      lib.appendChild(fontTools());
      var body = el('article', 'reader');
      r[1].forEach(function (l) { body.appendChild(el('p', null, T(l))); });
      lib.appendChild(body);
      lib.appendChild(reviewNote());
      afterRender(meta.t);
    }).catch(fail);
  }

  /* ---------- نهج البلاغة ---------- */
  var NAHJ = { khutab: 'الخطب', kutub: 'الكتب والرسائل', hikam: 'الحِكَم وقصار الكلمات' };
  function nahjTabs(cur) {
    var t = el('div', 'tabs');
    Object.keys(NAHJ).forEach(function (k) { var a = link('#/nahj/' + k, k === cur ? 'on' : '', NAHJ[k]); t.appendChild(a); });
    return t;
  }
  function nahjHome() {
    clear();
    lib.appendChild(topbar('#/', 'الرئيسية', 'نهج البلاغة'));
    lib.appendChild(el('p', 'note', 'جمع الشريف الرضي (رحمه الله) من كلام أمير المؤمنين الإمام علي (عليه السلام).'));
    lib.appendChild(nahjTabs(''));
  }
  function nahjList(part) {
    load('nahj/' + part + '.json').then(function (rows) {
      clear();
      lib.appendChild(topbar('#/nahj', 'نهج البلاغة', NAHJ[part]));
      lib.appendChild(nahjTabs(part));
      var holder = el('div');
      if (part === 'hikam') {
        var cards = [];
        var sb = searchBox('ابحث في الحِكَم…', function (q) {
          holder.textContent = '';
          var res = rows.filter(function (r) { return !q || norm(r[1]).indexOf(q) > -1; });
          if (!res.length) { holder.appendChild(el('p', 'msg', 'لا نتائج.')); return; }
          chunked(res, function (r) {
            var c = el('div', 'saying'); c.appendChild(el('b', 'num', String(r[0]))); c.appendChild(el('p', 'ar', T(r[1]))); return c;
          }, holder, 30);
        });
        lib.appendChild(sb); lib.appendChild(fontTools()); lib.appendChild(holder); sb.dispatchEvent(new Event('input'));
      } else {
        var items = rows.map(function (r) { return { href: '#/nahj/' + part + '/' + r[0], title: (part === 'khutab' ? 'الخطبة ' : 'الكتاب ') + r[0], sub: r[1] }; });
        var f = listView(items, holder);
        lib.appendChild(searchBox('ابحث بالعنوان أو الرقم…', function (q) {
          var n = q.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; });
          items.forEach(function (it, i) { var ok = !n || norm(it.title + ' ' + it.sub).indexOf(n) > -1; it.node.hidden = !ok; });
        }));
        lib.appendChild(holder);
      }
    }).catch(fail);
  }
  function nahjRead(part, n) {
    load('nahj/' + part + '.json').then(function (rows) {
      var i = rows.findIndex(function (r) { return String(r[0]) === n; });
      if (i < 0) return fail();
      var r = rows[i]; clear();
      lib.appendChild(topbar('#/nahj/' + part, NAHJ[part], ''));
      var ntitle = (part === 'khutab' ? 'الخطبة ' : 'الكتاب ') + r[0] + ' — نهج البلاغة';
      lib.appendChild(el('h2', 'rtitle', (part === 'khutab' ? 'الخطبة ' : 'الكتاب ') + r[0]));
      lib.appendChild(el('p', 'subtitle', T(r[1])));
      lib.appendChild(favBtn(ntitle));
      lib.appendChild(fontTools());
      var body = el('article', 'reader pre');
      body.appendChild(el('p', null, T(r[2])));
      lib.appendChild(body);
      var nav = el('div', 'pager');
      if (i > 0) nav.appendChild(link('#/nahj/' + part + '/' + rows[i - 1][0], 'pg', '‹ السابق'));
      if (i < rows.length - 1) nav.appendChild(link('#/nahj/' + part + '/' + rows[i + 1][0], 'pg', 'التالي ›'));
      lib.appendChild(nav);
      afterRender(ntitle);
    }).catch(fail);
  }

  /* ---------- غرر الحكم ---------- */
  function ghurarHome() {
    load('ghurar/index.json').then(function (idx) {
      clear();
      lib.appendChild(topbar('#/', 'الرئيسية', 'غرر الحكم ودرر الكلم'));
      lib.appendChild(el('p', 'note', 'للآمدي — مرتّب حسب الموضوعات (تصنيف مصطفى درايتي).'));
      var res = el('div');
      var sb = searchBox('ابحث في كل الكتاب…', function (q) {
        res.textContent = '';
        if (q.length < 2) { box.hidden = false; return; }
        box.hidden = true;
        res.appendChild(el('p', 'msg', 'جارٍ البحث…'));
        Promise.all(idx.map(function (b) { return load('ghurar/' + b.id + '.json'); })).then(function (all) {
          res.textContent = '';
          var out = [];
          all.forEach(function (d, bi) { d.groups.forEach(function (g) { g.i.forEach(function (it) { if (norm(it[1]).indexOf(q) > -1) out.push([it, bi]); }); }); });
          res.appendChild(el('p', 'note', out.length + ' نتيجة'));
          if (!out.length) return;
          chunked(out, function (o) {
            var c = el('div', 'saying'); c.appendChild(el('b', 'num', String(o[0][0])));
            c.appendChild(el('p', 'ar', o[0][1]));
            c.appendChild(link('#/ghurar/' + idx[o[1]].id, 'src', idx[o[1]].title)); return c;
          }, res, 30);
        }).catch(function () { res.textContent = ''; res.appendChild(el('p', 'msg', 'تعذّر تحميل البيانات.')); });
      });
      lib.appendChild(sb); lib.appendChild(res);
      var box = el('div'); lib.appendChild(box);
      var last = '';
      idx.forEach(function (b) {
        if (b.sec !== last) { box.appendChild(el('h3', 'grp', b.sec)); last = b.sec; }
        var a = link('#/ghurar/' + b.id, 'row'); a.appendChild(el('span', 'rt', b.title)); a.appendChild(el('small', 'rs', b.count + ' حكمة')); box.appendChild(a);
      });
    }).catch(fail);
  }
  function ghurarBab(id) {
    Promise.all([load('ghurar/index.json'), load('ghurar/' + id + '.json')]).then(function (r) {
      var meta = r[0].filter(function (x) { return String(x.id) === id; })[0];
      if (!meta) return fail();
      clear();
      lib.appendChild(topbar('#/ghurar', 'غرر الحكم', ''));
      lib.appendChild(el('h2', 'rtitle', meta.title));
      lib.appendChild(el('p', 'subtitle', meta.sec));
      lib.appendChild(favBtn('غرر الحكم — ' + meta.title));
      var holder = el('div');
      var sb = searchBox('ابحث في هذا الباب…', function (q) {
        holder.textContent = '';
        r[1].groups.forEach(function (g) {
          var rows = g.i.filter(function (it) { return !q || norm(it[1]).indexOf(q) > -1; });
          if (!rows.length) return;
          var sec = el('div'); sec.appendChild(el('h3', 'grp', g.t)); holder.appendChild(sec);
          chunked(rows, function (it) { var c = el('div', 'saying'); c.appendChild(el('b', 'num', String(it[0]))); c.appendChild(el('p', 'ar', it[1])); return c; }, sec, 40);
        });
        if (!holder.firstChild) holder.appendChild(el('p', 'msg', 'لا نتائج.'));
      });
      lib.appendChild(sb); lib.appendChild(fontTools()); lib.appendChild(holder);
      sb.dispatchEvent(new Event('input'));
      afterRender('غرر الحكم — ' + meta.title);
    }).catch(fail);
  }


  /* ---------- مفاتيح الجنان ---------- */
  function mafatihHome() {
    load('mafatih/index.json').then(function (idx) {
      clear();
      lib.appendChild(topbar('#/', 'الرئيسية', 'مفاتيح الجنان'));
      lib.appendChild(el('p', 'note', 'للشيخ عباس القمي (رحمه الله)، ويليه «الباقيات الصالحات».'));
      var last = '';
      idx.forEach(function (sx) {
        if (sx.g !== last) { lib.appendChild(el('h3', 'grp', sx.g)); last = sx.g; }
        var a = link('#/mafatih/' + sx.id, 'row'); a.appendChild(el('span', 'rt', sx.t));
        a.appendChild(el('small', 'rs', sx.h.length + ' فصل')); lib.appendChild(a);
      });
    }).catch(fail);
  }
  function mafatihSec(sid) {
    load('mafatih/index.json').then(function (idx) {
      var sx = idx.filter(function (x) { return String(x.id) === sid; })[0];
      if (!sx) return fail();
      clear();
      lib.appendChild(topbar('#/mafatih', 'مفاتيح الجنان', ''));
      lib.appendChild(el('h2', 'rtitle', sx.t));
      var holder = el('div');
      var items = sx.h.map(function (h) { return { href: '#/mafatih/' + sx.id + '/' + h[0], title: h[1] }; });
      var f = listView(items, holder);
      lib.appendChild(searchBox('ابحث في العناوين…', f)); lib.appendChild(holder);
    }).catch(fail);
  }
  function mafatihRead(sid, hid) {
    Promise.all([load('mafatih/index.json'), load('mafatih/' + sid + '.json')]).then(function (r) {
      var sx = r[0].filter(function (x) { return String(x.id) === sid; })[0];
      var heads = r[1], i = heads.findIndex(function (h) { return String(h.id) === hid; });
      if (!sx || i < 0) return fail();
      var h = heads[i]; clear();
      lib.appendChild(topbar('#/mafatih/' + sid, sx.t, ''));
      var mtitle = 'مفاتيح الجنان — ' + h.t;
      lib.appendChild(el('h2', 'rtitle', h.t));
      lib.appendChild(favBtn(mtitle));
      lib.appendChild(fontTools());
      var body = el('article', 'reader');
      h.x.forEach(function (it) {
        var t = it[1].replace(/^\(\(|\)\)$/g, '').trim();
        if (t && t !== h.t && t.length < 160) body.appendChild(el('h3', 'sub', T(t)));
        it[2].forEach(function (p) { body.appendChild(el('p', it[0] === 'رواية' ? 'rw' : null, T(p))); });
      });
      lib.appendChild(body);
      lib.appendChild(reviewNote());
      var nav = el('div', 'pager');
      if (i > 0) nav.appendChild(link('#/mafatih/' + sid + '/' + heads[i - 1].id, 'pg', '‹ السابق'));
      if (i < heads.length - 1) nav.appendChild(link('#/mafatih/' + sid + '/' + heads[i + 1].id, 'pg', 'التالي ›'));
      lib.appendChild(nav);
      afterRender(mtitle);
    }).catch(fail);
  }

  /* ---------- العمل دون إنترنت ---------- */
  /* المحتوى يُحفظ في كاش مستقل عن الواجهة (CONTENT_V في sw.js) فلا يُمسح عند تحديث الموقع */
  var CONTENT_CACHE = 'nooralimaan-content-v1';
  var hasCache = typeof caches !== 'undefined';
  function contentCache() { return hasCache ? caches.open(CONTENT_CACHE) : Promise.reject(new Error('nocache')); }
  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* كل ملفات النصوص المطلوبة للعمل دون إنترنت (الفهارس أولاً) */
  function allUrls() {
    return Promise.all([load('duas/index.json'), load('ghurar/index.json'), load('mafatih/index.json'), load('diya/index.json').catch(function () { return []; }), load('tib/index.json').catch(function () { return []; }), load('ahlam/index.json').catch(function () { return []; })]).then(function (r) {
      var urls = ['duas/index.json', 'ghurar/index.json', 'mafatih/index.json', 'quran/index.json'];
      if (r[3].length) { urls.push('diya/index.json'); r[3].forEach(function (x) { urls.push(diyaFile(x.id)); }); }
      if (r[4].length) { urls.push('tib/index.json'); r[4].forEach(function (x) { urls.push(tibFile(x.id)); }); }
      if (r[5].length) { urls.push('ahlam/index.json'); r[5].forEach(function (x) { urls.push(chunkFile('ahlam', x.id)); }); }
      for (var qn = 1; qn <= 114; qn++) urls.push('quran/' + qn + '.json');
      r[0].forEach(function (x) { urls.push(duaUrl(x)); });
      r[1].forEach(function (x) { urls.push('ghurar/' + x.id + '.json'); });
      r[2].forEach(function (x) { urls.push('mafatih/' + x.id + '.json'); });
      ['khutab', 'kutub', 'hikam'].forEach(function (k) { urls.push('nahj/' + k + '.json'); });
      return urls;
    });
  }

  /* الحالة الفعلية: نعدّ ما هو موجود في الكاش الآن (لا نثق بعلامة محفوظة) */
  function offStatus() {
    var gone = sget('gone', []);          /* ملفات ردّ الخادم عليها 404 في آخر تنزيل: ناقصة في الموقع نفسه لا في جهازك */
    return allUrls().then(function (urls) {
      return contentCache().then(function (c) {
        return Promise.all(urls.map(function (u) { return c.match(u, { ignoreVary: true }).then(function (h) { return !!h; }); }));
      }).then(function (flags) {
        var have = 0, unav = 0, missing = [];
        urls.forEach(function (u, i) {
          if (flags[i]) have++;
          else if (gone.indexOf(u) > -1) unav++;
          else missing.push(u);
        });
        return { have: have, total: urls.length - unav, unav: unav, missing: missing };
      });
    });
  }

  var offBtn = document.getElementById('offBtn'), offProg = document.getElementById('offProg');
  function offLabel(st) {
    var sp = offBtn.querySelector('span');
    if (st && st.total && !st.missing.length) { sp.textContent = 'متاح دون إنترنت ✓'; offBtn.classList.add('done'); }
    else { sp.textContent = st && st.have ? 'أكمل التنزيل للعمل دون إنترنت' : 'تنزيل للعمل دون إنترنت'; offBtn.classList.remove('done'); }
  }
  function refreshOff() {
    if (!hasCache) return;
    caches.has(CONTENT_CACHE).then(function (ex) {
      if (!ex) return;
      return offStatus().then(function (st) {
        offLabel(st);
        if (st.missing.length && st.have) offProg.textContent = 'المحفوظ على جهازك ' + st.have + ' من ' + st.total + ' ملفاً.';
      });
    }).catch(function () {});
  }

  function fetchToCache(c, u, n) {
    return c.match(u, { ignoreVary: true }).then(function (have) {
      if (have) return;                                   /* محفوظ سابقاً: يُستأنف التنزيل دون إعادة ما اكتمل */
      return fetch(u).then(function (x) {
        if (!x.ok) throw new Error(String(x.status));
        return c.put(u, x);
      });
    }).catch(function (e) {
      if (n > 0 && !/^40[34]$/.test(e.message)) return delay(700).then(function () { return fetchToCache(c, u, n - 1); });
      throw e;
    });
  }

  function cacheAll(btn, prog) {
    if (!hasCache) { prog.textContent = 'متصفحك لا يدعم الحفظ للعمل دون إنترنت.'; return; }
    if (!navigator.onLine) { prog.textContent = 'لا يوجد اتصال بالإنترنت الآن؛ اتصل ثم أعد المحاولة.'; return; }
    btn.disabled = true;
    prog.textContent = 'جارٍ التحضير…';
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    var bad = [], gone = [];
    allUrls().then(function (urls) {
      return contentCache().then(function (c) {
        var i = 0, done = 0;
        function worker() {
          if (i >= urls.length) return Promise.resolve();
          var u = urls[i++];
          return fetchToCache(c, u, 2).catch(function (e) { if (/^40[34]$/.test(e.message)) gone.push(u); else bad.push([u, e.message]); })
            .then(function () { done++; prog.textContent = done + ' / ' + urls.length; return worker(); });
        }
        var ws = []; for (var w = 0; w < 4; w++) ws.push(worker());
        return Promise.all(ws);
      });
    }).then(function () {
      sset('gone', gone);
      return offStatus();
    }).then(function (st) {
      offLabel(st);
      if (st.missing.length) {
        prog.textContent = 'اكتمل جزئياً: ' + st.have + ' من ' + st.total + ' ملفاً. تعذّر ' + st.missing.length + ' (اضغط الزر مرة أخرى لإعادة المحاولة): '
          + st.missing.slice(0, 5).join('، ') + (st.missing.length > 5 ? '…' : '');
      } else {
        prog.textContent = 'تم التنزيل والتحقق: ' + st.have + ' ملفاً متاحة الآن دون إنترنت.'
          + (st.unav ? ' (' + st.unav + ' ملفاً مذكوراً في الفهرس غير موجود على الموقع نفسه، وليست مشكلة اتصال.)' : '');
      }
      var s2 = document.getElementById('stor');
      if (s2) storageText().then(function (t) { s2.textContent = t; });
    }).catch(function () {
      prog.textContent = 'تعذّر التنزيل. تحقق من الاتصال ثم أعد المحاولة.';
    }).then(function () { btn.disabled = false; });
  }

  function storageText() {
    if (!(navigator.storage && navigator.storage.estimate)) return Promise.resolve('');
    return Promise.all([navigator.storage.estimate(), navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(null)]).then(function (r) {
      var t = 'المساحة التي يستخدمها الموقع على جهازك: ' + ((r[0].usage || 0) / 1048576).toFixed(1) + ' ميغابايت.';
      if (r[1] === true) t += ' التخزين محميّ من الحذف التلقائي.';
      else if (r[1] === false) t += ' قد يحذفه المتصفح تلقائياً إن امتلأت مساحة الجهاز.';
      return t;
    }).catch(function () { return ''; });
  }
  function iosNeedsInstall() {
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var standalone = navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    return ios && !standalone;
  }

  offBtn.addEventListener('click', function () { cacheAll(offBtn, offProg); });
  setTimeout(refreshOff, 1200);

    function aboutView() {
    clear();
    lib.appendChild(topbar('#/', 'الرئيسية', 'الإعدادات'));

    lib.appendChild(el('h3', 'grp', 'العمل دون إنترنت'));
    lib.appendChild(el('p', 'note', 'يمكن حفظ كل النصوص على جهازك (نحو ٥ ميغابايت مضغوطة) لقراءتها دون اتصال. يعمل هذا بعد فتح الموقع عبر رابط https.'));
    if (iosNeedsInstall()) lib.appendChild(el('p', 'note', 'على iPhone/iPad: أضف الموقع إلى الشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية)، وإلا قد يحذف Safari المحتوى المحفوظ بعد نحو أسبوع دون استخدام.'));
    var b = el('button', 'more', 'تنزيل كل المحتوى'); b.type = 'button';
    var pr = el('p', 'prog', ''); pr.setAttribute('role', 'status');
    var stor = el('p', 'note', ''); stor.id = 'stor';
    b.addEventListener('click', function () { cacheAll(b, pr); });
    lib.appendChild(b); lib.appendChild(pr); lib.appendChild(stor);
    storageText().then(function (t) { stor.textContent = t; });
    if (hasCache) caches.has(CONTENT_CACHE).then(function (ex) {
      if (!ex) return;
      return offStatus().then(function (st) {
        offLabel(st);
        pr.textContent = st.missing.length ? 'المحفوظ على جهازك ' + st.have + ' من ' + st.total + ' ملفاً.' : 'كل المحتوى محفوظ على جهازك (' + st.have + ' ملفاً).';
      });
    }).catch(function () {});

    lib.appendChild(el('h3', 'grp', 'ضبط التاريخ الهجري'));
    lib.appendChild(el('p', 'note', 'التاريخ الهجري محسوب فلكياً ما لم يُثبَّت رسمياً. إن خالف إعلان المرجعية التي تتبعها فاضبطه هنا؛ يُحفظ الضبط على جهازك فقط.'));
    var hsel = el('select', 'yearsel'); hsel.setAttribute('aria-label', 'ضبط التاريخ الهجري');
    [['0', 'حسب الحساب (الافتراضي)'], ['-1', 'أخّر التاريخ يوماً (−١)'], ['1', 'قدّم التاريخ يوماً (+١)']].forEach(function (o) {
      var op = el('option', null, o[1]); op.value = o[0]; hsel.appendChild(op);
    });
    hsel.value = String(window.__hshift || 0);
    hsel.addEventListener('change', function () { try { localStorage.setItem('hs', hsel.value); } catch (e) {} location.reload(); });
    lib.appendChild(hsel);

    lib.appendChild(el('h3', 'grp', 'بطاقات الصفحة الرئيسية'));
    lib.appendChild(el('p', 'note', 'اختر ما يظهر في قسم «اليوم». يُحفظ اختيارك على جهازك فقط.'));
    [['loc', 'الموقع ومواقيت الصلاة والزيارات القريبة'], ['sabah', 'دعاء الصباح'], ['occ', 'أدعية المناسبات'], ['week', 'دعاء اليوم وزيارته (يوم الأسبوع)'], ['juz', 'ورد القرآن اليوم']].forEach(function (o) {
      var lab = el('label', 'setchk'), cb = el('input'); cb.type = 'checkbox'; cb.checked = !(sget('hide', {}) || {})[o[0]];
      cb.addEventListener('change', function () {
        var h = sget('hide', {}) || {};
        if (cb.checked) delete h[o[0]]; else h[o[0]] = 1;
        sset('hide', h);
      });
      lab.appendChild(cb); lab.appendChild(el('span', null, o[1])); lib.appendChild(lab);
    });
  }

  /* ---------- توقع الأهلة ---------- */
  var ZONE = { A: 'ممكنة الرؤية بالعين المجردة', B: 'ممكنة بالعين المجردة أو بالمنظار — وقد لا تثبت', C: 'ممكنة بالمنظار فقط', D: 'غير ممكنة الرؤية' };
  var fmtD = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  var fmtT = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: 'Asia/Baghdad', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  var DAY = 86400000;
  function hilalView(year) {
    Hilal.extendTo(Date.UTC(2135, 0, 1));
    Hilal.fillEve();
    var L = Hilal.months(), nowTs = Date.now();
    var cur = window.__hijri(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate(), 12));
    year = year || cur.year;
    clear();
    lib.appendChild(topbar('#/', 'الرئيسية', 'توقع الأهلة'));
    lib.appendChild(el('p', 'note', 'حساب فلكي تلقائي لإمكان رؤية هلال كل شهر مساء التاسع والعشرين (النجف الأشرف، معيار Odeh). هو تقدير فقط؛ الثابت شرعاً ما ثبت بالرؤية وإعلان المرجعية.'));
    var crit = el('select', 'yearsel'); crit.setAttribute('aria-label', 'معيار الرؤية');
    [['5.65', 'معيار الرؤية: بالعين المجردة (الأشد، الافتراضي)'], ['2', 'معيار الرؤية: بالعين أو بالمنظار (الأوسع)']].forEach(function (o) {
      var op = el('option', null, o[1]); op.value = o[0]; if (parseFloat(o[0]) === Hilal.cfg.MIN_V) op.selected = true; crit.appendChild(op);
    });
    crit.addEventListener('change', function () { try { localStorage.setItem('hv', crit.value); } catch (e) {} location.reload(); });
    lib.appendChild(crit);
    var sel = el('select', 'yearsel'); sel.setAttribute('aria-label', 'السنة الهجرية');
    for (var y = cur.year; y <= 1550; y++) { var o = el('option', null, y + ' هـ'); o.value = y; if (y === year) o.selected = true; sel.appendChild(o); }
    sel.addEventListener('change', function () { hilalView(parseInt(sel.value, 10)); });
    lib.appendChild(sel);
    var any = false;
    L.forEach(function (m, i) {
      if (m.year !== year) return;
      any = true;
      var prev = L[i - 1], card = el('div', 'hcard');
      card.appendChild(el('h3', null, 'غرة ' + MONTHS[m.month - 1] + ' ' + m.year));
      card.appendChild(el('p', 'hstart', fmtD.format(new Date(m.ts)) + (m.official ? ' — ثابت رسمياً' : ' — تقدير فلكي')));
      if (prev && prev.eve) {
        var e = prev.eve, d = el('dl', 'hdet');
        function row(k, v) { d.appendChild(el('dt', null, k)); d.appendChild(el('dd', null, v)); }
        row('ليلة الرصد', fmtD.format(new Date(prev.evDate)));
        row('غروب الشمس', fmtT.format(new Date(e.sunset)));
        row('الاقتران', fmtD.format(new Date(Math.floor((e.conj + 3 * 3600000) / DAY) * DAY + 12 * 3600000)) + ' ' + fmtT.format(new Date(e.conj)));
        row('عمر الهلال عند الغروب', e.age > 0 && e.age < 24 * 28 ? e.age.toFixed(1) + ' ساعة' : 'لم يحدث الاقتران بعد');
        row('ارتفاع القمر', e.alt.toFixed(1) + '°');
        row('البعد الزاوي عن الشمس', e.elong.toFixed(1) + '°');
        card.appendChild(d);
        card.appendChild(el('p', 'hzone z' + e.zone, ZONE[e.zone] + ' — الشهر السابق ' + prev.len + ' يوماً'));
      }
      lib.appendChild(card);
    });
    if (!any) lib.appendChild(el('p', 'msg', 'لا بيانات لهذه السنة.'));
  }

  /* ---------- القرآن الكريم (نص Tanzil، لا يُعدَّل) ---------- */
  var AR_DIG = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return AR_DIG[d]; }); }
  function quranHome() {
    load('quran/index.json').then(function (idx) {
      clear();
      lib.appendChild(topbar('#/', 'الرئيسية', 'القرآن الكريم'));
      lib.appendChild(el('p', 'note', 'برواية حفص عن عاصم.'));
      lib.appendChild(quranTabs(''));
      var holder = el('div');
      var items = idx.map(function (x) { return { href: '#/quran/' + x.n, title: x.n + '. سورة ' + x.t, sub: x.m + ' — ' + x.c + ' آية' }; });
      var f = listView(items, holder);
      lib.appendChild(searchBox('ابحث باسم السورة أو رقمها…', function (q) {
        var n = q.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; });
        items.forEach(function (it) { it.node.hidden = !!n && norm(it.title).indexOf(n) < 0; });
      }));
      lib.appendChild(holder);
    }).catch(fail);
  }
  function quranRead(n) {
    Promise.all([load('quran/index.json'), load('quran/' + n + '.json')]).then(function (r) {
      var i = r[0].findIndex(function (x) { return String(x.n) === n; });
      if (i < 0) return fail();
      var m = r[0][i], d = r[1], qtitle = 'سورة ' + m.t + ' — القرآن الكريم';
      clear();
      lib.appendChild(topbar('#/quran', 'القرآن الكريم', ''));
      lib.appendChild(el('h2', 'rtitle', 'سورة ' + m.t));
      lib.appendChild(el('p', 'subtitle', m.m + ' — ' + arNum(m.c) + ' آية — الجزء ' + arNum(m.j)));
      lib.appendChild(favBtn(qtitle));
      lib.appendChild(fontTools(true));
      var body = el('article', 'reader quran');
      if (m.n !== 1 && m.n !== 9) body.appendChild(el('p', 'bsm', 'بِسمِ اللَّهِ الرَّحمٰنِ الرَّحيمِ'));
      var qp = el('p');
      d.a.forEach(function (a, k) {
        var sp = el('span', TAFSIR_ON ? 'ay' : null, a + ' ﴿' + arNum(k + 1) + '﴾' + (d.s.indexOf(k + 1) > -1 ? ' ۩' : ''));
        sp.dataset.n = k + 1;
        if (TAFSIR_ON) { sp.setAttribute('role', 'button'); sp.tabIndex = 0; sp.setAttribute('aria-label', 'تفسير الآية ' + arNum(k + 1)); }
        qp.appendChild(sp); qp.appendChild(document.createTextNode(' '));
      });
      qp.addEventListener('click', function (e) { var t = e.target.closest ? e.target.closest('.ay') : null; if (t) tfOpen(m.n, m.t, +t.dataset.n, d.a, t); });
      qp.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var t = e.target.closest ? e.target.closest('.ay') : null; if (t) { e.preventDefault(); tfOpen(m.n, m.t, +t.dataset.n, d.a, t); }
      });
      body.appendChild(qp);
      if (TAFSIR_ON) lib.appendChild(el('p', 'note', 'اضغط على أي آية لعرض تفسيرها.'));
      lib.appendChild(body);
      if (d.s.length) lib.appendChild(el('p', 'note', '۩ موضع سجدة. السجدة الواجبة عند الإمامية في أربع سور: السجدة وفصلت والنجم والعلق.'));
      var nav = el('div', 'pager');
      if (i > 0) nav.appendChild(link('#/quran/' + r[0][i - 1].n, 'pg', '‹ ' + r[0][i - 1].t));
      if (i < r[0].length - 1) nav.appendChild(link('#/quran/' + r[0][i + 1].n, 'pg', r[0][i + 1].t + ' ›'));
      lib.appendChild(nav);
      afterRender(qtitle);
    }).catch(fail);
  }

  /* ---------- اختصار «القمر في العقرب الآن» (يظهر فقط عند كون القمر في العقرب) ---------- */
  function renderScorpio() {
    var box = document.getElementById('scorpioNow');
    box.textContent = '';
    var sc = Hilal.scorpio(Date.now(), Date.now() + 1)[0];
    if (!sc) { box.hidden = true; return; }
    box.hidden = false;
    var a = link('#/scorpio', 'item'), t = el('span', 't', 'القمر في العقرب الآن');
    t.appendChild(el('small', null, 'يخرج منها: ' + dtText(sc.end)));
    a.appendChild(t); box.appendChild(a);
  }

  /* ---------- مواقيت الصلاة ---------- */
  var CITIES = [
    ['النجف الأشرف', 31.9961, 44.3317, 'Asia/Baghdad'], ['كربلاء المقدسة', 32.616, 44.0249, 'Asia/Baghdad'], ['بغداد', 33.3152, 44.3661, 'Asia/Baghdad'],
    ['الكاظمية', 33.3797, 44.3438, 'Asia/Baghdad'], ['سامراء', 34.198, 43.8739, 'Asia/Baghdad'], ['الحلة', 32.4637, 44.4196, 'Asia/Baghdad'],
    ['البصرة', 30.5085, 47.7804, 'Asia/Baghdad'], ['الموصل', 36.34, 43.13, 'Asia/Baghdad'], ['أربيل', 36.1912, 44.0092, 'Asia/Baghdad'],
    ['السيدة زينب (دمشق)', 33.4435, 36.3367, 'Asia/Damascus'], ['بيروت', 33.8938, 35.5018, 'Asia/Beirut'], ['الكويت', 29.3759, 47.9774, 'Asia/Kuwait'],
    ['المنامة', 26.2285, 50.586, 'Asia/Bahrain'], ['القطيف', 26.5652, 49.9964, 'Asia/Riyadh'], ['المدينة المنورة', 24.4686, 39.6142, 'Asia/Riyadh'],
    ['مكة المكرمة', 21.4225, 39.8262, 'Asia/Riyadh'], ['قم', 34.6416, 50.8746, 'Asia/Tehran'], ['مشهد', 36.2972, 59.6067, 'Asia/Tehran'],
    ['طهران', 35.6892, 51.389, 'Asia/Tehran'], ['لندن', 51.5074, -0.1278, 'Europe/London'], ['ديترويت', 42.3314, -83.0458, 'America/Detroit']
  ];
  function ymdIn(tz, ts) {
    var p = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ts)).forEach(function (x) { p[x.type] = parseInt(x.value, 10); });
    return Date.UTC(p.year, p.month - 1, p.day, 12);
  }
  function prayerView(dayOff) {
    dayOff = dayOff || 0;
    var loc = sget('loc', null), ci = sget('city', 0);
    var site;
    if (loc && ci === -1) site = { name: nearestName(loc.lat, loc.lon), lat: loc.lat, lon: loc.lon, tz: loc.tz };
    else { var c = CITIES[ci] || CITIES[0]; site = { name: c[0], lat: c[1], lon: c[2], tz: c[3] }; }
    clear();
    lib.appendChild(topbar('#/', 'الرئيسية', 'مواقيت الصلاة'));
    var sel = el('select', 'yearsel'); sel.setAttribute('aria-label', 'المدينة');
    CITIES.forEach(function (c, i) { var o = el('option', null, c[0]); o.value = i; if (i === ci) o.selected = true; sel.appendChild(o); });
    if (loc) { var o2 = el('option', null, 'موقعي: ' + nearestName(loc.lat, loc.lon)); o2.value = -1; if (ci === -1) o2.selected = true; sel.appendChild(o2); }
    sel.addEventListener('change', function () { sset('city', parseInt(sel.value, 10)); prayerView(0); });
    lib.appendChild(sel);
    if (navigator.geolocation) {
      var gb = el('button', 'more', 'استخدام موقعي الحالي'); gb.type = 'button';
      gb.addEventListener('click', function () {
        gb.disabled = true; gb.textContent = 'جارٍ تحديد الموقع…';
        navigator.geolocation.getCurrentPosition(function (p) {
          saveLoc(p); prayerView(0);
        }, function () { gb.disabled = false; gb.textContent = 'تعذّر تحديد الموقع — اختر مدينة من القائمة'; }, { timeout: 10000, maximumAge: 600000 });
      });
      lib.appendChild(gb);
    }
    var base = ymdIn(site.tz, Date.now()) + dayOff * 86400000;
    var P = Hilal.prayerTimes(base, { lat: site.lat, lon: site.lon });
    var fT = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: site.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    var fD = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var nav = el('div', 'pager');
    var pb = el('button', 'pg', '‹ اليوم السابق'); pb.type = 'button'; pb.addEventListener('click', function () { prayerView(dayOff - 1); });
    var nb = el('button', 'pg', 'اليوم التالي ›'); nb.type = 'button'; nb.addEventListener('click', function () { prayerView(dayOff + 1); });
    nav.appendChild(pb); nav.appendChild(nb);
    lib.appendChild(el('h3', 'grp', site.name + ' — ' + fD.format(new Date(base))));
    var rows = [['الفجر', P.fajr], ['الشروق', P.sunrise], ['الظهر', P.dhuhr], ['الغروب', P.sunset], ['المغرب', P.maghrib], ['منتصف الليل الشرعي', P.midnight]];
    var now = Date.now(), nextIdx = dayOff === 0 ? rows.findIndex(function (r) { return r[1] !== null && r[1] > now; }) : -1;
    var dl = el('dl', 'ptimes');
    rows.forEach(function (r, i) {
      var dt = el('dt', i === nextIdx ? 'next' : null, r[0]), dd = el('dd', i === nextIdx ? 'next' : null, r[1] === null ? '—' : fT.format(new Date(r[1])));
      dl.appendChild(dt); dl.appendChild(dd);
    });
    lib.appendChild(dl); lib.appendChild(nav);
    if (rows.some(function (r) { return r[1] === null; })) lib.appendChild(el('p', 'note', 'في هذا الموقع والتاريخ لا يبلغ الفجر أو المغرب الزاوية المحددة (ليالٍ بيضاء)؛ ارجع إلى مرجعك لحكم هذه الحالة.'));
    lib.appendChild(el('p', 'note', 'حساب فلكي تقريبي على طريقة معهد ليفا بقم (الفجر عند ١٦° تحت الأفق، والمغرب عند ذهاب الحمرة المشرقية تقريباً ٤°). منتصف الليل الشرعي: منتصف المدة بين الغروب والفجر. يُستحسن الاحتياط بدقائق، وراجع تقويم مرجعك.'));
  }

  /* ---------- المناسبات + ملف التقويم ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function icsEsc(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function upcoming(days) {
    var t = window.__today, out = [], DAY = 86400000;
    for (var i = 0; i <= days; i++) {
      var ts = t.civilTs + i * DAY, k = window.__occFor(ts);
      if (k) out.push({ ts: ts, h: k.h, list: k.list });
    }
    return out;
  }
  function eventsView() {
    var ev = upcoming(365), fD = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    clear();
    lib.appendChild(topbar('#/', 'الرئيسية', 'المناسبات القادمة'));
    lib.appendChild(el('p', 'note', 'مناسبات السنة القادمة. التواريخ بعد آخر شهر ثابت رسمياً تقديرية وقد تتغير بيوم بحسب ثبوت الهلال.'));
    var b = el('button', 'more', 'إضافة الكل إلى تقويم الجوال (.ics)'); b.type = 'button';
    b.addEventListener('click', function () {
      var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Noor Aliman//AR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:مَلاذ الخاشعين', 'X-WR-TIMEZONE:Asia/Baghdad'];
      var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
      ev.forEach(function (e, i) {
        var d = new Date(e.ts), ymd = d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());
        var d2 = new Date(e.ts + 86400000), ymd2 = d2.getUTCFullYear() + pad(d2.getUTCMonth() + 1) + pad(d2.getUTCDate());
        var desc = e.h.day + ' ' + window.__months[e.h.month - 1] + ' ' + e.h.year + ' هـ' + (e.h.official === false ? ' (تقدير فلكي، قد يختلف بيوم)' : '');
        L.push('BEGIN:VEVENT', 'UID:' + ymd + '-' + i + '@nooralimaan', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + ymd, 'DTEND;VALUE=DATE:' + ymd2,
          'SUMMARY:' + icsEsc(e.list.join(' • ')), 'DESCRIPTION:' + icsEsc(desc), 'TRANSP:TRANSPARENT',
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(e.list[0]), 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT');
      });
      L.push('END:VCALENDAR');
      var blob = new Blob([L.join('\r\n')], { type: 'text/calendar;charset=utf-8' }), u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = 'nooralimaan-events.ics'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    });
    lib.appendChild(b);
    ev.forEach(function (e) {
      var r = el('div', 'saying'); r.appendChild(el('b', 'num', e.h.day + '/' + e.h.month));
      var p = el('div', 'ar2'); p.appendChild(el('strong', null, e.list.join(' • '))); p.appendChild(el('small', 'rs', fD.format(new Date(e.ts)) + ' — ' + e.h.day + ' ' + window.__months[e.h.month - 1] + ' ' + e.h.year + (e.h.official === false ? ' (تقدير)' : '')));
      r.appendChild(p); lib.appendChild(r);
    });
    if (!ev.length) lib.appendChild(el('p', 'msg', 'لا مناسبات.'));
  }

  /* ---------- البحث الشامل ---------- */
  function normMap(s) {
    var n = [], map = [], i, c, lastSp = true;
    for (i = 0; i < s.length; i++) {
      c = s[i];
      if (/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED\u200c-\u200f]/.test(c)) continue;
      if (/\s/.test(c)) { if (lastSp) continue; n.push(' '); map.push(i); lastSp = true; continue; }
      lastSp = false;
      c = c.replace(/[أإآٱ]/, 'ا').replace('ى', 'ي').replace('ة', 'ه').replace('ک', 'ك').replace('ی', 'ي');
      n.push(c); map.push(i);
    }
    return { n: n.join(''), map: map };
  }
  function snippet(p, q) {
    var m = normMap(p), at = m.n.indexOf(q);
    if (at < 0) return T(p.slice(0, 160));
    var a = Math.max(0, at - 50), b = Math.min(m.n.length - 1, at + q.length + 70);
    var oa = m.map[a], ob = m.map[b] + 1;
    return (oa > 0 ? '… ' : '') + T(p.slice(oa, ob)) + (ob < p.length ? ' …' : '');
  }
  function fullScan(q, onProgress) {
    var out = [], MAX = 80, failed = 0;
    function add(kind, href, title, p) { if (out.length < MAX) out.push({ kind: kind, href: href, title: title, p: p }); }
    function has(p) { return norm(p).indexOf(q) > -1; }
    return Promise.all([load('duas/index.json'), load('ghurar/index.json'), load('mafatih/index.json'), load('diya/index.json').catch(function () { return []; }), load('tib/index.json').catch(function () { return []; }), load('ahlam/index.json').catch(function () { return []; })]).then(function (r) {
      var jobs = [];
      r[5].forEach(function (x) { jobs.push(['a', x]); });
      r[3].forEach(function (x) { jobs.push(['y', x]); });
      r[4].forEach(function (x) { jobs.push(['t', x]); });
      r[0].forEach(function (x) { jobs.push(['d', x]); });
      ['khutab', 'kutub', 'hikam'].forEach(function (k) { jobs.push(['n', k]); });
      r[1].forEach(function (x) { jobs.push(['g', x]); });
      r[2].forEach(function (x) { jobs.push(['m', x]); });
      for (var qn = 1; qn <= 114; qn++) jobs.push(['q', qn]);
      var done = 0, idx = 0;
      function runOne() {
        if (idx >= jobs.length) return Promise.resolve();
        var j = jobs[idx++], url, p;
        if (j[0] === 'd') p = load(duaUrl(j[1])).then(function (d) {
          var hit = d.filter(has)[0]; if (hit) add(j[1].c === 'z' ? 'زيارة' : j[1].c === 's' ? 'الصحيفة السجادية' : 'دعاء', (j[1].c === 'z' ? '#/ziyarat/' : j[1].c === 's' ? '#/sahifa/' : '#/duas/') + j[1].id, j[1].t, hit);
        });
        else if (j[0] === 'n') p = load('nahj/' + j[1] + '.json').then(function (d) {
          d.forEach(function (row) {
            var txt = j[1] === 'hikam' ? row[1] : row[2];
            if (has(txt)) add('نهج البلاغة', j[1] === 'hikam' ? '#/nahj/hikam' : '#/nahj/' + j[1] + '/' + row[0], (j[1] === 'khutab' ? 'خطبة ' : j[1] === 'kutub' ? 'كتاب ' : 'حكمة ') + row[0], txt);
          });
        });
        else if (j[0] === 'y') p = load(diyaFile(j[1].id)).then(function (d) {
          var hit = d.p.filter(has)[0]; if (hit) add('ضياء الصالحين', '#/diya/' + j[1].id, d.t, hit);
        });
        else if (j[0] === 'a') p = load(chunkFile('ahlam', j[1].id)).then(function (d) {
          var hit = d.p.filter(has)[0]; if (hit) add('تفسير الأحلام', '#/ahlam/' + j[1].id, d.t, hit);
        });
        else if (j[0] === 't') p = load(tibFile(j[1].id)).then(function (d) {
          var hit = d.p.filter(has)[0]; if (hit) add('طب المعصومين', '#/tib/' + j[1].id, d.t, hit);
        });
        else if (j[0] === 'g') p = load('ghurar/' + j[1].id + '.json').then(function (d) {
          var c = 0; d.groups.forEach(function (g) { g.i.forEach(function (it) { if (c < 3 && has(it[1])) { c++; add('غرر الحكم', '#/ghurar/' + j[1].id, j[1].title + ' (' + it[0] + ')', it[1]); } }); });
        });
        else if (j[0] === 'q') p = load('quran/' + j[1] + '.json').then(function (d) {
          var c = 0; d.a.forEach(function (a, k) { if (c < 3 && has(a)) { c++; add('القرآن الكريم', '#/quran/' + j[1], 'سورة (' + j[1] + ') آية ' + (k + 1), a); } });
        });
        else p = load('mafatih/' + j[1].id + '.json').then(function (d) {
          d.forEach(function (h) { var c = 0; h.x.forEach(function (it) { it[2].forEach(function (pp) { if (c < 2 && has(pp)) { c++; add('مفاتيح الجنان', '#/mafatih/' + j[1].id + '/' + h.id, h.t, pp); } }); }); });
        });
        return p.catch(function () { failed++; }).then(function () { done++; onProgress(done, jobs.length); return runOne(); });
      }
      var workers = []; for (var w = 0; w < 6; w++) workers.push(runOne());
      return Promise.all(workers).then(function () { out.failed = failed; return out; });
    });
  }
  function searchView(raw) {
    var q = norm(raw || '');
    clear();
    lib.appendChild(topbar('#/', 'الرئيسية', 'بحث'));
    var inp = el('input', 'search'); inp.type = 'search'; inp.value = raw || ''; inp.placeholder = 'ابحث…'; inp.setAttribute('aria-label', 'بحث');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && inp.value.trim()) location.hash = '#/search/' + encodeURIComponent(inp.value.trim()); });
    lib.appendChild(inp);
    var res = el('div'); lib.appendChild(res);
    if (q.length < 2) { res.appendChild(el('p', 'msg', 'اكتب كلمتين على الأقل واضغط Enter.')); return; }
    load('search.json').then(function (idx) {
      var hit = idx.filter(function (r) { return norm(r[2] + ' ' + r[3]).indexOf(q) > -1; }).slice(0, 40);
      res.appendChild(el('h3', 'grp', 'في العناوين (' + hit.length + ')'));
      hit.forEach(function (r) { var a = link(r[1], 'row'); a.appendChild(el('span', 'rt', r[2])); a.appendChild(el('small', 'rs', r[0] + (r[3] ? ' — ' + r[3] : ''))); res.appendChild(a); });
      if (!hit.length) res.appendChild(el('p', 'msg', 'لا نتائج في العناوين.'));
      var btn = el('button', 'more', 'ابحث في النصوص كاملة (يحمّل النصوص مرة واحدة، نحو ٤ ميغابايت)'); btn.type = 'button';
      var prog = el('p', 'prog', ''), full = el('div'); prog.setAttribute('role', 'status');
      res.appendChild(btn); res.appendChild(prog); res.appendChild(full);
      btn.addEventListener('click', function () {
        btn.disabled = true; full.textContent = '';
        fullScan(q, function (d, n) { prog.textContent = 'جارٍ البحث… ' + d + ' / ' + n; }).then(function (out) {
          prog.textContent = ''; btn.disabled = false; btn.textContent = 'أعد البحث في النصوص';
          full.appendChild(el('h3', 'grp', 'في النصوص (' + out.length + (out.length >= 80 ? '+' : '') + ')'));
          if (out.failed) { var wn = el('p', 'msg', 'تنبيه: تعذّرت قراءة ' + out.failed + ' ملفاً (غير محفوظة على جهازك ولا يوجد اتصال، أو غير موجودة في الموقع)، فالنتائج قد تكون ناقصة. نزّل كل المحتوى من «الإعدادات».'); wn.setAttribute('role', 'alert'); full.appendChild(wn); }
          if (!out.length) full.appendChild(el('p', 'msg', 'لا نتائج في النصوص.'));
          out.forEach(function (o) { var a = link(o.href, 'row'); a.appendChild(el('span', 'rt', o.title)); a.appendChild(el('small', 'rs', o.kind)); a.appendChild(el('span', 'snip', snippet(o.p, q))); full.appendChild(a); });
        }).catch(function () { prog.textContent = 'تعذّر البحث.'; btn.disabled = false; });
      });
    }).catch(fail);
  }

  /* ---------- القمر في العقرب ---------- */
  var fmtDay = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: 'Asia/Baghdad', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  var fmtHM = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: 'Asia/Baghdad', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function dtText(ts) { var d = new Date(ts); return fmtDay.format(d) + ' — ' + fmtHM.format(d); }
  function spanText(ms) {
    var h = Math.max(1, Math.round(ms / 3600000)), d = Math.floor(h / 24), r = h % 24;
    return d ? d + (d === 1 ? ' يوم' : d === 2 ? ' يومان' : ' أيام') + (r ? ' و' + r + ' ساعة' : '') : h + ' ساعة';
  }
  function bullets(items) { var u = el('ul', 'bul'); items.forEach(function (t) { u.appendChild(el('li', null, t)); }); return u; }
  function scorpioView() {
    var now = Date.now(), W = Hilal.scorpio(now, now + 400 * DAY);
    clear();
    lib.appendChild(topbar('#/', 'الرئيسية', 'القمر في العقرب'));
    var cur = W.filter(function (w) { return w.start <= now && w.end > now; })[0];
    var nxt = W.filter(function (w) { return w.start > now; })[0];
    var st = el('div', 'hcard' + (cur ? ' warn' : ' now'));
    if (cur) {
      st.appendChild(el('h3', null, 'القمر في العقرب الآن'));
      st.appendChild(el('p', 'hstart', 'يخرج منها: ' + dtText(cur.end)));
      st.appendChild(el('p', 'hzone zD', 'بقي نحو ' + spanText(cur.end - now) + ' (بتوقيت بغداد)'));
    } else if (nxt) {
      st.appendChild(el('h3', null, 'القمر ليس في العقرب الآن'));
      st.appendChild(el('p', 'hstart', 'يدخلها: ' + dtText(nxt.start)));
      st.appendChild(el('p', 'hzone zD', 'بعد نحو ' + spanText(nxt.start - now) + ' (بتوقيت بغداد)'));
    }
    lib.appendChild(st);

    lib.appendChild(el('h3', 'grp', 'مواعيد الدخول والخروج'));
    var holder = el('div'); lib.appendChild(holder);
    chunked(W, function (w) {
      var hd = window.__hijri(ymdIn('Asia/Baghdad', w.start)), card = el('div', 'hcard' + (w.start <= now && w.end > now ? ' warn' : ''));
      card.appendChild(el('h3', null, 'من ' + hd.day + ' ' + MONTHS[hd.month - 1] + ' ' + hd.year + ' هـ (تقريباً)'));
      var d = el('dl', 'hdet');
      function row(k, v) { d.appendChild(el('dt', null, k)); d.appendChild(el('dd', null, v)); }
      row('يدخل العقرب', dtText(w.start));
      row('يخرج منها', dtText(w.end));
      row('المدة', spanText(w.end - w.start));
      card.appendChild(d); return card;
    }, holder, 6);

    var a = el('div', 'hcard warn');
    a.appendChild(el('h3', null, 'ما ورد في أضراره'));
    a.appendChild(el('p', 'subtitle', 'وردت في كتب الحديث (ومنها «وسائل الشيعة») روايات عن أهل البيت (عليهم السلام) في كراهة السفر والزواج والقمر في العقرب، ومضمونها أن من فعل ذلك لم يرَ الخير والحسنى فيه.'));
    a.appendChild(bullets([
      'قلّة البركة وعدم التوفيق في الأمر الذي يُبتدأ به في هذه الأيام.',
      'في السفر: ما يُخشى من تعثّر الطريق ومشقّته وتأخّر قضاء الحاجة.',
      'في الزواج: ما يُخشى من قلّة التوافق وعدم استقرار الحياة الزوجية.'
    ]));
    a.appendChild(el('p', 'rs', 'التفصيل في الآثار الثلاثة أعلاه مما يذكره العلماء وأهل التقاويم شرحاً للمعنى، وليس نصاً في الروايات.'));
    lib.appendChild(a);

    var b = el('div', 'hcard');
    b.appendChild(el('h3', null, 'ما يتجنّبه الشخص في هذه الأيام'));
    b.appendChild(bullets([
      'عقد الزواج والزفاف (ورد فيه صراحة).',
      'ابتداء السفر، وبخاصة الطويل منه (ورد فيه صراحة).',
      'احتياطاً، وهو مما ذكره بعض العلماء وأهل التقاويم ولم يرد بالقدر نفسه: الشروع في المشاريع والصفقات الكبرى، وشراء الدار أو بناؤها.'
    ]));
    b.appendChild(el('p', 'rs', 'لا حرج في الأعمال المعتادة كالدراسة والعمل اليومي والعبادة والزيارة وقضاء الحوائج الصغيرة.'));
    lib.appendChild(b);

    var c = el('div', 'hcard');
    c.appendChild(el('h3', null, 'إن اضطرّ إلى ذلك'));
    c.appendChild(bullets([
      'الحكم الكراهة لا التحريم، فيجوز عند الحاجة أو الضرورة (علاج، عمل، زيارة، تعذّر التأجيل).',
      'تأجيل ما يمكن تأجيله نحو يومين أو ثلاثة حتى يخرج القمر من العقرب.',
      'التصدّق بما تيسّر قبل البدء، فقد ورد أن الصدقة تدفع البلاء.',
      'الدعاء وقراءة آية الكرسي والتوكّل على الله والاستخارة.',
      'مراجعة مرجع التقليد، فقد تختلف الفتوى والاحتياط.'
    ]));
    lib.appendChild(c);

    lib.appendChild(el('p', 'note', 'طريقة الحساب: يدخل القمر العقرب حين يبلغ طوله الفلكي الظاهري ٢١٠° ويخرج عند ٢٤٠° (البروج الاستوائية)، والأوقات بتوقيت بغداد وتقريبية بفارق دقائق. بعض التقاويم تعتمد البروج النجمية أو مدينة أخرى فيختلف التوقيت. المضمون الديني نقل بالمعنى فراجع المصادر الأصلية ومرجعك.'));
  }

  /* ---------- التفسير عند الضغط على آية ---------- */
  /* الملفات: tafsir/index.json = [{id,t}] و tafsir/<id>/<رقم السورة>.json = [[منآية, إلىآية, "النص"], ...] (يفصل بين الفقرات سطر جديد) */
  var tf = null;
  function tfDom() {
    if (tf) return tf;
    var d = el('div', 'tfsheet'); d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'التفسير');
    var bar = el('div', 'tfbar'), title = el('strong', 'tftitle'), done = el('button', 'tfdone', 'تم'); done.type = 'button';
    bar.appendChild(title); bar.appendChild(done);
    var tabs = el('div', 'tftabs'); tabs.setAttribute('role', 'tablist');
    var ayah = el('p', 'tfayah'), body = el('div', 'tfbody');
    var foot = el('div', 'tffoot'), prev = el('button', 'tfnav', '‹ السابق'), lab = el('strong', 'tflab'), next = el('button', 'tfnav', 'التالي ›');
    prev.type = 'button'; next.type = 'button'; foot.appendChild(prev); foot.appendChild(lab); foot.appendChild(next);
    [bar, tabs, ayah, body, foot].forEach(function (x) { d.appendChild(x); });
    document.body.appendChild(d);
    done.addEventListener('click', tfClose);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !d.hidden) tfClose(); });
    tf = { d: d, title: title, tabs: tabs, ayah: ayah, body: body, foot: foot, prev: prev, next: next, lab: lab, done: done, st: null, tok: 0 };
    return tf;
  }
  function tfClose() {
    if (!tf || tf.d.hidden) return;
    tf.d.hidden = true; document.body.style.overflow = '';
    var o = tf.st && tf.st.opener; if (o && o.focus) { try { o.focus({ preventScroll: true }); } catch (e) {} }
  }
  function tfOpen(sura, name, n, ayat, opener) {
    if (!TAFSIR_ON) return;
    var t = tfDom();
    t.st = { sura: sura, name: name, n: n, ayat: ayat, book: sget('tfb', 0), books: null, rows: null, opener: opener };
    t.d.hidden = false; document.body.style.overflow = 'hidden';
    t.body.textContent = ''; t.tabs.textContent = ''; t.foot.hidden = true; t.done.focus();
    t.title.textContent = 'تفسير';
    load('tafsir/index.json').then(function (b) { return b; }, function () { return []; }).then(function (books) {
      t.st.books = books; if (t.st.book >= books.length) t.st.book = 0; tfRender();
    });
  }
  function tfRender() {
    var t = tf, s = t.st, tok = ++t.tok, b = s.books[s.book];
    t.title.textContent = 'تفسير سورة ' + s.name + ' — الآية ' + arNum(s.n);
    t.ayah.textContent = (s.ayat[s.n - 1] || '') + ' ﴿' + arNum(s.n) + '﴾';
    t.tabs.textContent = '';
    s.books.forEach(function (x, i) {
      var bt = el('button', 'tftab' + (i === s.book ? ' on' : ''), x.t); bt.type = 'button'; bt.setAttribute('role', 'tab'); bt.setAttribute('aria-selected', i === s.book);
      bt.addEventListener('click', function () { s.book = i; sset('tfb', i); tfRender(); });
      t.tabs.appendChild(bt);
    });
    t.body.textContent = ''; t.foot.hidden = true; t.body.scrollTop = 0;
    if (!b) { t.body.appendChild(el('p', 'msg', 'لم تُضَف كتب التفسير إلى الموقع بعد.')); return; }
    t.body.appendChild(el('p', 'msg', 'جارٍ التحميل…'));
    load('tafsir/' + b.id + '/' + s.sura + '.json').then(function (rows) {
      if (tok !== t.tok) return;
      var i = -1; rows.forEach(function (r, k) { if (r[0] <= s.n && s.n <= r[1]) i = k; });
      t.body.textContent = '';
      if (i < 0) { t.body.appendChild(el('p', 'msg', 'لا يوجد في «' + b.t + '» كلام على هذه الآية بمفردها.')); return; }
      String(rows[i][2]).split(/\n+/).forEach(function (p) { if (p.trim()) t.body.appendChild(el('p', null, p.trim())); });
      t.lab.textContent = s.name + ': ' + (rows[i][0] === rows[i][1] ? arNum(rows[i][0]) : arNum(rows[i][0]) + '-' + arNum(rows[i][1]));
      t.foot.hidden = false;
      function go(btn, j) {
        btn.disabled = !rows[j];
        btn.onclick = function () { s.n = rows[j][0]; tfRender(); };
      }
      go(t.prev, i - 1); go(t.next, i + 1);
    }).catch(function (e) {
      if (tok !== t.tok) return;
      t.body.textContent = '';
      t.body.appendChild(el('p', 'msg', isOffline(e) ? 'هذا التفسير غير محفوظ على جهازك ولا يوجد اتصال بالإنترنت.' : 'نص «' + b.t + '» لسورة ' + s.name + ' غير مضاف إلى الموقع بعد.'));
    });
  }

  /* ---------- كتب النصوص: ضياء الصالحين وطب المعصومين ---------- */
  /* الملفات: <dir>/index.json = [{id,t,g?}] و <dir>/<id>.json = {t, p:["فقرة", ...]} */
  var BOOKS = {
    diya: { dir: 'diya', t: 'ضياء الصالحين', note: 'ضياء الصالحين للحاج محمد صالح الجوهرجي: الأدعية والأعمال والزيارات بحسب أيام الأسبوع والشهور. النص آلي من نسخة مصوّرة وبلا تشكيل (أرقام الصفحات تحت كل عنوان).' },
    bihar: { dir: 'bihar', t: 'بحار الأنوار', note: 'بحار الأنوار الجامعة لدرر أخبار الأئمة الأطهار للعلامة المجلسي (ت ١١١٠ هـ). مرتّب بحسب مجلدات المؤلف (لا مجلدات الطبعة المطبوعة)، وكل باب طويل مقسَّم إلى أجزاء قصيرة لسرعة التحميل. النص بلا تشكيل. هذا القسم غير مشمول بـ«تنزيل المحتوى» ولا بالبحث الشامل في النصوص (حجمه كبير)، ويعمل دون إنترنت للأبواب التي فتحتها سابقاً فقط.' },
    kafi: { dir: 'kafi', t: 'الكافي', note: 'الكافي لثقة الإسلام أبي جعفر محمد بن يعقوب الكليني (ت نحو ٣٢٩ هـ)، ويحتوي على نحو ١٦٬١٩٩ حديثاً (بحسب ترقيم الطبعة المشهورة). مرتّب بحسب كتب المؤلف وأبوابه، وكل باب طويل مقسَّم إلى أجزاء قصيرة لسرعة التحميل. النص بلا تشكيل. هذا القسم غير مشمول بـ«تنزيل المحتوى» ولا بالبحث الشامل في النصوص (حجمه كبير)، ويعمل دون إنترنت للأبواب التي فتحتها سابقاً فقط.' },
    tahdhib: { dir: 'tahdhib', t: 'تهذيب الأحكام', note: 'تهذيب الأحكام لشيخ الطائفة أبي جعفر محمد بن الحسن الطوسي (ت ٤٦٠ هـ)، ويحتوي على نحو ١٣٬٩٠٥ أحاديث. مرتّب بحسب كتب الفقه وأبوابها. النص بلا تشكيل. هذا القسم غير مشمول بـ«تنزيل المحتوى» ولا بالبحث الشامل في النصوص (حجمه كبير)، ويعمل دون إنترنت للأبواب التي فتحتها سابقاً فقط.' },
    istibsar: { dir: 'istibsar', t: 'الاستبصار', note: 'الاستبصار فيما اختلف من الأخبار لشيخ الطائفة الطوسي (ت ٤٦٠ هـ)، ويحتوي على نحو ٥٬٥١١ أحاديث. مرتّب بحسب الأبواب الفقهية. النص بلا تشكيل. هذا القسم غير مشمول بـ«تنزيل المحتوى» ولا بالبحث الشامل في النصوص، ويعمل دون إنترنت للأبواب التي فتحتها سابقاً فقط.' },
    faqih: { dir: 'faqih', t: 'من لا يحضره الفقيه', note: 'من لا يحضره الفقيه للشيخ الصدوق محمد بن علي بن بابويه (ت ٣٨١ هـ)، ويحتوي على نحو ٥٬٩٩٨ أحاديث. مرتّب بحسب الأبواب الفقهية. النص بلا تشكيل. هذا القسم غير مشمول بـ«تنزيل المحتوى» ولا بالبحث الشامل في النصوص، ويعمل دون إنترنت للأبواب التي فتحتها سابقاً فقط.' },
    ahlam: { dir: 'ahlam', t: 'تفسير الأحلام', note: 'تعبير الرؤيا وتفسير الأحلام من مصادر شيعية (روايات أهل البيت عليهم السلام وما نقله العلماء عنها). هو تراث ورموز اجتهادية وليس حكماً شرعياً.' },
    tib: { dir: 'tib', t: 'طب المعصومين (ع)', note: 'وصفات علاجية (المكونات والطريقة) مرتبة بحسب المرض، مستخرجة من كتب الطب النبوي وطب الإمامين الرضا والكاظم (ع).' }
  };
  /* كتب حديثية كبيرة تُعرض مثل بحار الأنوار: مجموعات (كتب) ← أبواب ← قراءة */
  /* أقسام مخفية مؤقتاً (لم تُضَف نصوصها بعد): احذف اسم القسم من HIDDEN ثم أزل التعليق عن مربعه في index.html ليظهر */
  var HIDDEN = { kafi: 1, tahdhib: 1, istibsar: 1, faqih: 1, ahlam: 1 };
  /* تفسير الآيات معطّل مؤقتاً: غيّرها إلى true بعد إضافة كتب التفسير (مجلد tafsir) */
  var TAFSIR_ON = false;
  var HADITH = { bihar: 1, kafi: 1, tahdhib: 1, istibsar: 1, faqih: 1 };
  var GROUPED = { bihar: 1, kafi: 1, tahdhib: 1, istibsar: 1, faqih: 1, ahlam: 1 };
  /* بحار الأنوار: قائمة المجلدات ← أبواب المجلد ← القراءة. المجلد = الجزء الأول من g في الفهرس */
  function biharVols(idx) {
    var vols = [], seen = {};
    idx.forEach(function (x) {
      var v = x.g.split(' › ')[0];
      if (!seen[v]) { seen[v] = { name: v, n: 0 }; vols.push(seen[v]); }
      seen[v].n++;
    });
    return vols;
  }
  function biharHome(key) {
    key = key || 'bihar';
    var B = BOOKS[key];
    load(B.dir + '/index.json').then(function (idx) {
      clear();
      lib.appendChild(topbar('#/', 'الرئيسية', B.t));
      lib.appendChild(el('p', 'note', B.note));
      if (!idx.length) { lib.appendChild(el('p', 'msg', 'لم تُضَف نصوص هذا الكتاب إلى الموقع بعد.')); return; }
      var holder = el('div'), res = el('div'); res.hidden = true;
      listView(biharVols(idx).map(function (v, k) { return { href: '#/' + key + '/v/' + (k + 1), title: v.name, sub: v.n + ' مقطعاً' }; }), holder);
      lib.appendChild(searchBox('ابحث في عناوين الأبواب…', function (q) {
        if (q.length < 2) { res.hidden = true; holder.hidden = false; return; }
        holder.hidden = true; res.hidden = false; res.textContent = '';
        var hits = idx.filter(function (x) { return norm(x.t + ' ' + x.g).indexOf(q) > -1; });
        if (!hits.length) { res.appendChild(el('p', 'msg', 'لا نتائج.')); return; }
        listView(hits.slice(0, 80).map(function (x) { return { href: '#/' + key + '/' + x.id, title: x.t, sub: x.g }; }), res);
        if (hits.length > 80) res.appendChild(el('p', 'note', 'عُرضت أول ٨٠ نتيجة من ' + hits.length + '؛ ضيّق البحث.'));
      }));
      lib.appendChild(holder); lib.appendChild(res);
    }).catch(fail);
  }
  function biharVol(key, n) {
    var B = BOOKS[key];
    load(B.dir + '/index.json').then(function (idx) {
      var vols = biharVols(idx), v = vols[+n - 1];
      if (!v) return biharHome(key);
      clear();
      lib.appendChild(topbar('#/' + key, B.t, v.name));
      var holder = el('div');
      var f = listView(idx.filter(function (x) { return x.g.split(' › ')[0] === v.name; }).map(function (x) {
        return { href: '#/' + key + '/' + x.id, title: x.t, sub: x.g.split(' › ').slice(1).join(' › ') };
      }), holder);
      lib.appendChild(searchBox('ابحث في عناوين هذا المجلد…', f)); lib.appendChild(holder);
    }).catch(fail);
  }
  function bookHome(key) {
    var B = BOOKS[key];
    load(B.dir + '/index.json').then(function (idx) {
      clear();
      lib.appendChild(topbar('#/', 'الرئيسية', B.t));
      lib.appendChild(el('p', 'note', B.note));
      if (!idx.length) { lib.appendChild(el('p', 'msg', 'لم تُضَف نصوص هذا الكتاب إلى الموقع بعد.')); return; }
      var last = null, holder = el('div');
      var items = idx.map(function (x) { return { href: '#/' + key + '/' + x.id, title: x.t, sub: x.g }; });
      if (key === 'tib') items.unshift({ href: '#/tib/foods', title: 'الأغذية النافعة حسب المرض', sub: 'قوائم مختصرة' });
      var f = listView(items, holder);
      lib.appendChild(searchBox('ابحث في العناوين…', f)); lib.appendChild(holder);
    }).catch(fail);
  }
  function bookRead(key, id) {
    var B = BOOKS[key];
    Promise.all([load(B.dir + '/index.json'), load(B.dir === 'diya' ? diyaFile(id) : GROUPED[key] ? chunkFile(B.dir, id) : B.dir === 'tib' ? tibFile(id) : B.dir + '/' + id + '.json')]).then(function (r) {
      var idx = r[0], d = r[1], i = idx.findIndex(function (x) { return String(x.id) === id; });
      if (i < 0) return fail();
      var title = B.t + ' — ' + d.t; clear();
      lib.appendChild(topbar(GROUPED[key] ? '#/' + key + '/v/' + (biharVols(idx).map(function (v) { return v.name; }).indexOf(idx[i].g.split(' › ')[0]) + 1) : '#/' + key, B.t, ''));
      lib.appendChild(el('h2', 'rtitle', d.t));
      if (GROUPED[key]) lib.appendChild(el('p', 'rs', idx[i].g));
      lib.appendChild(favBtn(title));
      lib.appendChild(fontTools());
      var body = el('article', key === 'tib' ? 'reader pre' : 'reader');
      d.p.forEach(function (p) { body.appendChild(el('p', null, T(p))); });
      lib.appendChild(body);
      lib.appendChild(reviewNote(key));
      var nav = el('div', 'pager');
      if (i > 0) nav.appendChild(link('#/' + key + '/' + idx[i - 1].id, 'pg', '‹ السابق'));
      if (i < idx.length - 1) nav.appendChild(link('#/' + key + '/' + idx[i + 1].id, 'pg', 'التالي ›'));
      lib.appendChild(nav);
      afterRender(title);
    }).catch(fail);
  }

  function foodsView() {
    load('tib/foods.json').then(function (rows) {
      if (!Array.isArray(rows) || !rows.length) return fail();
      var title = BOOKS.tib.t + ' — الأغذية النافعة حسب المرض'; clear();
      lib.appendChild(topbar('#/tib', BOOKS.tib.t, ''));
      lib.appendChild(el('h2', 'rtitle', 'الأغذية النافعة حسب المرض'));
      lib.appendChild(favBtn(title));
      lib.appendChild(fontTools());
      var secs = [];
      var find = searchBox('ابحث عن مرض أو غذاء…', function (q) {
        var n = 0;
        secs.forEach(function (x) { var ok = !q || x.k.indexOf(q) > -1; x.n.hidden = !ok; if (ok) n++; });
        empty.hidden = n > 0;
      });
      lib.appendChild(find);
      var body = el('article', 'reader');
      rows.forEach(function (r) {
        if (!r || !r.disease || !Array.isArray(r.foods)) return;
        var sec = el('section');
        sec.appendChild(el('h3', null, T(r.disease)));
        sec.appendChild(el('p', null, T(r.foods.join('، '))));
        body.appendChild(sec);
        secs.push({ n: sec, k: norm(r.disease + ' ' + r.foods.join(' ')) });
      });
      var empty = el('p', 'msg', 'لا نتائج.'); empty.hidden = true;
      lib.appendChild(body); lib.appendChild(empty);
      lib.appendChild(reviewNote('foods'));
      afterRender(title);
    }).catch(fail);
  }

  /* ---------- أجزاء القرآن (جزء لكل يوم) ---------- */
  var PL = window.__plan || { SHRINES: [], JUZ: [], WEEK: [], NIGHTWEEK: {}, EVENTS: [], RAGHAIB: null, GOVS: [] };
  var JUZ = PL.JUZ, DAYMS = 86400000;
  function quranTabs(cur) {
    var t = el('div', 'tabs');
    [['', 'السور'], ['juz', 'الأجزاء']].forEach(function (k) { t.appendChild(link(k[0] ? '#/quran/juz' : '#/quran', k[0] === cur ? 'on' : '', k[1])); });
    return t;
  }
  /* جزء اليوم = رقم اليوم الهجري (١–٣٠)؛ وفي آخر يوم من شهر ناقص (٢٩) يُضاف الجزء ٣٠ ليكتمل الختم */
  function todayJuz() {
    var t = window.__today, n = Math.min(t.h.day, 30), nx = window.__hijri(t.ts + DAYMS);
    return { n: n, extra: (t.h.day === 29 && nx.day === 1) ? 30 : 0 };
  }
  function juzHome() {
    load('quran/index.json').then(function (idx) {
      clear();
      lib.appendChild(topbar('#/', 'الرئيسية', 'القرآن الكريم'));
      lib.appendChild(el('p', 'note', 'ثلاثون جزءاً: اقرأ جزءاً كل يوم لتختم القرآن في شهر.'));
      lib.appendChild(quranTabs('juz'));
      var tj = todayJuz(), holder = el('div');
      var items = JUZ.map(function (s, i) {
        return { href: '#/quran/juz/' + (i + 1), title: 'الجزء ' + arNum(i + 1) + (i + 1 === tj.n || i + 1 === tj.extra ? ' — جزء اليوم' : ''), sub: 'يبدأ من سورة ' + idx[s[0] - 1].t + '، الآية ' + arNum(s[1]) };
      });
      listView(items, holder); lib.appendChild(holder);
    }).catch(fail);
  }
  function juzRead(ns) {
    var n = parseInt(ns, 10);
    if (!(n >= 1 && n <= 30)) return fail();
    var a = JUZ[n - 1], b = JUZ[n] || [115, 1];
    var endS = b[1] === 1 ? b[0] - 1 : b[0], endA = b[1] === 1 ? 0 : b[1] - 1, nums = [];
    for (var s = a[0]; s <= endS; s++) nums.push(s);
    Promise.all([load('quran/index.json')].concat(nums.map(function (sn) { return load('quran/' + sn + '.json'); }))).then(function (r) {
      var idx = r[0], title = 'الجزء ' + arNum(n) + ' — القرآن الكريم';
      clear();
      lib.appendChild(topbar('#/quran/juz', 'أجزاء القرآن', ''));
      lib.appendChild(el('h2', 'rtitle', 'الجزء ' + arNum(n)));
      lib.appendChild(favBtn(title));
      lib.appendChild(fontTools(true));
      var body = el('article', 'reader quran');
      nums.forEach(function (sn, k) {
        var m = idx[sn - 1], d = r[k + 1], from = sn === a[0] ? a[1] : 1, to = (sn === endS && endA) ? endA : d.a.length;
        body.appendChild(el('h3', 'sub', 'سورة ' + m.t));
        if (from === 1 && sn !== 1 && sn !== 9) body.appendChild(el('p', 'bsm', 'بِسمِ اللَّهِ الرَّحمٰنِ الرَّحيمِ'));
        var qp = el('p');
        for (var i = from; i <= to; i++) {
          var sp = el('span', TAFSIR_ON ? 'ay' : null, d.a[i - 1] + ' ﴿' + arNum(i) + '﴾' + (d.s.indexOf(i) > -1 ? ' ۩' : ''));
          sp.dataset.n = i;
          if (TAFSIR_ON) { sp.setAttribute('role', 'button'); sp.tabIndex = 0; sp.setAttribute('aria-label', 'تفسير الآية ' + arNum(i) + ' من سورة ' + m.t); }
          qp.appendChild(sp); qp.appendChild(document.createTextNode(' '));
        }
        qp.addEventListener('click', function (e) { var t = e.target.closest ? e.target.closest('.ay') : null; if (t) tfOpen(m.n, m.t, +t.dataset.n, d.a, t); });
        qp.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          var t = e.target.closest ? e.target.closest('.ay') : null; if (t) { e.preventDefault(); tfOpen(m.n, m.t, +t.dataset.n, d.a, t); }
        });
        body.appendChild(qp);
      });
      if (TAFSIR_ON) lib.appendChild(el('p', 'note', 'اضغط على أي آية لعرض تفسيرها.'));
      lib.appendChild(body);
      var nav = el('div', 'pager');
      if (n > 1) nav.appendChild(link('#/quran/juz/' + (n - 1), 'pg', '‹ الجزء ' + arNum(n - 1)));
      if (n < 30) nav.appendChild(link('#/quran/juz/' + (n + 1), 'pg', 'الجزء ' + arNum(n + 1) + ' ›'));
      lib.appendChild(nav);
      afterRender(title);
    }).catch(fail);
  }

  /* ---------- الصفحة الرئيسية الذكية: الموقع والمواقيت والمراقد والأدعية ---------- */
  var geoBusy = false;
  function toRad(x) { return x * Math.PI / 180; }
  function distM(la1, lo1, la2, lo2) {
    var dl = toRad(la2 - la1), dn = toRad(lo2 - lo1);
    var x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(toRad(la1)) * Math.cos(toRad(la2)) * Math.sin(dn / 2) * Math.sin(dn / 2);
    return 2 * 6371000 * Math.asin(Math.sqrt(x));
  }
  function nearestName(lat, lon) {
    var best = null, bd = 1e12;
    PL.GOVS.forEach(function (g) { var d = distM(lat, lon, g[1], g[2]); if (d < bd) { bd = d; best = g; } });
    return best && bd <= 120000 ? best[0] : lat.toFixed(2) + '، ' + lon.toFixed(2);
  }
  function saveLoc(p, keepCity) {
    var tz = 'UTC'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
    var la = p.coords.latitude, lo = p.coords.longitude;
    sset('loc', { name: nearestName(la, lo), lat: la, lon: lo, tz: tz, acc: Math.round(p.coords.accuracy || 0), ts: Date.now() });
    if (!keepCity) sset('city', -1);
    sset('geo', 'on');
  }
  /* الموقع المعتمد: موقع الجهاز إن اختاره المستخدم (city = -1) وإلا المدينة المحفوظة */
  function currentSite() {
    var loc = sget('loc', null), ci = sget('city', 0);
    if (loc && ci === -1) return { name: nearestName(loc.lat, loc.lon), lat: loc.lat, lon: loc.lon, tz: loc.tz, gps: true, acc: loc.acc || 0 };
    var c = CITIES[ci] || CITIES[0];
    return { name: c[0], lat: c[1], lon: c[2], tz: c[3], gps: false, acc: 0 };
  }
  function minsIn(tz, ts) {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ts)).forEach(function (x) { p[x.type] = parseInt(x.value, 10); });
    return p.hour * 60 + p.minute;
  }
  function tcard(label, cls) { var c = el('div', 'tcard' + (cls ? ' ' + cls : '')); c.appendChild(el('h3', null, label)); return c; }
  function tlinks(c, arr) {
    var w = el('div', 'tlinks');
    arr.forEach(function (x) { w.appendChild(link(x[1], 'tl', x[0])); });
    c.appendChild(w);
  }
  function tagsFor(ts) {
    var h = window.__hijri(ts), nx = window.__hijri(ts + DAYMS), keys = [[h.month, h.day]];
    if (h.day === 29 && nx.day === 1) keys.push([h.month, 30]);
    return { h: h, keys: keys, wd: new Date(ts).getUTCDay() };
  }
  function eventsFor(tg, kind) {
    return PL.EVENTS.filter(function (e) {
      return (e.w === kind || e.w === 'b') && tg.keys.some(function (k) { return (e.m === 0 || e.m === k[0]) && (e.d === 0 || e.d === k[1]); });
    });
  }
  /* مناسبات الليلة واليوم. الليلة = ما بعد المغرب حتى الفجر، وتُنسب لتاريخ اليوم التالي لها */
  function occasionItems(info) {
    var out = [], seen = {}, P = info.P, now = info.now, night = null, day = null;
    function add(when, t, links) {
      var o = seen[when + t];
      if (!o) { o = seen[when + t] = { when: when, t: t, l: [], u: {} }; out.push(o); }
      links.forEach(function (x) { if (!o.u[x[1]]) { o.u[x[1]] = 1; o.l.push(x); } });
    }
    if (P.maghrib && now >= P.maghrib) night = info.base + DAYMS;
    else if (P.fajr && now < P.fajr) night = info.base;
    if (P.fajr && now >= P.fajr && (!P.maghrib || now < P.maghrib)) day = info.base;
    if (night !== null) {
      var tn = tagsFor(night);
      if (PL.RAGHAIB && tn.wd === 5 && tn.h.month === 7 && tn.h.day <= 7) add('الليلة', PL.RAGHAIB.t, PL.RAGHAIB.l);
      if (PL.NIGHTWEEK[tn.wd]) add('الليلة', PL.NIGHTWEEK[tn.wd].t, PL.NIGHTWEEK[tn.wd].l);
      eventsFor(tn, 'n').forEach(function (e) { add('الليلة', e.t, e.l); });
    }
    if (day !== null) eventsFor(tagsFor(day), 'd').forEach(function (e) { add('اليوم', e.t, e.l); });
    return out;
  }
  function askLocation(btn) {
    if (!navigator.geolocation) { btn.textContent = 'المتصفح لا يدعم تحديد الموقع'; btn.disabled = true; return; }
    btn.disabled = true; btn.textContent = 'جارٍ تحديد الموقع…';
    navigator.geolocation.getCurrentPosition(function (p) {
      saveLoc(p); renderToday(true);
    }, function (err) {
      if (err && err.code === 1) { sset('geo', 'denied'); renderToday(true); return; }
      btn.disabled = false; btn.textContent = 'تعذّر تحديد الموقع — أعد المحاولة';
    }, { timeout: 12000, maximumAge: 300000 });
  }
  function permCard(denied) {
    var c = tcard('الموقع');
    c.appendChild(el('p', 'tnote', denied
      ? 'لم يُسمح بالوصول إلى الموقع. يمكنك السماح به من إعدادات المتصفح لهذا الموقع، أو اختيار مدينة يدوياً.'
      : 'اسمح بالوصول إلى موقعك لتظهر أوقات الصلاة في مكانك، وزيارات المرقد إذا كنت قريباً منه. يُحفظ موقعك على جهازك فقط ولا يُرسَل إلى أي جهة.'));
    var w = el('div', 'tlinks');
    if (!denied && navigator.geolocation) {
      var b = el('button', 'tl pri', 'السماح بالموقع'); b.type = 'button';
      b.addEventListener('click', function () { askLocation(b); });
      w.appendChild(b);
    }
    w.appendChild(link('#/prayer', 'tl', 'اختيار مدينة'));
    c.appendChild(w);
    return c;
  }
  function prayerCard(site, info) {
    var P = info.P, c = tcard('مواقيت الصلاة — ' + site.name);
    var fT = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { timeZone: site.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    var rows = [['الفجر', P.fajr], ['الشروق', P.sunrise], ['الظهر', P.dhuhr], ['المغرب', P.maghrib]];
    var next = rows.findIndex(function (r) { return r[1] !== null && r[1] > info.now; });
    var g = el('div', 'ptmini');
    rows.forEach(function (r, i) {
      var d = el('div', i === next ? 'on' : null);
      d.appendChild(el('small', null, r[0])); d.appendChild(el('b', null, r[1] === null ? '—' : fT.format(new Date(r[1]))));
      g.appendChild(d);
    });
    c.appendChild(g);
    tlinks(c, [['كل المواقيت والقبلة', '#/prayer']]);
    return c;
  }
  function nearbyCard(site, idx) {
    if (!site.gps) return null;
    var near = [];
    PL.SHRINES.forEach(function (s) { var d = distM(site.lat, site.lon, s.lat, s.lon); if (d <= 1000) near.push({ s: s, d: d }); });
    if (!near.length) return null;
    near.sort(function (a, b) { return a.d - b.d; });
    var byId = {}, used = {}; idx.forEach(function (x) { byId[x.id] = x; });
    var c = tcard('أنت قريب من مرقد — زيارات مقترحة', 'is-now');
    near.slice(0, 3).forEach(function (o) {
      c.appendChild(el('p', 'tt', o.s.n));
      c.appendChild(el('p', 'tnote', 'على بعد نحو ' + arNum(Math.max(10, Math.round(o.d / 10) * 10)) + ' متراً'));
      var ls = o.s.z.filter(function (id) { return byId[id] && !used[id]; }).slice(0, 4).map(function (id) { used[id] = 1; return [byId[id].t, '#/ziyarat/' + id]; });
      if (ls.length) tlinks(c, ls);
    });
    tlinks(c, [['كل الزيارات', '#/ziyarat']]);
    if (site.acc > 1000) c.appendChild(el('p', 'tnote', 'دقة الموقع ضعيفة (± ' + arNum(site.acc) + ' م)؛ فعّل «الموقع الدقيق» في الجهاز لنتيجة أصح.'));
    return c;
  }
  function fcard(label, sub) {
    var d = el('details', 'tcard tfold'), sm = el('summary');
    sm.appendChild(el('span', 'fl', label)); sm.appendChild(el('span', 'fs', sub));
    d.appendChild(sm);
    return d;
  }
  function weekCard(base) {
    var w = PL.WEEK[new Date(base).getUTCDay()], c = fcard('دعاء اليوم وزيارته', 'يوم ' + w.n + ' — ' + w.who);
    tlinks(c, [w.s].concat(w.z, w.x || []));
    tlinks(c, [['دعوات أيام الأسبوع وزياراتها (مفاتيح الجنان)', '#/mafatih/2/8']]);
    return c;
  }
  function juzCard() {
    var tj = todayJuz(), c = fcard('ورد القرآن اليوم', 'الجزء ' + arNum(tj.n) + (tj.extra ? ' والجزء ' + arNum(tj.extra) : '') + ' — اليوم ' + arNum(window.__today.h.day) + ' من الشهر');
    var ls = [['اقرأ الجزء ' + arNum(tj.n), '#/quran/juz/' + tj.n]];
    if (tj.extra) ls.push(['اقرأ الجزء ' + arNum(tj.extra), '#/quran/juz/' + tj.extra]);
    ls.push(['كل الأجزاء', '#/quran/juz']);
    tlinks(c, ls);
    return c;
  }
  function safe0(fn) { try { return fn(); } catch (e) { return null; } }
  function renderToday(noRefresh) {
    var box = document.getElementById('today');
    if (!box) {
      var anchor = document.getElementById('resume') || document.querySelector('.sections');
      if (!anchor || !anchor.parentNode) return;
      box = document.createElement('section'); box.id = 'today'; box.hidden = true;
      anchor.parentNode.insertBefore(box, anchor);
    }
    box.textContent = '';
    var site = currentSite(), now = Date.now(), base = ymdIn(site.tz, now);
    var info = { now: now, base: base, P: safe0(function () { return Hilal.prayerTimes(base, { lat: site.lat, lon: site.lon }); }) || {} };
    var hide = sget('hide', {}) || {}, geo = sget('geo', null), shown = 0;
    box.appendChild(el('h2', null, 'اليوم'));
    function put(c) { if (c) { box.appendChild(c); shown++; } }
    function safe(fn) { try { return fn(); } catch (e) { return null; } }
    var slot = el('div'); box.appendChild(slot);
    if (!hide.loc) { var lc = safe(function () { return site.gps ? prayerCard(site, info) : permCard(geo === 'denied'); }); if (lc) { slot.appendChild(lc); shown++; } }
    if (!hide.loc && site.gps) load('duas/index.json').then(function (idx) { var c = nearbyCard(site, idx); if (c) slot.appendChild(c); }).catch(function () {});
    if (!hide.sabah && info.P.fajr && now >= info.P.fajr && minsIn(site.tz, now) < 600) {
      var sc = tcard('حان وقت دعاء الصباح', 'is-now');
      sc.appendChild(el('p', 'tnote', 'يُقرأ بعد الفجر إلى الساعة العاشرة صباحاً.'));
      tlinks(sc, [['دعاء الصباح', '#/duas/dua-sabah'], ['دعاء العهد', '#/duas/d-ahd']]);
      put(sc);
    }
    (hide.occ ? [] : (safe(function () { return occasionItems(info); }) || [])).forEach(function (o) {
      var oc = tcard(o.when === 'الليلة' ? 'مناسبة هذه الليلة' : 'مناسبة اليوم', 'is-now');
      oc.appendChild(el('p', 'tt', o.t));
      tlinks(oc, o.l); put(oc);
    });
    if (!hide.week && PL.WEEK.length) put(safe(function () { return weekCard(base); }));
    if (!hide.juz) put(safe(juzCard));
    box.hidden = !shown;
    /* تحديث الموقع بصمت إن كان الإذن ممنوحاً مسبقاً (لا يظهر أي طلب جديد للمستخدم) */
    if (!noRefresh && site.gps && !geoBusy && navigator.geolocation && navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
        if (st.state === 'denied') { sset('geo', 'denied'); sset('city', 0); if (!home.hidden) renderToday(true); return; }
        if (st.state !== 'granted') return;
        geoBusy = true;
        navigator.geolocation.getCurrentPosition(function (p) {
          geoBusy = false;
          var o = sget('loc', null), moved = !o || distM(o.lat, o.lon, p.coords.latitude, p.coords.longitude) > 150;
          saveLoc(p, sget('city', 0) !== -1);
          if (moved && !home.hidden) renderToday(true);
        }, function () { geoBusy = false; }, { timeout: 8000, maximumAge: 300000 });
      }).catch(function () {});
    }
  }

  /* ---------- الموجّه ---------- */
  function route() {
    stopAuto(); tfClose();
    var h = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    applyFs();
    if (!h.length) { readerHash = null; backBtn.hidden = true; hs.hidden = false; chrome(true); renderHome(); renderScorpio(); lib.hidden = true; home.hidden = false; document.title = 'مَلاذ الخاشعين'; window.scrollTo(0, 0); return; }
    home.hidden = true; lib.hidden = false; hs.hidden = true; backBtn.hidden = false; chrome(false); backBtn.href = '#/';
    lib.setAttribute('tabindex', '-1'); try { lib.focus({ preventScroll: true }); } catch (e) {}
    var s = h[0];
    if (s === 'duas' || s === 'ziyarat' || s === 'sahifa') h[1] ? duaRead(s, h[1]) : duaIndex(s);
    else if (s === 'nahj') { if (!h[1]) nahjHome(); else if (!NAHJ[h[1]]) nahjHome(); else h[2] ? nahjRead(h[1], h[2]) : nahjList(h[1]); }
    else if (s === 'ghurar') h[1] ? ghurarBab(h[1]) : ghurarHome();
    else if (s === 'mafatih') h[2] ? mafatihRead(h[1], h[2]) : h[1] ? mafatihSec(h[1]) : mafatihHome();
    else if (s === 'quran') h[1] === 'juz' ? (h[2] ? juzRead(h[2]) : juzHome()) : h[1] ? quranRead(h[1]) : quranHome();
    else if (s === 'about') aboutView();
    else if (s === 'prayer') prayerView(0);
    else if (s === 'events') eventsView();
    else if (s === 'search') searchView(h[1] ? decodeURIComponent(h[1]) : '');
    else if (s === 'hilal') hilalView();
    else if (s === 'scorpio') scorpioView();
    else if (s === 'tib' && h[1] === 'foods') foodsView();
    else if (HIDDEN[s]) { location.hash = '#/'; }
    else if (GROUPED[s]) h[1] === 'v' ? biharVol(s, h[2]) : h[1] ? bookRead(s, h[1]) : biharHome(s);
    else if (s === 'diya' || s === 'tib') h[1] ? bookRead(s, h[1]) : bookHome(s);
    else { location.hash = '#/'; }
  }
  window.addEventListener('hashchange', route);
  route();
})();
