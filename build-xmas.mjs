// 把「圣诞树与抽卡蛋糕原文件.html」改造成可被纪念页 iframe 承载的版本：
//  assets/xmas.html
//  1) 删除启动引导（点击点亮 / 有一棵圣诞树送给你 / 打开声音，效果更好）及其遮罩与样式
//  2) 不再调用 openGate()：加载即自动开演（视觉动画自动启动）
//  3) 新增宿主桥：xmas:ready / xmas:start / xmas:pause + ?preload=1 预加载（先不出画面）
//  4) 音频：仍然只在真实用户手势后初始化（浏览器策略），不硬来
// 源文件保持不动，随时可重跑本脚本。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, '圣诞树与抽卡蛋糕原文件.html');
const OUT = path.join(ROOT, 'assets', 'xmas.html');

let html = fs.readFileSync(SRC, 'utf8');
const before = html.length;

function cut(name, find, replace) {
  if (html.indexOf(find) === -1) throw new Error(`[xmas] 未找到：${name}`);
  html = html.replace(find, replace);
}

// 1) 启动引导标记
cut('gate markup', `<div id="gate" hidden>
  <p id="gateTitle">有一棵圣诞树送给你</p>
  <button class="btn btn-primary" id="btnStart" type="button">点击点亮</button>
  <small>打开声音，效果更好</small>
</div>

`, '');

// 2) 启动引导样式：从 `  #gate{` 切到 `@keyframes breathe{...}` 所在行末（含嵌套花括号，不能用 [^}]* ）
{
  const startMark = '\n  #gate{';
  const s = html.indexOf(startMark);
  if (s === -1) throw new Error('[xmas] 未找到 gate CSS 起始');
  const breatheAt = html.indexOf('  @keyframes breathe{', s);
  if (breatheAt === -1) throw new Error('[xmas] 未找到 @keyframes breathe');
  const lineEnd = html.indexOf('\n', breatheAt);
  if (lineEnd === -1) throw new Error('[xmas] breathe 行未闭合');
  const removed = html.slice(s, lineEnd);
  if (removed.includes('#custom{')) throw new Error('[xmas] gate CSS 切片越界');
  html = html.slice(0, s) + html.slice(lineEnd);
}

// 2.5) 页面描述里的「点击点亮」也一并去掉（不再有启动引导）
cut('meta description',
  `content="点击点亮：雪花、极光、烟花和一棵为你亮起的圣诞树。"`,
  `content="雪花、极光、烟花和一棵为你亮起的圣诞树。"`);


// 3) gate 元素换成空壳，所有 gate.hidden 守卫照常成立
cut('gate ref', `const gate = document.getElementById('gate');`,
  `const gate = { hidden: true };   // 启动引导已移除：保留空壳，所有 gate.hidden 守卫照常成立`);

// 4) 启动按钮监听
cut('btnStart listener', `field('btnStart').addEventListener('click', startShow);\n\n`, '');

// 5) 不再进引导页
cut('boot gate call', `  refreshGreeting();
  if (!params.has('t') && !params.has('autoplay')) openGate();
  render(clockT);`,
  `  refreshGreeting();
  render(clockT);`);

// 6) gateTitle 已不存在，避免死代码抛错
cut('gateTitle in openGate',
  `  field('gateTitle').textContent = GIFT.to ? \`\${GIFT.to}，有一棵圣诞树送给你\` : '有一棵圣诞树送给你';`,
  `  const gateTitleEl = field('gateTitle');
  if (gateTitleEl) gateTitleEl.textContent = GIFT.to ? \`\${GIFT.to}，有一棵圣诞树送给你\` : '有一棵圣诞树送给你';`);
cut('gateTitle in setGift',
  `    if (!gate.hidden) field('gateTitle').textContent = GIFT.to ? \`\${GIFT.to}，有一棵圣诞树送给你\` : '有一棵圣诞树送给你';`,
  `    if (!gate.hidden && field('gateTitle')) field('gateTitle').textContent = GIFT.to ? \`\${GIFT.to}，有一棵圣诞树送给你\` : '有一棵圣诞树送给你';`);

// 6.5) openGate 整个函数已无调用方，清成空实现：既不留引导文案，也避免误调用把画面停住
cut('openGate body',
  `function openGate() {
  stopMusic();
  gate.hidden = false;
  ui.classList.add('is-hidden');
  const gateTitleEl = field('gateTitle');
  if (gateTitleEl) gateTitleEl.textContent = GIFT.to ? \`\${GIFT.to}，有一棵圣诞树送给你\` : '有一棵圣诞树送给你';
  playing = false;
  clockT = 0;
}`,
  `function openGate() {
  // 启动引导已整体移除：保留空实现，外部若仍调用也不会把画面停住
}`);
cut('gateTitle in setGift 2',
  `    if (!gate.hidden && field('gateTitle')) field('gateTitle').textContent = GIFT.to ? \`\${GIFT.to}，有一棵圣诞树送给你\` : '有一棵圣诞树送给你';`,
  `    // 启动引导已移除：不再更新引导标题`);

