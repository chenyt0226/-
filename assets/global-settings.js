/* ==========================================================================
   global-settings.js — 全站共享设置（首页 / 回忆空间 / 玫瑰 / 花海 / 圣诞 / 抽卡 / 蛋糕）
   --------------------------------------------------------------------------
   设计要点：
   1) 一份数据：localStorage 里存 anniv.global.settings.v1，父页与圣诞 iframe 同源共享。
   2) 两处入口：父页自己挂齿轮面板（mountHost）；圣诞 iframe 把「首页 / 爱心墙」两节
      追加进它已有的定制中心（mountHubTabs），不重复造第二套按钮。
   3) 只改内容不改动效：文字、卡片文案主题、爱心墙照片，动画时间线一概不动。
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'anniv.global.settings.v1';
  var MAX_PHOTO_STORE = 3.4 * 1024 * 1024;   // localStorage 大致 5MB，给文字与其它键留余量

  /* ---------------- 首页 52 张弹窗卡片的文案主题 ---------------- */
  var CARD_THEMES = {
    romance: {
      name: '浪漫', desc: '默认 · 温柔长情',
      lines: [
        ['五周年快乐', '谢谢你一直都在'], ['这五年', '谢谢你陪我长大'], ['今天是我们的日子', ''], ['愿你一直闪闪发光', ''],
        ['所有的期待都如愿', ''], ['下一个五年', '也想牵着你走'], ['日子很长', '我们慢慢走'], ['第五年', '还像第一年'],
        ['愿你每天都有好心情', ''], ['被世界温柔以待', ''], ['想陪你过每一个周年', ''], ['你值得所有的美好', ''],
        ['吵过闹过', '还是想和你过'], ['未来还有很多年', '想和你一起数']
      ]
    },
    daily: {
      name: '日常', desc: '柴米油盐里的喜欢',
      lines: [
        ['早饭吃什么', '你说了算'], ['又到周末', '一起赖床'], ['你洗的碗', '比我干净'], ['记得带伞', '今天有雨'],
        ['下班了吗', '我在楼下'], ['冰箱里', '留了你爱吃的'], ['一起看剧', '你先睡着'], ['你打呼噜', '我假装没听见'],
        ['菜市场', '也要手牵手'], ['你煮的面', '天下第一'], ['记得吃药', '别硬撑'], ['晚安', '明天见'],
        ['热水已烧好', '快去洗澡'], ['今天也很喜欢你', '']
      ]
    },
    funny: {
      name: '搞笑', desc: '损你是因为爱你',
      lines: [
        ['你胖了', '但我没说'], ['我没生气', '我就是在生气'], ['你负责美', '我负责买单'], ['再看手机', '就没收'],
        ['你的呼噜', '可以参加比赛'], ['说好的减肥', '明天再说'], ['你笑起来', '有点傻'], ['购物车', '我清空过了'],
        ['别装了', '你偷吃被我看见'], ['我错了', '但我不知道为什么'], ['你说的都对', '除了不对的时候'], ['家务', '今天轮到你'],
        ['我爱你', '但更爱你的猫'], ['五年了', '还没腻']
      ]
    },
    minimal: {
      name: '极简', desc: '两个字就够',
      lines: [
        ['五年', ''], ['谢谢', ''], ['在', ''], ['爱你', ''], ['晚安', ''], ['想你', ''], ['一起', ''],
        ['慢慢', ''], ['是你', ''], ['很好', ''], ['明年', ''], ['继续', ''], ['别走', ''], ['我在这', '']
      ]
    }
  };

  /* 默认内容包：assets/content-pack.js 必须在本文件之前加载（classic script，file:// 也能用）
     优先级：用户自己的改动（localStorage） > content-pack.js > 代码内置兜底 */
  var PACK = (typeof window !== 'undefined' && window.__CONTENT_PACK) || {};
  var PACK_HOME = (PACK.home && typeof PACK.home === 'object') ? PACK.home : {};
  var PACK_CARDS = (PACK.cards && typeof PACK.cards === 'object') ? PACK.cards : {};

  var DEFAULTS = {
    home: {
      zh: PACK_HOME.zh || '五周年快乐',
      en: PACK_HOME.en || 'my anniversary',
      btnT: PACK_HOME.btnT || '感谢你的陪伴',
      btnS: PACK_HOME.btnS || '开启后陪你走完这段'
    },
    theme: (typeof PACK.theme === 'string' && CARD_THEMES[PACK.theme]) ? PACK.theme : 'romance',
    photos: Array.isArray(PACK.photos) ? PACK.photos.slice() : []
  };

  var listeners = [];
  var memoryPhotos = null;   // 存不下时退化成内存态（本次会话有效）

  /* ---------------- 读写 ---------------- */
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function normalize(raw) {
    var out = clone(DEFAULTS);
    if (!raw || typeof raw !== 'object') return out;
    var h = raw.home || {};
    ['zh', 'en', 'btnT', 'btnS'].forEach(function (k) {
      if (typeof h[k] === 'string') out.home[k] = h[k];
    });
    if (typeof raw.theme === 'string' && CARD_THEMES[raw.theme]) out.theme = raw.theme;
    if (Array.isArray(raw.photos)) out.photos = raw.photos.filter(function (s) { return typeof s === 'string' && s; });
    return out;
  }

  function get() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    var out = normalize(raw);
    // 本地没有自定义照片时，必须回到内容包里的照片。
    // 否则 localStorage 里一个空的 photos: [] 会把 content-pack 的照片顶掉，
    // 分享出去就退化成项目自带的复制相册——这正是「自己看得到、别人打开露馅」的根因。
    if (!out.photos.length && DEFAULTS.photos.length) out.photos = DEFAULTS.photos.slice();
    if (memoryPhotos) out.photos = memoryPhotos.slice();
    return out;
  }

  function set(next, silent) {
    var data = normalize(next);
    if (memoryPhotos) data.photos = memoryPhotos.slice();
    var ok = true;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      // 配额爆了：把照片退到内存态，文字照旧持久化
      ok = false;
      memoryPhotos = data.photos.slice();
      try { localStorage.setItem(KEY, JSON.stringify(normalize({ home: data.home, theme: data.theme, photos: [] }))); } catch (e2) { /* 完全不可用 */ }
    }
    if (!silent) emit();
    return ok;
  }

  function patch(part, silent) {
    var cur = get();
    if (part.home) Object.keys(part.home).forEach(function (k) { cur.home[k] = part.home[k]; });
    if (part.theme) cur.theme = part.theme;
    if (part.photos) cur.photos = part.photos;
    return set(cur, silent);
  }

  function emit() {
    var s = get();
    listeners.forEach(function (fn) { try { fn(s); } catch (e) { console.warn('[settings]', e); } });
    try { window.dispatchEvent(new CustomEvent('anniv:settings', { detail: s })); } catch (e) { /* 老浏览器 */ }
  }

  function onChange(fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; }

  // 圣诞 iframe 里改了设置，父页要跟着变：storage 事件在同源的不同浏览上下文之间会互发
  window.addEventListener('storage', function (event) {
    if (event.key === KEY) emit();
  });

  /* ---------------- 文字自适应：字号往回收，绝不让它撑破容器 ----------------
     注意不能用 scrollWidth 量——块级元素的 scrollWidth 等于容器宽，
     会把本来就合适的默认字号也一起缩掉。包一层 inline span 量真实文本宽。 */
  function fitInline(el, maxWidth, base, min, lsEm) {
    if (!el || !maxWidth) return;
    let span = el.querySelector(':scope > span.gs-fit');
    if (!span) {
      const text = el.textContent;
      el.innerHTML = '';
      span = document.createElement('span');
      span.className = 'gs-fit';
      span.textContent = text;
      el.appendChild(span);
    }
    // 字距跟着字号走，否则长句里固定的 40px 字距会把宽度吃光
    span.style.whiteSpace = 'nowrap';
    span.style.display = 'inline-block';
    if (lsEm != null) el.style.letterSpacing = lsEm + 'em';
    let size = base;
    el.style.fontSize = size + 'px';
    let guard = 0;
    while (span.offsetWidth > maxWidth && size > min && guard++ < 20) {
      size = Math.max(min, Math.floor(size * maxWidth / Math.max(1, span.offsetWidth)));
      el.style.fontSize = size + 'px';
    }
  }

  function setText(sel, value) {
    const el = document.querySelector(sel);
    if (!el || value == null) return null;
    el.textContent = value;
    return el;
  }

  /* 首页：背景文字 / 按钮文字 / 弹窗卡片主题 —— 只换内容 */
  function applyHome(s) {
    const zh = setText('#hb .zh', s.home.zh);
    const en = setText('#hb .en', s.home.en);
    if (zh) fitInline(zh, 1700, 250, 84, 0.16);
    if (en) fitInline(en, 1700, 120, 54, 0);
    const t = setText('#pill .t', s.home.btnT);
    const sub = setText('#pill .s', s.home.btnS);
    if (t) fitInline(t, 336, 30, 14, 0.133);
    if (sub) fitInline(sub, 336, 16, 10, 0.125);
    // 字号缩小后整块会往上缩，把这一块重新按视觉中心摆回去，别让第二排撞到按钮
    const box = document.querySelector('#hb');
    if (box) box.style.top = Math.round(547 - box.offsetHeight / 2) + 'px';
    applyCardTheme(s.theme);
  }

  function applyCardTheme(name) {
    var theme = CARD_THEMES[name] || CARD_THEMES.romance;
    var cards = document.querySelectorAll('#cards .pc[data-wi]');
    for (var i = 0; i < cards.length; i++) {
      var el = cards[i];
      var idx = parseInt(el.getAttribute('data-wi'), 10);
      var line = theme.lines[((idx % theme.lines.length) + theme.lines.length) % theme.lines.length];
      var t = el.querySelector('.t');
      var sub = el.querySelector('.s');
      if (t) t.textContent = line[0];
      if (line[1]) {
        if (!sub) {
          sub = document.createElement('div');
          sub.className = 's';
          el.appendChild(sub);
        }
        sub.textContent = line[1];
        sub.style.display = '';
      } else if (sub) {
        sub.style.display = 'none';
      }
      // 文案长短不一，字号按最长行收回，避免被裁
      if (t) fitInline(t, (el.clientWidth || 320) - 36, 29, 15);
    }
  }

  function themeNames() {
    return Object.keys(CARD_THEMES).map(function (k) { return { id: k, name: CARD_THEMES[k].name, desc: CARD_THEMES[k].desc }; });
  }

  /* ---------------- 图片：压缩成 dataURL，够小才进 localStorage ---------------- */
  function fileToDataUrl(file) {
    return new Promise(function (resolve) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { resolve(null); };
      reader.readAsDataURL(file);
    });
  }

  function shrinkImage(dataUrl, maxSide, quality) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        if (!w || !h) return resolve(dataUrl);
        var scale = Math.min(1, maxSide / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * scale));
        var ch = Math.max(1, Math.round(h * scale));
        var canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        var g = canvas.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, cw, ch);
        try { resolve(canvas.toDataURL('image/jpeg', quality)); } catch (e) { resolve(dataUrl); }
      };
      img.onerror = function () { resolve(null); };
      img.src = dataUrl;
    });
  }

  function dataUrlBytes(url) {
    var i = url.indexOf(',');
    return i < 0 ? url.length : Math.round((url.length - i - 1) * 0.75);
  }

  function photoBytes(list) {
    var total = 0;
    for (var i = 0; i < list.length; i++) if (list[i].indexOf('data:') === 0) total += dataUrlBytes(list[i]);
    return total;
  }

  /* ---------------- 面板 DOM 构建 ---------------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function toast(msg) {
    var t = document.getElementById('gsToast');
    if (!t) {
      t = el('div', 'gs-toast');
      t.id = 'gsToast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () { t.classList.remove('is-on'); }, 2400);
  }

  /* 首页文字：四行输入 + 主题选择 */
  function buildHomePane(pane) {
    var s = get();
    pane.innerHTML = '';

    var mod = el('div', 'gs-mod');
    mod.appendChild(el('div', 'gs-mod-h', '<i>01</i><b>首页背景文字</b><em>开场大字</em>'));
    mod.appendChild(el('div', 'gs-note', '影响：开场正中央的两行字。字号会自动收，写长句也不会撑破画面。'));
    var f1 = field('第一排', s.home.zh, 14, function (v) { patch({ home: { zh: v } }); });
    var f2 = field('第二排', s.home.en, 28, function (v) { patch({ home: { en: v } }); });
    mod.appendChild(f1.wrap);
    mod.appendChild(f2.wrap);
    pane.appendChild(mod);

    var mod2 = el('div', 'gs-mod');
    mod2.appendChild(el('div', 'gs-mod-h', '<i>02</i><b>首页按钮文字</b><em>液态玻璃按钮</em>'));
    mod2.appendChild(el('div', 'gs-note', '影响：点击后开始整段动画的那颗按钮。'));
    var f3 = field('第一排', s.home.btnT, 14, function (v) { patch({ home: { btnT: v } }); });
    var f4 = field('第二排', s.home.btnS, 22, function (v) { patch({ home: { btnS: v } }); });
    mod2.appendChild(f3.wrap);
    mod2.appendChild(f4.wrap);
    pane.appendChild(mod2);

    var mod3 = el('div', 'gs-mod');
    mod3.appendChild(el('div', 'gs-mod-h', '<i>03</i><b>首页弹窗文字主题</b><em>52 张卡片</em>'));
    mod3.appendChild(el('div', 'gs-note', '影响：卡片上弹出的那两行文案。只换文字，弹出轨迹与节奏不变。'));
    var grid = el('div', 'gs-themes');
    themeNames().forEach(function (th) {
      var b = el('button', 'gs-theme' + (s.theme === th.id ? ' on' : ''),
        '<b>' + th.name + '</b><small>' + th.desc + '</small>');
      b.type = 'button';
      b.addEventListener('click', function () {
        patch({ theme: th.id });
        var all = grid.querySelectorAll('.gs-theme');
        for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i] === b);
      });
      grid.appendChild(b);
    });
    mod3.appendChild(grid);
    pane.appendChild(mod3);

  }

  /* 抽卡首页（卡包那一屏）的标题 */
  function buildStagePane(pane) {
    pane.innerHTML = '';
    var S = window.StageTitle;
    var cur = S ? S.get() : { zh: '五周年限定卡包', en: '5TH ANNIVERSARY · LIMITED EDITION' };
    var manualEn = false;   // 用户手动改过英文之后，就不再被自动翻译覆盖

    var mod = el('div', 'gs-mod');
    mod.appendChild(el('div', 'gs-mod-h', '<i>01</i><b>卡包标题</b><em>抽卡那一屏</em>'));
    mod.appendChild(el('div', 'gs-note', '影响：抽卡时「五周年限定卡包」那一屏。主标题填中文会自动翻成英文放到顶部；如果填的是非中文，就原样当英文用。'));

    var enInput = null;

    function pushToCake() {
      var data = S ? S.get() : cur;
      try {
        var f = document.getElementById('cakeFrame');
        var w = f && f.contentWindow;
        if (!w || !w.document) return;
        var zh = w.document.querySelector('#st-title .zh');
        var en = w.document.querySelector('#st-title .en');
        if (zh) zh.textContent = data.zh;
        if (en) en.textContent = data.en;
      } catch (error) { /* 还没进抽卡 */ }
    }

    var zhField = field('主标题', cur.zh, 16, function (value) {
      S && S.set({ zh: value });
      pushToCake();
      if (manualEn || !S) return;
      // 中文 → 自动翻译；非中文 → 原样返回
      S.translate(value).then(function (en) {
        if (manualEn || !enInput) return;
        if (!en) { toast('英文翻译没成功，请在上面手动填写'); return; }
        if (enInput.value === en) return;
        enInput.value = en;
        S.set({ en: en });
        pushToCake();
        var cnt = enInput.parentElement.querySelector('.gs-cnt');
        if (cnt) cnt.textContent = en.length + '/' + enInput.maxLength;
      });
    });
    mod.appendChild(zhField.wrap);

    var enField = field('顶部英文', cur.en, 48, function (value) {
      manualEn = true;
      S && S.set({ en: value });
      pushToCake();
    });
    enInput = enField.input;
    mod.appendChild(enField.wrap);

    var tip = el('div', 'gs-note', S && S.hasChinese(cur.zh)
      ? '中文会自动翻译；翻译结果可以手改，改过之后不再被覆盖。'
      : '当前标题不含中文，英文就是原文本身。');
    mod.appendChild(tip);

    var foot = el('div', 'gs-row');
    var reset = el('button', 'gs-btn ghost', '恢复默认标题');
    reset.type = 'button';
    reset.addEventListener('click', function () {
      var d = (S && S.DEFAULT) || { zh: '五周年限定卡包', en: '5TH ANNIVERSARY · LIMITED EDITION' };
      if (S) S.set({ zh: d.zh, en: d.en });
      zhField.input.value = d.zh;
      enInput.value = d.en;
      manualEn = false;
      pushToCake();
      toast('已恢复默认标题');
    });
    foot.appendChild(reset);
    mod.appendChild(foot);

    pane.appendChild(mod);
  }

  /* 爱心墙照片 */
  function buildWallPane(pane) {
    pane.innerHTML = '';

    var mod = el('div', 'gs-mod');
    mod.appendChild(el('div', 'gs-mod-h', '<i>01</i><b>照片爱心墙</b><em>回忆空间</em>'));
    mod.appendChild(el('div', 'gs-note', '影响：3D 回忆空间里的照片墙。默认显示内容包里的照片；内容包没有照片时显示一张「请上传照片」占位图。选中一个照片文件夹后会自动读取里面所有图片；不足 870 张时照片重复铺满到 870 张，中间还会穿插爱心 / 飞机 / 气球 / 眼镜等元素，每一张都能点开放大。'));

    var actions = el('div', 'gs-row');
    var pick = el('label', 'gs-btn');
    pick.innerHTML = '选择本地照片文件夹<input type="file" accept="image/*" multiple>';
    var input = pick.querySelector('input');
    // 目录选择：Chrome / Edge / Safari 都认 webkitdirectory，选完 files 里就是整夹的图片
    input.setAttribute('webkitdirectory', '');
    input.setAttribute('directory', '');
    input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
    var clear = el('button', 'gs-btn ghost', DEFAULTS.photos.length ? '恢复内容包照片' : '恢复占位图');
    clear.type = 'button';
    clear.addEventListener('click', function () {
      // 只回到「内容包」里的那套照片；内容包没照片就回到占位图，绝不碰项目自带的复制相册
      patch({ photos: DEFAULTS.photos.slice() });
      renderCount();
      toast(DEFAULTS.photos.length ? '已恢复内容包照片' : '已恢复占位图');
    });
    actions.appendChild(pick);
    actions.appendChild(clear);
    mod.appendChild(actions);

    var count = el('div', 'gs-count');
    mod.appendChild(count);

    function renderCount() {
      count.innerHTML = countHTML(get().photos);
    }
    renderCount();

    mod.appendChild(el('div', 'gs-note',
      '只读取这个文件夹里的图片，照片在本地压缩后存进浏览器（约 3MB 上限），不会上传到任何服务器。再次选择会整批替换当前照片。'));
    pane.appendChild(mod);


    return renderCount;
  }

  // 文件夹选择 → 整批替换：按文件名自然排序，读一张压一张，边读边报进度
  async function addFiles(files) {
    if (!files || !files.length) { toast('没有读到文件'); return; }
    var list = Array.prototype.slice.call(files).filter(isImageFile);
    if (!list.length) { toast('这个文件夹里没有图片'); return; }
    list.sort(function (a, b) {
      return String(a.webkitRelativePath || a.name).localeCompare(String(b.webkitRelativePath || b.name), 'zh', { numeric: true });
    });

    var total = list.length;
    var cur = [];
    var failed = 0;
    for (var i = 0; i < total; i++) {
      if (i % 3 === 0 || i === total - 1) toast('正在读取 ' + (i + 1) + '/' + total + ' …');
      var raw = await fileToDataUrl(list[i]);
      if (!raw) { failed++; continue; }
      var small = await shrinkImage(raw, 900, 0.82);
      if (!small) { failed++; continue; }
      cur.push(small);
    }
    if (!cur.length) { toast('没有读到可用图片'); return; }
    var ok = patch({ photos: cur });
    var tail = failed ? '，' + failed + ' 张读取失败已跳过' : '';
    toast(ok
      ? ('已读取 ' + cur.length + ' 张照片' + tail + '，爱心墙重复铺满 870 张')
      : ('已读取 ' + cur.length + ' 张' + tail + '（超出存储上限，仅本次会话有效）'));
    refreshCounts();
  }

  // 文件夹里可能混着非图片：优先看 MIME，没有 MIME 时退回扩展名
  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.indexOf('image/') === 0) return true;
    return /\.(jpe?g|png|gif|webp|bmp|avif|heic|heif)$/i.test(file.name || '');
  }

  /* ---------------- 卡牌 / 蛋糕 / 尾页的定制：复用 wxn.custom.v2，不另起一套 ---------------- */
  var CUSTOM_KEY = 'wxn.custom.v2';

  function readCustom() {
    try { return JSON.parse(localStorage.getItem(CUSTOM_KEY) || 'null'); } catch (e) { return null; }
  }

  // 内容包里的卡牌图：3 张卡面来自 wxn.custom.v2 的 imgs（跟定制中心同一份），卡背 / 房间只有内容包能提供
  function packCards() {
    var C = readCustom();
    var imgs = (C && C.imgs) || {};
    return {
      star: imgs[0] || PACK_CARDS.star || '',
      path: imgs[1] || PACK_CARDS.path || '',
      ssr: imgs[2] || PACK_CARDS.ssr || '',
      back: PACK_CARDS.back || '',
      room: PACK_CARDS.room || ''
    };
  }

  // 导入内容包时把 3 张卡面写回定制中心那份数据，改完下次进抽卡就是新图
  function writePackCards(cards) {
    if (!cards || typeof cards !== 'object') return;
    var C = readCustom() || { v: 2, base: {}, cards: [{}, {}, {}], imgs: {}, fire: {}, cake: {}, end: {} };
    C.imgs = C.imgs || {};
    if (cards.star) C.imgs[0] = cards.star;
    if (cards.path) C.imgs[1] = cards.path;
    if (cards.ssr) C.imgs[2] = cards.ssr;
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(C)); } catch (e) { /* 存储满就放弃 */ }
  }

  /* ---------------- 内容包：导出 / 导入 ---------------- */
  // 内容包要带走的不止首页那几行字。圣诞树的名字 / 祝福、卡牌三排文字、蛋糕与结束页、
  // 烟花形状点云、抽卡首页标题、源码背景开关，全在别的存储键里，漏一个对方就看到默认值。
  var GIFT_KEY = 'wxn.tree.gift';
  var STAGE_KEY = 'wxn.stage.title';
  var CODE_KEY = 'wxn.tree.code';

  function readGift() {
    try { return JSON.parse(localStorage.getItem(GIFT_KEY) || 'null'); } catch (e) { return null; }
  }
  function readStage() {
    try { return JSON.parse(localStorage.getItem(STAGE_KEY) || 'null'); } catch (e) { return null; }
  }
  function readCodeOn() {
    try { return localStorage.getItem(CODE_KEY) === '1'; } catch (e) { return false; }
  }

  function buildPack() {
    var s = get();
    return {
      version: 2,
      name: PACK.name || '五周年',
      generatedAt: new Date().toISOString(),
      home: s.home,
      theme: s.theme,
      photos: s.photos,
      cards: packCards(),
      custom: readCustom(),   // 圣诞树 / 卡牌文字 / 蛋糕 / 结束页 / 烟花形状
      gift: readGift(),       // 树顶祝福 to / msg / from
      stage: readStage(),     // 抽卡首页标题 zh / en
      code: readCodeOn()      // 源码背景开关
    };
  }

  function exportPack() {
    var pack = buildPack();
    var text = '/* 默认内容包：用它覆盖 assets/content-pack.js，别人打开就是这份内容 */\n' +
      'window.__CONTENT_PACK = ' + JSON.stringify(pack, null, 2) + ';\n';
    try {
      var blob = new Blob([text], { type: 'application/javascript' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'content-pack.js';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      toast('已导出 content-pack.js');
    } catch (error) {
      console.warn('[pack] 导出失败', error);
      toast('导出失败，换个浏览器试试');
    }
  }

  function importPack(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result || '');
      var data = null;
      try { data = JSON.parse(text); } catch (e) { data = null; }
      if (!data) {
        // content-pack.js 形式：把 window.__CONTENT_PACK = {...}; 里的对象抠出来
        var m = text.match(/\{[\s\S]*\}/);
        try { data = m ? JSON.parse(m[0]) : null; } catch (e2) { data = null; }
      }
      if (!data || typeof data !== 'object') { toast('这个文件不是内容包'); return; }
      var ok = true;
      if (data.home || data.theme || Array.isArray(data.photos)) {
        ok = patch({ home: data.home, theme: data.theme, photos: Array.isArray(data.photos) ? data.photos : [] }) && ok;
      }
      if (data.cards && typeof data.cards === 'object') writePackCards(data.cards);
      // 圣诞树 / 卡牌文字 / 蛋糕 / 结束页 / 烟花：整块写回，跟定制中心同一份数据
      if (data.custom && typeof data.custom === 'object') {
        try {
          var C = data.custom;
          if (data.cards && typeof data.cards === 'object') {
            C.imgs = C.imgs || {};
            if (data.cards.star && !C.imgs[0]) C.imgs[0] = data.cards.star;
            if (data.cards.path && !C.imgs[1]) C.imgs[1] = data.cards.path;
            if (data.cards.ssr && !C.imgs[2]) C.imgs[2] = data.cards.ssr;
          }
          localStorage.setItem(CUSTOM_KEY, JSON.stringify(C));
          window.dispatchEvent(new CustomEvent('anniv:custom'));
        } catch (e) { ok = false; }
      }
      if (data.gift && typeof data.gift === 'object') {
        try { localStorage.setItem(GIFT_KEY, JSON.stringify(data.gift)); } catch (e) { /* 忽略 */ }
      }
      if (data.stage && typeof data.stage === 'object') {
        try {
          localStorage.setItem(STAGE_KEY, JSON.stringify(data.stage));
          window.dispatchEvent(new CustomEvent('anniv:stage-title', { detail: data.stage }));
        } catch (e) { /* 忽略 */ }
      }
      if (typeof data.code === 'boolean') {
        try { localStorage.setItem(CODE_KEY, data.code ? '1' : '0'); } catch (e) { /* 忽略 */ }
      }
      refreshCounts();
      toast(ok ? '内容包已导入' : '内容包已导入（照片太大，仅本次会话有效）');
    };
    reader.onerror = function () { toast('文件读取失败'); };
    reader.readAsText(file);
  }

  // 真正的「占位图」只有一张内联 SVG；内容包里的照片另算，不能混为一谈
  function isPlaceholder(list) {
    return list.length === 1 && typeof list[0] === 'string' && list[0].indexOf('data:image/svg+xml') === 0;
  }

  // 当前照片是否就是内容包自带的那套（没有本地自定义）
  function isPackDefault(list) {
    if (!DEFAULTS.photos.length || list.length !== DEFAULTS.photos.length) return false;
    for (var i = 0; i < list.length; i++) if (list[i] !== DEFAULTS.photos[i]) return false;
    return true;
  }

  function countHTML(list) {
    var n = list.length;
    var kb = Math.round(photoBytes(list) / 1024);
    if (isPlaceholder(list)) {
      return '当前是<b>默认占位图</b>（重复铺满 870 张）。点「选择本地照片文件夹」换成你自己的照片。';
    }
    if (isPackDefault(list)) {
      return '当前是<b>内容包照片</b>（' + n + ' 张' + (kb ? ' · 约 ' + kb + ' KB' : '') + '，重复铺满 870 张）。点「选择本地照片文件夹」可整批替换。';
    }
    if (n) {
      return '当前 <b>' + n + '</b> 张照片' + (kb ? ' · 约 ' + kb + ' KB' : '') + '（爱心墙按 870 张重复铺满）';
    }
    return '当前没有照片，将显示「请上传照片」占位图。选择文件夹后，不足 870 张会自动重复铺满，并穿插爱心 / 飞机 / 气球 / 眼镜等元素，每张都能点开放大。';
  }

  function refreshCounts() {
    var list = get().photos;
    document.querySelectorAll('.gs-count').forEach(function (node) {
      node.innerHTML = countHTML(list);
    });
  }

  function field(label, value, max, onInput) {
    var wrap = el('label', 'gs-fld');
    var head = el('span', 'gs-fld-h');
    head.appendChild(el('span', 'gs-fld-t', label));
    var cnt = el('i', 'gs-cnt', String((value || '').length) + '/' + max);
    head.appendChild(cnt);
    var input = el('input', 'gs-input');
    input.type = 'text';
    input.value = value || '';
    input.maxLength = max;
    var timer = 0;
    input.addEventListener('input', function () {
      var n = input.value.length;
      cnt.textContent = n + '/' + max;
      cnt.classList.toggle('full', n >= max);
      clearTimeout(timer);
      timer = setTimeout(function () { onInput(input.value); }, 160);
    });
    wrap.appendChild(head);
    wrap.appendChild(input);
    return { wrap: wrap, input: input };
  }

  /* ---------------- 父页：右上角齿轮 + 设置面板（与圣诞页同结构） ---------------- */
  function mountHost(options) {
    if (document.getElementById('gsGear')) return;
    var opts = options || {};

    var gear = el('button', 'gs-gear');
    gear.id = 'gsGear';
    gear.type = 'button';
    gear.setAttribute('aria-label', '设置');
    gear.setAttribute('aria-expanded', 'false');
    gear.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round">' +
      '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/>' +
      '<line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/>' +
      '<line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/>' +
      '<line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>';

    /* 面板结构与文案完全对齐圣诞页的设置面板：音效 → 背景音乐 → 定制中心 */
    var panel = el('div', 'gs-panel');
    panel.id = 'gsPanel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '设置');
    panel.innerHTML =
      '<div class="gs-head"><span class="gs-title">设置</span><span class="gs-sub">GLOBAL SETTINGS</span></div>' +
      '<div class="gs-srow">' +
        '<div class="gs-stxt"><b>音效</b><small>全局音效 · 全部场景通用</small></div>' +
        '<button class="gs-sswitch is-on" id="gsSfx" type="button" role="switch" aria-checked="true" aria-label="音效"><i></i></button>' +
      '</div>' +
      '<div class="gs-sep"></div>' +
      '<div class="gs-sgroup"><span>鼠标动效</span><em>全站生效</em></div>' +
      '<div class="gs-srow">' +
        '<div class="gs-stxt"><b>彗尾效果</b><small>鼠标移动时拖出星尘尾迹</small></div>' +
        '<button class="gs-sswitch is-on" id="gsFxTrail" type="button" role="switch" aria-checked="true" aria-label="彗尾效果"><i></i></button>' +
      '</div>' +
      '<div class="gs-srow">' +
        '<div class="gs-stxt"><b>点击效果</b><small>点击处绽放四芒星</small></div>' +
        '<button class="gs-sswitch is-on" id="gsFxClick" type="button" role="switch" aria-checked="true" aria-label="点击效果"><i></i></button>' +
      '</div>' +
      '<div class="gs-sep"></div>' +
      '<div class="gs-srow">' +
        '<div class="gs-stxt"><b>代码背景</b><small>左侧源码向上滚动 · 全局生效</small></div>' +
        '<button class="gs-sswitch" id="gsCode" type="button" role="switch" aria-checked="false" aria-label="代码背景"><i></i></button>' +
      '</div>' +
      '<div class="gs-sep"></div>' +
      '<div class="gs-smusic">' +
        '<div class="gs-stxt"><b>背景音乐</b><small id="gsMuState">未添加 · 上传或接入音乐直链</small></div>' +
        '<div class="gs-sactions">' +
          '<label class="gs-sgo gs-sfile">上传音乐<input type="file" id="gsMuFile" accept="audio/*"></label>' +
          '<button class="gs-sgo" id="gsMuUrlBtn" type="button">链接 / API</button>' +
          '<button class="gs-sgo" id="gsMuDefault" type="button">默认曲</button>' +
        '</div>' +
        '<div class="gs-surl" id="gsMuUrlRow" hidden>' +
          '<input id="gsMuUrl" type="url" placeholder="音频直链或音乐 API 地址" aria-label="音乐链接">' +
          '<button class="gs-sgo" id="gsMuUrlGo" type="button">载入</button>' +
        '</div>' +
        '<div class="gs-snow" id="gsMuNow" hidden>' +
          '<button id="gsMuPlay" type="button" aria-label="播放或暂停">⏸</button>' +
          '<span id="gsMuName"></span>' +
          '<input id="gsMuVol" type="range" min="0" max="100" value="70" aria-label="音乐音量">' +
          '<button id="gsMuRemove" type="button" aria-label="移除音乐">✕</button>' +
        '</div>' +
        '<div class="gs-note">上传的音频在本次会话有效；直链 / API 地址会记住。接入音乐 App 时调用 window.__globalAudio.loadTrack(url, 名称)。</div>' +
      '</div>' +
      '<div class="gs-sep"></div>' +
      '<div class="gs-srow">' +
        '<div class="gs-stxt"><b>定制中心</b><small>首页到结束页 · 八幕通用</small></div>' +
        '<button class="gs-sgo" id="gsCustom" type="button">打开</button>' +
      '</div>' +
      '<div class="gs-sep"></div>' +
      '<div class="gs-srow">' +
        '<div class="gs-stxt"><b>内容包</b><small id="gsPackState">把当前文字 / 照片 / 卡牌图打包带走</small></div>' +
        '<div class="gs-sactions">' +
          '<button class="gs-sgo" id="gsPackOut" type="button">导出</button>' +
          '<label class="gs-sgo gs-sfile">导入<input type="file" id="gsPackIn" accept=".js,.json,application/json"></label>' +
        '</div>' +
      '</div>' +
      '<div class="gs-note">导出的 content-pack.js 直接覆盖项目里的同名文件，别人打开就是这份内容；导入别人的包会覆盖当前设置。</div>' +
      '<div class="gs-foot"><span class="gs-foot-t">' +
        (opts.foot || '改动即时生效 · 与圣诞场景共用同一份设置') + '</span></div>';

    /* 定制中心弹窗：分区、顺序、说明、预览全部来自 hub-core.js（与圣诞页同一份） */
    var hubWrap = el('div', 'gs-hubwrap');
    hubWrap.id = 'gsHubWrap';
    hubWrap.hidden = true;
    hubWrap.innerHTML =
      '<div class="gs-scrim"></div>' +
      '<div class="gs-hub" role="dialog" aria-label="定制中心">' +
        '<div class="gs-hub-head">' +
          '<div><b>定制中心</b><small>GLOBAL CUSTOMIZE · 全部场景通用</small></div>' +
          '<button class="gs-hub-x" id="gsHubClose" type="button" aria-label="关闭定制中心">×</button>' +
        '</div>' +
        '<div class="gs-hub-tabs" id="gsHubTabs"></div>' +
        '<div class="gs-hub-body" id="gsHubBody"></div>' +
        '<div class="gs-hub-foot"><span id="gsHubNote"></span>' +
          '<button class="gs-sgo" id="gsHubReset" type="button">恢复本区默认</button></div>' +
      '</div>';

    document.body.appendChild(gear);
    document.body.appendChild(panel);
    document.body.appendChild(hubWrap);

    var hub = window.HubCore ? window.HubCore.mount({
      wrap: hubWrap,
      tabsEl: hubWrap.querySelector('#gsHubTabs'),
      bodyEl: hubWrap.querySelector('#gsHubBody'),
      noteEl: hubWrap.querySelector('#gsHubNote'),
      closeBtn: hubWrap.querySelector('#gsHubClose'),
      scrim: hubWrap.querySelector('.gs-scrim'),
      resetBtn: hubWrap.querySelector('#gsHubReset'),
      tabClass: 'gs-tab',
      onClose: function () { /* 关掉就完事 */ }
    }) : null;

    function openHub() {
      if (hub) hub.open();
      else hubWrap.hidden = false;
    }
    function closeHub() {
      if (hub) hub.close();
      else hubWrap.hidden = true;
    }

    /* ---- 音效 + 背景音乐（同一份存储，圣诞场景接着用） ---- */
    var sfxBtn = panel.querySelector('#gsSfx');
    var muState = panel.querySelector('#gsMuState');
    var muRow = panel.querySelector('#gsMuUrlRow');
    var muNow = panel.querySelector('#gsMuNow');
    var muName = panel.querySelector('#gsMuName');
    var muPlay = panel.querySelector('#gsMuPlay');
    var muVol = panel.querySelector('#gsMuVol');

    function audioApi() { return window.__globalAudio || null; }

    function paintAudio() {
      var A = audioApi();
      var st = A ? A.state() : { sfxOn: true, hasTrack: false, playing: false, name: '', failed: false };
      sfxBtn.classList.toggle('is-on', !!st.sfxOn);
      sfxBtn.setAttribute('aria-checked', st.sfxOn ? 'true' : 'false');
      muNow.hidden = !st.hasTrack;
      if (st.hasTrack) {
        muName.textContent = st.name || '自定义音乐';
        muPlay.textContent = st.playing ? '⏸' : '▶';
        muState.textContent = st.failed
          ? '载入失败 · 换个直链试试'
          : (st.playing
            ? '正在播放 · 全站通用'
            : (st.isDefault ? '默认背景音乐 · 点击播放' : '已载入 · 点击播放'));
      } else {
        muState.textContent = '未添加 · 点「默认曲」可恢复内置背景音乐';
      }
    }

    sfxBtn.addEventListener('click', function () {
      var A = audioApi();
      var next = !(A ? A.sfxOn : false);
      if (A) A.setSfx(next);
      paintAudio();
      if (next && A) A.tick();
    });
    panel.querySelector('#gsMuFile').addEventListener('change', function (e) {
      var A = audioApi();
      if (A && e.target.files && e.target.files[0]) A.music.loadFile(e.target.files[0]);
      e.target.value = '';
      setTimeout(paintAudio, 60);
    });
    panel.querySelector('#gsMuDefault').addEventListener('click', function () {
      var A = audioApi();
      if (A && A.music && A.music.useDefault) A.music.useDefault();
      setTimeout(paintAudio, 120);
      toast('已切回默认背景音乐');
    });
    panel.querySelector('#gsMuUrlBtn').addEventListener('click', function () {
      muRow.hidden = !muRow.hidden;
      if (!muRow.hidden) panel.querySelector('#gsMuUrl').focus();
    });
    panel.querySelector('#gsMuUrlGo').addEventListener('click', function () {
      var A = audioApi();
      var input = panel.querySelector('#gsMuUrl');
      if (!A || !input.value.trim()) return;
      A.music.loadURL(input.value.trim());
      muRow.hidden = true;
      setTimeout(paintAudio, 60);
    });
    muPlay.addEventListener('click', function () {
      var A = audioApi();
      if (A) A.music.toggle();
      setTimeout(paintAudio, 80);
    });
    panel.querySelector('#gsMuRemove').addEventListener('click', function () {
      var A = audioApi();
      if (A) A.music.remove();
      paintAudio();
    });
    muVol.addEventListener('input', function () {
      var A = audioApi();
      if (A) A.music.setVolume(Number(muVol.value) / 100);
    });
    if (audioApi() && audioApi().music && audioApi().music.onChange) {
      audioApi().music.onChange(paintAudio);
    }

    /* ---- 鼠标动效：彗尾 / 点击四芒星 ----
       两项各自独立，状态由 mouse-fx.js 存在 anniv.mousefx.v1，
       父页与圣诞 / 卡包 iframe 读的是同一份，storage 事件负责互相同步。 */
    var fxTrail = panel.querySelector('#gsFxTrail');
    var fxClick = panel.querySelector('#gsFxClick');
    var paintFx = null;
    if (fxTrail && fxClick) {
      var fxApi = function () { return window.MouseFX || null; };
      paintFx = function () {
        var F = fxApi();
        var st = F ? F.get() : { trail: true, click: true };
        fxTrail.classList.toggle('is-on', !!st.trail);
        fxTrail.setAttribute('aria-checked', st.trail ? 'true' : 'false');
        fxClick.classList.toggle('is-on', !!st.click);
        fxClick.setAttribute('aria-checked', st.click ? 'true' : 'false');
      };
      fxTrail.addEventListener('click', function () {
        var F = fxApi();
        if (!F) { toast('动效模块未加载，刷新一下试试'); return; }
        var on = !F.get().trail;
        F.set({ trail: on });
        paintFx();
        toast(on ? '彗尾效果已开启' : '彗尾效果已关闭');
      });
      fxClick.addEventListener('click', function () {
        var F = fxApi();
        if (!F) { toast('动效模块未加载，刷新一下试试'); return; }
        var on = !F.get().click;
        F.set({ click: on });
        paintFx();
        toast(on ? '点击效果已开启' : '点击效果已关闭');
      });
      paintFx();
      if (fxApi() && fxApi().onChange) fxApi().onChange(paintFx);
      window.addEventListener('storage', function (event) {
        if (event.key === 'anniv.mousefx.v1') paintFx();
      });
    }

    /* 代码背景：全局开关，状态存在 wxn.tree.code（与圣诞页 C 键共用） */
    var codeBtn = panel.querySelector('#gsCode');
    if (codeBtn) {
      // 代码背景层只画在父页。圣诞页里没有 CodeLayer，就退回读写同一个存储键，
      // 父页的 code-layer.js 监听 storage 会跟着切 —— 两个页面表现一致。
      var codeOn = function () {
        if (window.CodeLayer) return window.CodeLayer.isOn();
        try { return localStorage.getItem('wxn.tree.code') === '1'; } catch (e) { return false; }
      };
      var paintCode = function (on) {
        codeBtn.classList.toggle('is-on', !!on);
        codeBtn.setAttribute('aria-checked', on ? 'true' : 'false');
      };
      paintCode(codeOn());
      codeBtn.addEventListener('click', function () {
        var next = !codeOn();
        if (window.CodeLayer) window.CodeLayer.set(next);
        else {
          try { localStorage.setItem('wxn.tree.code', next ? '1' : '0'); } catch (e) { /* 忽略 */ }
        }
        paintCode(next);
        toast(next ? '代码背景已开启' : '代码背景已关闭');
      });
      window.addEventListener('anniv:code', function (event) {
        paintCode(event.detail && event.detail.on);
      });
      window.addEventListener('storage', function (event) {
        if (event.key !== 'wxn.tree.code') return;
        paintCode(event.newValue === '1');
      });
    }

    panel.querySelector('#gsCustom').addEventListener('click', openHub);

    /* 内容包：导出当前全部内容 / 导入别人给的包 */
    var packOut = panel.querySelector('#gsPackOut');
    var packIn = panel.querySelector('#gsPackIn');
    if (packOut) packOut.addEventListener('click', exportPack);
    if (packIn) packIn.addEventListener('change', function () {
      var file = packIn.files && packIn.files[0];
      packIn.value = '';
      if (file) importPack(file);
    });

    function open() {
      panel.hidden = false;
      gear.setAttribute('aria-expanded', 'true');
      var A = audioApi();
      if (A) {
        muVol.value = Math.round((A.state().volume || 0.7) * 100);
        if (A.sfxOn === false) sfxBtn.classList.remove('is-on');
      }
      paintAudio();
      if (paintFx) paintFx();
      panel.scrollTop = 0;
    }
    function close() { panel.hidden = true; gear.setAttribute('aria-expanded', 'false'); }
    function toggle() { panel.hidden ? open() : close(); }

    gear.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    panel.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!hubWrap.hidden) { closeHub(); return; }
      if (!panel.hidden) close();
    });
    document.addEventListener('pointerdown', function (e) {
      if (panel.hidden) return;
      if (panel.contains(e.target) || gear.contains(e.target)) return;
      close();
    }, true);

    if (opts.autoApply !== false) applyHome(get());
    onChange(function (s) { applyHome(s); });

    window.__gsPanel = { open: open, close: close, toggle: toggle, hub: openHub, closeHub: closeHub };
    window.__closeSettings = close;
    return window.__gsPanel;
  }

  /* ---------------- 圣诞 iframe：把两节追加进既有定制中心 ---------------- */
  /* 恢复某个分区的默认值：hub-core 按 id 直接调，不再往 window 上挂一堆 __gs* */
  function resetSection(id) {
    if (id === 'home') {
      patch({ home: clone(DEFAULTS.home), theme: DEFAULTS.theme });
      toast('首页文字与文案已恢复默认');
      return true;
    }
    if (id === 'wall') {
      patch({ photos: DEFAULTS.photos.slice() });
      toast(DEFAULTS.photos.length ? '爱心墙已恢复内容包照片' : '爱心墙已恢复占位图');
      return true;
    }
    if (id === 'stage') {
      var d = (window.StageTitle && window.StageTitle.DEFAULT) || { zh: '五周年限定卡包', en: '5TH ANNIVERSARY · LIMITED EDITION' };
      if (window.StageTitle) window.StageTitle.set({ zh: d.zh, en: d.en });
      toast('抽卡首页标题已恢复默认');
      return true;
    }
    return false;
  }

  /* 兼容旧调用：以前圣诞页会调它来拿 __gsBuild* 钩子，现在统一走 hub-core */
  function mountHubTabs() { return true; }

  /* ---------------- 对外 ---------------- */
  window.GlobalSettings = {
    KEY: KEY,
    DEFAULTS: DEFAULTS,
    CARD_THEMES: CARD_THEMES,
    get: get,
    set: set,
    patch: patch,
    reset: function () { set(clone(DEFAULTS)); },
    onChange: onChange,
    emit: emit,
    applyHome: applyHome,
    applyCardTheme: applyCardTheme,
    themeNames: themeNames,
    mountHost: mountHost,
    mountHubTabs: mountHubTabs,
    buildHomePane: buildHomePane,
    buildWallPane: buildWallPane,
    buildStagePane: buildStagePane,
    resetSection: resetSection,
    isPlaceholder: isPlaceholder,
    isPackDefault: isPackDefault,
    packCards: packCards,
    writePackCards: writePackCards,
    // 内容包：导出 / 导入
    buildPack: buildPack,
    exportPack: exportPack,
    importPack: importPack,
    PACK: PACK,
    toast: toast,
    refreshCounts: refreshCounts,
    hasCustomPhotos: function () { return get().photos.length > 0; },
    // 给不依赖 window 的调用方留个口子
    isHidden: false,
    setHidden: function (on) {
      var g = document.getElementById('gsGear');
      var p = document.getElementById('gsPanel');
      if (g) g.hidden = !!on;
      if (p && on) p.hidden = true;
    }
  };

  // 老式调用：<body data-gs-host="1"> 自动挂父页面板
  if (document.body && document.body.getAttribute('data-gs-host') === '1') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mountHost(); });
    else mountHost();
  }
})();
