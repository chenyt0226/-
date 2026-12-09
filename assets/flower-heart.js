// 花海爱心（移植自 花海爱心.html 的 Canvas2D 花瓣实现）
// 背景漂浮花瓣 + 心形流线花瓣 + 倾斜土星环 + 暗角，
// 改造为闭式 renderAt(ms)：粒子爆开 → 粒子转为花瓣 → 汇聚成花海爱心 →
// 常驻涌动 → 张掌时花瓣爆开 → 渐隐收场。无自有 RAF，由宿主驱动。

const TAU = Math.PI * 2;
const SP = 64;
const PR = SP * 0.46;
const PAL = [
  '#f9c6de', '#f4a3c9', '#e876ad', '#d24f8d', '#b03a74',
  '#ffe1ef', '#e08bb8', '#a85a9e', '#c2437e'
];
const NS = 5;

const RING_TILT = 0.27;
const RING_ANG = -21 * Math.PI / 180;
const CA = Math.cos(RING_ANG);
const SA = Math.sin(RING_ANG);

// 入场：爆开 → 花瓣落位；花瓣爆开：张掌后开始
export const FLOWER_TIMELINE = Object.freeze({
  assemble: 1500,
  bloom: 3400          // 爆开 → 落雪 → 变雪花 → 交接给圣诞页
});

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const smoothRange = (a, b, x) => smooth((x - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- 花瓣贴图 ---------------- */
function hex2rgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex, amt) {
  const [r, g, b] = hex2rgb(hex);
  const t = amt > 0 ? 255 : 0;
  const a = Math.abs(amt);
  const f = (v) => Math.round(v + (t - v) * a);
  return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
}

function petalPath(g, k, r) {
  g.beginPath();
  switch (k) {
    case 0:
      g.moveTo(r, 0);
      g.bezierCurveTo(r * 0.55, -r * 0.9, -r * 0.75, -r * 0.95, -r * 0.95, -r * 0.05);
      g.bezierCurveTo(-r * 0.95, r * 0.75, r * 0.5, r * 0.9, r, 0);
      break;
    case 1:
      g.moveTo(r * 0.98, 0);
      g.bezierCurveTo(r * 0.7, -r * 0.78, -r * 0.5, -r * 1.05, -r * 0.95, -r * 0.3);
      g.bezierCurveTo(-r * 1.05, r * 0.5, r * 0.6, r * 0.88, r * 0.98, 0);
      break;
    case 2:
      g.moveTo(-r * 0.95, 0);
      g.bezierCurveTo(-r * 0.6, -r * 0.95, r * 0.7, -r * 1.0, r * 0.98, -r * 0.24);
      g.lineTo(r * 0.8, 0);
      g.lineTo(r * 0.98, r * 0.24);
      g.bezierCurveTo(r * 0.7, r * 1.0, -r * 0.6, r * 0.95, -r * 0.95, 0);
      break;
    case 3:
      g.moveTo(r, 0);
      g.bezierCurveTo(r * 0.4, -r * 0.58, -r * 0.6, -r * 0.62, -r * 0.95, 0);
      g.bezierCurveTo(-r * 0.6, r * 0.62, r * 0.4, r * 0.58, r, 0);
      break;
    default:
      g.ellipse(0, 0, r * 0.92, r * 0.62, 0, 0, TAU);
  }
  g.closePath();
}

function mkPetal(shape, col) {
  const c = document.createElement('canvas');
  c.width = c.height = SP;
  const g = c.getContext('2d');
  g.translate(SP / 2, SP / 2);

  petalPath(g, shape, PR);
  const lg = g.createLinearGradient(-PR, 0, PR, 0);
  lg.addColorStop(0, shade(col, -0.45));
  lg.addColorStop(0.5, col);
  lg.addColorStop(1, shade(col, 0.3));
  g.fillStyle = lg;
  g.fill();

  g.save();
  petalPath(g, shape, PR);
  g.clip();
  const rg = g.createRadialGradient(-PR * 0.15, -PR * 0.35, 0, -PR * 0.1, -PR * 0.2, PR * 1.05);
  rg.addColorStop(0, 'rgba(255,255,255,0.42)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(-SP / 2, -SP / 2, SP, SP);
  const dg = g.createLinearGradient(0, -PR, 0, PR);
  dg.addColorStop(0, 'rgba(0,0,0,0)');
  dg.addColorStop(1, 'rgba(20,0,22,0.38)');
  g.fillStyle = dg;
  g.fillRect(-SP / 2, -SP / 2, SP, SP);
  g.restore();
  return c;
}

function soften(src, n) {
  const s = document.createElement('canvas');
  s.width = s.height = n;
  const sg = s.getContext('2d');
  sg.imageSmoothingQuality = 'high';
  sg.drawImage(src, 0, 0, n, n);
  const o = document.createElement('canvas');
  o.width = o.height = SP;
  const og = o.getContext('2d');
  og.imageSmoothingQuality = 'high';
  og.drawImage(s, 0, 0, SP, SP);
  return o;
}

let SPRITES = null;
function ensureSprites() {
  if (SPRITES) return SPRITES;
  const sharp = [];
  const soft = [];
  for (let c = 0; c < PAL.length; c++) {
    sharp[c] = [];
    soft[c] = [];
    for (let s = 0; s < NS; s++) {
      const b = mkPetal(s, PAL[c]);
      sharp[c][s] = b;
      soft[c][s] = soften(b, 18);
    }
  }
  SPRITES = { sharp, soft };
  return SPRITES;
}

/* ---------------- 雪花贴图：花瓣落定后用它替换 ---------------- */
let SNOW = null;
function ensureSnow() {
  if (SNOW) return SNOW;
  const c = document.createElement('canvas');
  c.width = c.height = SP;
  const g = c.getContext('2d');
  g.translate(SP / 2, SP / 2);
  const R = SP * 0.40;
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i * Math.PI) / 3);
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -R);
    g.stroke();
    g.lineWidth = 1.7;
    [[-R * 0.52, R * 0.30], [-R * 0.78, R * 0.22]].forEach(([y, len]) => {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(-len, y - len * 0.9);
      g.stroke();
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(len, y - len * 0.9);
      g.stroke();
    });
    g.restore();
  }
  // 中心冷光，避免细线在深色背景上断掉
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, SP * 0.34);
  rg.addColorStop(0, 'rgba(226,244,255,0.75)');
  rg.addColorStop(0.5, 'rgba(196,228,255,0.22)');
  rg.addColorStop(1, 'rgba(180,220,255,0)');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(0, 0, SP * 0.34, 0, TAU);
  g.fill();
  SNOW = c;
  return SNOW;
}