// 7) 宿主桥 + 循环控制 + 音频手势兜底
const bridge = `/* ---------- 宿主桥（由纪念页 iframe 承载时使用） ---------- */
const PRELOAD = params.has('preload');
let loopOn = false;
let showStarted = false;

function startLoop() {
  if (loopOn) return;
  loopOn = true;
  requestAnimationFrame((now) => { lastNow = now; frame(now); });
}

function notifyParent(msg) {
  if (window.parent && window.parent !== window) {
    try { window.parent.postMessage(msg, '*'); } catch (e) { /* 跨域宿主 */ }
  }
}

// 浏览器只允许真实手势后出声：先挂一次性监听，用户一碰就把 AudioContext 拉起来
let audioArmed = false;
function armAudio() {
  if (!sound.on || audioArmed) return;
  audioArmed = true;
  const kick = () => {
    ['pointerdown', 'keydown', 'touchstart'].forEach((t) => document.removeEventListener(t, kick, true));
    if (sound.on) initAudio();
  };
  ['pointerdown', 'keydown', 'touchstart'].forEach((t) => document.addEventListener(t, kick, true));
}

window.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object' || typeof data.type !== 'string') return;
  if (data.type === 'xmas:start') {
    if (!showStarted) { showStarted = true; startShow(); }   // 只认第一次，重复指令不重置进度
    startLoop();
  } else if (data.type === 'xmas:pause') { playing = false; }
});

`;
cut('bridge', `async function boot() {`, bridge + `async function boot() {`);

// 8) boot 收尾：通知宿主、按需启动循环
cut('boot tail',
  `  setTimeout(prepareMusic, 60);                              // after the first picture is up
  requestAnimationFrame((now) => { lastNow = now; frame(now); });
}`,
  `  setTimeout(prepareMusic, 60);                              // after the first picture is up
  notifyParent({ type: 'xmas:ready', preload: PRELOAD });
  armAudio();
  if (!PRELOAD) startLoop();                                  // 预加载时先停在第一帧，等宿主喊开始
}`);

// 9) __tree.start 连循环一起拉起
cut('tree.start', `  start: startShow,`, `  start: () => { startShow(); startLoop(); },`);

// 10) 音频：有用户激活就直接建上下文，否则等第一次手势
cut('startShow audio',
  `  if (sound.on) initAudio();                                 // browsers only allow sound after a tap`,
  `  if (sound.on) {                                            // browsers only allow sound after a tap
    if (navigator.userActivation && navigator.userActivation.isActive) initAudio();
    else armAudio();
  }`);

// 11) 注入全站设置 + 行为补丁（样式与脚本都是独立文件，改它们不用动这个脚本）
function insertBeforeLast(mark, text, label) {
  const at = html.lastIndexOf(mark);
  if (at === -1) throw new Error(`[xmas] 未找到 ${label || mark}`);
  html = html.slice(0, at) + text + html.slice(at);
}

insertBeforeLast('</head>',
  '  <link rel="stylesheet" href="global-settings.css">\n' +
  '  <link rel="stylesheet" href="xmas-patch.css">\n' +
  // 内容包必须在所有 inline 脚本之前就位：卡包 iframe 由 requestIdleCallback 触发，
  // 放 body 末尾会跟它抢时序，卡牌图可能来不及注入
  '  <script src="content-pack.js"></script>\n' +
  // 「抽卡首页」标题模块：圣诞页这一侧的定制中心也要用它，不然面板是空壳
  '  <script src="stage-title.js"></script>\n' +
  // 音频：先判断能不能直接用父页那个引擎；拿不到（file:// 跨源）就打标记走消息桥
  '  <script>(function(){try{if(window.top!==window){' +
    'if(window.top.__globalAudio){window.__globalAudio=window.top.__globalAudio;}else{window.__AUDIO_NEEDS_BRIDGE=1;}' +
    '}}catch(e){window.__AUDIO_NEEDS_BRIDGE=1;}})();</script>\n' +
  '  <script src="global-audio.js"></script>\n' +
  // 鼠标动效 + 统一点击音效：父页 / 圣诞页 / 卡包页各挂一份，靠 localStorage 同一份开关同步
  '  <script src="mouse-fx.js"></script>\n' +
  // 定制中心：与父页共用同一份实现（hub-core 管注册表/渲染/预览，hub-sections 管后五页内容）
  '  <script src="hub-sections.js"></script>\n' +
  '  <script src="hub-core.js"></script>\n', 'head 结束');
insertBeforeLast('</body>',
  '  <script src="global-settings.js"></script>\n' +
  '  <script src="xmas-patch.js"></script>\n', 'body 结束');

