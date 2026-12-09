/* ==========================================================================
   code-layer.js — 全局「代码背景」层
   --------------------------------------------------------------------------
   开启后屏幕左侧会出现当前项目的源码，半透明、缓慢向上滚动，铺在所有场景之下
   （视觉上像背景，实际用高 z-index + pointer-events:none 盖在 iframe 上面，
    否则圣诞 / 抽卡 / 蛋糕 那几层 iframe 会把它整个挡掉）。

   开关状态存 localStorage 的 wxn.tree.code（与圣诞页原来的 C 键共用同一个键），
   所以在任何一幕打开，切到别的幕也还开着。
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'wxn.tree.code';
  var SPEED = 16;          // px/s，慢到能看清但又不至于发呆
  var root = null;
  var track = null;
  var blockH = 0;
  var offset = 0;
  var raf = 0;
  var last = 0;
  var on = false;

  /* ---------------- 代码内容：真实函数 + 当前内容 ---------------- */
  function contentBlock() {
    var S = window.GlobalSettings;
    var s = S && S.get ? S.get() : null;
    var pack = window.__CONTENT_PACK || {};
    var home = (s && s.home) || pack.home || {};
    var photos = (s && s.photos) ? s.photos.length : 0;
    var cards = S && S.packCards ? S.packCards() : {};
    var q = function (v) { return JSON.stringify(v == null ? '' : v); };

    var head = [
      '/* ── content-pack.js ─────────────────────────────── */',
      'window.__CONTENT_PACK = {',
      '  home: {',
      '    zh:   ' + q(home.zh) + ',',
      '    en:   ' + q(home.en) + ',',
      '    btnT: ' + q(home.btnT) + ',',
      '    btnS: ' + q(home.btnS),
      '  },',
      '  theme: ' + q((s && s.theme) || pack.theme || 'romance') + ',',
      '  photos: ' + (photos ? photos + ' /* 张，重复铺满 870 */' : '[] /* 用默认图集 */') + ',',
      '  cards: {',
      '    star: ' + (cards.star ? "'data:image/*…'" : "''") + ',',
      '    path: ' + (cards.path ? "'data:image/*…'" : "''") + ',',
      '    ssr:  ' + (cards.ssr ? "'data:image/*…'" : "''"),
      '  }',
      '};',
      ''
    ];

    var body = [
      '/* ── recall-space.js ─────────────────────────────── */',
      '',
      '// 心形按弧长等距取样：按参数均匀取会全挤在左右尖端',
      'function heartAtArc(u) {',
      '  const target = u * HEART_ARC;',
      '  let lo = 0, hi = TAB.length - 1;',
      '  while (lo < hi) {',
      '    const mid = (lo + hi) >> 1;',
      '    if (TAB[mid][0] < target) lo = mid + 1;',
      '    else hi = mid;',
      '  }',
      '  return { x: TAB[lo][1], y: TAB[lo][2] };',
      '}',
      '',
      '// 爱心体积内取点：30% 贴边缘，其余按 bias 往边缘压',
      'function sampleHeartVolume(bias) {',
      '  const t = random() * Math.PI * 2;',
      '  const r = random() < 0.3',
      '    ? randomRange(0.92, 1)',
      '    : Math.pow(random(), bias);',
      '  const point = heartXY(t);',
      '  const boundary = heartBoundary(t);',
      '  const scale = getHeartWorldScale();',
      '  return new THREE.Vector3(',
      '    point.x * r * boundary * scale,',
      '    (point.y + 2.5) * r * boundary * scale,',
      '    (random() < 0.5 ? -1 : 1) * (CONFIG.space.hollow + random() * CONFIG.space.depth)',
      '  );',
      '}',
      '',
      '// 固定种子 PRNG：同一批照片每次打开排布一致',
      'function mulberry32(a) {',
      '  return function () {',
      '    a |= 0; a = (a + 0x6D2B79F5) | 0;',
      '    let t = Math.imul(a ^ (a >>> 15), 1 | a);',
      '    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;',
      '    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;',
      '  };',
      '}',
      '',
      '// 上传张数不足 870 时轮转铺满，再整体打散，避免 1,2,3,1,2,3',
      'async function buildCustomLibrary(urls) {',
      '  const entries = [];',
      '  for (const src of urls) {',
      '    const image = await loadImageSafe(src);',
      '    if (image) entries.push({ src, image });',
      '  }',
      '  if (!entries.length) return null;',
      '  const unique = entries.length;',
      '  const total = Math.max(unique, WALL_TOTAL);',
      '  const order = new Array(total);',
      '  for (let i = 0; i < total; i++) order[i] = i % unique;',
      '  const shuffle = mulberry32(20251225);',
      '  for (let i = total - 1; i > 0; i--) {',
      '    const j = Math.floor(shuffle() * (i + 1));',
      '    [order[i], order[j]] = [order[j], order[i]];',
      '  }',
      '  return { total, unique, order };',
      '}',
      '',
      '/* ── flower-heart.js ─────────────────────────────── */',
      '',
      '// 花瓣爆开：分两组，82% 炸开、18% 直接落雪',
      'explode() {',
      '  const now = performance.now() - this.startAt;',
      '  for (const p of this.petals) {',
      '    const a = Math.random() * Math.PI * 2;',
      '    const s = 1.6 + Math.random() * 3.4;',
      '    p.vx = Math.cos(a) * s;',
      '    p.vy = Math.sin(a) * s - 2.2;',
      '    p.grav = MIN * (0.52 + Math.random() * 0.30);',
      '    p.rain = Math.random() < 0.46;',
      '    p.spawn = p.rain ? 0.05 + Math.random() * 1.30 : 0;',
      '  }',
      '  this.explodeAt = now;',
      '}',
      '',
      '// 落到中线以下才变雪花，线上仍是花瓣',
      'const kSnow = snowGate > 0.001',
      '  ? snowGate * smooth(clamp01((y - (lineY - 14)) / 28))',
      '  : 0;',
      '',
      '/* ── 渲染循环 ────────────────────────────────────── */',
      '',
      'function tick(now) {',
      '  const dt = Math.min(0.05, (now - lastFrame) / 1000);',
      '  lastFrame = now;',
      '  elapsed += dt;',
      '  updateDecorations(elapsed);',
      '  updatePhotos(elapsed);',
      '  updateCamera(dt);',
      '  renderer.render(scene, camera);',
      '  state.raf = requestAnimationFrame(tick);',
      '}'
    ];

    return head.concat(body);
  }

  /* ---------------- DOM ---------------- */
  function buildBlock() {
    var lines = contentBlock();
    var frag = document.createDocumentFragment();
    for (var i = 0; i < lines.length; i++) {
      var line = document.createElement('div');
      line.className = 'gcl-line';
      var no = document.createElement('i');
      no.textContent = String(i + 1);
      line.appendChild(no);
      var code = document.createElement('span');
      code.textContent = lines[i] || ' ';
      line.appendChild(code);
      if (/^\s*(\/\*|\/\/|\*)/.test(lines[i])) line.classList.add('is-comment');
      else if (/^\s*(window|const|function|return|for|if|async)/.test(lines[i])) line.classList.add('is-key');
      frag.appendChild(line);
    }
    return frag;
  }

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'gsCodeLayer';
    root.className = 'gcl';
    root.setAttribute('aria-hidden', 'true');

    track = document.createElement('div');
    track.className = 'gcl-track';

    // 两份一模一样的，滚完一份正好接上，看不出接缝
    var a = document.createElement('div');
    a.className = 'gcl-block';
    a.appendChild(buildBlock());
    var b = document.createElement('div');
    b.className = 'gcl-block';
    b.appendChild(buildBlock());
    track.appendChild(a);
    track.appendChild(b);

    root.appendChild(track);
    document.body.appendChild(root);
  }

  function measure() {
    if (!track) return;
    var first = track.firstChild;
    blockH = first ? first.getBoundingClientRect().height : 0;
  }

  function tick(now) {
    if (!on) return;
    if (!last) last = now;
    var dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    offset += SPEED * dt;
    if (blockH > 0 && offset >= blockH) offset -= blockH;
    track.style.transform = 'translate3d(0,' + (-offset).toFixed(2) + 'px,0)';
    raf = requestAnimationFrame(tick);
  }

  function start() {
    build();
    if (!root) return;
    root.classList.add('is-on');
    measure();
    last = 0;
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function stop() {
    if (root) root.classList.remove('is-on');
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    last = 0;
  }

  /* ---------------- 对外 ---------------- */
  function set(value, silent) {
    on = !!value;
    if (on) start(); else stop();
    if (!silent) {
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* 忽略 */ }
    }
    window.dispatchEvent(new CustomEvent('anniv:code', { detail: { on: on } }));
    return on;
  }

  function read() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }

  // 圣诞 iframe 里按 C 或改设置 → 父页跟着变
  window.addEventListener('storage', function (event) {
    if (event.key !== KEY) return;
    set(event.newValue === '1', true);
  });

  // 内容改了（换了文字 / 照片）→ 代码里的 CONTENT 块要跟着变
  window.addEventListener('anniv:settings', function () {
    if (!on || !track) return;
    var keep = offset;
    track.innerHTML = '';
    var a = document.createElement('div'); a.className = 'gcl-block'; a.appendChild(buildBlock());
    var b = document.createElement('div'); b.className = 'gcl-block'; b.appendChild(buildBlock());
    track.appendChild(a); track.appendChild(b);
    offset = keep;
    measure();
  });

  window.addEventListener('resize', function () { if (on) measure(); });

  window.CodeLayer = {
    set: set,
    isOn: function () { return on; },
    refresh: function () { if (on) { set(true, true); } },
    mount: function () {
      build();
      if (read()) set(true, true);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { window.CodeLayer.mount(); });
  } else {
    window.CodeLayer.mount();
  }
})();
