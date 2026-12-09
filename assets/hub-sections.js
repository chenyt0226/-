/* ==========================================================================
   hub-sections.js — 定制中心：圣诞树 / 卡牌 / 蛋糕 / 烟花 / 结束页
   --------------------------------------------------------------------------
   这五个分区只有这一份实现，前段（纪念日项目.html）和后段（xmas.html）都用它。

   数据来源：
     localStorage  wxn.custom.v2   （与卡包页同一套 schema，原样保留未识别字段）
     localStorage  wxn.tree.gift   （树顶祝福：to / msg / from）
     localStorage  wxn.tree.code   （源码图层开关）

   即时生效：
     在圣诞场景里，xmas-patch.js 会通过 setAdapter() 挂上一个适配器，
     写完存储后立刻调 __tree / __ccAPI 应用，改一个字就能看到；
     在父页没有那两个对象，适配器为空，就只写存储 —— 进场景时自然读到。
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'wxn.custom.v2';
  var TREE_KEY = 'wxn.tree.gift';
  var CODE_KEY = 'wxn.tree.code';

  var CARD_ROWS = [
    [{ k: 'a', label: '第一排', max: 9 }, { k: 'b', label: '第二排', max: 6 }, { k: 's', label: '第三排', max: 14 }],
    [{ k: 'a', label: '第一排', max: 9 }, { k: 'b', label: '第二排', max: 6 }, { k: 's', label: '第三排', max: 14 }],
    [{ k: 'b', label: '第一排（大字）', max: 9 }, { k: 'a', label: '第二排（副标题）', max: 6 }, { k: 's', label: '第三排（小字）', max: 14 }]
  ];
  var CARD_NAME = ['第一张卡', '第二张卡', '第三张卡'];
  var CARD_RANK = ['SR', 'SSR', '隐藏款'];
  var CAKE_THEMES = [['pink', '蜜桃粉', '#ff9cc6'], ['galaxy', '星河蓝', '#7aa7ff'], ['mint', '薄荷绿', '#7fe0c3']];

  /* 形状点云与卡包页同一套坐标系，父页也能自己采样 */
  var SHAPE_W = 900;
  var SHAPE_H = 260;

  var A = null;   // 适配器：只有圣诞场景里才有

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function apply(kind, arg) {
    if (!A) return;
    var fn = A[kind];
    if (typeof fn !== 'function') return;
    try { fn(arg); } catch (e) { /* 场景还没就绪，忽略 */ }
  }

  function blank() {
    return {
      v: 2,
      base: { name: '', from: '', msg: '', theme: '' },
      cards: [{}, {}, {}],
      imgs: {},
      fire: { text: '', url: '', pts: null },
      cake: { r1: '', r2: '' },
      end: { r1: '', r2: '' },
      __def: null
    };
  }

  function readCustom() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    if (!raw || typeof raw !== 'object') raw = blank();
    // 原样保留（__def、未知字段都不动），只补缺失的骨架
    var C = raw;
    C.v = C.v || 2;
    C.base = C.base || { name: '', from: '', msg: '', theme: '' };
    ['name', 'from', 'msg', 'theme'].forEach(function (k) { if (typeof C.base[k] !== 'string') C.base[k] = ''; });
    if (!Array.isArray(C.cards)) C.cards = [{}, {}, {}];
    for (var i = 0; i < 3; i++) C.cards[i] = C.cards[i] || {};
    C.imgs = C.imgs || {};
    C.fire = C.fire || { text: '', url: '', pts: null };
    C.cake = C.cake || { r1: '', r2: '' };
    C.end = C.end || { r1: '', r2: '' };
    return C;
  }

  function writeCustom(C) {
    var ok = true;
    try { localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) { ok = false; }
    try { window.dispatchEvent(new CustomEvent('anniv:custom')); } catch (e) { /* 忽略 */ }
    return ok;
  }

  // 每个分区打开时都拿了一份快照；直接写会把别的分区刚改的内容盖掉。
  // 所以写入统一走 update()：读最新的 → 改 → 写回。
  function update(mutator) {
    var C = readCustom();
    mutator(C);
    return writeCustom(C);
  }

  function readTree() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(TREE_KEY) || 'null'); } catch (e) { raw = null; }
    return {
      to: (raw && raw.to) || '',
      msg: (raw && raw.msg) || '',
      from: (raw && raw.from) || ''
    };
  }
  function writeTree(g) {
    try { localStorage.setItem(TREE_KEY, JSON.stringify(g)); } catch (e) { /* 忽略 */ }
    try { window.dispatchEvent(new CustomEvent('anniv:custom')); } catch (e) { /* 忽略 */ }
    apply('tree', g);
  }
  function readCode() {
    try { return localStorage.getItem(CODE_KEY) === '1'; } catch (e) { return false; }
  }
  function writeCode(on) {
    try { localStorage.setItem(CODE_KEY, on ? '1' : '0'); } catch (e) { /* 忽略 */ }
    apply('code', on);
  }

  function toast(msg) {
    var n = document.getElementById('gsToastX');
    if (!n) {
      n = el('div', 'gs-toast');
      n.id = 'gsToastX';
      document.body.appendChild(n);
    }
    n.textContent = msg;
    n.classList.add('is-on');
    clearTimeout(n._t);
    n._t = setTimeout(function () { n.classList.remove('is-on'); }, 1600);
  }

  function mod(idx, title, tag, note) {
    var m = el('div', 'gs-mod');
    m.appendChild(el('div', 'gs-mod-h',
      '<i>' + idx + '</i><b>' + title + '</b>' + (tag ? '<em>' + tag + '</em>' : '')));
    if (note) m.appendChild(el('div', 'gs-note', note));
    return m;
  }

  function field(o) {
    var wrap = el('label', 'gs-fld');
    var head = el('span', 'gs-fld-h');
    head.appendChild(el('span', 'gs-fld-t', o.label));
    var cnt = el('i', 'gs-cnt', String((o.value || '').length) + '/' + o.max);
    head.appendChild(cnt);
    var input = el('input', 'gs-input');
    input.type = 'text';
    input.value = o.value || '';
    input.maxLength = o.max;
    if (o.ph) input.placeholder = o.ph;
    var timer = 0;
    input.addEventListener('input', function () {
      var n = input.value.length;
      cnt.textContent = n + '/' + o.max;
      cnt.classList.toggle('full', n >= o.max);
      clearTimeout(timer);
      timer = setTimeout(function () { o.onInput(input.value); }, 180);
    });
    wrap.appendChild(head);
    wrap.appendChild(input);
    return wrap;
  }

  /* ---------------- 图片：压到 720px 再存，别把 localStorage 撑爆 ---------------- */
  function fileToDataUrl(file) {
    return new Promise(function (resolve) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { resolve(null); };
      fr.readAsDataURL(file);
    });
  }

  function shrink(dataUrl, maxSide, quality) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        if (!w || !h) return resolve(dataUrl);
        var scale = Math.min(1, maxSide / Math.max(w, h));
        if (scale >= 1) return resolve(dataUrl);
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * scale));
        c.height = Math.max(1, Math.round(h * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        try { resolve(c.toDataURL('image/jpeg', quality)); } catch (e) { resolve(dataUrl); }
      };
      img.onerror = function () { resolve(dataUrl); };
      img.src = dataUrl;
    });
  }

  function fileLabel(text, accept, onChange) {
    var lab = el('label', 'gs-btn', text + '<input type="file">');
    var inp = lab.querySelector('input');
    inp.type = 'file';
    inp.accept = accept || 'image/*';
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      inp.value = '';
      if (f) onChange(f);
    });
    return lab;
  }

  function btn(label, cls, fn) {
    var b = el('button', 'gs-btn' + (cls ? ' ' + cls : ''), label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  /* ---------------- 形状点云：与卡包页 sampleImage / drawShape 同一套坐标 ---------------- */
  function sampleImage(img) {
    var cv = document.createElement('canvas');
    cv.width = SHAPE_W;
    cv.height = SHAPE_H;
    var g = cv.getContext('2d');
    var s = Math.min(SHAPE_W / img.width, SHAPE_H / img.height);
    var w = img.width * s;
    var h = img.height * s;
    g.drawImage(img, (SHAPE_W - w) / 2, (SHAPE_H - h) / 2, w, h);
    var data;
    try { data = g.getImageData(0, 0, SHAPE_W, SHAPE_H).data; } catch (e) { return { err: 'cross' }; }

    // 有不透明像素就按 alpha 取；整张不透明就按「与左上角背景色差」取
    var hasAlpha = false;
    for (var i = 3; i < data.length; i += 4 * 53) if (data[i] < 244) { hasAlpha = true; break; }
    var bg = [data[0], data[1], data[2]];
    var pts = [];
    var step = 3;
    for (var y = 0; y < SHAPE_H; y += step) {
      for (var x = 0; x < SHAPE_W; x += step) {
        var o = (y * SHAPE_W + x) * 4;
        var keep;
        if (hasAlpha) {
          keep = data[o + 3] > 128;
        } else {
          var dr = data[o] - bg[0];
          var dg = data[o + 1] - bg[1];
          var db = data[o + 2] - bg[2];
          keep = (dr * dr + dg * dg + db * db) > 3600;
        }
        if (keep) pts.push([x, y]);
      }
    }
    if (pts.length > 9000) {
      var k = Math.ceil(pts.length / 9000);
      var out = [];
      for (var j = 0; j < pts.length; j += k) out.push(pts[j]);
      pts = out;
    }
    return { pts: pts };
  }

  /* 有些形状是用生成器导出的 HTML（里面是 new Path2D('M…') 或 <path d="…">）。
     这种文件当图片加载必然 onerror，所以单独走一条：把路径抠出来，用 SVG 量长度、均匀采样，
     再等比缩进烟花画布。这样「上传 HTML」也能出形状，而不是静默退回文字。 */
  function sampleHtmlShape(text) {
    var ds = [];
    var re1 = /new\s+Path2D\s*\(\s*(['"`])([\s\S]*?)\1\s*\)/g;
    var m1;
    while ((m1 = re1.exec(text))) if (m1[2] && m1[2].length > 8) ds.push(m1[2]);
    var re2 = /<path\b[^>]*?\bd\s*=\s*(['"])([\s\S]*?)\1/gi;
    var m2;
    while ((m2 = re2.exec(text))) if (m2[2] && m2[2].length > 8) ds.push(m2[2]);
    if (!ds.length) return null;

    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '1');
    svg.setAttribute('height', '1');
    svg.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;';
    document.body.appendChild(svg);

    var els = [];
    var lens = [];
    var total = 0;
    for (var i = 0; i < ds.length; i++) {
      var p = document.createElementNS(NS, 'path');
      try { p.setAttribute('d', ds[i]); } catch (e) { continue; }
      svg.appendChild(p);
      var L = 0;
      try { L = p.getTotalLength(); } catch (e) { L = 0; }
      if (L > 2 && isFinite(L)) { els.push(p); lens.push(L); total += L; }
    }
    if (!total) { document.body.removeChild(svg); return null; }

    var budget = 6000;
    var raw = [];
    for (var k = 0; k < els.length; k++) {
      var n = Math.max(24, Math.round(budget * lens[k] / total));
      for (var j = 0; j < n; j++) {
        var pt = els[k].getPointAtLength(lens[k] * (j + 0.5) / n);
        raw.push([pt.x, pt.y]);
      }
    }
    document.body.removeChild(svg);

    // 等比塞进 SHAPE_W × SHAPE_H 并居中：竖长的形状会缩成窄条，但轮廓比例不会歪
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;
    for (var q = 0; q < raw.length; q++) {
      var x = raw[q][0];
      var y = raw[q][1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    var bw = Math.max(1, maxX - minX);
    var bh = Math.max(1, maxY - minY);
    var pad = 0.94;
    var s = Math.min(SHAPE_W * pad / bw, SHAPE_H * pad / bh);
    var ox = (SHAPE_W - bw * s) / 2;
    var oy = (SHAPE_H - bh * s) / 2;
    var out = [];
    for (var w = 0; w < raw.length; w++) {
      out.push([Math.round(ox + (raw[w][0] - minX) * s), Math.round(oy + (raw[w][1] - minY) * s)]);
    }
    return out;
  }

  function drawShape(cv, pts) {    if (!cv) return;
    var g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = 'rgba(255,255,255,.03)';
    g.fillRect(0, 0, cv.width, cv.height);
    if (!pts || !pts.length) {
      g.fillStyle = 'rgba(255,255,255,.28)';
      g.font = '13px system-ui,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('未设置形状 · 使用烟花文字', cv.width / 2, cv.height / 2);
      return;
    }
    var sx = cv.width / SHAPE_W;
    var sy = cv.height / SHAPE_H;
    g.fillStyle = 'rgba(255,220,150,.85)';
    for (var i = 0; i < pts.length; i++) {
      g.fillRect(pts[i][0] * sx, pts[i][1] * sy, 1.6, 1.6);
    }
  }

  /* ---------------- 01 圣诞树 ---------------- */
  function buildTree(pane) {
    var g = readTree();
    var m1 = mod('01', '圣诞祝福', '粒子树', '影响：树顶祝福纹理与开场标题。改完立刻生效。');
    m1.appendChild(field({
      label: '送给', max: 12, value: g.to, ph: '对方的名字',
      onInput: function (v) { g.to = v.trim(); writeTree(g); }
    }));
    m1.appendChild(field({
      label: '祝福语', max: 24, value: g.msg, ph: 'Merry Christmas',
      onInput: function (v) { g.msg = v.trim(); writeTree(g); }
    }));
    m1.appendChild(field({
      label: '署名', max: 12, value: g.from, ph: '你的名字',
      onInput: function (v) { g.from = v.trim(); writeTree(g); }
    }));
    pane.appendChild(m1);

    var m2 = mod('02', '源码图层', '调试', '屏幕左侧的源码背景，全站所有幕都有；与设置面板里的「代码背景」是同一个开关。');
    var row = el('div', 'gs-srow');
    row.appendChild(el('div', 'gs-stxt', '<b>显示代码</b><small>全局 · 与设置里同一开关</small>'));
    var on = readCode();
    var sw = el('button', 'gs-sswitch' + (on ? ' is-on' : ''), '<i></i>');
    sw.type = 'button';
    sw.setAttribute('role', 'switch');
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
    sw.addEventListener('click', function () {
      on = !on;
      writeCode(on);
      sw.classList.toggle('is-on', on);
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    row.appendChild(sw);
    m2.appendChild(row);
    pane.appendChild(m2);
  }

  function resetTree() {
    writeTree({ to: '', msg: '', from: '' });
    writeCode(false);
    toast('圣诞树祝福已恢复默认');
  }

  /* ---------------- 02 卡牌 ---------------- */
  function buildCard(pane) {
    var C = readCustom();
    for (var i = 0; i < 3; i++) (function (i) {
      var rank = CARD_RANK[i];
      var m = mod('0' + (i + 1), CARD_NAME[i], rank,
        '影响：翻卡正面 · 蛋糕 3D 环绕图 · 结束页卡片，三处同步。');

      var up = el('div', 'gs-up');
      var thumb = el('div', 'gs-thumb');
      var col = el('div', 'gs-upcol');
      var st = el('div', 'gs-hst', C.imgs[i] ? '已换图' : '默认');

      // 卡面小样：跟卡包页一样的排版，改字立刻看得到
      var prev = el('div', 'gs-cardprev');
      prev.innerHTML =
        '<div class="ov"></div>' +
        '<div class="bd"></div>' +
        '<div class="pl"><div class="r1"></div><div class="r2"></div><div class="r3"></div></div>';

      function paint() {
        var u = C.imgs[i] || '';
        thumb.style.backgroundImage = u ? 'url("' + u + '")' : '';
        var ov = prev.querySelector('.ov');
        ov.style.backgroundImage = u ? 'url("' + u + '")' : '';
        st.textContent = C.imgs[i] ? '已换图' : '默认';

        var cd = C.cards[i] || {};
        prev.querySelector('.bd').textContent = i < 2 ? (rank + ' · ' + (cd.badge || '')) : '';
        CARD_ROWS[i].forEach(function (r, ix) {
          prev.querySelector('.r' + (ix + 1)).textContent = cd[r.k] || '';
        });
      }

      col.appendChild(fileLabel('选择图片', 'image/*', function (f) {
        fileToDataUrl(f).then(function (raw) {
          if (!raw) return;
          return shrink(raw, 720, 0.82).then(function (small) {
            var ok = update(function (X) { X.imgs[i] = small || raw; });
            if (!ok) toast('存储已满，图片可能没存上');
            else toast('图片已应用');
            C.imgs[i] = small || raw;
            paint();
            apply('card', i);
          });
        });
      }));
      col.appendChild(btn('还原默认图', 'ghost', function () {
        delete C.imgs[i];
        update(function (X) { delete X.imgs[i]; });
        paint();
        apply('card', i);
        toast('已还原默认图');
      }));
      col.appendChild(st);
      up.appendChild(thumb);
      up.appendChild(col);
      m.appendChild(up);
      m.appendChild(prev);

      if (i < 2) {
        m.appendChild(field({
          label: '左上角「' + rank + ' · ___」', max: 10,
          value: (C.cards[i] || {}).badge || '', ph: rank,
          onInput: function (v) {
            C.cards[i].badge = v.trim();
            update(function (X) { X.cards[i].badge = v.trim(); });
            paint();
            apply('card', i);
          }
        }));
      }
      CARD_ROWS[i].forEach(function (r) {
        m.appendChild(field({
          label: r.label, max: r.max,
          value: (C.cards[i] || {})[r.k] || '',
          onInput: function (v) {
            C.cards[i][r.k] = v.trim();
            update(function (X) { X.cards[i][r.k] = v.trim(); });
            paint();
            apply('card', i);
          }
        }));
      });
      paint();
      pane.appendChild(m);
    })(i);
  }

  function resetCard() {
    update(function (X) {
      X.cards = [{}, {}, {}];
      X.imgs = {};
    });
    apply('card');
    toast('卡牌已恢复默认');
  }

  /* ---------------- 03 蛋糕 ---------------- */
  function buildCake(pane) {
    var C = readCustom();
    var m1 = mod('01', '礼物基本信息', '全局', '影响：开场通知、蛋糕后文字默认值、结束页署名。');
    m1.appendChild(field({
      label: '寿星的名字', max: 12, value: C.base.name, ph: '对方的名字',
      onInput: function (v) { C.base.name = v.trim(); update(function (X) { X.base.name = v.trim(); }); apply('cake'); }
    }));
    m1.appendChild(field({
      label: '你的署名', max: 12, value: C.base.from, ph: '你的名字',
      onInput: function (v) { C.base.from = v.trim(); update(function (X) { X.base.from = v.trim(); }); apply('cake'); }
    }));
    m1.appendChild(field({
      label: '寄语（出现在许愿 / 祝福处）', max: 16, value: C.base.msg, ph: '想对你说的话',
      onInput: function (v) { C.base.msg = v.trim(); update(function (X) { X.base.msg = v.trim(); }); apply('cake'); }
    }));
    // 只有在圣诞场景里才能重载卡包页，父页不显示这颗按钮
    if (A && typeof A.reloadCake === 'function') {
      var row = el('div', 'gs-row');
      row.appendChild(btn('应用并重新载入', '', function () {
        apply('reloadCake');
        toast('礼物已按新信息重新载入');
      }));
      m1.appendChild(row);
      m1.appendChild(el('div', 'gs-note', '重新载入会从卡包开头播放；文字类修改即时生效，无需重载。'));
    }
    pane.appendChild(m1);

    var m2 = mod('02', '蛋糕配色', '3D 蛋糕', '影响：奶油 / 糖霜 / 烛光整体配色。');
    var grid = el('div', 'gs-themes');
    CAKE_THEMES.forEach(function (t) {
      var b = el('button', 'gs-theme' + (C.base.theme === t[0] ? ' on' : ''),
        '<b>' + t[1] + '</b><small>' + (t[0] === 'pink' ? '默认' : '') + '</small>');
      b.type = 'button';
      b.addEventListener('click', function () {
        C.base.theme = t[0];
        update(function (X) { X.base.theme = t[0]; });
        var all = grid.querySelectorAll('.gs-theme');
        for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i] === b);
        apply('cake');
      });
      grid.appendChild(b);
    });
    m2.appendChild(grid);
    pane.appendChild(m2);

    var m3 = mod('03', '蛋糕后方两排文字', '3D 粒子', '蛋糕展示阶段悬浮在蛋糕正后方的粒子文字，留空沿用原版。');
    m3.appendChild(field({
      label: '第一排', max: 24, value: C.cake.r1 || '', ph: 'Happy Birthday',
      onInput: function (v) { C.cake.r1 = v.trim(); update(function (X) { X.cake.r1 = v.trim(); }); apply('cake'); }
    }));
    m3.appendChild(field({
      label: '第二排', max: 24, value: C.cake.r2 || '', ph: '（留空只显示一排）',
      onInput: function (v) { C.cake.r2 = v.trim(); update(function (X) { X.cake.r2 = v.trim(); }); apply('cake'); }
    }));
    pane.appendChild(m3);
  }

  function resetCake() {
    update(function (X) {
      X.base.name = '';
      X.base.from = '';
      X.base.msg = '';
      X.base.theme = '';
      X.cake = { r1: '', r2: '' };
    });
    apply('cake');
    toast('蛋糕设置已恢复默认');
  }

  /* ---------------- 04 烟花 ---------------- */
  function buildFire(pane) {
    var C = readCustom();
    var m1 = mod('01', '烟花拼字', '第一张卡', '影响：撕开卡包后第一张卡引爆时，烟花拼出的文字（留空＝寿星名字）。下方上传了形状资源时，这一项会被忽略。');
    m1.appendChild(field({
      label: '烟花文字', max: 10, value: C.fire.text || '', ph: '五周年快乐',
      onInput: function (v) { C.fire.text = v.trim(); update(function (X) { X.fire.text = v.trim(); }); apply('fire'); }
    }));
    pane.appendChild(m1);

    var m2 = mod('02', '粒子形状资源', '轮廓粒子',
      '上传后烟花只按形状爆开，不再拼文字（优先于「烟花拼字」，留空才回到文字）。支持图片（PNG / JPG，透明底或纯色底）、JSON 点云，以及生成器导出的 HTML（自动抠出 Path2D / <path d> 路径）。');

    var urlIn = el('input', 'gs-input');
    urlIn.type = 'url';
    urlIn.placeholder = 'https://…/shape.png 或 shape.json';
    urlIn.value = C.fire.url || '';
    m2.appendChild(urlIn);

    var st = el('div', 'gs-hst');
    st.style.marginTop = '8px';
    var cv = el('canvas', 'gs-cv');
    cv.width = 720;
    cv.height = 208;

    function refresh() {
      if (C.fire.pts && C.fire.pts.length) {
        st.textContent = '当前：自定义形状（' + C.fire.pts.length + ' 个粒子锚点）';
      } else {
        st.textContent = '当前：默认文字';
      }
      drawShape(cv, C.fire.pts);
    }

    var row = el('div', 'gs-row');
    row.appendChild(btn('载入链接', '', function () {
      var u = urlIn.value.trim();
      if (!u) { clearShape(); return; }
      // JSON 直接读，图片走同源 / 允许跨域才读得到
      fetch(u).then(function (r) {
        if (/\.json(\?|$)/i.test(u)) return r.text().then(function (t) {
          if (applyShapeJSON(t)) refresh();
          else toast('JSON 格式不对：需要 {"points":[[x,y],…]}');
        });
        return r.blob().then(function (b) {
          var im = new Image();
          im.onload = function () {
            var rr = sampleImage(im);
            if (rr.err === 'cross') { toast('跨域受限：请用「上传本地图片」'); return; }
            if (!rr.pts || !rr.pts.length) { toast('没采样到有效像素'); return; }
            C.fire.pts = rr.pts;
            C.fire.url = u;
            update(function (X) { X.fire.pts = rr.pts; X.fire.url = u; });
            refresh();
            apply('fire');
            toast('形状已应用');
          };
          im.onerror = function () { toast('图片读取失败'); };
          im.src = URL.createObjectURL(b);
        });
      }).catch(function () { toast('链接载入失败（可能不允许跨域）'); });
    }));
    row.appendChild(fileLabel('上传本地图片 / HTML', 'image/*,.json,application/json,.html,text/html', function (f) {
      if (/\.json$/i.test(f.name) || (f.type || '').indexOf('json') >= 0) {
        var fr = new FileReader();
        fr.onload = function () {
          if (applyShapeJSON(fr.result)) refresh();
          else toast('JSON 格式不对：需要 {"points":[[x,y],…]}');
        };
        fr.readAsText(f);
        return;
      }
      if (/\.html?$/i.test(f.name) || (f.type || '').indexOf('html') >= 0) {
        var fh = new FileReader();
        fh.onload = function () {
          var hp = sampleHtmlShape(String(fh.result || ''));
          if (!hp || hp.length < 20) { toast('这个 HTML 里没找到可用的路径（需要 Path2D 或 <path d>）'); return; }
          C.fire.pts = hp;
          C.fire.url = '本地 HTML';
          update(function (X) { X.fire.pts = hp; X.fire.url = '本地 HTML'; });
          refresh();
          apply('fire');
          toast('已从 HTML 提取形状（' + hp.length + ' 个锚点）');
        };
        fh.readAsText(f);
        return;
      }
      var im = new Image();
      im.onload = function () {
        var rr = sampleImage(im);
        if (rr.err === 'cross') { toast('跨域受限：请本地上传'); return; }
        if (!rr.pts || !rr.pts.length) { toast('没采样到有效像素'); return; }
        C.fire.pts = rr.pts;
        C.fire.url = '本地图片';
        update(function (X) { X.fire.pts = rr.pts; X.fire.url = '本地图片'; });
        refresh();
        apply('fire');
        toast('形状已应用');
      };
      im.onerror = function () { toast('图片读取失败'); };
      im.src = URL.createObjectURL(f);
    }));
    m2.appendChild(row);

    var row2 = el('div', 'gs-row');
    function clearShape() {
      C.fire.pts = null;
      C.fire.url = '';
      update(function (X) { X.fire.pts = null; X.fire.url = ''; });
      urlIn.value = '';
      refresh();
      apply('fire');
      toast('已回到文字烟花');
    }
    row2.appendChild(btn('清除形状（回到文字）', 'ghost', clearShape));
    m2.appendChild(row2);
    m2.appendChild(st);
    m2.appendChild(cv);
    pane.appendChild(m2);
    refresh();
  }

  function applyShapeJSON(text) {
    var j;
    try { j = JSON.parse(text); } catch (e) { return false; }
    var pts = (j && (j.points || j.pts)) || (Array.isArray(j) ? j : null);
    if (!Array.isArray(pts) || !pts.length) return false;
    var clean = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (Array.isArray(p) && p.length >= 2 && isFinite(p[0]) && isFinite(p[1])) clean.push([Number(p[0]), Number(p[1])]);
    }
    if (!clean.length) return false;
    update(function (X) { X.fire.pts = clean; X.fire.url = 'JSON'; });
    apply('fire');
    return true;
  }

  function resetFire() {
    update(function (X) { X.fire = { text: '', url: '', pts: null }; });
    apply('fire');
    toast('烟花已恢复默认');
  }

  /* ---------------- 05 结束页 ---------------- */
  function buildEnd(pane) {
    var C = readCustom();
    var m = mod('01', '结束页两排文字', '蛋糕虚化后', '影响：蛋糕虚化之后浮出来的那两行字。');
    m.appendChild(field({
      label: '第一排', max: 30, value: C.end.r1 || '', ph: '2026.12.05 · 五周年快乐',
      onInput: function (v) { C.end.r1 = v.trim(); update(function (X) { X.end.r1 = v.trim(); }); apply('end'); }
    }));
    m.appendChild(field({
      label: '第二排（留空只显示一排）', max: 30, value: C.end.r2 || '', ph: '',
      onInput: function (v) { C.end.r2 = v.trim(); update(function (X) { X.end.r2 = v.trim(); }); apply('end'); }
    }));
    pane.appendChild(m);
  }

  function resetEnd() {
    update(function (X) { X.end = { r1: '', r2: '' }; });
    apply('end');
    toast('结束页已恢复默认');
  }

  var BUILDERS = {
    tree: buildTree,
    card: buildCard,
    cake: buildCake,
    fire: buildFire,
    end: buildEnd
  };
  var RESETS = {
    tree: resetTree,
    card: resetCard,
    cake: resetCake,
    fire: resetFire,
    end: resetEnd
  };

  /* ---------------- 预览数据：给定制中心画实时小样 ---------------- */
  function previewFor(id) {
    if (id === 'tree') {
      var g = readTree();
      return {
        en: g.msg || 'Merry Christmas',
        zh: g.to ? '致 ' + g.to : '写给谁？',
        sub: g.from ? '—— ' + g.from : ''
      };
    }
    if (id === 'fire') {
      var Cf = readCustom();
      return { en: 'FIREWORK', zh: (Cf.fire && Cf.fire.text) || '抽卡烟花文字', sub: '撕开第一张卡时炸开' };
    }
    if (id === 'cake') {
      var Cc = readCustom();
      return { en: 'HAPPY ANNIVERSARY', zh: (Cc.cake && Cc.cake.r1) || '第一行', sub: (Cc.cake && Cc.cake.r2) || '' };
    }
    if (id === 'end') {
      var Ce = readCustom();
      return { en: 'THE END · THANK YOU', zh: (Ce.end && Ce.end.r1) || '第一行', sub: (Ce.end && Ce.end.r2) || '' };
    }
    if (id === 'card') {
      var Ck = readCustom();
      var c0 = (Ck.cards && Ck.cards[0]) || {};
      return {
        en: c0.badge ? 'SR · ' + c0.badge : 'SR',
        zh: c0.a || '卡面第一行',
        sub: c0.b || '卡面第二行'
      };
    }
    return null;
  }

  /* ---------------- 内容包冷启动 ----------------
     别人的浏览器第一次打开时 localStorage 是空的，光把 content-pack.js 拷过去没用。
     这里在缺键时把内容包里带的那份写一次，之后一切按 localStorage 走（用户改了不会被覆盖）。 */
  (function seedFromPack() {
    var P = null;
    try { P = window.__CONTENT_PACK || null; } catch (e) { P = null; }
    if (!P || typeof P !== 'object') return;

    try {
      if (!localStorage.getItem(KEY) && P.custom && typeof P.custom === 'object') {
        var C = P.custom;
        // 卡面三张在 pack.cards 里也有一份，补进 imgs，保证定制中心的预览和卡包页一致
        if (P.cards && typeof P.cards === 'object') {
          C.imgs = C.imgs || {};
          if (P.cards.star && !C.imgs[0]) C.imgs[0] = P.cards.star;
          if (P.cards.path && !C.imgs[1]) C.imgs[1] = P.cards.path;
          if (P.cards.ssr && !C.imgs[2]) C.imgs[2] = P.cards.ssr;
        }
        localStorage.setItem(KEY, JSON.stringify(C));
      }
    } catch (e) { /* 存储不可用就算了，退回内置默认 */ }

    try {
      if (!localStorage.getItem(TREE_KEY) && P.gift && typeof P.gift === 'object') {
        localStorage.setItem(TREE_KEY, JSON.stringify(P.gift));
      }
    } catch (e) { /* 忽略 */ }

    try {
      if (localStorage.getItem(CODE_KEY) == null && typeof P.code === 'boolean') {
        localStorage.setItem(CODE_KEY, P.code ? '1' : '0');
      }
    } catch (e) { /* 忽略 */ }
  })();

  window.HubSections = {
    has: function (id) { return !!BUILDERS[id]; },
    previewFor: previewFor,
    // 圣诞场景里挂上：改完立刻应用到 3D 树 / 卡包页
    setAdapter: function (a) { A = a || null; },
    build: function (id, pane) {
      var fn = BUILDERS[id];
      if (!fn) return false;
      pane.innerHTML = '';
      fn(pane);
      return true;
    },
    reset: function (id) {
      var fn = RESETS[id];
      if (fn) fn();
    }
  };
})();