// 12) 定制中心：圣诞页原来有一整套内联实现（SECTIONS 注册表 + 5 个分区面板 + 渲染循环），
//     和 global-settings.js 里那套各写各的，于是改一边忘一边。
//     现在两边都用 hub-core.js + hub-sections.js，这里把内联那套整段换成一个 mount 调用。
{
  const startMark = "var GA = window.__globalAudio;\n  var frame = document.getElementById('cakeFrame');";
  const s0 = html.indexOf(startMark);
  if (s0 === -1) throw new Error('[xmas] 未找到定制中心内联脚本');
  const openIdx = html.lastIndexOf('(function () {', s0);
  if (openIdx === -1) throw new Error('[xmas] 未找到定制中心 IIFE 起点');

  const endMark = 'window.__openHub = open;\n})();';
  const e0 = html.indexOf(endMark, s0);
  if (e0 === -1) throw new Error('[xmas] 未找到定制中心 IIFE 终点');
  const endIdx = e0 + endMark.length;

  const replacement = `(function () {
    if (!window.HubCore) return;
    window.__openHub = function (id) {
      window.__hub.open(id);
    };
    window.__hub = window.HubCore.mount({
      wrap: document.getElementById('hubWrap'),
      tabsEl: document.getElementById('hubTabs'),
      bodyEl: document.getElementById('hubBody'),
      noteEl: document.getElementById('hubNote'),
      closeBtn: document.getElementById('hubClose'),
      scrim: document.getElementById('hubScrim'),
      resetBtn: document.getElementById('hubReset'),
      tabClass: 'hub-tab',
      onOpen: function () { try { window.__globalAudio.tick(1244); } catch (e) {} },
      onClose: function () { try { window.__globalAudio.tick(988); } catch (e) {} },
      onTab: function () { try { window.__globalAudio.tick(1244); } catch (e) {} },
      onReset: function () { try { window.__globalAudio.tick(988); } catch (e) {} },
      onEscape: function () { if (window.__closeSettings) window.__closeSettings(); }
    });
  })();`;

  html = html.slice(0, openIdx) + replacement + html.slice(endIdx);
}

// 12.2) 设置面板里「定制中心」那一行的副标题：原来只写了后半段的几个场景，
//       前后两套面板文案不一致，统一成同一句
{
  const old = '<b>定制中心</b><small>圣诞树 · 卡牌 · 蛋糕 · 烟花 · 结束页</small>';
  const neu = '<b>定制中心</b><small>首页到结束页 · 八幕通用</small>';
  if (html.includes(old)) html = html.split(old).join(neu);
}

// 12.3) 设置面板统一：圣诞页原来自带一整套（#glassSettings / #glassPanel + 内联脚本 +
//       自己的 #hubWrap 定制中心），和 global-settings.js 那份长得不一样。
//       这里把它整套删掉，改由 global-settings.js 的 mountHost() 在圣诞页里挂同一份。
{
  // a) 删自带设置面板的 DOM
  const a1 = html.indexOf('<button id="glassSettings"');
  const b1 = html.indexOf('<div id="hubWrap"');
  if (a1 === -1 || b1 === -1 || b1 < a1) throw new Error('[xmas] 未找到自带设置面板 DOM');
  html = html.slice(0, a1) + html.slice(b1);

  // b) 删自带设置面板的脚本（整段 <script>…</script>）
  const mark = 'liquid glass settings panel';
  const mi = html.indexOf(mark);
  if (mi === -1) throw new Error('[xmas] 未找到自带设置面板脚本');
  const s1 = html.lastIndexOf('<script>', mi);
  const e1 = html.indexOf('</script>', mi);
  if (s1 === -1 || e1 === -1) throw new Error('[xmas] 自带设置面板脚本边界异常');
  html = html.slice(0, s1) + html.slice(e1 + '</script>'.length);

  // c) 删自带定制中心的 DOM（#hubWrap 整块）
  const a3 = html.indexOf('<div id="hubWrap"');
  if (a3 === -1) throw new Error('[xmas] 未找到自带定制中心 DOM');
  const b3 = html.indexOf('<script', a3);
  if (b3 === -1) throw new Error('[xmas] 自带定制中心 DOM 边界异常');
  html = html.slice(0, a3) + html.slice(b3);

  // d) 删挂在 #hubWrap 上的那段 mount 脚本（整段 <script>…</script>）
  const m4 = html.indexOf('window.__openHub = function');
  if (m4 !== -1) {
    const s4 = html.lastIndexOf('<script>', m4);
    const e4 = html.indexOf('</script>', m4);
    if (s4 !== -1 && e4 !== -1) html = html.slice(0, s4) + html.slice(e4 + '</script>'.length);
  }

  // e) 音效开关要写存储：自带那套只改内存，父页不知道
  const oldSfx = 'function setSfx(on) {\n    sfxOn = !!on;';
  if (html.includes(oldSfx)) {
    html = html.replace(oldSfx,
      'function setSfx(on) {\n    sfxOn = !!on;\n' +
      "    try { localStorage.setItem('wxn.sfx', sfxOn ? '1' : '0'); } catch (e) {}");
  }
}

// 12.4) 音频统一：删掉圣诞页内联的那套 __globalAudio，改成用 global-audio.js，
//       并且在被父页 iframe 嵌入时，直接把 window.__globalAudio 指向父页那一个。
//       这样首页放着的音乐进圣诞树不会断、也不会变成两份在同时播。
{
  const mark = 'global audio: user-provided background music';
  const mi = html.indexOf(mark);
  if (mi === -1) throw new Error('[xmas] 未找到内联音频脚本');
  const s1 = html.lastIndexOf('<script>', mi);
  const e1 = html.indexOf('</script>', mi);
  if (s1 === -1 || e1 === -1) throw new Error('[xmas] 内联音频脚本边界异常');

  // 代理判定已经提前到 head（必须早于 global-audio.js），这里只删掉内联那份旧实现
  const proxy = '';

  html = html.slice(0, s1) + proxy + html.slice(e1 + '</script>'.length);
}

