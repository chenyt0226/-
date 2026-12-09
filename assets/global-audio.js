/* ==========================================================================
   global-audio.js — 全站共用音频（背景音乐 + 音效闸门）
   --------------------------------------------------------------------------
   与圣诞页里内联的 window.__globalAudio 保持同一套接口和同一份存储：
     localStorage  wxn.music.url / wxn.music.name / wxn.sfx
   所以在首页配好的音乐，进圣诞场景会接着放（圣诞页自己会读同样的键）。
   若页面上已经存在 __globalAudio（圣诞页），本文件直接让位，不覆盖。
   ========================================================================== */
(function () {
  'use strict';

  if (window.__globalAudio) return;

  var LS_URL = 'wxn.music.url';
  var LS_NAME = 'wxn.music.name';
  var LS_SFX = 'wxn.sfx';
  var LS_OFF = 'wxn.music.off';   // 用户主动「移除音乐」后别再回落到默认曲

  // 默认背景音乐：跟着本文件的目录走，index.html 与 assets/xmas.html 都能找对
  var BASE = '';
  try {
    var self = document.currentScript && document.currentScript.src;
    if (self) BASE = self.replace(/[^/]*$/, '');
  } catch (e) { BASE = ''; }
  var DEFAULT_URL = BASE ? (BASE + 'music/bgm.mp3') : 'assets/music/bgm.mp3';
  var DEFAULT_NAME = '五周年 · 背景音乐';

  // 被父页嵌入、且能拿到父页引擎时，本文件只是个「备胎」，不必再预载一遍音乐
  var PARENT_READY = false;
  try { PARENT_READY = window.top !== window && !!window.top.__globalAudio; } catch (e) { PARENT_READY = false; }
  // 跨源（file://）拿不到父页引擎时，本文件会被 xmas-patch 换成「消息桥」遥控器，
  // 这里就别再自己载一遍曲子 —— 否则就是两段音乐一起放
  var BRIDGE = !!window.__AUDIO_NEEDS_BRIDGE;

  var sfxOn = true;
  var audio = null;
  var objUrl = null;
  var trackName = '';
  var trackSrc = '';
  var playing = false;
  var failed = false;
  var listeners = [];

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* 无痕模式 */ } }

  function emit() {
    var snapshot = state();
    listeners.forEach(function (f) { try { f(snapshot); } catch (e) { /* ignore */ } });
    broadcast();
  }

  /* ---------------- 消息桥：跨源（file://）时子帧靠这个遥控 ----------------
     子帧里读不到 window.top.__globalAudio，就让子帧把命令 postMessage 过来，
     父页执行完再把状态广播回去。这样全站永远只有一个 <audio> 在响。 */
  var peers = [];
  function postState(target) {
    if (!target) return;
    try {
      target.postMessage({ __audio: 1, type: 'state', state: state(), sfxOn: sfxOn }, '*');
    } catch (e) { /* 对方已销毁 */ }
  }
  function broadcast() {
    for (var i = 0; i < peers.length; i++) postState(peers[i]);
  }
  window.addEventListener('message', function (event) {
    var d = event.data;
    if (!d || d.__audio !== 1 || d.type !== 'cmd') return;
    if (peers.indexOf(event.source) === -1) peers.push(event.source);
    try {
      if (d.cmd === 'toggle') toggle();
      else if (d.cmd === 'pause') pause();
      else if (d.cmd === 'resume') resume();
      else if (d.cmd === 'remove') remove();
      else if (d.cmd === 'default') useDefault();
      else if (d.cmd === 'volume') setVolume(Number(d.arg) || 0);
      else if (d.cmd === 'url') loadURL(d.arg);
      else if (d.cmd === 'file') loadFile(d.arg);
      else if (d.cmd === 'sfx') setSfx(!!d.arg);
      else if (d.cmd === 'tick') tick(d.arg);
    } catch (e) { /* 忽略 */ }
    postState(event.source);
  });

  function ensure() {
    if (audio) return audio;
    audio = new Audio();
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.7;
    audio.addEventListener('play', function () { playing = true; emit(); });
    audio.addEventListener('pause', function () { playing = false; emit(); });
    audio.addEventListener('error', function () { if (trackSrc) { failed = true; playing = false; emit(); } });
    return audio;
  }

  function tryPlay() {
    var p = ensure().play();
    if (p && p.catch) p.catch(function () { /* 自动播放被拦，等用户手势 */ });
  }

  function setSrc(src, name, persist) {
    var a = ensure();
    failed = false;
    trackSrc = src;
    trackName = name || '自定义音乐';
    if (objUrl && objUrl !== src) { URL.revokeObjectURL(objUrl); objUrl = null; }
    a.src = src;
    lsSet(LS_OFF, null);   // 主动选过曲，就把「已移除」标记清掉
    if (persist === 'default') {
      lsSet(LS_URL, null);
      lsSet(LS_NAME, null);
    } else if (persist === 'url') {
      lsSet(LS_URL, src);
      lsSet(LS_NAME, trackName);
    } else {
      lsSet(LS_URL, null);
      lsSet(LS_NAME, null);
    }
    tryPlay();
    emit();
  }

  function loadFile(file) {
    if (!file) return;
    if (objUrl) URL.revokeObjectURL(objUrl);
    objUrl = URL.createObjectURL(file);
    setSrc(objUrl, file.name.replace(/\.[^.]+$/, ''), null);
  }

  function loadURL(url, name) {
    url = String(url || '').trim();
    if (!url) return;
    var guess = '';
    // data: / blob: 没有文件名可取，别把整串 base64 当曲名
    if (!/^(data|blob):/i.test(url)) {
      try { guess = decodeURIComponent((url.split('/').pop() || '').split('?')[0]); } catch (e) { /* ignore */ }
    }
    guess = String(guess || '').slice(0, 60);
    setSrc(url, name || guess || '自定义音乐', 'url');
  }

  function toggle() {
    if (!trackSrc) return;
    if (ensure().paused) tryPlay();
    else audio.pause();
  }

  function pause() { if (audio && !audio.paused) audio.pause(); }
  function resume() { if (trackSrc && audio && audio.paused && !failed) tryPlay(); }

  function remove() {
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
    if (objUrl) { URL.revokeObjectURL(objUrl); objUrl = null; }
    trackSrc = ''; trackName = ''; playing = false; failed = false;
    lsSet(LS_URL, null);
    lsSet(LS_NAME, null);
    lsSet(LS_OFF, '1');    // 记住「用户不想要音乐」，下次别再放默认曲
    emit();
  }

  function setVolume(v) { ensure().volume = Math.max(0, Math.min(1, v)); }

  // 回到内置的默认背景音乐（用户改乱了 / 移除过，都能一键回来）
  function useDefault() {
    lsSet(LS_OFF, null);
    lsSet(LS_URL, null);
    lsSet(LS_NAME, null);
    setSrc(DEFAULT_URL, DEFAULT_NAME, 'default');
  }

  function setSfx(on) {
    sfxOn = !!on;
    lsSet(LS_SFX, sfxOn ? '1' : '0');
    if (window.__tree && window.__tree.setSfx) window.__tree.setSfx(sfxOn);
    emit();
  }

  var ctx = null;
  var lastTickMs = 0;
  var TICK_GAP = 55;   // 两次点击音的最小间隔（毫秒）
  function tick(freq) {
    if (!sfxOn) return;
    // 连续快速点击时前一声还没散，就不要再叠一声 —— 否则听着像电流噪声。
    // 顺便让「全局点击音」与「各场景自己调的那一声」自动去重：
    // 同一次点击里两边都会调 tick()，第二个会被这里挡掉，只响一次。
    var ms = (window.performance && performance.now) ? performance.now() : Date.now();
    if (ms - lastTickMs < TICK_GAP) return;
    lastTickMs = ms;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    var t = ctx.currentTime;
    [freq || 1568, (freq || 1568) * 1.335].forEach(function (f, i) {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05 / (i + 1), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.2);
    });
  }

  function state() {
    return {
      sfxOn: sfxOn,
      hasTrack: !!trackSrc,
      name: trackName,
      playing: playing,
      failed: failed,
      isDefault: !!trackSrc && trackSrc === DEFAULT_URL,
      volume: audio ? audio.volume : 0.7
    };
  }

  // 浏览器只允许手势后出声：第一次点击/按键时补一次播放
  if (!BRIDGE) {
    ['pointerdown', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () {
        if (trackSrc && audio && audio.paused && !failed) tryPlay();
      }, { once: true, capture: true });
    });
  }

  var savedUrl = lsGet(LS_URL);
  // blob: 是本次会话的临时地址，刷新后一定失效。存着它只会得到一个 404 的死源，
  // 所以读到就清掉，让下面回落到内置默认曲 —— 至少还有歌听，而不是一片死寂。
  if (savedUrl && /^blob:/i.test(savedUrl)) {
    lsSet(LS_URL, null);
    lsSet(LS_NAME, null);
    savedUrl = null;
  }
  if (savedUrl) {
    trackSrc = savedUrl;
    trackName = lsGet(LS_NAME) || '自定义音乐';
    ensure().src = savedUrl;
  } else if (lsGet(LS_OFF) !== '1' && !PARENT_READY && !BRIDGE) {
    // 没配过、也没主动移除 → 用内置的默认背景音乐
    trackSrc = DEFAULT_URL;
    trackName = DEFAULT_NAME;
    ensure().src = DEFAULT_URL;
  }
  var savedSfx = lsGet(LS_SFX);
  if (savedSfx === '0') sfxOn = false;

  window.__globalAudio = {
    get sfxOn() { return sfxOn; },
    setSfx: setSfx,
    tick: tick,
    loadTrack: loadURL,
    state: state,
    pause: pause,
    resume: resume,
    music: {
      loadFile: loadFile,
      loadURL: loadURL,
      toggle: toggle,
      remove: remove,
      useDefault: useDefault,
      setVolume: setVolume,
      pause: pause,
      resume: resume,
      onChange: function (f) { listeners.push(f); return function () { listeners = listeners.filter(function (x) { return x !== f; }); }; }
    }
  };
})();
