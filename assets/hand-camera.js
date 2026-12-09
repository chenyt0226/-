// Webcam hand-gesture controller.
//
// 权限策略（2026-12-05 改）：一次授权，全程复用。
//  - 网页打开时探测一次：拿到 stream 后**不再释放**，之后玫瑰 / 花海都直接复用，
//    不会再弹一次权限（file:// 下浏览器不会记住授权，所以只能靠保活 stream）。
//  - 打开时没同意：进入粒子玫瑰时再要一次；要到了花海阶段就直接复用。
//  - 玫瑰 / 花海阶段仍然没同意：底部 dock 给出"直接进入下一幕"的通道。
//  - 花海花瓣爆开（进入下一幕）后 release()，摄像头彻底关掉。
//
// 识别模式：rose = 握拳触发；flower = 握拳"上膛"后张掌触发。

const MP_BASE = new URL('./vendor/mediapipe/', import.meta.url).href;
const MODEL_URL = new URL('./vendor/mediapipe/hand_landmarker.task', import.meta.url).href;
const FIST_HOLD_MS = 350;
const PALM_HOLD_MS = 160;
const DEADZONE = 0.055;

export function createHandCamera({ root, onGesture, onFist, onPalmOpen, onState }) {
  let state = 'idle';
  let stream = null;
  let landmarker = null;
  let raf = 0;
  let detectionOn = false;
  let video = null;
  let pip = null;
  let dock = null;
  let dockText = null;
  let authBtn = null;
  let releaseBtn = null;
  let lastPalm = null;
  let lastT = 0;
  let vel = { x: 0, y: 0 };
  let fistSince = 0;
  let armedAt = 0;
  let palmSince = 0;
  let fired = false;
  let mode = 'rose';
  let destroyed = false;
  let starting = false;
  let acquireToken = 0;
  let simMode = false;
  let dockEnabled = false;
  let lastError = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      if (/^https?:/.test(src)) script.crossOrigin = 'anonymous';
      script.onload = resolve;
      script.onerror = () => reject(new Error(`script load failed: ${src.slice(0, 80)}`));
      document.body.appendChild(script);
    });
  }

  function decodeBase64(value) {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  // file:// (double-click) mode: dynamic import() and fetch are blocked, so the
  // MediaPipe bundle / wasm / model ship as base64 in assets/mediapipe-file-data.js
  // and get turned into Blob URLs at runtime.
  async function loadFileVision() {
    if (!window.__MEDIAPIPE_FILE_DATA) {
      await loadScript(new URL('./mediapipe-file-data.js', __handModuleUrl).href);
    }
    const data = window.__MEDIAPIPE_FILE_DATA;
    if (!data) throw new Error('MediaPipe file assets missing');
    await loadScript(URL.createObjectURL(new Blob([data.vision], { type: 'text/javascript' })));
    const vision = self.MPVision;
    const simd = await vision.FilesetResolver.isSimdSupported();
    const wasmUrl = URL.createObjectURL(new Blob([decodeBase64(simd ? data.simdWasm : data.nosimdWasm)], { type: 'application/wasm' }));
    const loaderUrl = URL.createObjectURL(new Blob([simd ? data.simdLoader : data.nosimdLoader], { type: 'text/javascript' }));
    try {
      await loadScript(loaderUrl);
      const fileset = { wasmLoaderPath: loaderUrl, wasmBinaryPath: wasmUrl };
      const model = decodeBase64(data.model);
      const options = (delegate) => ({ baseOptions: { modelAssetBuffer: model, delegate }, runningMode: 'VIDEO', numHands: 1 });
      try {
        return await withTimeout(vision.HandLandmarker.createFromOptions(fileset, options('GPU')), 20000);
      } catch (gpuError) {
        return await withTimeout(vision.HandLandmarker.createFromOptions(fileset, options('CPU')), 20000);
      }
    } finally {
      URL.revokeObjectURL(wasmUrl);
      URL.revokeObjectURL(loaderUrl);
    }
  }

  async function loadHttpVision() {
    const vision = await withTimeout(import(`${MP_BASE}vision_bundle.mjs`), 20000);
    const fileset = await withTimeout(vision.FilesetResolver.forVisionTasks(`${MP_BASE}wasm`), 20000);
    const options = (delegate) => ({
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      numHands: 1
    });
    try {
      return await withTimeout(vision.HandLandmarker.createFromOptions(fileset, options('GPU')), 20000);
    } catch (gpuError) {
      return await withTimeout(vision.HandLandmarker.createFromOptions(fileset, options('CPU')), 20000);
    }
  }

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('hand model load timeout')), ms))
    ]);
  }

  function setState(next) {
    state = next;
    onState?.(next);
    renderDock();
  }

  function buildUI() {
    if (dock) return;
    dock = document.createElement('div');
    dock.className = 'gesture-dock';
    dockText = document.createElement('div');
    dockText.className = 'gesture-dock-text';
    authBtn = document.createElement('button');
    authBtn.type = 'button';
    authBtn.className = 'dock-btn';
    authBtn.textContent = '启用摄像头手势';
    authBtn.addEventListener('click', () => acquire());
    releaseBtn = document.createElement('button');
    releaseBtn.type = 'button';
    releaseBtn.className = 'dock-btn dock-btn-alt';
    releaseBtn.textContent = '直接释放粒子 · 进入花海';
    releaseBtn.addEventListener('click', () => {
      if (detectionOn || fired) return;
      fired = true;
      if (mode === 'flower') onPalmOpen?.('fallback');
      else onFist?.('fallback');
      stopDetection();
      dock.hidden = true;   // 已经给出通道，爆炸/转场期间不挡画面
      root.classList.remove('gesture-dock-open');
    });
    dock.append(dockText, authBtn, releaseBtn);
    dock.hidden = true;
    root.appendChild(dock);

    pip = document.createElement('div');
    pip.className = 'cam-pip';
    video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    const dot = document.createElement('span');
    dot.className = 'cam-pip-dot';
    pip.append(video, dot);
    pip.hidden = true;
    root.appendChild(pip);
  }

  function renderDock() {
    if (!dock) return;
    const show = dockEnabled && (state === 'denied' || state === 'blocked' || state === 'unavailable' || state === 'requesting' || state === 'preparing');
    dock.hidden = !show;
    authBtn.hidden = !(state === 'denied' || state === 'unavailable');
    releaseBtn.hidden = state === 'requesting' || state === 'preparing';
    releaseBtn.textContent = mode === 'flower' ? '直接绽放花瓣 · 进入下一幕' : '直接释放粒子 · 进入花海';
    if (state === 'denied') dockText.textContent = mode === 'flower' ? '摄像头未授权，手势绽放不可用' : '摄像头未授权，手势不可用';
    else if (state === 'blocked') dockText.textContent = '浏览器已永久拒绝摄像头：点地址栏锁图标 → 网站设置 → 摄像头 → 允许后刷新';
    else if (state === 'unavailable') dockText.textContent = '摄像头不可用或手势模型加载失败';
    else if (state === 'requesting') dockText.textContent = '正在请求摄像头权限…';
    else if (state === 'preparing') dockText.textContent = '正在启用手势识别…';
    if (pip) pip.hidden = state !== 'running';
    // 小屏时让返回按钮避开底部弹窗
    root.classList.toggle('gesture-dock-open', !!dock && !dock.hidden);
  }

  function stopTracks() {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
    if (video) {
      video.pause?.();
      video.srcObject = null;
    }
  }

  // 只停识别，不放开摄像头：授权过的 stream / landmarker 留到下一次复用
  function stopDetection() {
    acquireToken += 1;
    cancelAnimationFrame(raf);
    raf = 0;
    detectionOn = false;
    lastPalm = null;
    vel = { x: 0, y: 0 };
    fistSince = 0;
    armedAt = 0;
    palmSince = 0;
    starting = false;
    simMode = false;
    if (video) video.pause?.();
    if (state !== 'denied' && state !== 'blocked' && state !== 'unavailable') setState('stopped');
    else renderDock();
  }

  // 彻底放手：关摄像头、关模型，回到 idle（下一幕需要手势时会重新申请）
  function release() {
    dockEnabled = false;
    stopDetection();
    stopTracks();
    if (dock) dock.hidden = true;
    root.classList.remove('gesture-dock-open');
    if (landmarker) {
      landmarker.close();
      landmarker = null;
    }
    if (state !== 'denied' && state !== 'blocked' && state !== 'unavailable') {
      state = 'idle';
      onState?.('idle');
      renderDock();
    }
  }

  async function classifyError(error) {
    let permanent = false;
    try {
      const status = await navigator.permissions?.query({ name: 'camera' });
      permanent = status?.state === 'denied';
    } catch (e) { /* permissions API unsupported */ }
    if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') setState(permanent ? 'blocked' : 'denied');
    else setState('unavailable');
  }

  // 复用的核心：stream 还活着就直接用，绝不重复 getUserMedia
  async function ensureStream() {
    if (stream && stream.getVideoTracks().some((track) => track.readyState === 'live')) return true;
    if (!navigator.mediaDevices?.getUserMedia) { setState('unavailable'); return false; }
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } });
      next.getTracks().forEach((track) => track.addEventListener('ended', () => {
        if (destroyed) return;
        if (stream === next) stream = null;
        if (detectionOn) {
          stopDetection();
          setState('unavailable');
        }
      }));
      stream = next;
      return true;
    } catch (error) {
      await classifyError(error);
      return false;
    }
  }

  // 网页打开时探测一次：授权成功就把 stream 留在手里，后面全程复用
  async function probePermission() {
    if (state !== 'idle' || destroyed) return;
    setState('requesting');
    dock.hidden = true;
    const ok = await ensureStream();
    if (destroyed) return;
    if (ok) {
      setState('granted');
      // 探测还没回来用户就已经进到玫瑰/花海了：直接接着开识别
      if (dockEnabled) acquire();
    }
  }

  async function acquire() {
    if (destroyed || starting || detectionOn) return;
    starting = true;
    const token = ++acquireToken;
    // 已授权时 stream 还活着：不重复申请权限，只是加载/复用模型
    const reuse = !!(stream && stream.getVideoTracks().some((track) => track.readyState === 'live'));
    setState(reuse ? 'preparing' : 'requesting');
    const ok = await ensureStream();
    if (!ok) { starting = false; return; }
    if (destroyed || token !== acquireToken) { starting = false; return; }
    if (!landmarker) {
      try {
        landmarker = location.protocol === 'file:' ? await loadFileVision() : await loadHttpVision();
      } catch (error) {
        lastError = error?.stack || String(error);
        starting = false;
        setState('unavailable');
        return;
      }
    }
    if (destroyed || token !== acquireToken) { starting = false; return; }
    video.srcObject = stream;
    await video.play().catch(() => {});
    starting = false;
    fired = false;
    fistSince = 0;
    armedAt = 0;
    palmSince = 0;
    lastT = performance.now();
    detectionOn = true;
    setState('running');
    raf = requestAnimationFrame(loop);
  }

  function palmOf(lm) {
    let x = 0;
    let y = 0;
    [0, 5, 9, 13, 17].forEach((i) => { x += lm[i].x; y += lm[i].y; });
    return { x: 1 - x / 5, y: y / 5 };
  }

  function isFist(lm) {
    const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
    let curled = 0;
    [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(([tip, pip]) => {
      if (d(tip, 0) < d(pip, 0) * 1.08) curled += 1;
    });
    const spread = (d(8, 20) + d(4, 8)) / Math.max(0.001, d(0, 9));
    return curled >= 4 && spread < 1.1;
  }

  // 张开手掌：至少 3 指伸展，且指间展开度足够大（与握拳互斥）
  function isOpenPalm(lm) {
    const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
    let extended = 0;
    [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(([tip, pip]) => {
      if (d(tip, 0) > d(pip, 0) * 1.12) extended += 1;
    });
    const spread = (d(8, 20) + d(4, 8)) / Math.max(0.001, d(0, 9));
    return extended >= 3 && spread > 1.35;
  }

  function feed(lm, now, forced) {
    const palm = lm ? palmOf(lm) : (forced?.palm || null);
    const fist = forced ? !!forced.fist : (lm ? isFist(lm) : false);
    const open = forced ? !!forced.open : (lm ? isOpenPalm(lm) : false);
    const dt = Math.min(0.1, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    if (palm) {
      if (lastPalm) {
        const vx = (palm.x - lastPalm.x) / dt;
        const vy = (palm.y - lastPalm.y) / dt;
        const dz = (v) => (Math.abs(v) < DEADZONE ? 0 : v);
        vel.x += (dz(vx) - vel.x) * 0.35;
        vel.y += (dz(vy) - vel.y) * 0.35;
        onGesture?.({ vx: vel.x, vy: vel.y, dt });
      }
      lastPalm = palm;
    } else {
      lastPalm = null;
      vel.x *= 0.6;
      vel.y *= 0.6;
      onGesture?.({ vx: 0, vy: 0, dt });
    }

    if (mode === 'flower') {
      // 握拳 → 张掌：先握拳"上膛"，再张开手掌触发花瓣绽放
      if (fist) {
        if (!armedAt) armedAt = now;
        return;
      }
      if (!armedAt) return;
      if (open && now - armedAt >= PALM_HOLD_MS && !fired) {
        fired = true;
        onPalmOpen?.('palm');
        stopDetection();
      }
      return;
    }

    if (!palm) {
      fistSince = 0;
      return;
    }
    if (fist) {
      if (!fistSince) fistSince = now;
      if (now - fistSince >= FIST_HOLD_MS && !fired) {
        fired = true;
        onFist?.('fist');
        stopDetection();
      }
    } else fistSince = 0;
  }

  function loop(now) {
    if (!detectionOn || !landmarker || !video || video.readyState < 2) {
      raf = requestAnimationFrame(loop);
      return;
    }
    if (simMode) {
      raf = requestAnimationFrame(loop);
      return;
    }
    const result = landmarker.detectForVideo(video, now);
    const lm = result?.landmarks?.[0];
    feed(lm || null, now, null);
    if (detectionOn) raf = requestAnimationFrame(loop);
  }

  // 进入玫瑰 / 花海：已授权则静默复用；未授权才真的去要权限
  function startRose() {
    if (destroyed || detectionOn || starting) return;
    buildUI();
    if (state === 'blocked' || state === 'unavailable' || state === 'requesting') { renderDock(); return; }
    acquire();
  }

  function requestAtHome() {
    buildUI();
    dock.hidden = true;
    probePermission();
  }

  // 底部兜底弹窗只在玫瑰 / 花海这两幕允许出现（照片墙阶段不打扰）
  function setDockEnabled(next) {
    dockEnabled = !!next;
    renderDock();
  }

  function simulate(g) {
    if (!detectionOn) return false;
    simMode = true;
    feed(null, performance.now(), {
      fist: !!g.fist,
      open: !!(g.open || g.palmOpen),
      palm: g.palm || (g.fist || g.open || g.palmOpen ? { x: 0.5, y: 0.5 } : null)
    });
    return true;
  }

  // 切换识别模式：rose = 握拳触发；flower = 握拳后张掌触发
  function setMode(next) {
    if (next !== 'rose' && next !== 'flower') return;
    mode = next;
    fired = false;
    fistSince = 0;
    armedAt = 0;
    palmSince = 0;
    renderDock();
  }

  function destroy() {
    destroyed = true;
    stopDetection();
    stopTracks();
    if (landmarker) {
      landmarker.close();
      landmarker = null;
    }
    dock?.remove();
    pip?.remove();
    dock = null;
    pip = null;
    video = null;
  }

  return {
    requestAtHome,
    startRose,
    setDockEnabled,
    stopAll: stopDetection,
    stopDetection,
    release,
    simulate,
    setMode,
    destroy,
    getState: () => state,
    getMode: () => mode,
    isStreamLive: () => !!(stream && stream.getVideoTracks().some((track) => track.readyState === 'live')),
    getLastError: () => lastError,
    getTrackState: () => (stream ? stream.getTracks().map((t) => t.readyState) : [])
  };
}