// 13) 卡包页（base64 内嵌）暴露当前场景名：stage=抽卡 / cake=蛋糕//     父层据此决定「返回上一幕」是回到圣诞树还是回到抽卡。
function patchCakeStage() {
  const match = html.match(/<script id="cakeB64" type="text\/plain">([\s\S]*?)<\/script>/);
  if (!match) throw new Error('[xmas] 未找到 cakeB64');
  let decoded = Buffer.from(match[1].trim(), 'base64').toString('utf8');
  if (!decoded.includes('window.__ccStage')) {
    const anchor = 'iv();})();';
    const at = decoded.lastIndexOf(anchor);
    if (at === -1) throw new Error('[xmas] 卡包页未找到注入锚点');
    decoded = decoded.slice(0, at) + 'window.__ccStage=function(){return lr;};' + decoded.slice(at);
  }
  if (!decoded.includes('window.__ccStage')) throw new Error('[xmas] __ccStage 注入失败');

  // 结束页「从头再看一遍」原本是 location.reload()：只重载卡包 iframe，等于又回到开卡包。
  // 改成上报宿主（卡包页 → xmas.html → 顶层），由顶层退回最开头的首页。
  const replayOld = 'var Af=n=>{n.stopPropagation(),location.reload()};';
  const replayNew = 'var Af=n=>{n.stopPropagation();try{if(parent&&parent!==window){parent.postMessage({type:"xmas:replay-home"},"*");return;}}catch(e){}location.reload();};';
  if (decoded.includes(replayOld)) {
    decoded = decoded.replace(replayOld, replayNew);
  } else if (!decoded.includes('xmas:replay-home')) {
    throw new Error('[xmas] 卡包页未找到「从头再看一遍」的处理逻辑');
  }

  // 烟花形状：原来只认 image/* 和 .json。用户拿生成器导出的 .html 上传时，
  // 会被当图片塞进 new Image()，必然 onerror，然后静默回退成文字烟花 —— 看着就是「没反应」。
  // 这里让卡包页也认 HTML：抠出 new Path2D('…') 与 <path d="…">，用 SVG 量长度、均匀采样。
  const shapeAcceptOld = 'accept="image/*,.json,application/json" id="ccShapeFile"';
  const shapeAcceptNew = 'accept="image/*,.json,application/json,.html,text/html" id="ccShapeFile"';
  if (decoded.includes(shapeAcceptOld)) {
    decoded = decoded.replace(shapeAcceptOld, shapeAcceptNew);
  } else if (!decoded.includes('id="ccShapeFile"')) {
    throw new Error('[xmas] 卡包页未找到烟花上传控件');
  }

  const shapePickRe = /(\r?\n[ \t]*var im = new Image\(\);\r?\n[ \t]*im\.onload = function \(\) \{\r?\n[ \t]*var r = sampleImage\(im\);)/;
  if (shapePickRe.test(decoded)) {
    const htmlBranch = '\n' +
      '        if (/\\.html?$/i.test(f.name) || (f.type || "").indexOf("html") >= 0) {\n' +
      '          var fh = new FileReader();\n' +
      '          fh.onload = function () {\n' +
      '            var hp = sampleHtmlShape(String(fh.result || ""));\n' +
      '            if (!hp || hp.length < 20) { toast("这个 HTML 里没找到可用的路径（需要 Path2D 或 <path d>）"); return; }\n' +
      '            C.fire.pts = hp; C.fire.url = "本地 HTML"; save(); applyCards(); setStatus();\n' +
      '            toast("已从 HTML 提取形状（" + hp.length + " 个锚点）");\n' +
      '          };\n' +
      '          fh.readAsText(f);\n' +
      '          return;\n' +
      '        }';
    decoded = decoded.replace(shapePickRe, htmlBranch + '$1');
  } else if (!decoded.includes('sampleHtmlShape')) {
    throw new Error('[xmas] 卡包页未找到烟花上传处理逻辑');
  }

  if (!decoded.includes('function sampleHtmlShape')) {
    const shapeFn = [
      '  /* 从生成器导出的 HTML 里抠路径：new Path2D(…) / <path d="…">，按弧长均匀采样后等比塞进烟花画布 */',
      '  function sampleHtmlShape(text) {',
      '    var ds = [], re1 = /new\\s+Path2D\\s*\\(\\s*([\'"`])([\\s\\S]*?)\\1\\s*\\)/g, m1;',
      '    while ((m1 = re1.exec(text))) if (m1[2] && m1[2].length > 8) ds.push(m1[2]);',
      '    var re2 = /<path\\b[^>]*?\\bd\\s*=\\s*([\'"])([\\s\\S]*?)\\1/gi, m2;',
      '    while ((m2 = re2.exec(text))) if (m2[2] && m2[2].length > 8) ds.push(m2[2]);',
      '    if (!ds.length) return null;',
      '    var NS = "http://www.w3.org/2000/svg";',
      '    var svg = document.createElementNS(NS, "svg");',
      '    svg.setAttribute("width", "1"); svg.setAttribute("height", "1");',
      '    svg.style.cssText = "position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;";',
      '    document.body.appendChild(svg);',
      '    var els = [], lens = [], total = 0;',
      '    for (var i = 0; i < ds.length; i++) {',
      '      var p = document.createElementNS(NS, "path");',
      '      try { p.setAttribute("d", ds[i]); } catch (e) { continue; }',
      '      svg.appendChild(p);',
      '      var L = 0;',
      '      try { L = p.getTotalLength(); } catch (e) { L = 0; }',
      '      if (L > 2 && isFinite(L)) { els.push(p); lens.push(L); total += L; }',
      '    }',
      '    if (!total) { document.body.removeChild(svg); return null; }',
      '    var budget = 6000, raw = [];',
      '    for (var k = 0; k < els.length; k++) {',
      '      var n = Math.max(24, Math.round(budget * lens[k] / total));',
      '      for (var j = 0; j < n; j++) {',
      '        var pt = els[k].getPointAtLength(lens[k] * (j + 0.5) / n);',
      '        raw.push([pt.x, pt.y]);',
      '      }',
      '    }',
      '    document.body.removeChild(svg);',
      '    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;',
      '    for (var q = 0; q < raw.length; q++) {',
      '      var x = raw[q][0], y = raw[q][1];',
      '      if (x < minX) minX = x; if (x > maxX) maxX = x;',
      '      if (y < minY) minY = y; if (y > maxY) maxY = y;',
      '    }',
      '    var bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);',
      '    var s = Math.min(SHAPE_W * 0.94 / bw, SHAPE_H * 0.94 / bh);',
      '    var ox = (SHAPE_W - bw * s) / 2, oy = (SHAPE_H - bh * s) / 2, out = [];',
      '    for (var w = 0; w < raw.length; w++) {',
      '      out.push([Math.round(ox + (raw[w][0] - minX) * s), Math.round(oy + (raw[w][1] - minY) * s)]);',
      '    }',
      '    return out;',
      '  }',
      ''
    ].join('\n');
    const drawAnchor = '  function drawShape(cv, pts) {';
    const at2 = decoded.indexOf(drawAnchor);
    if (at2 === -1) throw new Error('[xmas] 卡包页未找到 drawShape');
    decoded = decoded.slice(0, at2) + shapeFn + decoded.slice(at2);
  }
  if (!decoded.includes('function sampleHtmlShape')) throw new Error('[xmas] sampleHtmlShape 注入失败');

  // ---------------- 形状点云上限：控制每帧绘制调用数 ----------------
  // 实测（1416×745，软件光栅）：单次 fill/stroke 约 5µs，6000 点形状（每点 1 条尾迹 + 1 个弹头）
  // 单帧要 100~340ms。按点数均匀抽样到上限后，轮廓点间距仍小于光点直径，形状不变，
  // 但每帧绘制调用数降到三分之一以下。
  if (!decoded.includes('__FX_CAP')) {
    const capHelper =
      '/*__FX_CAP*/window.__FX_CAP=function(a,m){' +
      'if(!a||!a.length||a.length<=m)return a;' +
      'var o=[],st=a.length/m;for(var i=0;i<m;i++)o.push(a[(i*st)|0]);return o};';
    const jtDef = 'var Jt={t0:-1,rk:[],sp:[],gl:[],done:{},name:null};';
    if (!decoded.includes(jtDef)) throw new Error('[xmas] 未找到 Jt 定义');
    decoded = decoded.replace(jtDef, capHelper + jtDef);

    // 只对「形状模式」抽样；文字模式保持原样，避免改变字形密度
    const startOld = 'Jt.name=Wx()';
    const startNew = 'Jt.name=(window.__SHAPE_PTS&&window.__SHAPE_PTS.length)?window.__FX_CAP(Wx(),2000):Wx()';
    if (!decoded.includes(startOld)) throw new Error('[xmas] 未找到 Jt.start 取样');
    decoded = decoded.replace(startOld, startNew);
  }

  // 烟花拼字有两套：Jt（第一张卡 fx:"fire"）和 Ve/Hx（其余卡的天幕烟花）。
  // Jt 走 Wx()，本来就优先用 __SHAPE_PTS；但 Hx() 只认文字，用户传了形状，
  // 后面几张卡的烟花照样拼出文字 —— 这就是「传了形状还是文字」的另一半原因。
  // 这里让 Hx() 也优先吐形状点云，并在 Gx() 里关掉文字底衬（fs=0 表示形状模式）。
  if (!decoded.includes('__SHAPE_PTS_HX')) {
    const hxHead = 'function Hx(){';
    const hxAt = decoded.indexOf(hxHead);
    if (hxAt === -1) throw new Error('[xmas] 卡包页未找到天幕烟花取样函数 Hx');
    const shapeGuard =
      'function Hx(){/*__SHAPE_PTS_HX*/' +
      'if(window.__SHAPE_PTS&&window.__SHAPE_PTS.length){' +
      'var _sp=window.__SHAPE_PTS.map(function(h){return[h[0],h[1]]});' +
      '_sp=window.__FX_CAP?window.__FX_CAP(_sp,2000):_sp;' +
      'return{pts:_sp,edges:[],W0:900,H0:260,fs:0,tw:_sp.map(function(){return it()*6})}}';
    decoded = decoded.slice(0, hxAt) + shapeGuard + decoded.slice(hxAt + hxHead.length);

    // 文字底衬：有形状时不要再把字画出来
    const underOld = 'd>.01&&(P.save(),P.font=';
    const underNew = 'd>.01&&Ve.pts.fs>0&&(P.save(),P.font=';
    if (!decoded.includes(underOld)) throw new Error('[xmas] 卡包页未找到烟花文字底衬');
    decoded = decoded.replace(underOld, underNew);

    // 节奏：保持原始 p=1.7/o.length（整幅形状约 1.7s 点亮完）。
    // 之前误改成 min(o.length,320)，导致 6000 点形状要 32 秒才点亮完，已回退。
  }

  // ---------------- 烟花性能：逐点绘制 + 按样式分桶（不做 Path2D 大合并） ----------------
  // 实测结论（1416×745，6000 点形状，真机 headless 软件光栅）：
  //   原始写法：单帧 90~366ms，2.7~11fps，粒子峰值 1.3 万
  //   合并成一条 Path2D：单帧仍 100~350ms —— 反而更差
  //   逐点绘制 + 分桶：见下方实测
  // 关键原因：把上千个互相重叠的圆/线段塞进同一条 Path2D，光栅化时每条扫描线都要
  // 处理上万条重叠边，代价是平方级；而逐点绘制每个小圆的面积是常数。
  // 另一处开销是每次绘制都重新解析 rgba() 颜色字符串，所以先按「颜色 × 透明度档」分桶，
  // 每桶只设一次 strokeStyle / fillStyle。
  if (!decoded.includes('__FX_BATCH')) {
    const jtStart = 'let l=Math.min(t,.05);P.lineCap="round";for(let u=Jt.sp.length-1;u>=0;u--){';
    const jtEnd = 'P.globalCompositeOperation="source-over";let c=ct("#sky-cap")';
    const a1 = decoded.indexOf(jtStart);
    const b1 = decoded.indexOf(jtEnd, a1);
    if (a1 === -1 || b1 === -1) throw new Error('[xmas] 未找到粒子绘制循环');

    const jtNew =
      '/*__FX_BATCH*/let l=Math.min(t,.05);P.lineCap="round";P.lineJoin="round";' +
      'var _jb={},_jbl=[];' +
      'for(let u=Jt.sp.length-1;u>=0;u--){let h=Jt.sp[u];' +
      'if(h.age+=l,h.age>h.life){Jt.sp.splice(u,1);continue}' +
      'if(h.h.push([h.x,h.y]),h.h.length>h.trail&&h.h.shift(),h.tx!==void 0&&h.age>h.dl)' +
      'if(h.age<2.7){let p=1-Math.pow(6e-4,l);h.x+=(h.tx-h.x)*p,h.y+=(h.ty-h.y)*p,h.vx=0,h.vy=0}' +
      'else h.vy+=5*r*l,h.x+=h.vx*l,h.y+=h.vy*l;' +
      'else{let _=Math.pow(h.drag,l);h.vx*=_,h.vy*=_,h.vy+=h.g*l,h.x+=h.vx*l,h.y+=h.vy*l}' +
      'let f=h.age/h.life,m=f<.6?1:1-(f-.6)/.4;' +
      'f>.55&&h.tx===void 0&&(m*=.55+.45*(Math.sin(n*40+h.tw*7)>-.2?1:.1)),' +
      'h.tx!==void 0&&(m*=.8+.2*Math.sin(n*9+h.tw)),m*=o;' +
      'let g=h.age<h.hot?"255,250,240":h.c,qi=m<=0?0:(m>=1?8:(m*8)|0),key=g+"|"+qi,B=_jb[key];' +
      'if(!B){B=_jb[key]={c:g,a:(qi+.5)/8,ps:[],w:0,n:0};_jbl.push(B)}' +
      'B.w+=h.r;B.n++;B.ps.push(h);' +
      'if(h.ck&&f>.62){h.ck=!1;for(let _=0;_<3;_++){let p=it()*7,d=(3+it()*5)*r;' +
      'go({x:h.x,y:h.y,vx:Math.cos(p)*d,vy:Math.sin(p)*d,life:.25+it()*.2,c:"255,250,235",r:.1*r,g:4*r,drag:.2,trail:2,hot:0,tw:it()*6})}}}' +
      'for(let i=0;i<_jbl.length;i++){let B=_jbl[i],ps=B.ps;' +
      'P.strokeStyle="rgba("+B.c+","+(B.a*.34)+")";P.fillStyle="rgba("+B.c+","+B.a+")";' +
      'P.lineWidth=B.w/B.n*.9;' +
      'for(let j=0;j<ps.length;j++){let h=ps[j],_h=h.h;' +
      'if(_h.length>1&&!(h.tx!==void 0&&Math.abs(h.x-h.tx)<1&&Math.abs(h.y-h.ty)<1)){' +
      'var _dx=h.x-_h[0][0],_dy=h.y-_h[0][1],_dd=Math.sqrt(_dx*_dx+_dy*_dy)||1,_k=Math.min(1,24/_dd);' +
      'P.beginPath();P.moveTo(h.x-_dx*_k,h.y-_dy*_k);P.lineTo(h.x,h.y);P.stroke()}' +
      'P.beginPath();P.arc(h.x,h.y,h.r*(h.tx!==void 0?1.15:1),0,7);P.fill()}}';
    decoded = decoded.slice(0, a1) + jtNew + decoded.slice(b1);

    // 天幕烟花：形状模式同样改成逐点绘制。原来每个点每帧 3 个 arc + 1 个四角星（4 段曲线）
    // 全部塞进 3 条大 Path2D，光栅化代价同样随点数平方增长。
    // 这里按亮度 3 档分桶，每层每档只设一次 fillStyle，再逐点 arc + fill；
    // 四角星只给最亮一档（约 7% 的点），保留闪烁的「星芒」观感但省掉 93% 的曲线。
    const gxStart = '_.forEach(([T,b],v)=>{let R=r-v*p;';
    const gxEnd = 'P.globalCompositeOperation="source-over",ct("#sky-cap").style.opacity=';
    const a2 = decoded.indexOf(gxStart);
    const b2 = decoded.indexOf(gxEnd, a2);
    if (a2 === -1 || b2 === -1) throw new Error('[xmas] 未找到天幕烟花绘制循环');
    const gxOld = decoded.slice(a2, b2).replace(/,\s*$/, '');

    const gxNew =
      '(function(){if(Ve.pts.fs===0){' +
      'var _n=_.length,_lim=_n,_kk=Ve._kk,_ii=Ve._ii;' +
      'if(!_kk||_kk.length<_n){_kk=Ve._kk=new Uint8Array(_n);_ii=Ve._ii=new Float32Array(_n)}' +
      'for(var v=0;v<_n;v++){var T=_[v][0],b=_[v][1],R=r-v*p;if(R<0){_lim=v;break}' +
      'if(R<.05&&!Ve["b"+v]){Ve["b"+v]=1;if(v%6===0){Ge(T,b,3,["220,200,255","255,255,255"],.25,{g:0,size:.5,life:.6});if(v%18===0)ne.pop()}}' +
      'var w=1+1.6*Math.exp(-R*7),A=.75+.25*Math.sin(n*5+h[v]),I=.55*s*w*A;' +
      '_kk[v]=A<.84?0:(A<.93?1:2);_ii[v]=I}' +
      'for(var k=0;k<3;k++){P.fillStyle="rgba(198,168,255,"+(a*(.10+k*.05))+")";' +
      'for(var v=0;v<_lim;v++){if(_kk[v]!==k)continue;var I=_ii[v];P.beginPath();P.arc(_[v][0],_[v][1],I*5,0,7);P.fill()}}' +
      'for(var k=0;k<3;k++){P.fillStyle="rgba(214,190,255,"+(a*(.16+k*.07))+")";' +
      'for(var v=0;v<_lim;v++){if(_kk[v]!==k)continue;var I=_ii[v];P.beginPath();P.arc(_[v][0],_[v][1],I*2.8,0,7);P.fill()}}' +
      'for(var k=0;k<3;k++){P.fillStyle="rgba(255,255,255,"+(a*(.5+k*.2))+")";' +
      'for(var v=0;v<_lim;v++){if(_kk[v]!==k)continue;var I=_ii[v];P.beginPath();P.arc(_[v][0],_[v][1],I*1.9,0,7);P.fill()}}' +
      'P.fillStyle="rgba(255,255,255,"+(a*.5)+")";' +
      'for(var v=0;v<_lim;v++){if(_kk[v]!==2)continue;var T=_[v][0],b=_[v][1],_t=_ii[v]*1.7;' +
      'P.beginPath();P.moveTo(T,b-_t);P.quadraticCurveTo(T,b,T+_t,b);P.quadraticCurveTo(T,b,T,b+_t);' +
      'P.quadraticCurveTo(T,b,T-_t,b);P.quadraticCurveTo(T,b,T,b-_t);P.fill()}' +
      '}else{' + gxOld + '}})(),';
    decoded = decoded.slice(0, a2) + gxNew + decoded.slice(b2);
  }


  const encoded = Buffer.from(decoded, 'utf8').toString('base64');
  html = html.replace(match[0], '<script id="cakeB64" type="text/plain">' + encoded + '</script>');
}
patchCakeStage();

// 13.5) 卡牌图片：content-pack.js / 设置面板上传的 5 张图，注入到卡包页 <head>
//      卡面在卡包页里就是 5 个 <img id="im-*">，改 src 后所有渲染（background-image）下一帧就跟着变。
{
  const anchor = '  function loadCake() {';
  const at = html.indexOf(anchor);
  if (at === -1) throw new Error('[xmas] 未找到 loadCake');
  const helper = `  /* 卡牌图片：内容包或设置面板上传的 5 张图 */
  function currentCards() {
    var base = (window.__CONTENT_PACK && window.__CONTENT_PACK.cards) || {};
    var user = null;
    try { user = JSON.parse(localStorage.getItem('wxn.cards.v1') || 'null'); } catch (e) { user = null; }
    var out = {}, any = false;
    ['back', 'star', 'path', 'ssr', 'room'].forEach(function (k) {
      var v = (user && user[k]) || base[k] || '';
      out[k] = v;
      if (v) any = true;
    });
    return any ? out : null;
  }
  function currentTitle() {
    var user = null;
    try { user = JSON.parse(localStorage.getItem('wxn.stage.title') || 'null'); } catch (e) { user = null; }
    var pack = (window.__CONTENT_PACK && window.__CONTENT_PACK.stage) || {};
    return {
      zh: (user && user.zh) || pack.zh || '',
      en: (user && user.en) || pack.en || ''
    };
  }
  function withCards(src) {
    var cards = currentCards();
    var title = currentTitle();
    // 鼠标动效：卡包页是独立文档，收不到 xmas.html 的鼠标事件，所以也要挂一份。
    // 它自带 __cakeSfx（翻牌 / 抽卡都有声音），用 __MFX_NO_SFX 关掉这里的点击音，
    // 只保留彗尾与四芒星 —— 视觉统一，声音不打架。
    var fxBoot = '<script>window.__MFX_NO_SFX=1;<' + '/script>' +
      '<script src="mouse-fx.js"><' + '/script>';
    var inj = '';
    // 卡面走卡包页自己的 __CUSTOM.imgs（跟定制中心同一套，applyImages 会认），
    // 卡背 / 房间没有上传入口，直接换 <img> 的 src。
    var code = '(function(){var C=window.__CARDS||{};' +
      'var ls=null;try{ls=localStorage.getItem("wxn.custom.v2");}catch(e){}' +
      'if(!ls){if(!window.__CUSTOM)window.__CUSTOM={v:2,imgs:{}};' +
      'if(!window.__CUSTOM.imgs)window.__CUSTOM.imgs={};' +
      'if(C.star&&!window.__CUSTOM.imgs[0])window.__CUSTOM.imgs[0]=C.star;' +
      'if(C.path&&!window.__CUSTOM.imgs[1])window.__CUSTOM.imgs[1]=C.path;' +
      'if(C.ssr&&!window.__CUSTOM.imgs[2])window.__CUSTOM.imgs[2]=C.ssr;}' +
      'function a(){var m={back:"im-back",room:"im-room"};' +
      'for(var k in m){var e=document.getElementById(m[k]);if(e&&C[k])e.src=C[k];}}' +
      'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",a);else a();})();';
    if (cards) {
      var safe = JSON.stringify(cards).replace(/</g, String.fromCharCode(92) + 'u003c');
      inj += '<script>window.__CARDS=' + safe + ';' + code + '<' + '/script>';
    }

    if (title.zh || title.en) {
      var tSafe = JSON.stringify(title).replace(/</g, String.fromCharCode(92) + 'u003c');
      inj += '<script>window.__STAGE_TITLE=' + tSafe + ';(function(){function a(){' +
        'var t=window.__STAGE_TITLE||{};' +
        'var zh=document.querySelector("#st-title .zh"),en=document.querySelector("#st-title .en");' +
        'if(zh&&t.zh)zh.textContent=t.zh;if(en&&t.en)en.textContent=t.en;}' +
        'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",a);else a();})();<' + '/script>';
    }
    if (!inj) return src.replace('<head>', '<head>' + fxBoot);
    return src.replace('<head>', '<head>' + fxBoot + inj);
  }

`;
  html = html.slice(0, at) + helper + html.slice(at);

  const oldLoad = 'try { cakeSrc = decodeCake(); frame.srcdoc = cakeSrc; }';
  if (!html.includes(oldLoad)) throw new Error('[xmas] 未找到 loadCake 里的 srcdoc 赋值');
  html = html.replace(oldLoad, 'try { cakeSrc = decodeCake(); frame.srcdoc = withCards(cakeSrc); }');

  const oldReload = "frame.srcdoc = cakeSrc.replace('<head>', '<head>' + inj);";
  if (!html.includes(oldReload)) throw new Error('[xmas] 未找到 __reloadCake 里的 srcdoc 赋值');
  html = html.replace(oldReload, "frame.srcdoc = withCards(cakeSrc).replace('<head>', '<head>' + inj);");
}

// 收尾断言：三项启动引导必须彻底消失（连死代码里的文案都不留）
const leftovers = ['点击点亮', '有一棵圣诞树送给你', '打开声音'];
const found = leftovers.filter((t) => html.includes(t));
if (found.length) throw new Error('[xmas] 启动引导文案仍残留：' + found.join('、'));
if (html.includes('id="gate"') || html.includes('#gate{')) {
  throw new Error('[xmas] gate 标记或样式仍然存在');
}
if (html.includes('openGate();')) {
  throw new Error('[xmas] 仍在调用 openGate()');
}
if (html.includes('btnStart')) {
  throw new Error('[xmas] btnStart 事件监听仍然存在');
}

fs.writeFileSync(OUT, html);
console.log('xmas.html bytes', html.length, '（源', before, '）');