/* ---------------- 心形曲线 ---------------- */
function hx(t) { const s = Math.sin(t); return 16 * s * s * s / 17; }
function hy(t) {
  return -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.54) / 17;
}

const ARC_N = 400;
const arcLen = new Float32Array(ARC_N + 1);
(function buildArc() {
  let px = 0;
  let py = 0;
  let acc = 0;
  for (let i = 0; i <= ARC_N; i++) {
    const t = (i / ARC_N) * Math.PI;
    const x = hx(t);
    const y = hy(t);
    if (i) acc += Math.hypot(x - px, y - py);
    arcLen[i] = acc;
    px = x;
    py = y;
  }
  for (let i = 0; i <= ARC_N; i++) arcLen[i] /= acc || 1;
})();

function tOfArc(a) {
  if (a <= 0) return 0;
  if (a >= 1) return Math.PI;
  let lo = 0;
  let hi = ARC_N;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (arcLen[m] <= a) lo = m; else hi = m;
  }
  const span = arcLen[hi] - arcLen[lo];
  const f = span > 0 ? (a - arcLen[lo]) / span : 0;
  return ((lo + f) / ARC_N) * Math.PI;
}

export function createFlowerHeart({ root, onBloomed }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'flower-heart-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  root.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const sprites = ensureSprites();

  let W = 0;
  let H = 0;
  let DPR = 1;
  let MIN = 0;
  let cx = 0;
  let cy = 0;
  let HS = 0;
  let U = 0;
  let RR = 0;
  let RCX = 0;
  let RCY = 0;
  let backdrop = null;   // 烘好的花海底色（含爱心压色）
  let vigGrad = null;
  let skyCanvas = null;   // 圣诞夜景整幅（含极光与暗角），供自上而下扫描合成
  let mixCanvas = null;   // 扫描合成用的临时画布
  let skyCtx = null;
  let mixCtx = null;
  let ready = false;

  let heart = [];
  let ring = [];
  let bg = [];
  let explodeAt = -1;
  let bloomed = false;
  let lastMs = -1;
  let phaseName = 'pending';
  let hintOn = false;
  let origin = { x: 0, y: 0 };
  let burstR = 0;

  const RING_IN = 0.48;
  const BANDS = [0.54, 0.66, 0.78, 0.88, 0.985];

  // 花海底色 + 爱心内部压色，只在 layout 时烘一次。
  // 原来每帧要铺一整屏径向渐变、再 clip 一次爱心铺一遍，是最大的两笔开销。
  function bakeBackdrop() {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(W));
    c.height = Math.max(1, Math.round(H));
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75);
    grad.addColorStop(0, '#220b26');
    grad.addColorStop(0.45, '#14061a');
    grad.addColorStop(1, '#060208');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    // 爱心内部再压一层同色（原来是每帧 clip + fillRect）
    g.save();
    g.beginPath();
    for (let i = 0; i <= 140; i++) {
      const t = (i / 140) * TAU;
      const x = cx + hx(t) * HS;
      const y = cy + hy(t) * HS;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath();
    g.clip();
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    g.restore();

    backdrop = c;
  }

  function layout() {
    W = root.clientWidth || window.innerWidth;
    H = root.clientHeight || window.innerHeight;
    // 画布像素 = W×H×DPR²。1.75 在 2K 屏上要画 4400×2500 一帧，
    // 而花瓣本来就是柔边精灵，1.25~1.5 肉眼几乎分不出，帧率却差一倍。
    const area = W * H;
    const cap = W < 700 ? 1.4 : (area > 2200000 ? 1.15 : (area > 1200000 ? 1.25 : 1.5));
    DPR = Math.min(window.devicePixelRatio || 1, cap);
    MIN = Math.min(W, H);
    cx = W / 2;
    // 竖屏时按宽度放大爱心，避免小屏上爱心缩成一小团
    const portrait = H > W * 1.12;
    cy = portrait ? H * 0.48 : H * 0.5;
    HS = portrait ? W * 0.365 : MIN * 0.305;
    U = HS / 0.305;
    RR = portrait ? Math.min(W * 1.02, H * 0.42) : Math.min(W * 0.55, H * 0.9);
    RCX = cx;
    RCY = cy + (portrait ? H * 0.02 : MIN * 0.03);

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';

    vigGrad = ctx.createRadialGradient(cx, cy, MIN * 0.35, cx, cy, Math.max(W, H) * 0.72);
    vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vigGrad.addColorStop(1, 'rgba(0,0,0,0.6)');

    bakeBackdrop();
    skyCanvas = null;
    mixCanvas = null;
    ready = true;
  }

  // 圣诞夜景整幅预渲染：背景切换时按「上沿已经换了、下沿还是花海」做纵向遮罩
  function ensureSky() {
    if (skyCanvas) return;
    skyCanvas = document.createElement('canvas');
    skyCanvas.width = Math.max(1, Math.round(W));
    skyCanvas.height = Math.max(1, Math.round(H));
    skyCtx = skyCanvas.getContext('2d');
    const g = skyCtx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0e1e38');
    g.addColorStop(0.42, '#0a1526');
    g.addColorStop(1, '#050a14');
    skyCtx.fillStyle = g;
    skyCtx.fillRect(0, 0, W, H);
    const a = skyCtx.createRadialGradient(cx, H * 0.34, 0, cx, H * 0.34, Math.max(W, H) * 0.62);
    a.addColorStop(0, 'rgba(74,158,158,0.20)');
    a.addColorStop(0.5, 'rgba(60,120,150,0.08)');
    a.addColorStop(1, 'rgba(60,120,150,0)');
    skyCtx.fillStyle = a;
    skyCtx.fillRect(0, 0, W, H);
    const v = skyCtx.createRadialGradient(cx, cy, MIN * 0.3, cx, cy, Math.max(W, H) * 0.78);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.55)');
    skyCtx.fillStyle = v;
    skyCtx.fillRect(0, 0, W, H);
  }

  function ensureMix() {
    if (mixCanvas) return;
    mixCanvas = document.createElement('canvas');
    mixCanvas.width = Math.max(1, Math.round(W));
    mixCanvas.height = Math.max(1, Math.round(H));
    mixCtx = mixCanvas.getContext('2d');
  }

  function petalLook(p, rand, sizeMin, sizeMax) {
    const u = rand();
    p.col = u < 0.55 ? [0, 1, 5][(rand() * 3) | 0] : u < 0.83 ? [2, 6][(rand() * 2) | 0] : [3, 4, 7, 8][(rand() * 4) | 0];
    p.shp = (rand() * NS) | 0;
    p.size = sizeMin + rand() * (sizeMax - sizeMin);
    p.rot = rand() * TAU;
    p.vr = (rand() - 0.5) * 1.8;
    p.flip = rand() * TAU;
    p.vf = 0.5 + rand() * 1.1;
    p.wa = 1.5 + rand() * 4.5;
    p.wf = 0.4 + rand() * 0.8;
    p.wp = rand() * TAU;
  }

  function buildHeart(total, rand) {
    const N = 40;
    const rimN = 8;
    const fillN = N - rimN;
    for (let k = 0; k < N; k++) {
      const rim = k >= fillN;
      const s = rim
        ? 0.87 + ((k - fillN) / (rimN - 1)) * 0.145
        : Math.sqrt((k + 0.5) / fillN) * 0.86;
      const n = Math.max(rim ? 2 : 12, Math.round((total / N) * (rim ? 1.5 : 0.55 + s)));
      const phase = rand();
      for (let i = 0; i < n; i++) {
        const p = {
          s,
          a: (i + phase) / n,
          dir: i % 2 ? 1 : -1,
          al: rim ? 0.8 + rand() * 0.2 : 0.6 + rand() * 0.4
        };
        petalLook(p, rand, 0.013, 0.029);
        p.vr *= 0.6;
        heart.push(p);
      }
    }
    const coreN = 5;
    for (let c = 0; c < coreN; c++) {
      const s = 0.02 + (c / (coreN - 1)) * 0.2;
      const n = 14;
      const phase = rand();
      for (let i = 0; i < n; i++) {
        const p = { s, a: (i + phase) / n, dir: i % 2 ? 1 : -1, al: 0.7 + rand() * 0.3 };
        petalLook(p, rand, 0.013, 0.026);
        heart.push(p);
      }
    }
  }

  function buildRing(total, rand) {
    for (let i = 0; i < total; i++) {
      let rr;
      const u = rand();
      if (u < 0.4) rr = BANDS[(rand() * BANDS.length) | 0] + (rand() - 0.5) * 0.06;
      else if (u < 0.8) rr = RING_IN + (1 - RING_IN) * rand();
      else rr = RING_IN + (1 - RING_IN) * Math.pow(rand(), 1.4);
      rr = Math.min(1, Math.max(RING_IN, rr));
      const p = { rr, phi: rand() * TAU, ps: 0.19 + rand() * 0.04, al: 0.6 + rand() * 0.4 };
      petalLook(p, rand, 0.0095, 0.023);
      p.vr *= 0.6;
      ring.push(p);
    }
  }

  function buildBg(total, rand) {
    for (let i = 0; i < total; i++) {
      const u = rand();
      let size;
      let alpha;
      let kind;
      if (u < 0.68) { size = 0.0038 + rand() * 0.0037; alpha = 0.45 + rand() * 0.47; kind = 0; }
      else if (u < 0.94) { size = 0.0075 + rand() * 0.0055; alpha = 0.55 + rand() * 0.4; kind = 1; }
      else { size = 0.015 + rand() * 0.011; alpha = 0.3 + rand() * 0.22; kind = 2; }
      const p = {
        nx: rand(),
        ny: rand(),
        vy: (7 + rand() * 17) * (0.45 + size * 55),
        vx: (rand() - 0.5) * 16,
        a: alpha,
        kind
      };
      petalLook(p, rand, size, size);
      p.size = size;
      bg.push(p);
    }
    bg.sort((a, b) => a.size - b.size);
  }

  function build() {
    layout();
    const rand = mulberry32(20211225);
    heart = [];
    ring = [];
    bg = [];
    const mobile = W < 700;
    const scale = mobile ? 0.62 : 1;
    // 原来 2600 + 2600 + 1700 ≈ 7500 个精灵/帧，软件渲染下一帧要 140ms。
    // 心形本来就有近 2 倍重叠，减到 1500 依然铺满，观感几乎没差，帧率却翻倍。
    buildHeart(Math.round(1500 * scale), rand);
    buildRing(Math.round(1600 * scale), rand);
    const nBg = Math.round(Math.min(1400, Math.max(520, (W * H) / 1150)) * (mobile ? 0.9 : 1));
    buildBg(nBg, rand);
    lastMs = -1;
  }

  function begin({ x, y, radius } = {}) {
    if (!ready) build();
    origin = { x: x ?? cx, y: y ?? cy };
    burstR = radius ?? MIN * 0.2;
    explodeAt = -1;
    bloomed = false;
    lastMs = -1;
    phaseName = 'burst';
    // 每片花瓣的入场起点：沿"起点→落位"方向散落在爆开云团里
    const prep = (p, entryScale) => {
      const slot = slotNow(p, 0, 0);
      let dx = slot.x - origin.x;
      let dy = slot.y - origin.y;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      const jitter = (Math.random() - 0.5) * 0.9;
      const cos = Math.cos(jitter);
      const sin = Math.sin(jitter);
      const ex = dx * cos - dy * sin;
      const ey = dx * sin + dy * cos;
      const r = burstR * (0.08 + Math.random() * 0.92) * entryScale;
      p.sx = origin.x + ex * r;
      p.sy = origin.y + ey * r;
      p.ex = ex;
      p.ey = ey;
      p.arcAmp = burstR * (0.22 + Math.random() * 0.5);
      p.entryDelay = Math.random() * 420;
      p.entryDur = 820 + Math.random() * 520;
      p.entrySpin = (Math.random() - 0.5) * 7;
      p.entryEnd = p.entryDelay + p.entryDur;
      p.bx = 0;
      p.by = 0;
    };
    heart.forEach((p) => prep(p, 1));
    ring.forEach((p) => prep(p, 1.18));
    ensureHint();
    hint.classList.remove('is-visible');
    hintOn = false;
  }

  /* ---------------- 闭式位置 ---------------- */
  const slotTmp = { x: 0, y: 0, a: 0, sgn: 0 };
  function slotNow(p, ms, tSec) {
    if (p.rr !== undefined) {
      const phi = (p.phi + p.ps * tSec) % TAU;
      const sgn = Math.sin(phi);
      const r = p.rr * RR;
      const X = r * Math.cos(phi);
      const Y = r * sgn * RING_TILT;
      slotTmp.x = RCX + X * CA - Y * SA + Math.sin(tSec * p.wf + p.wp) * p.wa * 0.6;
      slotTmp.y = RCY + X * SA + Y * CA + Math.cos(tSec * p.wf + p.wp) * p.wa * 0.6;
      slotTmp.sgn = sgn;
      return slotTmp;
    }
    const a = (p.a + 0.088 * tSec) % 1;
    const t = tOfArc(a);
    const sp = HS * p.s;
    slotTmp.x = cx + hx(t) * p.dir * sp;
    slotTmp.y = cy + hy(t) * sp;
    slotTmp.a = a;
    return slotTmp;
  }

  const scratch = { x: 0, y: 0, rot: 0, sq: 1, alpha: 0, size: 0, front: true };

  function heartState(p, ms, tSec) {
    const slot = slotNow(p, ms, tSec);
    const fade = smoothRange(0, 0.03, slot.a) * smoothRange(1, 0.97, slot.a);
    scratch.x = slot.x;
    scratch.y = slot.y;
    scratch.rot = p.rot + p.vr * tSec;
    scratch.sq = 1;
    scratch.alpha = p.al * fade;
    scratch.size = p.size * U;
    if (ms < p.entryEnd) {
      const q = clamp01((ms - p.entryDelay) / p.entryDur);
      const e = smooth(q);
      const arc = Math.sin(Math.PI * Math.min(1, q * 1.06));
      scratch.x = lerp(p.sx, scratch.x, e) + p.ex * arc * p.arcAmp;
      scratch.y = lerp(p.sy, scratch.y, e) + p.ey * arc * p.arcAmp;
      scratch.alpha *= smooth(q * 3.2);
      scratch.size *= 0.35 + 0.65 * e;
      scratch.rot += (1 - e) * p.entrySpin;
    }
    return scratch;
  }

  function ringState(p, ms, tSec, front) {
    const slot = slotNow(p, ms, tSec);
    if ((slot.sgn >= 0) !== front) return null;
    const depth = 0.5 + 0.5 * slot.sgn;
    scratch.x = slot.x;
    scratch.y = slot.y;
    scratch.rot = p.rot + p.vr * tSec;
    scratch.flip = p.flip + p.vf * tSec;
    scratch.sq = 0.3 + 0.7 * Math.abs(Math.cos(scratch.flip));
    scratch.alpha = p.al * (0.62 + 0.38 * depth);
    scratch.size = p.size * U * (0.82 + 0.34 * depth);
    if (ms < p.entryEnd) {
      const q = clamp01((ms - p.entryDelay) / p.entryDur);
      const e = smooth(q);
      const arc = Math.sin(Math.PI * Math.min(1, q * 1.06));
      scratch.x = lerp(p.sx, scratch.x, e) + p.ex * arc * p.arcAmp;
      scratch.y = lerp(p.sy, scratch.y, e) + p.ey * arc * p.arcAmp;
      scratch.alpha *= smooth(q * 3.2);
      scratch.size *= 0.35 + 0.65 * e;
      scratch.rot += (1 - e) * p.entrySpin;
    }
    return scratch;
  }

  // 背景层专用：不旋转，直接按矩形缩放贴图。
  // setTransform + 三角函数对几千个 3px 的小花瓣纯属浪费，肉眼也看不出转没转。
  function putFlat(x, y, size, alpha, sq, col, shp, soft) {
    if (alpha <= 0.008) return;
    const w = size;
    const h = size * sq;
    ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    const sp = soft ? sprites.soft[col][shp] : sprites.sharp[col][shp];
    ctx.drawImage(sp, x - w / 2, y - h / 2, w, h);
  }

  function put(x, y, size, rot, alpha, sq, col, shp, soft) {
    if (alpha <= 0.008) return;
    const k = size / SP;
    const cs = Math.cos(rot) * k;
    const sn = Math.sin(rot) * k;
    ctx.setTransform(DPR * cs, DPR * sn, -DPR * sn * sq, DPR * cs * sq, DPR * x, DPR * y);
    ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    const sp = soft ? sprites.soft[col][shp] : sprites.sharp[col][shp];
    ctx.drawImage(sp, -SP / 2, -SP / 2);
  }

  /* ---------------- 爆开 ---------------- */
  function explode(ms) {
    if (explodeAt >= 0 || !ready) return false;
    explodeAt = ms;
    const tSec = ms / 1000;
    const prepare = (p, isRing) => {
      const s = isRing ? slotNow(p, ms, tSec) : slotNow(p, ms, tSec);
      p.bx = s.x;
      p.by = s.y;
      let dx = s.x - cx;
      let dy = s.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      dx = dx / d + (Math.random() - 0.5) * 1.1;
      dy = dy / d + (Math.random() - 0.5) * 1.1 - 0.35;
      const l = Math.hypot(dx, dy) || 1;
      p.bdx = dx / l;
      p.bdy = dy / l;
      p.bspeed = MIN * (0.42 + Math.random() * 0.9);
      p.bspin = (Math.random() - 0.5) * 9;
      // 爆开后就是正常掉落：一组从爱心位置抛出去，一组稍后从画面上沿落下来，
      // 画面不会出现「都在天上、底下空一片」的空档
      p.snowPh = Math.random() * TAU;
      p.grav = MIN * (0.52 + Math.random() * 0.30);   // 每片重力略有差别，落得不整齐
      p.rain = Math.random() < 0.46;
      p.spawn = p.rain ? 0.05 + Math.random() * 1.30 : 0;
      p.rx = Math.random() * W;
      p.ry = -MIN * (0.06 + Math.random() * 0.55);
      p.rvx = (Math.random() - 0.5) * MIN * 0.10;
      p.rvy = MIN * (0.10 + Math.random() * 0.20);
    };
    heart.forEach((p) => prepare(p, false));
    ring.forEach((p) => prepare(p, true));
    bg.forEach((p) => {
      p.bx = p.nx * W;
      p.by = p.ny * H;
      p.bdx = (Math.random() - 0.5) * 1.4;
      p.bdy = -0.4 - Math.random();
      p.bspeed = MIN * (0.1 + Math.random() * 0.3);
    });
    hint?.classList.remove('is-visible');
    phaseName = 'bloom';
    return true;
  }

  function clearAll() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function renderAt(ms) {
    if (!ready) return;
    if (ms < 0) {
      clearAll();
      lastMs = ms;
      phaseName = 'pending';
      return;
    }
    const tSec = ms / 1000;
    const et = explodeAt >= 0 ? (ms - explodeAt) / 1000 : -1;
    // 花海背景 → 圣诞夜景：花瓣开始变雪花之后，从画面上沿往下扫着换
    const bgK = et >= 0 ? smooth(clamp01((et - 0.35) / 1.5)) : 0;
    const bgA = et >= 0 ? 1 : smooth((ms - 150) / 1250);
    if (et < 0) phaseName = ms < FLOWER_TIMELINE.assemble ? 'burst' : 'idle';
    lastMs = ms;
    const showHint = et < 0 && ms >= FLOWER_TIMELINE.assemble;
    if (showHint !== hintOn) {
      hintOn = showHint;
      hint?.classList.toggle('is-visible', showHint);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // 花海底色：直接贴烘好的图，一帧一次 blit
    if (bgA > 0.004 && backdrop) {
      ctx.globalAlpha = bgA;
      ctx.drawImage(backdrop, 0, 0, W, H);
    }

    // 圣诞夜景按「纵向遮罩」压上去：上沿已经换了，下沿还是花海，边界自上而下走
    if (bgK > 0.001) {
      ensureSky();
      const boundary = -0.18 * H + bgK * 1.36 * H;
      const feather = H * 0.30;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.globalAlpha = 1;
      if (bgK >= 0.999 || boundary >= H) {
        ctx.drawImage(skyCanvas, 0, 0, W, H);
      } else if (boundary + feather > 0) {
        ensureMix();
        mixCtx.setTransform(1, 0, 0, 1, 0, 0);
        mixCtx.globalCompositeOperation = 'source-over';
        mixCtx.clearRect(0, 0, W, H);
        mixCtx.drawImage(skyCanvas, 0, 0, W, H);
        mixCtx.globalCompositeOperation = 'destination-in';
        const s0 = clamp01(boundary / H);
        const s1 = clamp01((boundary + feather) / H);
        const grad = mixCtx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        if (s0 > 0.002) grad.addColorStop(Math.min(s0, 0.998), 'rgba(0,0,0,1)');
        if (s1 > s0 + 0.003) grad.addColorStop(Math.min(s1, 0.999), 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        mixCtx.fillStyle = grad;
        mixCtx.fillRect(0, 0, W, H);
        mixCtx.globalCompositeOperation = 'source-over';
        ctx.drawImage(mixCanvas, 0, 0, W, H);
      }
    }

    // 背景漂浮花瓣：爆开后随花海底色一起退场
    const pad = MIN * 0.06;
    const span = H + pad * 2;
    const bgFade = 1 - smooth((et - 0.25) / 1.2);
    for (let i = 0; i < bg.length; i++) {
      const p = bg[i];
      let x = p.nx * W + Math.sin(tSec * p.wf + p.wp) * p.wa * 2.2 + p.vx * tSec;
      let y = ((p.ny * H + p.vy * tSec) % span + span) % span - pad;
      x = ((x % W) + W) % W;
      let alpha = p.a * bgA * bgFade;
      let size = p.size * MIN;
      let rot = p.rot + p.vr * tSec;
      const flip = p.flip + p.vf * tSec;
      const sq = 0.3 + 0.7 * Math.abs(Math.cos(flip));
      if (et >= 0) {
        const tau = (1 - Math.exp(-1.5 * et)) / 1.5;
        x = p.bx + p.bdx * p.bspeed * tau;
        y = p.by + p.bdy * p.bspeed * tau + 70 * et * et;
        rot += p.bspin * et;
      }
      putFlat(x, y, size, alpha, sq, p.col, p.shp, p.kind !== 0);
    }

    // 爆开 → 正常掉落 → 越过屏幕中线变雪花（线上仍是花瓣）
    const SNOW_GATE = 0.28;     // 爆开多久之后才开始「线下变雪」
    const SNOW_GATE_DUR = 0.34;
    const lineY = cy;           // 屏幕中心那条线

    const snowSprite = ensureSnow();
    function putSnow(x, y, size, rot, alpha) {
      if (alpha <= 0.008) return;
      const k = size / SP;
      const cs = Math.cos(rot) * k;
      const sn = Math.sin(rot) * k;
      ctx.setTransform(DPR * cs, DPR * sn, -DPR * sn, DPR * cs, DPR * x, DPR * y);
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      ctx.drawImage(snowSprite, -SP / 2, -SP / 2);
    }

    const snowGate = smooth(clamp01((et - SNOW_GATE) / SNOW_GATE_DUR));

    const drawSet = (list, stateFn, isRing, front) => {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const s = stateFn(p, ms, tSec, front);
        if (!s) continue;
        let { x, y, rot, sq, alpha, size } = s;

        if (et >= 0) {
          const lt = et - p.spawn;
          if (lt <= 0) continue;                       // 这一片还没入场
          if (p.rain) {
            // 从天而降：匀速 + 轻微摆，落到线下方变雪花
            x = p.rx + p.rvx * lt + Math.sin(lt * 1.1 + p.snowPh) * 14;
            y = p.ry + p.rvy * lt + 0.5 * p.grav * 0.30 * lt * lt;
            rot = s.rot + p.bspin * lt * 0.5;
          } else {
            // 从爱心位置抛出去，然后受重力正常掉落
            const tau = (1 - Math.exp(-2.4 * lt)) / 2.4;
            x = p.bx + p.bdx * p.bspeed * tau;
            y = p.by + p.bdy * p.bspeed * tau + 0.5 * p.grav * lt * lt;
            rot = s.rot + p.bspin * lt;
          }
          alpha = s.alpha * smooth(clamp01(lt / 0.16));
          size = s.size * (0.94 + 0.06 * Math.min(1, lt * 3));
        }

        // 中线以下 → 雪花；线上仍是花瓣。±14px 做一点过渡，别切得太硬
        const kSnow = snowGate > 0.001 ? snowGate * smooth(clamp01((y - (lineY - 14)) / 28)) : 0;
        if (kSnow > 0.01) {
          const drift = Math.max(0, et - SNOW_GATE);
          const sx = x + Math.sin(drift * 1.3 + p.snowPh) * 12;
          put(x, y, size, rot, alpha * (1 - kSnow), sq, p.col, p.shp, false);
          putSnow(sx, y, size * 1.15, rot * 0.35 + drift * 0.6, alpha * kSnow * 0.88);
          continue;
        }
        put(x, y, size, rot, alpha, sq, p.col, p.shp, false);
      }
    };

    drawSet(ring, ringState, true, false);

    drawSet(heart, heartState, false, true);
    drawSet(ring, ringState, true, true);

    // 暗角：花海暗角 → 夜景暗角
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const flowerVig = bgA * (1 - bgK);
    if (flowerVig > 0.004) {
      ctx.globalAlpha = flowerVig;
      ctx.fillStyle = vigGrad;
      ctx.fillRect(0, 0, W, H);
    }

    // 爆开瞬间的中心辉光（粒子→花瓣的过渡读感）
    if (et < 0 && ms < 900) {
      const k = 1 - smooth(ms / 900);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, burstR * 1.6);
      g.addColorStop(0, `rgba(255,236,246,${0.55 * k})`);
      g.addColorStop(0.35, `rgba(255,180,214,${0.22 * k})`);
      g.addColorStop(1, 'rgba(255,150,200,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(origin.x - burstR * 1.6, origin.y - burstR * 1.6, burstR * 3.2, burstR * 3.2);
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.globalAlpha = 1;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    // 雪花已经落定：交给圣诞页接手，画面保留不擦，避免淡入时闪黑
    if (et >= 2.0 && !bloomed) {
      bloomed = true;
      phaseName = 'bloomed';
      onBloomed?.();
    }
  }

  let hint = null;
  function ensureHint() {
    if (hint) return;
    hint = document.createElement('div');
    hint.className = 'rose-hint flower-hint';
    hint.setAttribute('role', 'note');
    hint.innerHTML = `
      <div class="rose-hint-title">花海已开</div>
      <div class="rose-hint-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="7" width="12" height="11" rx="5"/><path d="M9.5 7V5M12 7V4.5M14.5 7V5"/></svg><span>握拳</span></div>
      <div class="rose-hint-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4.5A5.5 5.5 0 0 1 12.5 21H11a5 5 0 0 1-3.6-1.5L5 16.5a1.6 1.6 0 0 1 2.3-2.2L9 16"/></svg><span>再张开手掌 · 花瓣绽放</span></div>`;
    root.appendChild(hint);
  }

  function standby() {
    hint?.classList.remove('is-visible');
    clearAll();
    explodeAt = -1;
    bloomed = false;
    lastMs = -1;
    phaseName = 'pending';
  }

  function destroy() {
    hint?.remove();
    hint = null;
    canvas.remove();
    heart = [];
    ring = [];
    bg = [];
    ready = false;
  }

  build();

  return {
    begin,
    renderAt,
    explode,
    standby,
    destroy,
    resize: build,
    getExplodeAt: () => explodeAt,
    // 画布已经整屏不透明（底色铺满）→ 底下的 3D 场景再渲染也没人看得见
    covers: () => !!ready && (explodeAt >= 0 || (lastMs >= 1400)),
    getPhase: () => phaseName,
    getStats: () => ({
      phase: phaseName,
      ms: lastMs,
      petals: heart.length + ring.length + bg.length,
      heart: heart.length,
      ring: ring.length,
      bg: bg.length,
      explodeAt,
      bloomed,
      dpr: DPR,
      width: W,
      height: H
    })
  };
}
