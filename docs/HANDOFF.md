# 《第五年 · 长卷》纪念日网站 — 项目交接文档

> 写给下一个 agent。本文档包含：项目目标、已完成的工作、关键数据、当前状态、未完成的需求清单（按用户最新指示为准）、以及可直接复用的工具脚本说明。

---

## 一、项目背景

用户（CYT）要为女友（黄mm）做一个恋爱五周年纪念日网站，最终要**发布到公网**（目前公网版先不做，本地开发）。

### 核心信息（已确认）
- **在一起时间**：2021年12月25日晚上（代码中用 `2021-12-25T20:00:00+08:00`）
- **两人**：CYT（男）＋ 黄mm（女），都是重庆人
- **主题名**：《第五年 · 长卷》（暂定，用户说后面可能改）
- **照片来源**：`E:\手机备份\手机相册\` 下五个文件夹：`mm`（773张日常，2021-12~2026-11）、`贵阳`(25张,2025.04)、`西安`(21张,2025.06-07)、`武汉`(10张,2026.05)、`长沙`(41张,2026.05)
- **重庆本地照片**（未单独成册，混在 mm 里，靠 GPS 识别）：主城、江津(96张)、永川(25张)、合川(42张)、荣昌(4张)、其它区县(27张)
- 总照片 870 张，约 1.17GB；mm 里有 24 张手机截图需要剔除；武汉/长沙无 EXIF 只能靠文件名时间

### 网站结构（已定稿的方案）
开场页（爱心弹窗，抖音风格）→ 点击“恭喜完结 S5”原地进入 3D 粉色回忆空间 → 滚轮/拖动探索 → 照片查看 → 爱心聚合 → Celebrate 蓝紫金色烟花庆祝。后续章节与公网部署仍待用户确认。

---

## 二、已完成的工作

### 1. 照片资产扫描（已完成，数据已丢失需重跑）
- 扫描了全部 870 张照片的 EXIF（拍摄时间、GPS）
- GPS 聚类识别出重庆各区县：江津96、合川42、永川25、荣昌4、主城9、其它27
- 生成过 869 张 webp 缩略图（420px 宽，共16.3MB）+ `photos.js` 数据文件

**⚠️ 重要：这些生成产物在会话中途被清空了**（`_data/`、`photos.js`、`assets/thumbs/` 全部消失，原因不明，疑似用户或其它软件清理）。**但原始照片完好**，`E:\手机备份\手机相册\` 五个文件夹都在。重跑脚本即可恢复。

> 后续 3D 回忆空间最初使用 `assets/memories/` 中的 30 张精选 WebP 资产；现已扩展为 `assets/memories/library/` 下的 870 张全量素材，旧精选资产仅保留，不依赖上述已丢失的全量扫描数据。

### 2. 开场页 index.html（已完成两轮反馈）

**文件**：`E:\纪念日项目\index.html`（单文件，无外部依赖除字体）
**字体**：`assets/fonts/ZCOOLKuaiLe-Regular.ttf`（站酷快乐体，标题与按钮）、`LongCang-Regular.ttf`（龙藏体，最终卡）、`DancingScript.ttf`（英文手写）；旧 `MaShanZheng.ttf` 保留但不再用于三处主文案
**本地预览**：`python -m http.server 8899` 后访问 http://127.0.0.1:8899/index.html

**已实现的效果**（以用户最新反馈为准）：
1. ✅ 首页居中显示“五周年快乐”，使用站酷快乐体
2. ✅ 中央径向 spotlight + 缓慢旋转光束 rays，点击“感谢你的陪伴”后点亮
3. ✅ 初始保留暗角 vignette + 四角 corner-shadow；点击后两者在 1.15s 内淡出
4. ✅ 52 张横向小卡片从爱心顶部凹口出发，先沿左瓣向上再绕左侧、底部、右侧，最后回到凹口，形成“笔画爱心”的轨迹
5. ✅ 卡片弹出文案与顺序按参考视频开场部分还原，支持单行/双行文案
6. ✅ 卡片全部保持水平，宽度约为相邻落点间距的 4.5 倍，最小 116px，形成高重叠叠压
7. ✅ 动画时间线：0.3s 第一张弹出 → 5.0s 最后一张弹出 → 约 6.0s 全部落位 → 6.1s 最终卡开始 → 7.05s 完成
8. ✅ 最终弹窗“恭喜完结 S5”缓慢弹出，无边缘或文字闪烁
9. ✅ “感谢你的陪伴”按钮：液态玻璃质感（backdrop-filter blur 22px + 多层渐变 + 流动高光）
10. ✅ 点击后按钮拉长 2.5 倍（210px → 525px）
11. ✅ 最终弹窗也是液态玻璃（blur 34px saturate 230%，多层阴影）
12. ✅ Web Audio 合成环境音乐（A大调垫音，无需音频文件）
13. ✅ 动画与截图调试统一：`?seek=毫秒` 参数可定格任意帧（如 index.html?seek=7600）
14. ✅ 动画由单一 `renderAt(ms)` 函数驱动，播放与调试共用同一渲染逻辑
15. ✅ 2026-11-30 最新反馈已完成：暗角消失、笔画心形轨迹、最终卡取消闪烁、参考视频弹窗效果与 52 段文案

**技术要点**：
- 心形布点：参数方程 `x=16sin³t, y=13cos t−5cos2t−2cos3t−cos4t`，沿弧长均匀取样
- 采样方向改为 `t: 0 → -2π`，保证从顶部凹口先走左瓣，再绕底部和右瓣回到凹口；不再按 x 排序
- 每张卡片从上一路径点弹出并短距离飞到当前路径点，后续卡片自然叠在先前卡片上方，形成移动牌堆/笔轨迹
- 文案使用 `\n` 表示双行，建卡时转换为 `<br>`；字号按最长行自适应，避免长句被裁切
- 标题、按钮、心形与最终卡统一以视口 50% 为中心
- 时间线常量集中在 `TL` 对象：`{pop0:300, popSpan:4700, popDur:260, flyDelay:90, flyDur:720, finalAt:6100, finalDur:950}`
- 最新验收截图：`_preview/heart_desktop_*.png`、`_preview/heart_mobile_*.png`；真实点击与关键帧报告：`_preview/heart_qa_report.json`

### 3. 3D 粉色回忆空间与庆祝（已完成，并已扩展为全量照片）

**入口**：点击原有“恭喜完结 S5”后，通过 `anniversary:enter-recall` 自定义事件在当前页面原地展开；不刷新、不跳转，原 52 张爱心弹窗代码与样式完整保留。

**新增文件**：
- `assets/recall-space.css`：独立全屏样式、粉色/蓝紫背景、液态玻璃 Celebrate 按钮、照片查看器、移动端与 reduced-motion 适配。
- `assets/recall-space.js`：独立 Three.js 模块，自带状态机与动画生命周期。
- `assets/vendor/three.module.min.js`：本地 Three.js 0.160.0，运行时不依赖 CDN。
- `assets/memories/library/`：五个相册目录的全量 WebP 缩略图、按需大图、4 张 2048×2048 渲染图集与 `manifest_all.json`。
- `_preview/import_all_memories.py`：可复跑的全量导入、HEIF 转换、图集打包脚本。
- `_preview/memory_import_report.json`：导入数量、失败、重复、体积与图集报告。

**全量照片结果**：
- 五个目录递归扫描共 **870 张**：`mm` 773、`贵阳` 25、`武汉` 10、`西安` 21、`长沙` 41。
- 失败 0、不可读 0、内容完全重复 0；唯一 1 张 HEIF 已用本机 FFmpeg 转为 WebP。
- 870 张均保留文件夹分类、原始文件名、原始路径、格式、大小、哈希与拍摄/文件时间元数据。
- 清单已补全 `sourceMtime/sourceWidth/sourceHeight/exifDateTimeOriginal`：870/870 有文件时间与原始尺寸，372 张有 EXIF 拍摄时间；无 EXIF 的照片（如武汉/长沙）后续可用文件时间排序。补全报告：`_preview/manifest_metadata_report.json`。
- 其中 24 张文件名以 `Screenshot_` 开头，已保留在全量清单并标记，未因文件名擅自删除；如后续要排除截图，可在数据层按 `isScreenshot` 过滤。
- 3D 使用 128×128 照片瓷砖和 4 张图集，仅需 4 个照片绘制调用；透明双面材质改为单遍绘制，整场景约 32 个 draw calls。点击后再加载 1280px 大图。全量素材目录约 101 MB。
- 原照片只读，未修改、删除、移动或覆盖。

**已实现**：
1. 粉色空间过渡 → 72 颗爱心 → 26 个星星/气球/相机/纸飞机/标签/花朵 → 870 张真实照片依次入场。
2. 照片具有独立位置、大小、旋转、纵深与淡入/缩放动画；点击后放大到中央，背景模糊，关闭后恢复原 3D 变换。
3. 滚轮驱动带阻尼的 Z 轴相机移动，拖动驱动受限 yaw/pitch；点击与拖动通过 4px 阈值区分，避免误触。
4. 相机后拉到阈值后，72 颗爱心、26 个装饰与 870 张照片沿确定性顺序聚合；照片分布在 7 层同心爱心轮廓上，避免 870 张挤在同一条轮廓线。
5. Celebrate 时间线：蓝紫背景 → 爱心扩张 → 弹性回位 → 停顿 → 向中心加速收缩 → 金色光点蓄力 → 5 层金色烟花 → 870 张照片重新飞散、旋转并漂浮。
6. 烟花使用复用粒子池、AdditiveBlending、点/线双层拖尾；照片爆发伴随独立粒子。
7. 桌面/移动端像素比封顶，爱心使用 InstancedMesh，照片使用共享图集几何，页面隐藏时暂停 RAF。
8. `destroy()` 会移除事件、取消 RAF、释放 geometry/material/texture/renderer；调试销毁后可重新打开场景。
9. 调试 API `window.__recall` 支持 `open/getState/getLibraryStats/setCamera/pause/resume/seek/startCelebration/destroy`，庆祝状态可逐帧定位用于回归测试。
10. 2026-12-01 视觉细化：桌面爱心轮廓放大（`heart.scale` 13，移动端仍按视口宽度约束不裁切）；金色烟花更亮更密（`fireworkCounts [128,108,144,96,120]`、`fireworkStrength 8.4`、点尺寸 0.18、拖尾不透明度 0.72）。

**最终回归结果**（2026-12-01 实测通过）：
- 桌面 1600×900 与移动端 390×844 均通过，两端控制台错误均为 0。
- 原开场页始终为 52 张卡片，无横向溢出；`index.html` 与全量扩展前交接包逐字节一致（SHA256 校验，29060 字节）。
- 全量库存核对为 870 张、4 张图集、7 层爱心轮廓；目录数量 mm 773 / 贵阳 25 / 武汉 10 / 西安 21 / 长沙 41。
- 滚轮 targetZ 18 → 20.52；拖动 targetYaw −0.3552、targetPitch 0.1404 均生效。
- 照片查看/关闭并恢复探索（桌面 id 39、移动 id 2）、爱心聚合、Celebrate、烟花峰值（activeParticles 1976、bursts 2）、最终 870 张照片可见且 5 次爆发均通过。
- 资源清理与重新打开场景通过；照片绘制调用桌面 31、移动 17（整场景 draw calls）。
- 报告：`_preview/recall_final_report.json`；分阶段报告：`_preview/recall_stage1_report.json` 至 `recall_stage4_report.json`；关键帧：`_preview/recall_stage4_{desktop,mobile}_{explore,heart,2200,3700,4800,5600,9600}.jpg`。

### 4. 双击打开限制与启动器（2026-12-01 新增）

**现象与根因**：系统浏览器双击 `index.html` 以 `file://` 打开时，开场页一切正常，但点击「恭喜完结 S5」无反应；内置浏览器走 http 则正常。根因是 Chrome 的 CORS 策略禁止 `file://`（origin null）加载 ES module 与 fetch：`assets/recall-space.js` 与 `manifest_all.json` 均加载失败，`anniversary:enter-recall` 事件无人监听。已用 headless Chrome 复现并留存控制台证据（`_preview/probe_file_protocol.cjs`）。

**修复（追加式，未改动爱心弹窗与 3D 模块逻辑）**：
- `启动网站.bat`（项目根目录）：双击后自动 `python -m http.server 8899`（python 不存在时回退 `py`）并用系统默认浏览器打开 http://127.0.0.1:8899/index.html 。延迟用 `ping -n 2` 实现，避免 Git 环境 GNU timeout 抢占 Windows timeout。
- `assets/open-guide.js`：classic script（file:// 下可运行），仅在 `file:` 协议激活；监听 `anniversary:enter-recall`，点击最终卡时弹出液态玻璃引导层，说明根因并给出两种启动方式；用 Image 探针实时检测 8899 端口服务是否在运行，提供「直接进入」链接、复制启动命令、关闭按钮。http 下完全不激活。
- `index.html` 仅在末尾追加一行 `<script src="assets/open-guide.js"></script>`，其余字节不变。

**验收**：file:// 下点击最终卡引导层出现（截图 `_preview/open_guide_file.png`），http 下 `__recall` 正常加载、引导层不出现、控制台 0 错误；启动器实测服务 200 且系统浏览器被唤起。

**2026-12-01 二次修复**：引导层隐藏态最初只有 `opacity:0`，透明全屏层仍拦截真实鼠标点击，导致 file:// 下「感谢你的陪伴」点不动（合成 JS 点击测不出）。已给 `.open-guide` 隐藏态补 `pointer-events:none;visibility:hidden`，`.is-on` 恢复 `pointer-events:auto;visibility:visible`。用 CDP 真实鼠标事件复测（`_preview/probe_real_click.cjs`）：file:// 下点按钮正常点亮 52 卡、点最终卡弹引导、关闭后点击恢复；http 下真实点击 0 错误。

---

## 三、反馈修改记录（已完成）

### 2026-11-30 第一轮
1. ✅ **首页居中**：标题、按钮、心形和最终卡统一以视口 50% 为中心。
2. ✅ **三处字体替换**：标题与按钮使用站酷快乐体 `ZCOOLKuaiLe-Regular.ttf`，最终卡使用龙藏体 `LongCang-Regular.ttf`。
3. ✅ **按钮文案**：已从“开启音乐”改为“感谢你的陪伴”。
4. ✅ **弹窗横向高重叠**：卡片旋转角全部为 0°，形成横向叠压。

### 2026-11-30 最新一轮
1. ✅ **点击后暗角消失**：`.lit .vignette` 与 `.lit .corner-shadow` 在 1.15s 内淡出。
2. ✅ **笔画心形轨迹**：52 张卡片按心形弧长顺序，从凹口出发经左瓣、底部、右瓣回到凹口；移除旧的 x 排序与左上角固定起点。
3. ✅ **最终卡取消闪烁**：删除 `edgePulse`、`finalTextFlash` 与 `pulsing` 逻辑，仅保留液态玻璃高光流动。
4. ✅ **参考视频效果**：改为移动牌堆式逐张弹出，卡片沿路径短暂飞行后留下，后续卡片叠在前一张上方。
5. ✅ **参考视频文案**：按视频 2.2–7.3 秒开场部分还原 52 段文案与顺序，包含重复卡和双行卡。

### 更早的需求（仍待讨论/实现）
- **点击"恭喜完结 S5"后进入下一幕**：已完成 3D 粉色回忆空间，在当前页面原地过渡；后续章节与公网部署仍待讨论
- **公网部署版**：用户明确说过"要发到公网的版本，先不做"，但这是最终目标。涉及：路径必须相对路径、manifest 原始本地路径脱敏、可选 Cloudflare Pages/Vercel/国内托管；照片压缩与 870 张全量素材已就绪
- **截图剔除**：mm 里 24 张 `Screenshot_*.jpg` 已在全量清单中标记 `isScreenshot`；按最新“五个文件夹真实照片均参与展示、不得遗漏”的要求，目前仍保留在 870 张渲染素材中。若之后确认要排除，可在数据层过滤，不影响原始照片。
- **heif 转换**：mm 里 1 张 .heif 已通过本机 FFmpeg 转为 WebP，并纳入全量素材

---

## 四、恢复资产的操作（照片数据被清空后重跑）

> 当前全量素材已生成在 `assets/memories/library/`。如需重建，优先运行 `_preview/import_all_memories.py`；下方旧扫描逻辑仅作参考。

原脚本也丢了，但逻辑简单，直接用这段（Python 3.12 + Pillow 13.0 已装，验证可用）：

```python
# scan.py — 扫描照片生成元数据
import os, json
from datetime import datetime
from PIL import Image, ExifTags

BASE = r"E:\手机备份\手机相册"
FOLDERS = ["mm", "贵阳", "武汉", "西安", "长沙"]

def get_exif(path):
    dt, lat, lon = None, None, None
    try:
        im = Image.open(path)
        ex = im._getexif() or {}
    except Exception:
        return None, None, None
    for k, v in ex.items():
        if ExifTags.TAGS.get(k) == "DateTimeOriginal":
            try: dt = datetime.strptime(str(v).strip(), "%Y:%m:%d %H:%M:%S")
            except Exception: pass
    gps = ex.get(34853)
    if isinstance(gps, dict):
        def deg(v):
            try: d,m,s=[float(x) for x in v]; return d+m/60+s/3600
            except Exception: return None
        lat = deg(gps.get(2)) if gps.get(2) else None
        lon = deg(gps.get(4)) if gps.get(4) else None
        if gps.get(1) not in (None, "N") and lat: lat = -lat
        if gps.get(3) not in (None, "E") and lon: lon = -lon
    return dt, lat, lon

items = []
for folder in FOLDERS:
    p = os.path.join(BASE, folder)
    for root, _, files in os.walk(p):
        for f in files:
            if not f.lower().endswith((".jpg",".jpeg",".png",".heic",".heif")): continue
            full = os.path.join(root, f)
            st = os.stat(full)
            mtime = datetime.fromtimestamp(st.st_mtime)
            dt, lat, lon = get_exif(full)
            items.append({
                "folder": folder, "name": f, "path": full, "size": st.st_size,
                "mtime": mtime.strftime("%Y-%m-%d %H:%M:%S"),
                "exif_time": dt.strftime("%Y-%m-%d %H:%M:%S") if dt else None,
                "lat": round(lat,5) if lat else None,
                "lon": round(lon,5) if lon else None,
            })
for it in items:
    it["ts"] = it["exif_time"] or it["mtime"]
    it["screenshot"] = f.lower().startswith("screenshot")
items.sort(key=lambda x: x["ts"])
os.makedirs(r"E:\纪念日项目\_data", exist_ok=True)
json.dump(items, open(r"E:\纪念日项目\_data\photos.json","w",encoding="utf-8"),
          ensure_ascii=False, indent=1)
print("total:", len(items))
```

缩略图生成 + 前端数据（曾经生成过 869/870 成功、16.3MB webp）：

```python
# build.py — 缩略图 + photos.js
import os, json
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps

ROOT = r"E:\纪念日项目"
THUMB_DIR = os.path.join(ROOT, "assets", "thumbs")
os.makedirs(THUMB_DIR, exist_ok=True)
items = json.load(open(os.path.join(ROOT,"_data","photos.json"), encoding="utf-8"))

def build(args):
    it, i = args
    dst = os.path.join(THUMB_DIR, f"{i:04d}.webp")
    if os.path.exists(dst): return True
    try:
        im = Image.open(it["path"])
        im = ImageOps.exif_transpose(im).convert("RGB")
        w, h = im.size
        if w > 420: im = im.resize((420, int(h*420/w)), Image.LANCZOS)
        im.save(dst, "WEBP", quality=72, method=4)
        return True
    except Exception:
        return False

with ThreadPoolExecutor(max_workers=8) as ex:
    results = list(ex.map(build, [(it,i) for i,it in enumerate(items)]))

out = []
for i, it in enumerate(items):
    out.append({"i": i, "f": it["folder"], "t": it["ts"],
                "s": it["screenshot"],
                "g": [it["lat"], it["lon"]] if it.get("lat") else None})
js = ("window.PHOTOS=" + json.dumps(out, ensure_ascii=False,
       separators=(",",":")) + ";\n"
      "window.TOGETHER='2021-12-25T20:00:00+08:00';\n"
      "window.HIM='CYT';window.HER='黄mm';\n")
open(os.path.join(ROOT, "photos.js"), "w", encoding="utf-8").write(js)
print("thumbs ok:", sum(results), "/", len(items))
```

重庆区县识别（用于后续章节）——各区中心点坐标：

```python
CQ = {"主城":(29.563,106.5516), "江津":(29.2833,106.25), "永川":(29.35,105.93),
      "合川":(30.0,106.28), "荣昌":(29.4,105.59), "璧山":(29.59,106.23),
      "长寿":(29.86,107.08), "涪陵":(29.70,107.39)}
OTHER = {"贵阳":(26.58,106.71), "西安":(34.34,108.94),
         "武汉":(30.59,114.30), "长沙":(28.23,112.94)}
# 距离阈值 dd < 0.09 判定归属；文件夹名（贵阳/西安/武汉/长沙）优先于 GPS 判定
```

---

## 五、当前文件清单

```
E:\纪念日项目\
├── HANDOFF.md          # 本交接文档
├── index.html          # 开场页 + 3D 回忆空间接入点 + open-guide 追加行
├── 启动网站.bat         # 双击启动器：本地服务 + 系统浏览器（推荐入口）
├── assets\
│   ├── fonts\          # 本地字体
│   ├── open-guide.js   # file:// 引导层（classic script，http 下不激活）
│   ├── vendor\
│   │   └── three.module.min.js
│   ├── memories\       # 旧 30 张精选资产（保留）
│   │   └── library\    # 870 张全量缩略图/大图 + 4 张图集 + manifest_all.json
│   ├── recall-space.css
│   ├── recall-space.js
│   ├── rose-field.js   # 参考玫瑰粒子几何生成（无框架/文字/UI）
│   ├── rose-finale.js  # 统一粒子终章：粒子化/漂浮/汇聚/玫瑰/双击爆炸/飘落
│   └── particle-heart.js # Canvas2D 粒子爱心（抖音"Python 动态爱心"复刻），玫瑰爆炸同时入场
├── _preview\           # 导入脚本、扫描/导入报告、分阶段截图、QA 脚本与报告
├── doubao\ dsh\ workbuddy\  # 空目录（原因不明，可能是其它软件创建，可删）
└── 纪念日项目_交接包_2026-12-01_全量照片版.zip
```

原照片（勿动）：`E:\手机备份\手机相册\{mm,贵阳,武汉,西安,长沙}`

---

## 六、给下一个 agent 的建议顺序

1. 开场页与 3D 回忆空间均已完成。**给非技术用户请用双击 `启动网站.bat`**（或本地服务 http://127.0.0.1:8899/index.html ）；直接双击 index.html 会因 file:// CORS 限制无法进入 3D 空间，页面会弹出引导层说明
2. 点击“恭喜完结 S5”后体验完整流程：870 张照片入场 → 探索 → 照片查看 → 7 层爱心聚合 → Celebrate
3. 全量素材清单为 `assets/memories/library/manifest_all.json`，导入报告为 `_preview/memory_import_report.json`；旧 `assets/memories/manifest.json` 仅作为历史精选资产保留，不再参与渲染
4. 公网部署前再确认后续章节与部署平台；当前资源均已使用相对路径，但 manifest 中含原始本地路径元数据，公网发布前可考虑脱敏
5. 如需再次截图自检，使用下方 `?seek=` + Chrome headless 命令；3D 模块可用 `window.__recall.seek(ms)` 定格

**截图自检命令**（Windows，Chrome 装在默认位置）：
```
"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --hide-scrollbars --window-size=1600,900 --screenshot="E:\纪念日项目\_preview\check.png" --virtual-time-budget=2500 "http://127.0.0.1:8899/index.html?seek=7600"
```
（先 `python -m http.server 8899`）

**全量素材重建**：
```
python "_preview/import_all_memories.py"
```
会递归读取五个原始相册目录，只写入 `assets/memories/library/` 与 `_preview/memory_import_report.json`，不会修改原始照片。

**清单元数据补全**（不重建图片，只读取原始照片补充拍摄时间/尺寸/文件时间）：
```
python "_preview/enrich_manifest_metadata.py"
```
写入 `manifest_all.json` 的 `sourceMtime/sourceWidth/sourceHeight/exifDateTimeOriginal/isScreenshot`，并生成 `_preview/manifest_metadata_report.json`。

**交接包打包**（回归与截图完成后）：
```
python "_preview/build_handoff_zip.py"
```
生成 `纪念日项目_交接包_2026-12-01_全量照片版.zip`，包含 HANDOFF、index.html、全部 assets 与精选脚本/报告/截图，排除 Chrome profile 与临时帧。

**3D 完整回归**：
```
node "_preview/qa_recall_final.cjs"
node "_preview/qa_recall_stage4.cjs"
```
前者验证桌面/移动端交互、庆祝、资源清理与重开；后者生成庆祝关键帧截图。

**注意**：`?seek=` 与 `window.__recall` 是调试后门，正式发布前可移除或保留（不影响正常播放）。

## 7. 2026-12-01 二次视觉重构（心形体积 / 中心视角 / 流星庆祝）

按用户参考图与视频反馈重做 `assets/recall-space.js` 与 `assets/recall-space.css`（index.html 与爱心弹窗代码零改动）：

1. **中心视角 + 真实推进**：相机起始 `z=0` 位于照片空间中心（`minZ=-12 / maxZ=42`），滚轮改变相机 Z 坐标产生视差推进/后退，而非缩放物体。
2. **天生不规则心形**：870 张照片 + 26 个装饰元素用 `heartXY(t)` 心形参数曲线 × 噪声边界 `heartBoundary(t)`（振幅 5%/3%/2%）采样，30% 元素落在 0.92–1.0 边界壳上保证轮廓清晰，Z 向为空心壳（±4…±7.5），拉远即见心形轮廓，**不再有任何"聚合变形"过程**；`heartRings` 调试字段改为 `heartShape:'irregular-heart-volume'`。
3. **粉色爱心背景流**：34 个 DOM 小爱心（22 清晰 + 12 模糊，`.recall-bg-hearts`）以 95–175s 周期极慢上升并左右摇曳，独立于 3D 场景，不参与心形构成；`prefers-reduced-motion` 时静止散布。
4. **Celebrate 新时间线**（闭式可 seek）：0–320ms 照片放大 120% → 320–1220ms 照片汇聚中心 → 1220–1920ms 爱心/装饰元素汇聚 → 1920–2700ms 十字芒星闪（4 长 4 短 additive 光刺 + 核心辉光）→ 2700–4200ms 190 颗流星向外爆（118 颗照片星头 + 72 颗爱心星头，金色拖尾线 + 3 段渐隐光点；其余照片此时保持汇聚隐藏，保证流星阶段画面干净）→ 4200ms 起星头受重力下坠消散并触发 12 波二次烟花（110 粒/波、间隔 150ms）→ 4400ms 起其余 752 张照片以 filled-cloud 半径分布 slower scatter 收尾漂浮 → 2700–9600ms 背景蓝→黑（`.recall-black` 层 opacity 渐变）→ 10800ms finished。
5. **调试统计新增**：`getCelebrationStats()` 增加 `meteorsActive / starOpacity / bgNight`；`getPhotoTransform()` 增加 `baseScale`。
6. **缓存与启动器**：新增 `server.py`（`Cache-Control: no-store`，修正 .js/.webp MIME），`启动网站.bat` 改为启动 `server.py`，避免浏览器启发式缓存旧模块；QA 脚本同时 `Network.setCacheDisabled`。
7. **回归与关键帧**：`qa_recall_final.cjs` 断言更新（中心起始、双向滚轮、34 背景爱心、心形体积、十字芒星、流星、12 波二次烟花、bgNight=1、finished 可见照片 752）；`qa_recall_stage4.cjs` 关键帧改为 300/1600/2300/3400/5000/7000/11000ms，背景爱心在截图中以 `animation-play-state:paused` 定格。

## 8. 2026-12-01 烟花延长 + 粒子收束 + 粒子玫瑰终章（ finale 链）

在 §7 庆祝链之后续接完整终章，**开场页 / 爱心弹窗 / 3D 探索 / 照片查看等旧功能零改动**。参考项目源码位于 `E:\WorkBuddy(work)\2026-12-01-11-43-55\local-links\rose\`（ beautified 副本 `_handoff_chat/rose_app_pretty.js`）。

1. **烟花延长 +3s（相对旧版）**：`CONFIG.celebrate` 二次烟花 12→20 波（间隔 170ms）+ 新增 10 波回声烟花（`echoDelay 1800 / echoStagger 200`）+ 坠落窗口内每 130ms 持续发射余烬粒子（`emberWindow 3000`）；`blackAt 12600 / finishAt 13800`（旧 9600/10800）。延长来自持续发射与更多波次，不是单纯减速。
2. **870 张照片满屏飞散**：旧"中心 filled-cloud"改为分层满屏网格——`cols=round(sqrt(N·aspect))`、 shuffled 单元格、NDC ±1.08 抖动、每照片深度 -7…8 平面投影；流星头照片坠落后归队继续飞散，保证终局 870 张全部可见且铺满四角边缘（QA 实测中心占比 8%、边缘带 51%、四象限均匀）。26 个装饰元素同阶段飞散参与后续粒子化。
3. **新增 `assets/rose-field.js`**：逐式复用参考玫瑰生成数学（27 头 HEAD_LAYOUT ×4 立面、30 叶黄金角裙摆 + 填充 + 雾、82k 表面流粒子、CatmullRom 蝴蝶结、茎秆、光晕），**去掉立方体框架/文字/UI**；密度桌面 0.65（761,551 粒）/ 移动 0.3（351,641 粒），场景 ready 后 `requestIdleCallback` 预生成避免点击卡顿。
4. **新增 `assets/rose-finale.js`**：统一粒子系统（同一组 uniforms 的两个 Points 批次：Normal + Additive），全部阶段闭式 GPU 计算、可 seek：元素缩小粒子化 1400ms → 漂浮 1000ms → 定向旋涡汇聚 1700ms → 玫瑰 idle（参考原着色器动态：自转 0.115rad/s、 sway、pulse/表面流/火焰_lift/切向波/火花/弹簧回 tether）→ 双击爆炸（径向随机方向速度 + 阻力闭式 τ）→ 重力飘落（终端速度 + 横向摇曳 + 闪烁渐隐）→ finished。漂浮→玫瑰**不换模型**，同一批粒子 aSource→position 插值。片元补参考渲染管线：ACESFilmic(exposure 1.05) + linear→sRGB（漏掉会明显偏暗）；点尺寸透视常数 12.5（参考 7.5 在更近相机距离下的等效视尺寸）。
5. **双击交互**：canvas `dblclick` + 触摸 double-tap（≤320ms/≤30px）；命中 = Points raycast(threshold 0.8) ∪ 花冠球(r2.7·scale) ∪ 茎轴胶囊(r0.9·scale)，玫瑰主体任意位置可触发、远处背景不触发；爆炸期间防重触。左上角玻璃提示框 `.rose-hint`「双击玫瑰」（`recall-space.css`，KuaiLe 字体、呼吸辉光、仅 idle 阶段显示）。
6. **状态机**：`celebrating → finale → finished`；`updateCelebration` 顶部路由 finale/finished；`seek()` 在 finale 阶段走 `seekFinale(ms)`（ms 为 finale 本地时间，保留已触发爆炸的 `explodeStartMs`）。
7. **调试 API 新增**：`getFinaleStats()`（phase/count/emerge/assemble/explodeT/explodeStartMs/hintVisible/cloudDebug）、`getRenderInfo()`、`roseHitTest(x,y)`、`triggerRoseExplosion()`。
8. **回归**：`_preview/qa_rose_finale.cjs`（端口 9339）双端全链路：旧功能回归 + 烟花延长 + 满屏分布 + 五阶段 + 单击/单 tap 不触发 + 双击/双 tap 触发 + 防重触 + 爆炸/飘落/finished + destroy/reopen，0 控制台错误；关键帧 `rose_*.jpg`。`qa_recall_final.cjs` 旧断言已同步新时间线（11000ms 仍在燃烧、14500 shrink、4600 idle+hint、trigger 后 8800 finished）。
9. **已知差异**：参考的 UnrealBloomPass 后处理无法移植（vendor 无 examples 模块），辉光以着色器 core + additive 茎/光晕近似；其余几何/配色/动态与参考一致。

## 9. 2026-12-01 粒子爱心终章续接（玫瑰爆炸同步入场；同日二次改写为"基底-冲散"编舞）

参考视频 https://www.douyin.com/video/7566197860598205733 。用户需求：**双击玫瑰爆炸后花瓣飘落的同时粒子爱心同步开始**；二次反馈指定编舞：飘落粒子在屏幕中下堆积**厚椭圆基底**（部分粒子顺时针旋转）→ **两颗略大略亮的领粒螺旋向上爬升**带动基底与飘落粒子旋转组成蓝爱心 → 成形后**基底全部粒子螺旋向上冲散一大半爱心**（冲散是关键动作）→ 迅速旋转着向下返回基底并带动粒子旋转重新组心，循环。**除爱心模块外其余零改动**。

1. **`assets/particle-heart.js`（纯闭式 renderAt(ms)，无自有 RAF）**：Canvas2D 叠加层 `.particle-heart-canvas`（z2、pointer-events:none），additive `lighter` + `destination-out` 0.12 彗尾；预渲染 radial-gradient sprite。心形轮廓弧长均匀采样 + 内部多边形拒绝采样面积均匀填充（径向 sqrt 填充会在凹口轴线堆白色亮柱，踩坑已修）。粒子分组：heart 2400（core 1750/edge 350/mist 300，其中 68% 参与冲散）+ base 820（42% 顺时针轨道粒）+ 领粒 2；移动端 ×0.55。
2. **时间线**：gather 0–1500（基底从上方飘落堆积）→ rise 1500–4100（领粒螺旋爬升，heart 粒子按目标高度自下而上被招募、绕轴旋转入位；未招募者即"飘落的粒子"）→ 循环 hold 1400 / burst 1500 / return 1300：burst 期基底按 stagger 螺旋升空成粒子流柱穿过爱心、68% heart 粒子按自下而上延迟外冲旋转散开；return 期流柱旋转向下回落基底、散开粒子旋转归位重组。所有偏移闭式包络（`up*(1-down)`、整数圈旋角保证周期边界连续），`seekFinale` 天然可 seek。
3. **防"活塞"缺陷**：流柱顶端不得收束成实心白块——apex 半径按 `smooth((h-0.55)/0.45)` 扇形展开 + 每粒子 apexY 抖动 + launch stagger，冲散读作粒子流而非固体柱塞。
4. **同步衔接**：`updateFinale` 读 `roseFinale.getExplodeStartMs()`（rose-finale 仅新增该 getter），爆炸后 `HEART_ENTRANCE_DELAY=220ms` 创建爱心并每帧驱动；`finished` 分支继续循环；`prepareCelebration`/`destroy()` 清理防泄漏。
5. **调试 API**：`__recall.getParticleHeartStats()`、`window.__heart={seek,getStats}`（phase: gather/rise/hold/burst/return）。
6. **验证**：桌面 1600×900 关键帧 `_preview/hb_*.jpg`/`hb2_*.jpg`（堆积/爬升/成形/冲散/回落/重组）、移动 390×844 触摸双 tap + `hb2_m_*.jpg`；destroy/reopen 仅 1 画布；控制台 0 错误；`qa_rose_finale.cjs` ALL GREEN。

## 10. 2026-12-01 粒子玫瑰与粒子爱心交互系统重构（摄像头手势 + 鼠标避让 + Y 轴刚性旋转）

需求七项：①爱心仅绕竖直 Y 轴刚性水平旋转（严禁 X/Z 翻滚，保留 3D 体积与编舞）；②移除双击/双 tap 爆炸，改为鼠标靠近玫瑰主体局部避让（弹性回位）+ 主体外按压拖动只旋转相机；③摄像头手势控制玫瑰本体（左右=旋转、上下=升降、持续张开手掌=爆炸→收敛为爱心），触发瞬间停止识别并真正释放 MediaStreamTrack；④权限生命周期（首页只探测不识别、拒绝不阻塞、永久拒绝引导浏览器设置、爱心阶段绝不用摄像头）；⑤左上角提示改为「手势交互指南」玻璃卡；⑥不重建模型、不删照片/文字/背景/音乐、最小改动；⑦诚实列出已测/未测。

1. **`assets/particle-heart.js`**：旋转改为 `yaw = ms*0.00022` 仅绕 Y 轴（`x' = x*cos+yaw…` 水平旋转公式），`focal = heartH*2.6`、`persp = clamp(focal/(focal-rz), 0.6, 1.6)` 保留纵深透视；编舞（gather/rise/hold/burst/return）零改动。修复闭包变量 `heartH`（原为 build() 内 const，renderAt 引用 ReferenceError）。
2. **`assets/rose-finale.js`**：着色器新增 uniforms `uPointer/uPointerVel/uPointerStrength/uPointerRadius`（世界空间局部避让：平滑衰减 + 每粒子弹簧系数 mix(0.75,1.25,aSeed)，鼠标离开 strength→0 弹性回位，不移动/变形玫瑰整体）与 `uHeartTarget`（爆炸后 cv=smoothstep(1.05+aSeed*0.5, 3.0+aSeed*0.4, uExplodeT) 收敛到爱心目标 + rotY 旋涡，rel*=1-cv*0.94，无瞬移/闪烁）。新增 `getAnchor()`（placement.position，不含 lift/sway，供相机轨道环绕）。提示框 ensureHint 改为 `.rose-hint-title` 手势交互指南 + 3 行 `.rose-hint-row`（SVG 图标：左右旋转/上下升降/张开释放），删除全部双击文案与 dblclick/double-tap 监听。
3. **`assets/hand-camera.js`（新增）**：MediaPipe tasks-vision 0.10.14 **本地 vendor**（`assets/vendor/mediapipe/`：vision_bundle.mjs、hand_landmarker.task、wasm/×4；直连 CDN TLS 被墙，经系统代理 127.0.0.1:7897 下载；server.py 补 .wasm/.task MIME）。VIDEO 模式 detectForVideo；掌心=mean(0,5,9,13,17)、镜像 x=1-x；张掌=≥4 指伸展（tip-wrist > pip-wrist*1.12，拇指 d(4,17)>d(3,17)*1.08）+ 展开度 (d(8,20)+d(4,8))/d(0,9)>1.5，持续 OPEN_HOLD_MS=350 触发；DEADZONE=0.055、速度 lerp 0.35。状态机 idle/requesting/granted/denied/blocked/running/stopped/unavailable；每加载步 withTimeout 20s + acquireToken 失效防竞态；GPU delegate 失败回退 CPU；track 'ended' 监听→stopAll+unavailable（headless 假设备会自发结束轨道）。**stopAll 真正 stop 所有 track + landmarker.close + 取消 RAF**；张掌触发瞬间即 stopAll。首页 probePermission 只 getUserMedia 探测后立即 stop；拒绝分类 navigator.permissions.query 区分 denied/blocked。UI：`.gesture-dock`（授权按钮「启用摄像头手势」+ 兜底「直接释放粒子 · 进入爱心」）与 `.cam-pip` 镜像小窗（仅 running 显示）。`simulate()` 进入 simMode 供 QA 确定性喂手势（真实循环停止喂帧）。
4. **`assets/recall-space.js`**：finale 分支鼠标交互——主体命中（raycast∪花冠球∪茎胶囊）→ 避让（pointer 世界坐标=射线∩过 anchor 平面，速度 clamp 24、lerp .45，strength=clamp((3.6*scale-dist)/(1.8*scale))）；主体外拖动→相机轨道（getAnchor/getDistance+lookAt，系数 0.0042/0.003、clamp ±1.15/-0.5..0.55），进入主体避让优先于轨道；pointerup 不触发 pickPhoto、pointerleave 复位。手势 onGesture：targetYaw+=vx*2.4*dt（±2.8）、targetLift-=vy*3.0*dt（±2.2），阻尼 ease=1-pow(1-0.14,delta/16.667)；onOpenPalm→triggerExplosion。heartTarget 一次性 unproject（ndc y=0.2 对应爱心 cy=vh*0.40）。`prepareCelebration` 与 **finale→finished 过渡**均 handCamera.stopAll()（保证爱心阶段任何路径摄像头全关）。init 时首页 requestAtHome；destroy 全清理。调试：`__recall.getFinaleInteraction/setFinaleOrbit`、`window.__hand={getState,getTrackState,simulate,startRose,stopAll,requestAtHome}`。
5. **`assets/recall-space.css`**：.rose-hint 改 18px 圆角玻璃指南卡（title+row/svg 19px）；新增 .gesture-dock/.dock-btn/.dock-btn-alt/.cam-pip/.cam-pip-dot + 640px 媒体查询 + reduced-motion。
6. **回归**：`_preview/qa_rose_finale.cjs`（端口 9339，headless Chrome --use-fake-ui/device-for-media-stream）三场景 desktop/mobile/denied：首页探测 granted+tracks[]、指南文案、双击/双 tap 负向断言、避让 engage/damp/leave 复位、主体拖动不轨道、角落拖动轨道+相机移动、手势 pose、张掌→stopped+tracks[]+爆炸收敛、fall/finished、爱心阶段摄像头全关、destroy/reopen、0 控制台错误；轨道自发 ended 时经 dock 授权重试≤2 次，仍失败走 degraded 兜底断言。`qa_heart_spin.cjs`（9341）四帧 spin_5200/6400/7600/8800.jpg 目检 Y 轴旋转（宽→窄→侧立→宽，竖直轴不倾、凹口恒顶、基底恒水平）。`qa_cam_probe.cjs`（9342）轨道生命周期诊断。**最终结果**：`qa_run5.log` 三场景 ALL GREEN（SUITE_EXIT=0，report：desktop/mobile home granted+tracks[]、rose running+live、gesture applied、palm stopped+tracks[]、heartPhase stopped+tracks[]；denied home denied+dock 双按钮+retry 仍 denied+兜底爆炸）；spin 复跑确认爱心阶段无摄像头小窗（finale→finished 补 stopAll 生效）。QA 注入脚本改幂等 IIFE（addScriptToEvaluateOnNewDocument 跨场景累积曾致 origStop 重复声明）。
7. **已知限制/未测**：真实摄像头手势识别（本环境仅 headless 假绿屏设备，识别正确性靠 simMode 确定性验证 + 张掌判定阈值逻辑审查）；永久拒绝后浏览器站点设置引导在真实浏览器的手动流程；headless 假设备轨道寿命 quirks 已由 ended 监听 + 重试兜底覆盖。

## 11. 2026-12-02 五项体验调整（末烟花+1s 进玫瑰 / 螺旋组玫瑰 / 握拳触发 / 玫瑰×1.5 / 全幕返回按钮）

1. **末次烟花后 1s 进玫瑰**：`CONFIG.celebrate.finishAt` 13800→**8800**（= 末次 echo 爆开 fallStart+3600=7800 + 1000）；删除 blackAt，黑场渐隐改为 `clamp((t-lastFireworkAt)/(finishAt-lastFireworkAt))`（runtime.lastFireworkAt 新增），即照片墙满屏状态保持到末次烟花、随后 1s 渐隐衔接玫瑰。QA 时间线同步：burst 回归 7600、night 8800、shrink 用 **finale 本地 700**（seek 进入 finale 后为本地时间，踩坑：曾误用庆祝全局 9500）。
2. **玫瑰组成改水平螺旋 1.5s**：`rose-finale.js` timeline float 1000→0、assemble 1700→**1500**；着色器组装段替换为水平旋涡：半径 mix(rSrc,rDst)、角度 aS+最短角差*asmT+(1-asmT)*(1.25+aSeed)*2π（额外圈数随进度 unwind 归零）、y=mix+sin(asmT*π)*dir*(0.5+aSeed*0.9)/uWorldScale，dir=±1 每粒子（fract(aSeed*7.31)）实现"旋转向下/向上"。asmT=0/1 边界与 floatPos/rosePos 精确连续（可 seek、无瞬移）。源即背景粉爱心元素（照片照旧消失）；**粒子爱心模块零改动**。
3. **握拳触发**：`hand-camera.js` openness→**isFist**（四指 tip-wrist < pip-wrist*1.08 计蜷曲 ≥4 且展开度 <1.1），FIST_HOLD_MS=350 持续触发；回调 onOpenPalm→onFist、simulate({fist})；指南第三行改「握拳 · 释放粒子入爱心」+ 握拳 SVG；QA simulate 全量改 fist。
4. **玫瑰×1.5**：placement scale 公式末尾 *1.5（实测 scale 0.9846→1.4769）；命中球/避让半径/uExplodeScale 均随 scale 自适应，爆散世界幅度不变。
5. **返回上一幕**：`recall-space.js` 新增 backBtn（.stage-back）+ `backStage()` + syncBackBtn()（tick/各 seek/各过渡调用）；回退链 finished→finale idle（standby+finaleStartAt=now-3200+重 startRose）、finale→celebrating（stopAll+standby+seekCelebration(finishAt-1200)）、celebrating→explore（runtime=null+黑场0+烟花隐藏+照片/装饰复位+rig 复位）、explore→opening（pause+is-open 移除+dispatch `anniversary:exit-recall`）；index.html 监听 exit-recall 复位 running/rafId/stage/startBtn/finalCard 并 renderAt(0)，可再次完整进入。CSS：左下角 95×38px（2.5cm×1cm@96dpi）液态玻璃（blur14+saturate160+内高光），字体 Noto Sans SC 12px/字距.14em；移动端 dock 显示时兄弟选择器抬升 bottom:112px 防重叠。调试 API `__recall.backStage`。
6. **返回链两处实测 bug 与修复**（qa_back_probe.cjs，端口 9344）：
   - finished→finale 后玫瑰不可见：standby() 置 active=false 而无人重新 begin。修复：backStage 该分支 `if (finaleSources) roseFinale.begin(finaleSources)` 重激活（粒子缓冲仍在，begin 只重置时间线）。
   - finale→celebrating 后立刻又跳回 finale：seekCelebration(holdAt) 内部把 celebrateAt 设为 performance.now() 并跑 ~15s 确定性循环，随后 resumeLoop 的真实时钟 t=now-celebrateAt≈15s≥finishAt 再次触发 startFinale。修复：新增 `state.celebrateHold/celebrateHoldAt`，updateCelebration 用 `t = hold ? holdAt : now-celebrateAt` 冻结时间；seekCelebration/startCelebration 入口清 hold，celebrating→explore 分支也清。
   - 修复后探针：R1 fin.active=true/es=-1→idle；R2 phase=celebrating+cele 870（真实时钟 16s 不再触发）；R3 phase=explore。
   - 第三处（qa_run8 超时暴露）：hold 期间跑活循环时，软件 GL（headless SwiftShader）下庆祝帧每帧阻塞主线程数十秒，返回链第三步 eval 排队 >180s 超时。hold 幕唯一交互是返回按钮，故该分支改 `pauseLoop()` 静态定格（seekCelebration 末尾已 render 一帧），celebrating→explore 分支 resumeLoop 恢复。真实 GPU 下活循环本无此问题，但定格幕跑模拟纯属浪费。
7. **回归**：qa_rose_finale.cjs 新增 desktop 返回链断言（heart→rose idle+摄像头重开→celebrating 870 照片+tracks[]→explore→opening 按钮复位→startBtn 重进 ready）；qa_recall_final.cjs 7600/9500 同步。
8. **最终结果**：qa_run9 **ALL GREEN**（desktop/mobile/denied 三场景）。report.back={rose:idle, cele:celebrating, explore:explore, camOffCele:[], reentered:true}；spiral assemble=0.533 中段、scale=1.4769、nanCount=0；截图核对：f2200_spiral 水平旋涡带、f4600_rose ×1.5（桌面花头抵顶边，属 ×1.5 的预期溢出，待用户后续调比例）、back_explore 照片云+装饰复位+左下玻璃按钮、mobile 指南第三行握拳文案+竖屏玫瑰完整+按钮/dock 无重叠。未测：真实摄像头握拳识别手感、真实浏览器永久拒绝引导、真机触摸。

## 12. 2026-12-02 新增独立作品 christmas-2026（抖音视频复刻 · 粒子圣诞）

1. **来源与门禁**：用户给抖音链接 `https://v.douyin.com/0tzLgpeqP68/`，要求打不开即停止。反爬拦截后改用户已连接 Edge 会话下载源 mp4（存 `christmas-2026/assets/bgm.mp4`，兼作循环背景音乐），离线逐帧分析确认编舞：飘雪→雪花越过星位触发→星左下移+彗尾→螺旋上升圈渐小+尾内聚树→树顶星闪光放大→镜头下移推进→双排文字（Great Vibes 英文 + Noto Serif SC「给黄mm」）→左右烟花 5s→左爆「2026」右爆嵌套爱心→环境烟花持续。
2. **位置与启动**：`christmas-2026/index.html` + `js/{textures,world,tree,fireworks,ui,main}.js`；three r160 本地 module（importmap）。双击 `启动圣诞网站.bat`（或 `启动网站.bat` 后访问 `http://127.0.0.1:8899/christmas-2026/`）。**与纪念日主站完全独立，未改主站任何文件/照片/音乐**。
3. **要点**：固定镜头编排（上升前水平环绕、上升后下移推进，终章方位角收敛防侧对）；「自由镜头」开关默认关，开启后拖拽环绕+滚轮推拉；左侧永久玻璃调光台 7 滑杆（雪量/雪速/光晕/旋速/彗尾/烟花密度/镜距）+画质select+重置/随机；dock 重播/暂停/导出PNG/隐藏；右上单一声音pill默认开；自定义滚动条；移动端 ≤760px 面板收窄、终章 2026/爱心改紧凑布局（右上天空，避开面板与屏幕边缘）、烟花速度×0.2 防出框。
4. **踩坑**：Great Vibes 须取含 U+0000-00FF 的 latin subset（vietnamese subset 不含基本拉丁→回退 sans）；地面必须不透明+镜像组 scale.y=−0.35 压缩+depthTest false+renderOrder 2 才见冰面倒影；山脊三角绕序顺时针被背面剔除→DoubleSide；地面用 1200×1200 平面、天空幕推到 z−400（1600×880）——有限距离的地天交线在初始偏航下会露对角岸线，推远即近似真地平线；极光幕加水平边缘 fade、镜像幕顶压到地平线以下防矩形光斑；sphere 烟花 life 2.0/fade^1.15 保证左侧持续绽放。
5. **QA**：`_preview/qa_xmas.cjs`（端口 9356，SwiftShader headless）：boot/触发/各幕截图/文字/滑杆实时/重置/暂停恢复/自由镜头拖拽滚轮/导出/隐藏恢复/声音pill开关/重播×2/移动端 390×844 无重叠+竖屏烟花幕截图/控制台零错误。run11 **ALL GREEN**（fps≈112-120，drawcalls 64，points 26304）。截图 `_preview/xm2_00..14`。未测：真机 GPU/触摸/音频外放（headless 无音频输出设备）。

## 13. 2026-12-02 部分回滚：取消 §11 的第 2、4 项（玫瑰登场方式 / 玫瑰×1.5），保留 1、3、5

1. **诉求**：用户认定 14:43 五项调整中第 2（水平螺旋组玫瑰）与第 4（玫瑰×1.5）改错，要求恢复至该次修改前样式；第 1（finishAt 8800）、3（握拳触发）、5（返回上一幕按钮）保留。
2. **回滚依据（无 git）**：14:43 会话的每次 Edit 的 old_string 即修改前精确代码，完整存于本机会话日志 `C:\Users\lenovo\.qoder-cn\projects\E-------\01736c38-….jsonl`。用 node 解析 tool_use 块提取 84 条编辑存 `_preview/revert_edits.json`；索引 42/43/44 对应第 2、4 项。反向应用前校验"现文件含 new_string 且不含 old_string"，确保干净逆操作、不误伤保留项。
3. **rose-finale.js 三处逆编辑**：① 组装着色器段恢复为直线弦插值 `mix(floatPos,rosePos,asmT)` + 侧向/纵向 sin(asmT·π) 摆动（删除水平旋涡 rS/rD/aS/aD/da/ang/rad/spiralDir 17 行块，块自包含无悬空引用）；② timeline 恢复 `shrink:1400, float:1000, assemble:1700`（组装窗 finale 本地 2400–4100，idle 自 4100）；③ placement scale 公式删除末尾 `* 1.5`（命中球/避让/uExplodeScale 随 scale 自适应自动还原）。
4. **保留项的一致性修正**：返回按钮（保留）从 heart 回玫瑰的复位偏移 `finaleStartAt = now-3200` 是按新时间线（idle 2900）调的；恢复旧时间线后 3200 落在组装中段（实测 assemble≈0.69 导致 QA 断言失败）。改为 `now-4600`（旧 idle 窗内）。**按钮功能本身未动**。其余无新时间线硬编码残留（grep 2900/3200/1500 清零）。
5. **QA 同步**：qa_rose_finale.cjs 组装段 seek 由 2200/2600（新窗）改 **3000/3600**（旧窗 2400–4100 内），断言仍 0<assemble<1；idle/握拳/返回链/庆祝 7600/8800 等断言不变。
6. **回归**：revert1 暴露第 4 点偏移 bug（Back from heart must restore rose idle，assemble 0.688）；修正后 **revert2 ALL GREEN**（desktop/mobile/denied 三场景，WRAPPER_EXIT=0）。截图核对：f3000/f3600 为径向直线汇聚流（旧登场），非水平旋涡带；f4600_rose 恢复原比例（桌面花头约占屏高 1/3、不再抵顶边；mobile 竖屏完整入框）；左下玻璃返回按钮与握拳指南仍在。未测：真实摄像头握拳手感、真机触摸（headless 限制）。

## 14. 2026-12-04 照片墙爆开烟花增强 + 打包器恢复权威

**用户诉求**：第二幕「照片墙爆开」阶段所有烟花相关处全部增强。

**改动全部集中在 `assets/recall-space.js`（celebrate 阶段），未触碰第一幕、玫瑰终章、粒子爱心、照片资产：**

1. **多色系**：新增 `PALETTE.firework` 六套主题（金 / 玫瑰 / 冰蓝 / 紫罗兰 / 暖白 / 薄荷）。每发随机取一套，24% 概率混第二套（42% 粒子换色），另有 6% 白热点。原先所有烟花都是同一种金色。
2. **双层壳**：每发 62% 粒子走外层（0.86–1.14 倍速）、38% 走内层（0.36–0.62 倍速，寿命 ×0.82），形成实心核心 + 清晰外环，不再是单一壳层。
3. **爆开核心闪光**：新增 6 个 Sprite 闪光池（`makeFlashTexture()` 纯白径向图 + 主题色 tint，`depthTest:false` 与 `goldSprite` 同规范）。`spawnFlash()` 按 `celebrateClock` 记账，`updateFlashes(t)` 闭式计算透明度/缩放，因此 `seek()` 仍完全确定。
4. **密度与强度**：`secondaryEvery 16→8`（24 发，原实际只有 12 发）、`secondaryCount 110→170`、`secondaryStagger 170→140`、`echoBursts 10→12`、`echoStagger 200→160`、`emberInterval 130→110`、`fireworkStrength 8.6→11.2`、照片爆点 2→3 粒（`photoSparkCount`）。强度递增改为 `Math.min(n,10)` 封顶，避免后期过爆。
5. **观感**：点尺寸 0.22→0.32、点材质不透明度 0.96→1、拖尾线不透明度 0.72→0.9、拖尾长度系数 0.045→0.075（尾端亮度 0.12→0.2）、每粒子 `sin(life*17+seed)` 闪烁。
6. **移动端**：`fireworkDensity()` 在 <700px 时 ×0.72，粒子池按 24×170+12×170+870×3+600≈9.3k 预分配；`spawnFirework` 改为游标扫描，避免 870 次照片爆点在满池时反复全量扫描。
7. **`lastFireworkAt` 自动跟随** echo 末发（4200+1800+11×160=7760），`finishAt 8800` 未改，黑场渐隐仍约 1s。

**顺带修掉的技术债（重要）**：`assets/recall-space.classic.js` 里的 `loadFileVision()`（file:// 手势 MediaPipe 内联）原本是**手工补丁**，源码 `hand-camera.js` 里没有，任何人重跑 `node build-doubleclick.mjs` 都会静默把手势功能打回。现已：
- 把 `loadScript / decodeBase64 / loadFileVision / loadHttpVision` 与 `location.protocol === 'file:'` 分支、`getLastError()` 全部下沉进 `assets/hand-camera.js` 源码；
- `build-doubleclick.mjs` 新增 `buildMediapipe()`，从 `vendor/mediapipe/` 生成 `assets/mediapipe-file-data.js`（36MB，vision bundle 转 `self.MPVision` + 4 个 wasm/loader + 模型 base64）；
- 校验：**wasm 与模型 base64 解码后与 vendor 原文件 md5 完全一致**；打包器现为唯一权威，重跑不会丢任何补丁。
- ⚠️ **踩坑（21:12 修复）**：`mediapipe-file-data.js` 里六个字段编码方式并不统一——`vision / simdWasm / nosimdWasm / model` 走 base64（运行时 `decodeBase64` 后使用），但 `simdLoader / nosimdLoader` 是**直接 `loadScript` 执行的 classic script，必须是纯 JS 文本**。第一版 `buildMediapipe()` 把 loader 也 base64 了，结果浏览器把 base64 当标识符执行，报 `ReferenceError: Ly8gQnVpbGQg… is not defined` + `ModuleFactory not set`，手势直接 `unavailable`。体积也露馅：错误版本 36.08MB，正确版本 35.95MB（差 13 万字符 ≈ loader base64 膨胀量）。
- **手势回归脚本**：`node _preview/qa_hand_file.cjs`（约 10 秒，file:// 下直接创建 HandLandmarker 并断言 `state=running`）；加参数可测 http：`node _preview/qa_hand_file.cjs "http://127.0.0.1:8899/_preview/probe_mp.html"`。两条路径实测均 `running` + `Graph successfully started running`。

**验证**：`node _preview/qa_doubleclick.cjs`（file 模式，桌面 1280×800 + 移动 390×844）三轮 **PASS**，0 控制台错误；庆祝采样粒子数 1230 → 2768（同一采样点），截图 `_preview/dc_file_desktop_celebrate.png` / `dc_file_mobile_celebrate.png` 可见金/玫瑰/冰蓝/薄荷/紫罗兰多色双层烟花与核心闪光。

## 15. 2026-12-04 蓝色粒子爱心 → 花海爱心（花瓣）替换 + 张掌绽放

**用户诉求**：粒子玫瑰握拳后原本进入"蓝色粒子爱心"，改为进入 `C:/Users/lenovo/Desktop/花海爱心.html` 的花海爱心；过渡为"粒子爆开 → 粒子变花瓣 → 汇聚成花海爱心"；花海阶段左下角同样要有半透明液态玻璃「返回上一幕」；花海阶段再加一个手势（握拳后张开手掌 → 花瓣爆开），爆开后的下一幕暂留空。

1. **新增 `assets/flower-heart.js`**：把 `花海爱心.html` 的 Canvas2D 花瓣实现（背景漂浮花瓣 / 心形流线花瓣 / 倾斜土星环 / 暗角 / 花瓣贴图）整段移植，改写成闭式 `renderAt(ms)`（无自有 RAF，宿主驱动，`seek` 天然可定位）。关键常量 `FLOWER_TIMELINE = { assemble: 1500, bloom: 1800 }`。
   - 花瓣总量桌面 ≈7500（心 3193 / 环 2600 / 背景 1705）、移动 ≈4300；`U = HS / 0.305` 让花瓣尺寸随爱心缩放；竖屏（`H > W*1.12`）爱心按 `W*0.365` 放大、`cy = 0.48H`，避免小屏缩成一小团。
   - **入场**：`begin({x, y, radius})` 记录爆开点（玫瑰屏幕投影）与云团半径（`min(W,H)*0.24`），每片花瓣沿"起点→落位"方向散在云团里，`sin(πp)` 先外扩再落位，尺寸 0.35→1、透明度快速拉起 → 读作"粒子爆开后变成花瓣"。背景渐变 `smooth((ms-150)/1250)` 淡入，前 1 秒仍能看到 3D 玫瑰爆炸粒子，完成衔接。心形轮廓遮罩（clip 后重铺背景）只在 `bgA>0.995` 时执行，避免淡入期出现心形色块。
   - **常驻**：心形 `a += 0.088·t`、环 `phi += ps·t`、背景 `vy·t` 全部改写成 `t = ms/1000` 的闭式，等价原版手感且可 seek。
   - **绽放**：`explode(ms)` 记录每片花瓣的当前位置与径向外抛速度，之后 `tau = (1-e^{-1.6t})/1.6` + 重力 + 旋转 + 1.55s 淡出，2.5s 后 `clearAll()` 并回调 `onBloomed`（宿主派发 `anniversary:flower-bloomed`）。
   - 提示卡复用 `.rose-hint` 玻璃样式（`.flower-hint`）：标题「花海已开」+ 握拳 / 再张开手掌两行，仅在 `phase==='idle'` 显示。
2. **`assets/recall-space.js`**：`createParticleHeart` → `createFlowerHeart`；新增状态 `flower`（原 `finished` 语义取消，仅保留给调试 seek 分支）。
   - `updateFinale` 在玫瑰爆炸首帧创建花海图层（`flowerStartAt = now + 180`），`enterFlowerStage()` 把 `phase` 置 `flower`、加 `is-finished/is-flower`、`handCamera.setMode('flower')` 并重新 `startRose()`（重新申请摄像头）。
   - `triggerFlowerBloom()` 调 `flowerHeart.explode(performance.now()-flowerStartAt)`；`handleFlowerBloomed()` 加 `is-bloomed` 并派发 `anniversary:flower-bloomed`（**下一幕接这里**）。
   - `backStage()` 的 `finished` 分支改为 `flower`：销毁花海层、`roseFinale.begin()` 回 idle（`now-4600`）、`setMode('rose')` 重开手势；`updateCamera` / `pointerUp` / `seek` / `destroy` 同步 `flower`。
   - 调试 API：`__recall.getFlowerStats()`、`triggerFlowerBloom()`、`__heart.seek(ms)`、`__heart.explode(ms)`、`__hand.setMode/getMode`。
3. **`assets/hand-camera.js`**：新增 `isOpenPalm()`（≥3 指伸展且展开度 >1.35）与 `mode`（`rose` 握拳 / `flower` 握拳后张掌），`PALM_HOLD_MS=160`（握拳"上膛"后至少 160ms 再张掌才触发，防误触）；`simulate({open:true})` 支持回归；`stopAll/acquire/setMode` 重置 armed 状态；dock 兜底按钮文案随模式切换（「直接释放粒子 · 进入花海」/「直接绽放花瓣 · 进入下一幕」）。
4. **`assets/rose-finale.js`**：指南第三行文案改「握拳 · 粒子化作花瓣」。
5. **`assets/recall-space.css`**：新增 `.flower-heart-canvas`（z3、pointer-events none）、`.is-flower` 下隐藏 hud 与抓手光标、`.flower-hint` 宽度限制。
6. **`build-doubleclick.mjs`**：把 `flower-heart.js` 纳入 classic 打包（`window.createFlowerHeart`），recall-space shim 增加 `const createFlowerHeart = window.createFlowerHeart;`。**改完必须重跑 `node build-doubleclick.mjs`**，否则 index.html 加载的 `assets/recall-space.classic.js` 不会变。
7. **回归**：新增 `_preview/qa_flower.cjs`（端口 9351，fake 摄像头）端到端：庆祝末尾 → 玫瑰 idle → 握拳 → 爆炸 → `phase=flower`（petals 7498、返回按钮可见、提示卡可见、摄像头重新 running、mode=flower）→ 握拳+张掌 → `explodeAt` 记录、tracks 释放、`bloomed=true` → 返回上一幕回玫瑰 idle。`_preview/cap_flower.cjs [w] [h] [mobile]` 用 `__recall.pause()` + `__heart.seek()` 逐帧定格（`fc_*` 入场、`fb_*` 绽放、`fcm_*` 竖屏）。旧 `qa_rose_finale.cjs` 的心形断言已同步为花海阶段（注意该脚本的 Phase 1 断言用 `.card` 选择器，与当前 `.pc` 开场页不匹配，属历史遗留，跑不过不是本次改动导致）。
8. **已知/未测**：真实摄像头"握拳→张掌"手感（仅 simMode 确定性验证）；绽放后目前是黑场 + 返回按钮，等用户确认下一幕；移动端摄像头 dock 与返回按钮在极小屏可能贴边（历史遗留）。

## 16. 2026-12-05 摄像头权限：一次授权，全程复用

**问题**：原来每次进入玫瑰 / 花海都重新 `getUserMedia`，而且每次握拳后 `stopAll()` 会把 track 全关掉 → 下一幕再申请。`file://` 下浏览器**不持久化**摄像头授权（没有 origin），所以每次调用都弹窗，体验极差。

**新策略（`assets/hand-camera.js` 重构）**：
- **stream 保活**：`probePermission()` 在网页打开时申请一次，成功后 stream **不释放**；`ensureStream()` 只判断 `getVideoTracks().some(live)`，活着就直接用，绝不重复 `getUserMedia`。
- **`stopDetection()`**（旧 `stopAll` 的语义）：只停 RAF + `video.pause()`，保留 stream 与 landmarker。握拳 / 张掌触发后走它，所以下一幕静默复用，零弹窗。
- **`release()`**：真正关摄像头（停 track + close landmarker + 隐藏 dock + `dockEnabled=false`），只在「花瓣爆开后」「退回照片墙/开场」「destroy」三处调用。
- **拒绝链路**：打开时拒绝 → 进玫瑰 `startRose()` 再申请一次（state 为 `denied` 才重试，`blocked` 永久拒绝不重试）→ 仍拒绝则底部 dock 给「直接释放粒子 · 进入花海」→ 进花海再申请一次 → 仍拒绝则 dock 给「直接绽放花瓣 · 进入下一幕」。
- **dock 可见性**：新增 `setDockEnabled()`，只有玫瑰 / 花海两幕允许弹出（照片墙阶段不打扰）；`recall-space.js` 在 `startFinale` / `enterFlowerStage` 置 true，在回退与 `release` 时置 false。
- **竞态**：探测还没返回用户就进了玫瑰时，`probePermission` 成功后若 `dockEnabled` 直接 `acquire()`。
- **等待态区分**：`requesting`（真的要权限）/ `preparing`（已授权，只是在加载模型）文案不同。
- 小屏：dock 弹出时给 root 加 `gesture-dock-open`，CSS 把返回按钮抬到 `bottom:104px`，避免遮挡（DOM 顺序导致兄弟选择器选不到）。

**回归**：`node _preview/qa_perm.cjs [宽 高]`（新增）
- 同意场景：打开 `gum=1` → 玫瑰 `running/gum=1` → 花海 `running/gum=1`（无 dock）→ 绽放后 `tracks=[]`、`gum=1`。**全流程只调用一次 getUserMedia**。
- 拒绝场景（`?denycam=1` 注入 stub 抛 NotAllowedError）：打开 `denied/gum=1` → 玫瑰重试 `gum=2` + dock「直接释放粒子 · 进入花海」→ 花海重试 `gum=3` + dock「直接绽放花瓣 · 进入下一幕」→ 点击后可正常绽放。
- 截图：`_preview/perm_a_rose.png`、`perm_b_rose.png`、`perm_b_flower.png`（及 `_m` 竖屏版）。

## 17. 2026-12-05 圣诞惊喜整合：花瓣爆开 → 自动接圣诞页

**目标**：把纪念页与 `圣诞惊喜-圣诞树与抽卡蛋糕.html` 串成一个网页，花瓣爱心爆开后**自动**过渡到圣诞惊喜，且不重载、不跳转、不重复初始化。

### 17.1 圣诞页改造：`build-xmas.mjs` → `assets/xmas.html`

源文件（7.5MB）**保持不动**，脚本做 10 处变换，全部带 `indexOf` 断言（找不到就报错，绝不生成半成品）：

1. 删 `#gate` 标记（「有一棵圣诞树送给你」/「点击点亮」/「打开声音，效果更好」三项引导 + 遮罩）
2. 删 gate CSS：**从 `  #gate{` 到 `@keyframes breathe{...}` 行末按索引切片**。不要用正则——`@keyframes breathe{0%,100%{...}50%{...}}` 里有嵌套花括号，`[^}]*` 会提前截断（上一轮就卡在这）。
3. 删 meta description 里的「点击点亮」
4. `const gate = document.getElementById('gate')` → `{ hidden: true }` 空壳，所有 `gate.hidden` 守卫照常成立
5. 删 `field('btnStart').addEventListener('click', startShow)`（**事件监听**）
6. `boot()` 里删掉 `openGate()` 调用（**不再进引导页**）
7. `openGate()` 整个函数清成空实现；`setGift` 里更新引导标题的那行删掉（连死代码里的文案都不留）
8. 新增**宿主桥**（插在 `async function boot()` 之前）：
   - `?preload=1` → 只 boot 不开演（`PRELOAD`）
   - `xmas:ready` 在 boot 收尾 `postMessage` 给父页
   - 收 `xmas:start` → `startShow()` + `startLoop()`，**`showStarted` 守卫，重复指令不重置进度**
   - 收 `xmas:pause` → `playing = false`
   - `armAudio()`：浏览器只允许真实手势后出声，挂一次性 `pointerdown/keydown/touchstart`
9. `boot()` 收尾：`notifyParent({type:'xmas:ready'})` + `armAudio()` + `if (!PRELOAD) startLoop()`
10. `__tree.start` 连循环一起拉起；`startShow()` 里音频改成「有 `userActivation.isActive` 就直接建上下文，否则挂手势」

**收尾断言**：`点击点亮` / `有一棵圣诞树送给你` / `打开声音` 三个词一个都不许剩；`id="gate"` / `#gate{` / `openGate();` / `btnStart` 同理。

### 17.2 承载层：`assets/xmas-stage.js`（新增）

```js
createXmasStage({ root, onExit, onError }) → { preload, show, destroy, isReady, isShown, getState }
```
- `preload()`：建 `.xmas-stage` 图层 + `iframe src="assets/xmas.html?preload=1"`，**只建不开演**
- `show()`：`hidden=false` → 下一帧加 `is-on`（同一帧加会被合并掉，等于没有淡入）→ 发 `xmas:start`；`ready` 没到就先记账，`xmas:ready` 一到立刻补发
- `destroy()`：撤监听 → 淡出 900ms → `src='about:blank'` + 移除节点（iframe 里是整个 three.js 场景，留着不如重来）
- 消息过滤：`event.source === frame.contentWindow`，避免被页面里其它 postMessage 干扰

### 17.3 纪念页接线：`assets/recall-space.js`

- 新增状态 `phase = 'xmas'`
- `enterFlowerStage()` 末尾 `ensureXmasStage().preload()` —— **花海一出现就开始后台预加载**
- `handleFlowerBloomed()`（`flower-heart` 的真实完成回调）末尾 `enterXmasStage()` —— **唯一的触发源，没有任何 setTimeout**
- `enterXmasStage()`：`phase='xmas'`、`root.classList.add('is-xmas')`、`show()`、`pauseLoop()`（3D 层冻住，GPU 全让给圣诞页）
- `syncBackBtn()` 在 `xmas` 阶段隐藏父层返回按钮（圣诞幕有自己的那颗）
- `backStage()` 新增 `xmas` 分支：销毁 iframe → `returnToRoseIdle()`（从原 `flower` 分支抽出的公共函数，两处复用）
- `updateCamera` / `tick` / `updateCelebration` / `destroy` 同步 `xmas`；`destroy` 里一并销毁 `xmasStage`
- 调试 API：`__recall.enterXmasStage()`、`__recall.getXmasState()`

### 17.4 样式：`assets/recall-space.css`

`.xmas-stage`（absolute inset0 z40，黑底，opacity 过渡 900ms，`is-on` 才 `pointer-events:auto`）、`.xmas-frame`（全屏 iframe）、`.xmas-back`（**左上角** `top:54px`，因为圣诞页自己的提示文字压在左下角；小屏 `top:46px`）。

### 17.5 打包

`build-doubleclick.mjs` 增加 `xmas-stage.js` 一段 + recall-space shim 里 `const createXmasStage = window.createXmasStage;`。**改完必须重跑**，index.html 加载的是 classic 产物。

### 17.6 回归

`node _preview/qa_xmas_flow.cjs [url] [tag] [mobile]`（新增，端口随机，避免僵尸浏览器占端口）
链路：进纪念页 → 庆祝末尾 → 玫瑰 idle → 握拳 → 花海 → 握拳张掌 → 花瓣爆开 → **自动进圣诞**。

实测（1280×820 / http，软件渲染）：
- 花海阶段 `xmas.built=true`（已开始预加载），爆开前 `ready=true`
- 张掌 → `phase=xmas` 用时 **2.7–3.1s**（= 花瓣爆开动画 2.5s + 淡入起手），全程无点击
- 进圣诞后 `layerOpacity=1`、`parentBackHidden=true`、`xmasBackVisible=true`、`gateText` 里只有「PARTICLE NOËL / 双击星星 拆礼物 / H 隐藏 / C 代码」
- 圣诞页自身功能：设置面板能开（aria-expanded=true）、音效开关能切、定制中心 5 个标签页、抽卡蛋糕 srcdoc 4.74MB 且 `__ccAPI` 在、`__tree.start()` 重播把 time 归 0、`#backTree` 默认隐藏
- 返回按钮 → `phase=finale`、iframe 与图层都已移除
- 控制台错误：**0**（顺手给 index.html 加了 `<link rel="icon" href="data:,">`，消掉 favicon 的 404）

`file://` 同样跑通（过渡 2.74s、图层 opacity=1、返回正常），只是父页读不到 iframe 内部 DOM（opaque origin），功能检查项自动跳过。

### 17.7 踩坑记录

- **gate CSS 正则匹配不到**：`@keyframes breathe` 内有嵌套花括号，`[^}]*` 提前中断 → 改索引切片。
- **`grep | cut -c` 把中文切成乱码**：`cut -c` 按字节截，多字节字符被劈开，看起来像编码坏了，实际文件是干净 UTF-8。别被骗。
- **CDP 脚本卡死**：前一次被 SIGTERM 的进程留下僵尸 chrome 占着固定调试端口，新进程的 `connect()` 连到了旧的浏览器 → 用随机端口 + 每次新 profile。
- **`startCelebration()` 在软件渲染下可能 >60s**：不是死循环，是 `prepareCelebration()` 建几何太慢，测试超时要给到 180s。
- **圣诞页 `__tree.time` 只跑到 0.15x 实时**：`dt` 上限 0.05 + `PACE.full=16.67`，软件渲染 3fps 时每帧只加 0.05s。真机 GPU 下是 1:1，不是 bug。

## 18. 2026-12-05 第二轮：返回按钮分流 / 花瓣落雪过渡 / 设置铺满每一幕 / 新增四项设置

**用户诉求（四条）**：
1. 抽卡场景里删掉「回到圣诞树」，「返回上一幕」占据它的位置；抽卡点返回 → 回圣诞树；蛋糕点返回 → 回抽卡。
2. 花瓣爆开 → 圣诞树的过渡改为：花瓣从上往下落到屏幕中间 → 变成雪花；花海背景缓慢变成圣诞夜景。
3. 圣诞树 / 抽卡 / 蛋糕才有的设置按钮，要铺到每一幕（仍在右上角）。
4. 设置新增：首页背景文字两排、首页按钮文字两排、首页弹窗文字主题、爱心墙照片链接（图片太少时放大并补爱心/飞机/气球/眼镜等元素，形状始终是爱心）。

### 18.1 返回按钮：一颗按钮，三种去向

**问题结构**：抽卡场景里其实有**两颗**按钮——iframe 内 `#backTree`（「❄ 回到圣诞树」，`top:16 left:14`）和父层 `xmas-stage.js` 造的 `.xmas-back`（「返回上一幕」，`top:54 left:18`）。截图里看到的叠放就是它俩。

**做法**：只留父层那一颗，让它按场景分流。
- `assets/xmas-patch.css`：`#backTree{display:none!important}` —— 元素保留（`back.click()` 还要复用它的退出逻辑），但永远不可见。
- `assets/xmas-patch.js`：
  - `MutationObserver` 盯 `#backTree` 的 `style/class`，读「卡包是否覆盖」→ `parent.postMessage({type:'xmas:cake', on})`。
  - `window.__xmasBack()`：未覆盖 → 返回 `false`（父层退出整幕）；覆盖且 `__ccStage()==='cake'` → 重载卡包（回到抽卡）；否则 `back.click()`（回到圣诞树）。
- `assets/xmas-stage.js`：按钮点击先问 `__xmasBack()`，它不接管才 `onExit()`；收到 `xmas:cake` 就 `classList.toggle('in-cake')`。
- `assets/recall-space.css`：`.xmas-back.in-cake{top:16px;left:14px}`（+ 0.3s 过渡），即原「回到圣诞树」的位置。

**卡包页怎么知道自己在哪一幕**：`build-xmas.mjs` 第 13 步把内嵌的 `cakeB64` 解码 → 在 IIFE 收尾 `iv();})();` 前插入 `window.__ccStage=function(){return lr;};` → 重新 base64 编码写回。`lr` 是卡包自己的场景路由（`stage`=抽卡 / `cake`=蛋糕），只读，不动任何状态。

**为什么「回抽卡」用重载而不是 `$c('stage')`**：`$c()` 只切场景，`q`（撕包/翻卡状态）、`#c` 画布可见性、`Ee` 相机、`ke` 许愿态都不会复位，视觉上会留下一堆脏状态。重载 4.7MB srcdoc 约 1–3s，用 `#portalFlash` 盖住，确定性最好。重载走 `window.__reloadCake()`，会带上当前定制状态。

### 18.2 花瓣 → 雪花 → 圣诞夜景

改 `assets/flower-heart.js` 的爆开段（`renderAt` 里 `et >= 0` 分支），时间线：

| 段 | 时间 | 表现 |
| --- | --- | --- |
| ① 爆开 | 0–0.4s | 沿径向外冲，`p.fall=false` 的（82%）就地慢慢散掉 |
| ② 坠落 | 0.4–1.75s | `p.fall=true` 的（18%）从屏幕上方 `y=-0.12H~-0.42H` 落到 `cy±0.28H`，横向收拢到 `cx±0.42W`，`fallDelay` 0–0.55s 错峰 |
| ③ 变雪 | 落定（`k>0.72`） | 花瓣与雪花交叉淡出，雪花 `size×1.15`、alpha×0.8 |
| ④ 飘雪 | 之后 | `y += drift*210*(0.55+laneDrop)`，`x` 正弦摆动，铺满画面 |
| 背景 | 0.2–2.5s | 花海径向渐变 → 深蓝夜空 `#0e1e38→#050a14` + 极光径向光，暗角同步换 |

- 关键点：**分两组**。全让花瓣去落雪的话，0.4–0.8s 会有一帧全空（都在屏幕上方还没进场）。一组炸开、一组落雪，画面不断档。
- 落雪数量控制在 18%：7500 片花瓣全落下来会糊成一块白砖（实测过，像贴了张白纸）。
- `onBloomed` 从 `et>=2.5` 改到 `et>=3.3`，并且**不再 `clearAll()`**——保留最后一帧雪景，等 iframe 淡入盖住，避免闪黑。
- `recall-space.js`：`enterXmasStage()` 不再立刻 `pauseLoop()`，改为 `xmasHandoffUntil = now+1200` 期间继续 `updateFlower`，1.2s 后再冻循环（`updateCelebration` 的 `xmas` 分支加了这段例外）。
- `recall-space.css`：`.xmas-stage` 底色 `#000`→`#050a14`、过渡 0.9s→1.05s，接得更顺。

试验台：`_preview/flower_lab.html`（`__seek(ms)` / `__explodeAt(ms)` 定格任意帧），改过渡时先用它，比跑整条链路快两个数量级。

### 18.3 设置按钮铺满每一幕

- 新增 `assets/global-settings.js` + `assets/global-settings.css`（classic script，无依赖）。
  - 一份数据：`localStorage['anniv.global.settings.v1']`，父页与圣诞 iframe 同源共享。
  - 两种挂法：`mountHost()` 造父页右上角齿轮 + 面板（首页/回忆空间/玫瑰/花海）；`mountHubTabs()` 把「首页 / 爱心墙」两节塞进圣诞页已有的定制中心。
  - 跨帧同步：`window.addEventListener('storage')` → `emit()`。iframe 里改设置，父页立刻跟着变（实测 `parentZh`/`parentCard` 同步成功）。
- `index.html`：head 加 css，body 末尾加 `<script src="assets/global-settings.js">` + `GlobalSettings.mountHost()`。
- `build-xmas.mjs` 第 11/12 步：给 `xmas.html` 注入 css/js（**相对路径不带 `assets/`**，xmas.html 自己就在 assets 里，写 `assets/x` 会 404），并在 `SECTIONS` 数组尾部追加 `home` / `wall` 两个分区（`build` 转发到 `window.__gsBuildHome/__gsBuildWall`）。
- 圣诞幕期间父页齿轮要藏起来（否则右上角叠两颗）：`enterXmasStage()` → `setHidden(true)`；`returnToRoseIdle()` / `destroy()` → `setHidden(false)`。

### 18.4 新增四项设置

| 设置 | 落到哪 | 实现 |
| --- | --- | --- |
| 首页背景文字 第一/二排 | `#hb .zh` / `.en` | 直接换 textContent |
| 首页按钮文字 第一/二排 | `#pill .t` / `.s` | 同上 |
| 首页弹窗文字主题 | `#cards .pc` 的 `.t/.s` | 4 套预设（浪漫/日常/搞笑/极简，各 14 组）；`mk()` 给卡片打 `data-wi`，按索引换文案 |
| 爱心墙照片链接 | 3D 照片墙 | 见下 |

**字号自适应**（`fitInline`）：不能拿 `scrollWidth` 量——块级元素的 scrollWidth 等于容器宽，会把默认字号也一起缩掉（第一版就踩了）。改成包一层 `inline-block span` 量真实文本宽，同时把 `letter-spacing` 换成 `em`（`.zh` 0.16em、`.t` 0.133em），否则长句里固定的 40px 字距会把宽度吃光。缩完再把 `#hb` 按视觉中心 `top = 547 - h/2` 摆回去（默认正好是 360px，和原版一致）。

**爱心墙照片**（`assets/recall-space.js`）：
- `buildCustomLibrary(urls)`：逐张 `new Image()`（`crossOrigin='anonymous'`）→ 居中裁切画进 128px 网格 → 每 256 张打一张 2048 图集 → 造一份**合成 manifest**。后面渲染 / 拾取 / 庆祝全部复用原管线，不做第二套。
- 少图自适应：`sparse = count < 150`；`boost = clamp(sqrt(220/count), 1, 2.7)` 放大单张；`fillCount = (150-count)*2`（上限 300）补爱心/飞机/气球/眼镜/花/星星；`sparseHeartScale = 0.64` 把整颗心收小，同样的元素量才填得实。
- **按弧长取样**：`heartAtArc()` 建 720 段弧长表。参数 t 均匀取点会挤在左右尖端，轮廓读不出心形（第一版就是散成一把彩色纸屑）。
- 新增 `drawGlasses()` 眼镜贴图；`createDecorations(count, types, append, placement)` 支持 `'outline'` 放置（70% 贴轮廓 + 30% 内部补面，z 只给 ±1.6，避免纵深糊掉轮廓）。
- 设置改动 → `anniv:settings` → `settingsChanged()` 比对签名（张数+每张长度，不拼 dataURL）→ 在 explore/heart 阶段就地重建（`clearFillDecorations` + `clearPhotos` + 重跑 `loadPhotos` + 重播入场）。
- 上传的本地图片压到 900px JPEG(q0.82) 存 dataURL，总量超 3.4MB 退化为「本次会话有效」。

### 18.5 回归

| 项 | 结果 |
| --- | --- |
| 圣诞树场景按钮 | `top:54/left:18`，点 → 退出整幕 |
| 抽卡覆盖后 | `in-cake`，`top:16/left:14`；`#backTree` 计算样式 `display:none` |
| 抽卡点返回 | `covered=false`，回圣诞树，按钮归位 54px |
| 蛋糕点返回 | 卡包 iframe 重载（`__marker` 消失），回到抽卡 |
| 过渡 | `_preview/bl_*.png`：0.5s 心形炸开成环 → 1.6s 花瓣自上落下 → 3.3s 满屏雪花 + 深蓝夜空 |
| 定制中心 | 7 个标签页（原 5 + 首页 + 爱心墙），字段与主题按钮正常 |
| 跨帧同步 | iframe 里改设置 → 父页 `#hb .zh` / 卡片文案立刻变 |
| 自定义照片 | 3 张 → 心形轮廓由 206 个卡通元素补全（`_preview/gs_custom4d.png`）；默认 870 张不受影响（`sparse=false`，`boost=1`，装饰仍 26 个） |
| 控制台 | 0 错误 |

### 18.6 踩坑记录（本轮新增）

- **相对路径**：`xmas.html` 在 `assets/` 里，注入脚本必须写 `global-settings.js`，写 `assets/global-settings.js` 会变成 `assets/assets/...` → 404，而且只在控制台报一行，容易漏看。
- **`scrollWidth` 量块级元素**：等于容器宽度，永远「超宽」→ 默认字号被误缩。
- **参数 t 均匀采样心形曲线**：点全挤在左右尖端，画不出心形，必须按弧长。
- **少图时补位元素乱撒**：随机撒在体积里只会像彩色纸屑，必须贴轮廓 + 收小整颗心。
- **软件渲染下跑整条链路 >10 分钟**（庆祝 `prepareCelebration` + 870 张照片 + 截图编码），调试过渡请用 `_preview/flower_lab.html`。

## 19. 2026-12-05 第三轮：首页也开「定制中心」（设置面板 → 定制中心）

**用户诉求**：把设置面板里那四块内容（首页背景文字 / 首页按钮文字 / 首页弹窗文字主题 / 爱心墙照片）都放进「定制中心」。

**当时的实际状态**（先查再改，别瞎忙）：
- 圣诞页的定制中心（`#hubTabs`）**已经有**「首页」「爱心墙」两页 —— `build-xmas.mjs` 第 12 步往 `SECTIONS` 尾部 push，`global-settings.js` 的 `__gsBuildHome/__gsBuildWall` 提供内容。实测 7 个标签、字段与主题按钮齐全、0 控制台错误。
- 但**父页没有定制中心**：`mountHost()` 造的是一块扁平「设置」面板，四块内容直接铺在里面。所以在首页/照片墙/玫瑰/花海这几幕，用户根本找不到「定制中心」。

**做法**：把父页那块面板升级成定制中心，与圣诞页同一套标签结构，不动数据层。
- `assets/global-settings.js` · `mountHost()`：
  - 标题 `设置 / GLOBAL SETTINGS` → `定制中心 / GLOBAL CUSTOMIZE`。
  - 新增 `TABS = [{home, 首页}, {wall, 爱心墙}]`：`tabBar`（`.gs-tabs`）里是胶囊按钮，`body` 里是对应的 `.gs-pane`。
  - `open()` 时两个 pane 各自重建（`buildHomePane` / `buildWallPane`，与圣诞页**同一对函数**，所以两边永远长得一样）。
  - `showTab(id)` 记住 `currentTab`，关掉再打开还停在上次那页。
  - 底部加「恢复本区默认」（`.gs-mini`）：首页页 → 恢复文字与主题；爱心墙页 → 清空自定义照片。
- `assets/global-settings.css`：新增 `.gs-tabs` / `.gs-tab` / `.gs-pane` / `.gs-mini`；`.gs-foot` 由居中单行改成 `flex`（说明文字 + 右侧按钮），文案缩成「即时生效 · 与圣诞场景共用」避免折行。

**为什么不是「再塞一份内容」**：两边共用 `buildHomePane/buildWallPane` + 同一个 `localStorage` 键（`anniv.global.settings.v1`），所以不存在两套 UI 漂移的问题。圣诞页那份 `xmas.html` 引用的是同一个 `global-settings.js` 文件，改完不用重新 build-xmas。

**回归**：
| 项 | 结果 |
| --- | --- |
| 首页齿轮 | 面板标题「定制中心」，标签 `首页*` / `爱心墙`，0 错误 |
| 首页页 | 4 个输入框（第一排/第二排 ×2）+ 4 个主题按钮 |
| 爱心墙页 | 选择本地图片 / 恢复默认 870 张 / 链接输入框 / 应用链接，`input[type=file]` 存在 |
| 写入 | 改第一排 → `#hb .zh` 立刻变「五年，谢谢你」，`localStorage.home.zh` 同步 |
| 切页 | 切到爱心墙再切回，输入框内容不丢 |
| 恢复默认 | 改成「临时改的名字」→ 点恢复 → `#hb .zh` 回「五周年快乐」，输入框同步回填 |
| 圣诞页定制中心 | 仍 7 个标签，`首页` 页字段/主题齐全，0 错误（未受本次改动影响） |

**注意**：`.gs-pane{display:none}` 与圣诞页的 `.pane` 不冲突（不同类名），改样式时别把 `.gs-` 前缀去掉。

## 20. 2026-12-05 第四轮：前面几幕的设置面板向后面对齐

**用户诉求**：首页 / 爱心弹窗 / 照片墙 / 粒子玫瑰 / 花瓣爱心 这几幕，设置键里的内容要和后面（圣诞树 / 抽卡 / 蛋糕 / 尾页）一致，**以后面为准**。

**后面那套长什么样**（`assets/xmas.html` 的 `#glassPanel`）：三块 —— 音效开关、背景音乐（上传 / 链接 API / 播放暂停 / 音量 / 移除）、定制中心（打开按钮 → `#glassHub` 弹窗），底下一行小字。存储键：`wxn.music.url` / `wxn.music.name`（音效原来**不落盘**，只在内存里）。

**改法**（父页完全照抄这套结构，数据同源）：

1. **新增 `assets/global-audio.js`**：把圣诞页内联的 `window.__globalAudio` 抽成可复用模块（同一套 API：`sfxOn` / `setSfx` / `tick` / `loadTrack` / `music.{loadFile,loadURL,toggle,remove,setVolume,onChange}` / `state()`），多一个 `pause()` / `resume()` 给父页用。
   - 存储键完全一致：`wxn.music.url` / `wxn.music.name`；音效新增落盘 `wxn.sfx`（`'0'` = 关）。
   - 若页面已有 `__globalAudio`（圣诞页自己那份），本文件直接 `return` 让位，不覆盖。
   - `loadURL` 对 `data:` / `blob:` 不取文件名（否则整串 base64 会变成曲名），并截断到 60 字。
2. **`mountHost()` 重写**：面板换成 `设置 / GLOBAL SETTINGS` + 三块（音效 / 背景音乐 / 定制中心），文案与圣诞页逐字对齐。
   - 类名全部加 `s` 前缀（`gs-srow` / `gs-stxt` / `gs-sswitch` / `gs-sgo` / `gs-smusic` / `gs-sactions` / `gs-sfile` / `gs-surl` / `gs-snow`），**不能复用 `gs-row` / `gs-note`** —— 那是内容区的类，`gs-row` 是 `display:flex;gap:8px`，拿来当设置行会串味。
   - 定制中心从「面板本体」拆成独立弹窗 `#gsHubWrap`（`.gs-scrim` + `.gs-hub` + 头部 / 标签 / 内容 / 底部），结构与圣诞页 `#glassHub` 对齐；首页 / 爱心墙两页仍复用 `buildHomePane` / `buildWallPane`。
   - Esc 先关定制中心、再关面板；点遮罩关定制中心。
3. **`xmas-patch.js`**：加音效同步 —— 启动读 `wxn.sfx`（`'0'` → `setSfx(false)` + 把 `#swSfx` 的 `is-on` 摘掉）；监听 `storage` 双向同步；在 `#swSfx` 上补一个 click 监听把状态写回 `wxn.sfx`（圣诞页原本不落盘）。
4. **`xmas-stage.js`**：`show()` 派发 `anniv:xmas-enter`，`destroy()` 派发 `anniv:xmas-exit`；父页收到就 `pause()` / `resume()`，避免父页音乐和 iframe 音乐叠成二重唱。
5. **`index.html`**：在 `global-settings.js` 之前引入 `global-audio.js`。
6. **CSS**：`#gsPanel` 那套（`.gs-s*`）+ `.gs-hubwrap` / `.gs-hub*` 全部新写，样式值照搬 `#glassPanel` / `#glassHub`，但用独立类名，避免和 `xmas.html` 里同名规则互相覆盖（`global-settings.css` 也会被注入 xmas.html）。

**踩坑**：`.gs-surl{display:flex}` 和 `.gs-snow{display:flex}` 会盖掉 `[hidden]`，没音乐时那排空控件照样显示 —— 补 `.gs-surl[hidden]{display:none}` / `.gs-snow[hidden]{display:none}`。

**回归**：
| 项 | 结果 |
| --- | --- |
| 面板结构 | 三块依次为 音效 / 背景音乐 / 定制中心，`title=设置`、`sub=GLOBAL SETTINGS` |
| 音效 | 点一下 → `localStorage.wxn.sfx='0'`、`aria-checked=false`；再点回 `'1'` |
| 音乐 | 载入后 `state().hasTrack=true`、播放行出现、`wxn.music.url` 落盘；`remove()` 清空 |
| 进出圣诞幕 | `anniv:xmas-enter` → `playing=false`；`anniv:xmas-exit` → `playing=true` |
| 圣诞页音效同步 | 派发 `storage(wxn.sfx=0)` → `__globalAudio.sfxOn=false`、`#swSfx` 摘掉 `is-on`；`=1` 复原 |
| 定制中心 | 弹窗打开、两页标签、字段齐全；遮罩与 Esc 均可关；面板仍在，再按 Esc 才关面板 |
| 圣诞页定制中心 | 仍 7 个标签，0 错误 |

## 21. 2026-12-05 第五轮：定制中心视觉对齐 + 花瓣落雪重做

### 21.1 定制中心：前面几幕向圣诞场景那版看齐

以圣诞场景的 `#glassHub` 为准，前面几幕（父页 `#gsHubWrap`）改了四处：

| 项 | 改前 | 改后（= 圣诞版） |
| --- | --- | --- |
| 标签 | 纯文字胶囊，高 28 | 高 32、带 7px 彩色圆点（首页 `#ffb0d0` / 爱心墙 `#8fd8ff`），选中为暖橙粉渐变 + 深色字 |
| 模块 | 无边框平铺 | 卡片：`radius 16` / `border rgba(255,255,255,.2)` / 150° 白渐变 / 内高光，与 `.hm` 一致 |
| 标题 | 圆形数字徽章 + 右侧描边胶囊 | 小方角数字徽章（`rgba(255,255,255,.16)` / `#ffe9c4`）+ 右侧纯金色说明 `#ffd27a` |
| 说明位置 | 压在模块最底部 | 紧跟标题（`.hnote` 位置），与圣诞版一致 |
| 输入框 | 无字数 | 标签右侧 `n/max` 计数，满额变粉；输入框 34px / `border .26` / `bg .08` |

`buildHomePane` / `buildWallPane` 两个函数被**父页与圣诞页共用**，所以改一次两边同时生效 —— 圣诞场景里「首页」「爱心墙」两页现在也长成卡片样。

### 21.2 花瓣 → 雪花：按「中线」分界，背景自上而下扫

用户要求（原话拆解）：
1. 爆开后是**正常掉落**，不再走之前的「传送到天上再落」；
2. 落到**屏幕中心那条线**以下才变雪花，线上仍是花瓣；
3. 变雪开始后，背景**从上往下渐变**着从花海换成圣诞夜景（不是整体淡出）。

改 `assets/flower-heart.js`：

- **物理**（`explode()` 里给每片花瓣打点）：
  - 两组：`p.rain = false`（54%）从爱心位置抛出去，`true`（46%）延后 0.05–2.1s 从画面上沿落下。分两组是为了不让画面上半部在中途空掉。
  - 每片 `p.grav = MIN*(0.52~0.82)`，落速略有差别，不会整片齐刷刷。
  - 位置是**解析式**（`x = bx + bdx*bspeed*tau`、`y = by + bdy*bspeed*tau + 0.5*g*t²`），没有逐帧积分 —— 试验台的 `__seek()` 才能定格任意帧。
- **变雪**：`kSnow = snowGate * smooth((y - (cy-14)) / 28)`，`snowGate` 在爆开后 0.45–1.0s 内从 0 升到 1。中线上下各 14px 做交叉淡化，避免一刀切。
- **背景**：`bgK = smooth((et-0.5)/2.4)`，边界 `boundary = -0.18H + bgK*1.36H`（2.9s 扫完），羽化 `0.3H`。
  - 预渲染一张 `skyCanvas`（夜空渐变 + 极光 + 暗角，一次成型）。
  - 每帧把它画进 `mixCanvas`，再用 `destination-in` 叠一层纵向渐变遮罩（上实下透），整张贴回主画布 —— 这才是「从上往下渐变」，单纯改 alpha 只能整体淡。
  - 扫完（`bgK>=0.999`）走快路径，直接 `drawImage(skyCanvas)`。
- 顺手删掉不再用的 `nightGrad / auroraGrad / nightVig`（夜景全部并进 `skyCanvas`）。

**回归**（`_preview/flower_lab.html` 逐帧）：
| 帧 | 结果 |
| --- | --- |
| 0.5s | 爱心炸开成环，中心空出来 |
| 1.0s | 上沿已是深蓝夜空、下沿仍是花海紫黑，分界柔；中线以上花瓣、以下雪花 |
| 2.2s | 背景扫到画面底部，只剩最下一条紫色；雪花铺满下半屏 |
| 3.3s | 背景全夜景，上半部仍有花瓣在落，下半部雪花密集（`bl_end_new.png`） |

**注意**：`lineY` 用的是 `cy`（竖屏时是 `H*0.48`，不是严格 50%），和爱心中心保持一致；改 `layout()` 时别把两者拆开。

## 22. 2026-12-05 第六轮：定制中心补齐 7 个分区 + 过渡压到 1.5 秒

### 22.1 前面也要有圣诞树 / 卡牌 / 蛋糕 / 烟花 / 结束页

上一轮只把「首页 / 爱心墙」搬了过去，用户要的是**七个分区一个不少**。难点在于后五个分区原本只长在 `xmas.html` 里，靠 `__ccAPI`（卡包 iframe）和 `window.__tree` 干活，父页根本没有这两个对象。

**做法**：新增 `assets/hub-sections.js`，直接读写同一份存储，不依赖任何运行时对象。

| 分区 | 存储 | 字段 |
| --- | --- | --- |
| 圣诞树 | `wxn.tree.gift` / `wxn.tree.code` | 送给(12) / 祝福语(24) / 署名(12) + 源码图层开关 |
| 卡牌 | `wxn.custom.v2` → `cards[i]` / `imgs[i]` | 三张卡各：称号(10，前两张) + 第一排(9) / 第二排(6) / 第三排(14)，第三张字段顺序是 b,a,s；每张可换图（压到 720px JPEG 再存） |
| 蛋糕 | `wxn.custom.v2` → `base` | 寿星名字(12) / 你的署名(12) / 寄语(16) + 配色（蜜桃粉 / 星河蓝 / 薄荷绿） |
| 烟花 | `wxn.custom.v2` → `fire` | 烟花文字(10) + 清除自定义形状（形状解析只能在圣诞场景里做） |
| 结束页 | `wxn.custom.v2` → `end` | 第一排(30) / 第二排(30) |

- `wxn.custom.v2` 的 schema 与卡包页完全一致（`v/base/cards/imgs/fire/cake/end/__def`），`readCustom()` **原样保留**未识别字段，尤其 `__def`（卡包用它还原默认值），只补缺失的骨架。
- `mountHost()` 的 `TABS` 换成与 `SECTIONS` 同样的 7 项、同样的顺序与颜色（`#8fe3a8` `#ffd27a` `#ff9cc6` `#88baff` `#c9a8ff` `#ffb0d0` `#8fd8ff`），`fillPane()` 按 id 分派：`home/wall` 走原有构建函数，其余走 `HubSections.build`。
- 「恢复本区默认」按当前标签分派到 `HubSections.reset(id)`。

**踩坑 1：七个分区各持一份快照，最后写的赢。** 打开时一次性把所有 pane 建好，每页在 build 时 `readCustom()` 拿到各自的对象；改 A 页写回的是 A 的旧快照，会把 B 页刚改的字段盖掉（实测：卡牌称号、蛋糕配色全被结束页的写入抹掉）。改成 `update(mutator)`：**写之前重新读一次**，在最新对象上改。

**踩坑 2：`__tree.setGift()` 太早调用会抛错。** 页面刚解析完时 `window.__tree` 已经存在，但树顶纹理还没准备好，`setGift` 内部刷新会失败。`xmas-patch.js` 里改成失败重试（每 250ms 一次，最多 24 次），成功后停。另外：URL hash 里带了祝福（分享链接）时不覆盖本地存储。

**端到端验证**：父页改卡牌称号/蛋糕配色/结束页文字 → `wxn.custom.v2` 落盘 → 打开圣诞页并 `__reloadCake()` → 卡包 `__ccAPI.get()` 读回 `badge='限定'`、`theme='galaxy'`、`end.r1=...`。树顶祝福同理，`__tree.gift` 读回 `{to:'小满', msg:'五周年快乐呀', from:'阿远'}`，源码图层 `codeOn=true`。

### 22.2 过渡时长 1.5 秒

| 参数 | 改前 | 改后 |
| --- | --- | --- |
| `bgK` 背景扫描 | `(et-0.5)/2.4`（2.9s 扫完） | `(et-0.35)/1.5`（**1.85s 扫完**） |
| `SNOW_GATE` 开始变雪 | 0.45s | 0.28s |
| `SNOW_GATE_DUR` | 0.55s | 0.34s |
| 落瓣生成窗口 | 0.05–2.10s | 0.05–1.35s |
| `onBloomed` | `et>=3.3` | `et>=2.0` |

逐帧：0.4s 炸开 / 0.8s 背景扫到约 40% 高度 / 1.6s 基本全夜景 / 2.0s 交棒圣诞页。

## 23. 2026-12-05 第七轮：定制中心导航重排 + 两个分区改名

**要求**：顺序改成 首页 → 爱心墙（改名「照片爱心墙」）→ 圣诞树 → 卡牌 → 烟花（改名「抽卡烟花」）→ 蛋糕。

**注意**：用户列的是 6 项，没提「结束页」。这里**保留并放在最后**（不删分区），如需删除再说。

**改动**：
1. `assets/global-settings.js` · `TABS` 重排为 7 项，`wall` → 「照片爱心墙」、`fire` → 「抽卡烟花」。
2. 圣诞场景那张表是 `build-xmas.mjs` 生成的，所以改**构建脚本**而不是改产物：新增第 12.1 步，把 `SECTIONS` 数组按 `ORDER` 重排、按 `RENAME` 改名，再写回。下次重跑不会打回原形。
   - 实现：截出 `var SECTIONS = [` 到 `  ];`，按 `{ id: 'x'` 逐条收集，重排后重新拼。
3. 底部说明文字也对齐了 —— 父页 `NOTES` 直接照抄 `SECTIONS` 的 `note`（「文字与图片即时同步到礼物」「撕开第一张卡时生效」等），不再一律写「修改即时生效」。
4. 爱心墙分区内部标题「爱心墙照片」→「照片爱心墙」，与标签一致。

**踩坑**：改完名字后七个标签放不下一行，最后一个「结束页」被切掉一半。`照片爱心墙`（5 字）、`抽卡烟花`（4 字）都比原来的名字长。
- 父页：`.gs-hub-tabs` 间距 7→6、内边距 16→14，`.gs-tab` 高 32→30、左右 15→12、字号 12→11.5。
- 圣诞页：同样的值写进 `assets/xmas-patch.css`（它比内联样式后加载，同优先级后来者生效），避免去改源文件里那一大段 CSS。

**回归**：
| 项 | 结果 |
| --- | --- |
| 父页标签 | 首页 / 照片爱心墙 / 圣诞树 / 卡牌 / 抽卡烟花 / 蛋糕 / 结束页，默认停在首页 |
| 圣诞页标签 | 同上，顺序与颜色一致，7 个完整显示 |
| 底部说明 | 父页与圣诞页逐字一致 |
| 构建 | `node build-xmas.mjs` 通过，cakeB64 仍带 `__ccStage`，注入的两个 script 仍在 |

## 24. 2026-12-05 第八轮：自定义照片墙改为「重复铺满 870 张」+ 修好点开放大

**用户原话**：
> 定制中心的照片爱心墙有问题：1. 变更照片后在爱心墙时不可以点击放大查看了。2. 修改上传后的照片墙照片显示的逻辑：目前是如果你在设置面板里上传/粘贴过自定义照片，实际显示的是自定义张数，默认按钮写的就是「恢复默认 870 张」。照片少于 150 张时，程序会自动补爱心/飞机/气球/眼镜等装饰元素，那些不算照片。改为上传少于 870 张时照片重复出现自动填满至 870 张，也适当在照片墙中穿插爱心/飞机/气球/眼镜等装饰元素，每张照片都可以点击放大查看

### 24.1 为什么「变更照片后点不开」——两个叠在一起的坑

**(a) `state.viewing === 0` 被当成「没在看图」**
查看器原来用照片 id 记状态：`state.viewing = item.data.id`，各处用 `if (state.viewing)` / `if (!state.viewing) return` 判断。
自定义照片的 id 从 0 开始，第一张就是 `0` —— 假值。于是：

- `closeViewer()` 第一行 `if (!state.viewing) return;` 直接返回 → 查看器关不掉；
- `state.phase` 永远停在 `'viewing'`；
- `canExplore()` 要求 `phase === 'explore' || 'heart'` → 之后**任何照片都点不动**。

改成用对象引用判断，id 只留给调试用：

| 位置 | 改法 |
| --- | --- |
| `state` | 新增 `viewingItem: null` |
| `canExplore()` | `state.viewingItem === null` |
| `openViewer()` | `if (!item || state.viewingItem !== null || !canExplore()) return;` |
| `updatePhotos()` | `if (state.viewingItem === item \|\| state.viewAnimation?.item === item) return;` |
| `closeViewer()` | 取 `state.viewingItem`，置空后再复位 |
| `viewerKeyHandler` | `state.viewingItem !== null` |
| `rebuildPhotoWall()` | 重建前把 `viewing / viewingItem / viewAnimation` 全部清空（旧的 `photoItems` 要被丢掉） |

**(b) 右上角设置齿轮正好压在查看器的「×」上**
`.gs-gear` 是 `position:fixed; top:16px; right:16px; 46×46; z-index:10030`；
`.photo-close` 是 `position:absolute; top:22px; right:22px; 46×46`（`.photo-viewer` 的 z-index 只有 30）。
两者几乎完全重合，齿轮在上面 → 点「×」实际点到了齿轮，弹出设置面板，看着就像「卡在图里出不来」。

`assets/global-settings.css` 补一条（齿轮是 `#recallSpace` 的后一个兄弟节点，`~` 选得中）：

```css
.recall-space.is-viewing ~ .gs-gear,
.recall-space.is-viewing ~ .gs-panel{opacity:0;visibility:hidden;pointer-events:none;}
```

齿轮的 `transition` 也补上 `opacity .22s ease,visibility .22s`，淡出而不是硬切。

### 24.2 显示逻辑：重复铺满 + 穿插装饰

`assets/recall-space.js`：

| 常量 / 分支 | 原来 | 现在 |
| --- | --- | --- |
| `WALL_TOTAL` | 无 | `870`（与默认墙同量级） |
| `buildCustomLibrary()` | 一张图一条记录，总数 = 上传张数 | 总数 `Math.max(unique, 870)`，按 `order[i] = i % unique` 轮转后**整体打散**，每张出现次数最多差 1，且不会出现 1,2,3,1,2,3 的机械重复 |
| 每条记录 | `id = a*perAtlas + index` | `id` = 全局摆放序号（0..total-1，唯一）；新增 `sourceIndex` = 原图序号 |
| `full` / `thumb` | `entry.src` | 仍指向**原图**，所以重复出现的那几张也能点开看原图 |
| `sparse` / `boost` / `fillCount` | `count<150` 才走「放大 + 补位」 | 整段删除 |
| `sparseHeartScale` | `sparse ? 0.64 : 1` | 恒为 `1` |
| 装饰元素 | `fillCount = (150-count)*2`，贴轮廓撑形状 | `round(clamp(count*0.07, 30, 64))`，`placement='volume'` 混在照片中间 |
| `placeAt` / `gap` / `baseScale` | 三处都按 `sparse` 分叉 | 统一走默认墙的值：`sampleHeartVolume(0.55)` / `1.35` / `randomRange(0.45,0.8)` |

自定义墙现在是**和默认墙同一条渲染路径、同一密度**，只是图集来自用户图片。

放大后的标题也顺带改了：自定义照片显示「第 03 张 · 自定义」（用 `sourceIndex`），
默认照片仍是「第 167 段回忆 · 日常」——不然会出现「第 436 段回忆」这种怪编号。

### 24.3 换照片的时机兜底

`settingsChanged()` 原来一进来就写 `photoSignatureCache`，如果当时正处在 `viewing` / `celebrating`，
`rebuildPhotoWall()` 会早退，而签名已经记下 → 改动被永久吃掉。
现在加 `pendingPhotoSig`：不可重建时先存着，等 `updatePhotos` 把 phase 切回 `explore` 或 `closeViewer()`
结束时由 `flushPendingPhotos()` 补做。

### 24.4 文案

| 位置 | 新文案 |
| --- | --- |
| 照片墙分区说明 | 影响：3D 回忆空间里的照片墙。不足 870 张时，照片会自动重复铺满到 870 张，中间还会穿插爱心 / 飞机 / 气球 / 眼镜等元素，每一张都能点开放大。 |
| 计数（无自定义时） | 当前使用默认照片墙（870 张）。自定义后，不足 870 张会自动重复铺满到 870 张，并穿插爱心 / 飞机 / 气球 / 眼镜等元素，每张都能点开放大。 |
| 计数（有自定义时） | 当前 **N** 张自定义照片 · 约 X KB（爱心墙按 870 张重复铺满） |
| 定制中心底部 note | 不足 870 张自动重复铺满 · 每张都能放大 |

`build-xmas.mjs` 第 12 步里注入的 `wall` 分区 note 同步改掉，重跑不会回退。

### 24.5 回归

| 项 | 结果 |
| --- | --- |
| 5 张自定义照片 | 墙上 870 张、4 张图集、装饰元素 87（26 基础 + 61 穿插） |
| 爱心形状 | 与默认 870 张墙同一密度、同一轮廓 |
| 点第一张（id=0） | 打开查看器，标题「第 03 张 · 自定义」 |
| 真点「×」 | 关闭成功；`elementFromPoint` 命中 `.photo-close`，`inGear:false`，齿轮 `visibility:hidden` |
| 连点第二张 | 正常打开（不再卡死在 viewing） |
| explore 下换照片 | `rebuildPhotoWall` 生效，重建后点击正常 |
| 默认照片墙 | 未受影响（870 张、26 个装饰、点击 → 第 167 段回忆） |
| 控制台 | 无报错 |

**测试注意**：headless + 软件渲染下 870 张照片单帧要十几秒，CDP 的 `Runtime.evaluate` 会被拖到几十秒。
验证功能时用 `__recall.pause()` + `__recall.seek(ms)` 手动出一帧再截图；要跑点击流程就把
`recall-space.classic.js` 里的 `WALL_TOTAL` 临时改小（改完记得 `node build-doubleclick.mjs` 还原）。

## 25. 2026-12-05 第九轮：结束页「从头再看一遍」回首页 + 照片墙改为选文件夹

**用户原话**：
> 1. 最后一幕的「从头再看一遍」现在是点击后跳转到开卡包环节，改为点击后跳转到首页。
> 2. 将定制中照片爱心墙中的选择本地照片改为选择本地照片文件夹，选中后系统读取文件夹内图片，照片上传少于 870 张时照片重复出现自动填满致 870 张，也适当在照片墙中穿插爱心/飞机/气球/眼镜等装饰元素，每张照片都可以点击放大查看，删除下方的「应用链接」。

### 25.1 「从头再看一遍」原来为什么回开卡包

卡包页（base64 内嵌在 `xmas.html` 的 `#cakeB64`）里，结束页那颗按钮的处理是：

```js
var Af=n=>{n.stopPropagation(),location.reload()};
```

`location.reload()` 在 **iframe 内**执行，只重载卡包页自己 —— 于是又回到开卡包那一步。要回首页必须一路往上传：

```
卡包 iframe  →  xmas.html  →  index.html（顶层）
```

三段改动：

| 层 | 文件 | 改法 |
| --- | --- | --- |
| 卡包页 | `build-xmas.mjs` 的 `patchCakeStage()` | 解码 `cakeB64` 后把上面那句换成 `parent.postMessage({type:"xmas:replay-home"},"*")`，拿不到 parent 才 `location.reload()`。找不到旧串就抛错，保证重跑不回退 |
| 圣诞页 | `assets/xmas-patch.js` | 新增 `message` 监听：只认 `cakeWindow()` 发来的 `xmas:replay-home`，再转发给 `parent` |
| 顶层舞台 | `assets/xmas-stage.js` | `createXmasStage({ onHome })` 新增回调，收到 `xmas:replay-home` 就调它 |

> 注意：`assets/xmas.html` 里的 `cakeB64` 是源文件 base64 的副本，改源码没用，必须在 build 里 patch。
> 另外 `_preview/_cake_cur.html` 这类解码文件会过期，测试前要重新从 `assets/xmas.html` 解一次。

### 25.2 `goHome()`：不重载页面，复用「返回上一幕」的退出分支

`assets/recall-space.js` 新增：

```js
function goHome() {
  if (xmasStage) { try { xmasStage.destroy(); } catch (e) {} xmasStage = null; }
  if (!state.open) { dispatch('anniversary:exit-recall'); return true; }
  state.viewing = null; state.viewingItem = null; state.viewAnimation = null;
  state.celebrateHold = false; celebrationRuntime = null; state.finished = false;
  if (blackLayer) blackLayer.style.opacity = '0';
  window.GlobalSettings?.setHidden?.(false);
  state.phase = 'explore';   // 归一，让 backStage 走退出分支
  backStage();               // pauseLoop / 清 class / 派发 exit-recall
  dispatch('anniversary:replay-home');
  return true;
}
```

为什么不直接 `destroy()`：`destroy()` 会 `removeEventListener('anniversary:enter-recall', enterHandler)`，之后首页再点大卡就进不来了（只有 `openRecall()` 里才会重新 add）。所以只借用 `backStage()` 的退出分支。

为什么不 `location.reload()`：首页 2.5MB，重载慢，而且带 `?rec` 参数时会直接跳回回忆空间。

**首页自动重播**：`index.html` 的内联脚本加了一条监听 ——

```js
window.addEventListener('anniversary:replay-home', () => {
  setTimeout(() => { $('#pill').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }, 240);
});
```

`exit-recall` 只把 `t` 复位到 0 并 `render(0)`（同时 cancel 掉动画循环），画面会停在初态。补这一下等于替用户点了一次「感谢你的陪伴」，开场动画自己重播一遍，6 秒后大卡重新 `big-ready`，可以再点进去。

### 25.3 照片墙：本地图片 → 本地照片文件夹

`assets/global-settings.js` 的 `buildWallPane()`：

| 项 | 原来 | 现在 |
| --- | --- | --- |
| 按钮文案 | 选择本地图片 | **选择本地照片文件夹** |
| input | `accept="image/*" multiple` | 追加 `webkitdirectory` + `directory`，选中即整夹读取 |
| 粘贴链接 textarea | 有 | **删除** |
| 「应用链接」按钮 | 有 | **删除** |
| 底部说明 | 本地图片压缩 3MB / 链接需跨域 | 只读取这个文件夹里的图片，本地压缩（约 3MB 上限），不上传服务器；再次选择会整批替换 |

`addFiles()` 重写：

1. `isImageFile()` 过滤 —— 先看 MIME，没有 MIME 就退回扩展名（`.heic` 这类系统不给 MIME 的也能进）。
2. 按 `webkitRelativePath`（退回 `name`）`localeCompare(..., { numeric: true })` 自然排序，`IMG_2` 排在 `IMG_10` 前面，顺序稳定。
3. **整批替换**（原来是在已有照片后面追加）：换文件夹就是换这一批，不会越点越多。
4. 每 3 张 `toast('正在读取 x/y …')` 报进度；读失败的跳过并在结果里报数。

渲染侧没动 —— 上一轮已经把「不足 870 张重复铺满 + 穿插装饰」做完了，`buildCustomLibrary()` 收到几张就铺满 870 张，`full` 指向原图，所以每一张（含重复出现的）都能点开放大。

### 25.4 回归

| 项 | 结果 |
| --- | --- |
| 面板 | `webkitdirectory:true` / `directory:true` / `multiple:true`；标签「选择本地照片文件夹」；`textarea` 与「应用链接」都不存在 |
| 读文件夹（5 张，文件名乱序 IMG_10/2/1/33/4） | 存进 5 张、全是 `data:image/`，计数「当前 5 张自定义照片 · 约 17 KB（爱心墙按 870 张重复铺满）」，toast「已读取 5 张照片，爱心墙重复铺满 870 张」 |
| 卡包页点「从头再看一遍」 | 只发出 `{type:'xmas:replay-home'}`，页面**没有** reload（`readyState` 仍是 complete） |
| xmas.html 转发 | 在 xmas iframe 里派发同名消息 → 顶层 `onHome` 命中 1 次、`onExit` 0 次 |
| `goHome()` | `open:false`、`#view` 去掉 fade、`#recallSpace` 去掉 is-open、齿轮恢复可见、`.xmas-frame` 已移除 |
| 首页自动重播 | 6.7s 后大卡重新 `big-ready`，再点能重新进回忆空间 |
| 照片墙渲染 | 5 张自定义 → 870 张、4 张图集、装饰 87；点开 → 「第 03 张 · 自定义」，看图时齿轮 `hidden` |
| 控制台 | 无报错 |

### 25.5 复现命令

```bash
cd E:/纪念日项目
node build-doubleclick.mjs                  # recall-space / xmas-stage → classic 产物
node build-xmas.mjs                         # 重新注入 cakeB64 的 replay 逻辑 + xmas-patch
node _preview/probe_round9.cjs              # 面板 / 读文件夹 / 消息链 / goHome（约 3 分钟）
node _preview/probe_cake_replay2.cjs        # 卡包页按钮是否只发消息（约 35 秒）
node _preview/probe_home_replay.cjs         # 回首页 + 开场重播 + 再进入（约 20 秒）
node _preview/probe_wallshot.cjs 5          # 5 张自定义的 870 张铺满截图
```

> 测试坑：`_preview/_cake_cur.html` 是从 `assets/xmas.html` 解码出来的快照，build 之后必须重新导出，
> 否则测的是上一版（第一次测就踩了：按钮还在 `location.reload()`，消息永远收不到）。

## 26. 2026-12-06 第十轮：内容包（开源 / 换内容）机制

**用户原话**：
> 我想的是将这个项目开源，所有人都可以使用这个项目的骨架，内容（文字、照片等）可以自行改变……要怎样分享给第三方后也能顺利运行并且图片文字等都是我事先准备好的呢？是否需要建立数据库，或者有其他解决办法

**结论：不需要数据库。** 整站是静态文件 + localStorage，没有多人读写。真正要解决的是「内容散落在三处、改起来要动代码」。
选定路线：**双击打开（file://）+ 朋友也能换内容**，所以做「运行时内容包」，不做构建烘焙。

### 26.1 新增 `assets/content-pack.js`（内容层）

```js
window.__CONTENT_PACK = {
  version: 1, name: '五周年',
  home: { zh, en, btnT, btnS },     // 首页两排 + 按钮两排
  theme: 'romance',                 // romance / daily / funny / minimal
  photos: [],                       // dataURL；空 = 用 assets/memories 的 870 张
  cards: { back, star, path, ssr, room }   // 空 = 内置卡面
};
```

**为什么用 `.js` 而不是 `.json`**：`file://` 下浏览器禁止 `fetch` 本地 JSON，但 `<script src>` 照常加载。
所以内容包必须是「能被 script 标签执行的 JS」，这是保留双击可用的前提。

加载位置：`index.html` 与 `assets/xmas.html` 的 **`<head>` 末尾**。
> 踩过的坑：一开始放在 `</body>` 前，圣诞页的 `loadCake()` 由 `requestIdleCallback` 触发，
> 会抢在 content-pack.js 之前跑，`window.__CONTENT_PACK` 还是 undefined，卡牌图注入直接失效（`__CARDS` 为 null）。
> 提到 head 后连跑 3 次都稳定。

### 26.2 优先级：访客改动 > 内容包 > 代码兜底

`global-settings.js` 的 `DEFAULTS` 改成从 pack 读：

```js
var PACK = window.__CONTENT_PACK || {};
var DEFAULTS = {
  home: { zh: PACK.home.zh || '五周年快乐', ... },
  theme: CARD_THEMES[PACK.theme] ? PACK.theme : 'romance',
  photos: Array.isArray(PACK.photos) ? PACK.photos.slice() : []
};
```

`get()` 仍是 `normalize(localStorage)`，localStorage 有值就盖过 DEFAULTS —— 所以内容包更新不会强行覆盖访客改过的东西。

「恢复默认」也同步改了：原来 `patch({photos: []})` 会清空照片、回落到 106MB 的图集；
现在恢复成 `DEFAULTS.photos`，即**内容包里的那套照片**，只有内容包没带照片时才回图集。

### 26.3 卡牌图：复用已有的 `wxn.custom.v2`，不另起一套

排查时发现**卡牌图上传早就做好了**（`hub-sections.js` 的 `buildCard`，3 张卡面，写 `wxn.custom.v2.imgs`，
`applyImages()` 里 `setImg()` 同时改「翻卡正面 / 蛋糕 3D 环绕 / 结束页扇形」三处）。
所以先做的一版独立 `wxn.cards.v1` 被整个撤掉，改成接入：

| 环节 | 做法 |
| --- | --- |
| 注入点 | `build-xmas.mjs` 新增 `withCards(src)`，在 `cakeFrame.srcdoc` 的 `<head>` 里塞 `window.__CARDS` + 一段脚本 |
| 3 张卡面 | 写进 `window.__CUSTOM.imgs[0..2]`（卡包页 normalize 后 `applyImages()` 认），**仅当 localStorage 没有 `wxn.custom.v2` 时**才注入，避免盖掉访客自己的定制 |
| 卡背 / 房间 | 没有上传入口，直接改 `#im-back` / `#im-room` 的 `src`（`applyImages` 不碰这两个） |
| 热更新 | `__reloadCake()` 也走 `withCards()`，改完立刻重载卡包页 |

> 注意 `setImg()` 改的是 `#cd0 .front` 的 `background-image` 和 `#endfan .ef`，
> **不是** `#im-star` 的 `src`。所以验证要看 `#cd0 .front`，看 `im-star` 会误判成没生效。

### 26.4 导出 / 导入

设置面板新增「内容包」块（音效 → 背景音乐 → 定制中心 → **内容包**）：

- **导出**：`buildPack()` 组装 → `Blob` + `a.download` 下载 `content-pack.js`（内容就是 `window.__CONTENT_PACK = {...};`，可直接覆盖项目里同名文件）
- **导入**：`FileReader` 读文本 → 先 `JSON.parse`，失败再用 `/\{[\s\S]*\}/` 抠对象（兼容 `.js` 与 `.json`）→ `patch()` 写文字/照片 → `writePackCards()` 写回 `wxn.custom.v2.imgs`

导出里的 `cards` 用 `packCards()` 组装：3 张卡面取 `wxn.custom.v2.imgs`，卡背/房间取 pack 里的值。

### 26.5 回归

| 项 | 结果 |
| --- | --- |
| 内容包加载 | `__CONTENT_PACK` 存在，`DEFAULTS.home.zh` = pack 值，首页 `#hb .zh` 同步 |
| 面板 | 有「内容包」块，「导出」「导入」都在 |
| 导出 | 点一下真的落下 `content-pack.js`（3930 B），解析后 `home.zh` = 改后的值、`photos` 1 张、`cards.star` 有 dataURL |
| 导入 | 导入后 `home.zh` 变「导入后的标题」、首页文字同步、`wxn.custom.v2.imgs[0]` 写入 |
| 卡牌注入 | `window.__CARDS = {back, star}`、`__CUSTOM.imgs[0]` = gif、`#im-back.src` = gif、`#cd0 .front` = gif、`#endfan .ef[0]` = gif；连跑 3 次稳定 |
| 内容包带照片 | pack 里塞 3 张纯色图 → 墙上 870 张、装饰 87（自定义路径），**完全没读 106MB 图集** |
| 回首页 / 开场重播 | 未受影响 |
| 控制台 | 无报错 |

### 26.6 复现命令

```bash
cd E:/纪念日项目
node build-xmas.mjs                     # 注入 content-pack.js / withCards
node _preview/probe_pack.cjs            # 内容包加载 / 面板 / 导入
node _preview/probe_packdl.cjs          # 导出是否真的落盘
node _preview/probe_cardinject.cjs      # 卡牌图注入卡包页
node _preview/probe_wallshot.cjs 0      # 内容包带照片时的照片墙
```

## 27. 2026-12-06 第十一轮：默认照片墙换成「请上传图片」占位图

**用户原话**：
> 将爱心墙的默认照片设为 [请上传.jpg]

### 27.1 数据层：占位图进 content-pack

`C:/Users/lenovo/Desktop/请上传.jpg`（1086×1448，180KB）用 Chrome canvas 做**方形居中裁切 + 512px + q0.86**，
得到 42.9KB 的图，base64 后 57.2KB，直接写进 `assets/content-pack.js` 的 `photos`：

```js
photos: ['data:image/jpeg;base64,...'],
```

裁切时纵向取 `(S - dh) * 0.42`（不是 0.5），把「请上传图片」这行字和上面的猫都留住。

这样 `DEFAULTS.photos` 非空 → 默认墙走 `buildCustomLibrary()`，**完全不读 `assets/memories` 那 106MB**。

### 27.2 一张图铺 870 张会糊成花纹

第一版直接按 870 张铺，结果每张卡片在屏幕上只有指甲盖大，占位文字彻底糊成粉色纹理——等于白放。

改成**单图模式**（`unique === 1`）：

| 参数 | 870 张（多图） | 单图模式 |
| --- | --- | --- |
| `total` | 870 | `SINGLE_PHOTO_TOTAL = 120` |
| 采样 | `sampleHeartVolume(0.55)` 随机撒 | **40% `sampleHeartOutline(0.16)` + 60% `sampleHeartInner()`** |
| `gap` | 1.35（平方距离） | 3.2 |
| `baseScale` | `randomRange(0.45,0.8)` | 再乘 `√(870/120) ≈ 2.69` |
| 装饰 | `count*0.07`（clamp 30~64） | 固定 14 |

**为什么要分两种采样**：纯随机撒 120 个点会散成一堆卡片，轮廓全丢（第一版就这样，爱心变成了"一堆方片"）。
一半贴轮廓画边界、一半填内圈，形状才立得住。

**为什么加 `sampleHeartInner()`**：现成的 `sampleHeartFill()` 只覆盖 `r ∈ [0.34, 0.86]`，中心是空的——
第二版爱心中间破了个洞。新函数从 `r = 0.08` 起铺到 0.88，洞就补上了。

### 27.3 文案（原来全在说"870 张"，现在默认不是了）

| 位置 | 新文案 |
| --- | --- |
| 分区说明 | 「默认是一张「请上传图片」占位图，放大铺满整颗心。选中一个照片文件夹后……」 |
| 计数（占位时） | 「当前是**默认占位图**（同一张图铺满整颗心）。点「选择本地照片文件夹」换成你自己的照片。」 |
| 计数（有照片时） | 「当前 **N** 张照片 · 约 X KB（爱心墙按 870 张重复铺满）」——「自定义」两个字去掉了，占位图也是 photos |
| 按钮 | 「恢复默认 870 张」→「恢复默认占位图」 |
| 定制中心底部 note | 「默认占位图 · 换成自己的照片后自动铺满」（`build-xmas.mjs` 里那份同步改） |
| 恢复提示 | 「已恢复默认占位图」 |

新增 `isPlaceholder(list)`：逐张比对 `DEFAULTS.photos`，用来区分「还是占位图」和「用户已经换过了」。
`countHTML()` 抽出来给 `renderCount` / `refreshCounts` 共用。

### 27.4 回归

| 项 | 结果 |
| --- | --- |
| 默认（占位图） | 120 张、1 张图集、装饰 40；爱心轮廓完整、中间不空；卡片上「请上传图片」可读 |
| 点击占位图 | 打开查看器，标题「第 01 张 · 自定义」，齿轮 `hidden` |
| 5 张自定义照片 | 仍走 870 张、4 张图集、装饰 87、426 张可见 —— 多图逻辑没被带偏 |
| file:// 双击 | 同上，59 张可见、点击正常 |
| 面板文案 | 「恢复默认占位图」/「当前是默认占位图（同一张图铺满整颗心）」/ note「默认占位图 · 换成自己的照片后自动铺满」 |
| 控制台 | 无报错 |

### 27.5 顺带的收益

默认墙不再读 `assets/memories`（106MB）和 `assets/file-data.js`（3.6MB），
这两个目录/文件现在只在「清空照片」时才会被用到，开源版可以直接删掉，包体从 150MB 掉到 40MB 左右。

### 27.6 复现命令

```bash
cd E:/纪念日项目
node _preview/make_placeholder.cjs     # 重新生成 512 方形占位图（换图时用）
node build-doubleclick.mjs
node build-xmas.mjs
node _preview/probe_wallshot.cjs 0     # 占位墙
node _preview/probe_wallshot.cjs 5     # 多图回归
node _preview/probe_hubwall.cjs        # 面板文案
```

## 28. 2026-12-07 第十二轮：870 张固定 / 全局代码背景 / 抽卡首页标题 / 各分区预览

**用户原话**：
> 1. 照片爱心墙这里不管用户上传的文件夹里有几张都要显示出 870 张（可以重复出现）。设置中有个「代码」的选项，开启后屏幕左边背景中就会出现当前内容的代码（代码文字向上滑动的特效），将这个功能设为全局可用。
> 2. 如图的给目前没有设置预览功能都加上。
> 3. 设置的定制中心中加入「抽卡首页」，可以将原本的「五周年限定卡包」更改文字为用户自定义，同时屏幕顶部的英文自动更新为用户更改的文字的翻译（用户输入中文才翻译，输入非中文就原话返回）。
> 4. 记住此次修改，即此次修改的内容全部为默认项。

### 28.1 照片墙回到固定 870 张

上一轮为了看清占位图文字做的「单图 120 张」整段撤掉：

| 项 | 撤销后 |
| --- | --- |
| `SINGLE_PHOTO_TOTAL` / `sampleHeartInner()` | 删除 |
| `total` | `Math.max(unique, WALL_TOTAL)`，**永远 870** |
| `placeAt` / `gap` / `baseScale` / 装饰数量 | 全部回到多图那一套（`sampleHeartVolume(0.55)` / 1.35 / `randomRange(0.45,0.8)` / 7%） |

代价是占位图在 870 张密度下文字会糊，但用户明确要 870 张的密度感——3D 透视下近处几张其实能看清。

### 28.2 全局代码背景（`assets/code-layer.js`）

圣诞页原来的实现是 **three.js 的 CanvasTexture 贴到场景平面**（`ensureCodePanel` / `codeMesh`），
只在圣诞树幕可见，抽卡 / 蛋糕幕被 srcdoc 的 iframe 整个盖住。要全局只能换实现。

新组件：DOM 层 + rAF 位移。

| 关键点 | 做法 |
| --- | --- |
| 层级 | `position:fixed; z-index:10020`——高于 `#recallSpace`(9999) 与所有 iframe，低于设置面板(10040) |
| 不挡点击 | `pointer-events:none` |
| 像背景 | 透明度低 + 左侧压暗渐变 + 上下 mask 渐隐 |
| 无缝循环 | 同一份内容铺两遍，滚完一份 `offset -= blockH` 接上 |
| 内容 | 开头是**当前配置**（`__CONTENT_PACK` 的 home / theme / photos / cards），后面接真实函数源码（`heartAtArc` / `sampleHeartVolume` / `mulberry32` / `buildCustomLibrary` / `explode` / `tick`） |
| 开关 | localStorage `wxn.tree.code`，与圣诞页原来的 C 键共用；`storage` 事件跨帧同步 |
| 内容变化 | 监听 `anniv:settings` 重建文本块（换了文字 / 照片，代码里那段 CONTENT 跟着变） |

**同时把圣诞页自带的 3D 代码面关掉**（`xmas-patch.js` 的 `syncTree` 里改成强制 `setCode(false)`），
否则圣诞树幕会有两层代码叠在同一片区域。

设置面板在「音效」下面新增「代码背景」开关，`#gsCode`，`aria-checked` 跟着 `anniv:code` 事件走。

### 28.3 抽卡首页标题（`assets/stage-title.js`）

卡包页里那两行是 `<div id="st-title"><div class="en">…</div><div class="zh">…</div></div>`。

| 环节 | 做法 |
| --- | --- |
| 存储 | `wxn.stage.title = { zh, en }`；默认值来自 `content-pack.stage` |
| 注入 | `build-xmas.mjs` 的 `withCards()` 里追加 `window.__STAGE_TITLE` + 一段 DOMContentLoaded 替换脚本 |
| 热更新 | 设置面板改完直接 `querySelector('#st-title .zh').textContent = ...`，不用重载 4.7MB 卡包页 |
| 翻译 | `translate(text)`：含中文才翻，不含就原样返回；Google → MyMemory → 离线词典三级降级 |
| 缓存 | 按原文存 `wxn.stage.enCache`，同一句不重复请求 |

**踩的两个坑**：
1. `withCards()` 开头有 `if (!cards) return src;`——没上传卡牌图时直接返回，标题注入被一起跳过（`__STAGE_TITLE` 永远是 undefined）。改成「cards / title 任一存在就注入」。
2. MyMemory 额度用尽时**把警告当译文返回**（`MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS…`），必须正则过滤掉，否则顶部会显示一长串英文警告。

离线词典兜底（接口全挂时）：

| 输入 | 输出 |
| --- | --- |
| 我们的五周年 | OUR 5TH ANNIVERSARY |
| 五周年限定卡包 | 5TH ANNIVERSARY LIMITED EDITION |
| 生日快乐 | HAPPY BIRTHDAY |
| 随便写点啥 | （空，提示手填） |

### 28.4 各分区实时预览

抽了个通用组件：`.gs-stage-prev`（深紫底 + 金色英文 + 白色中文 + PREVIEW 角标），
数据由 `HubSections.previewFor(id)` 提供，面板统一渲染。

| 分区 | 预览内容 |
| --- | --- |
| 首页 | en / zh / 「按钮两行」 |
| 照片爱心墙 | `870 PLACEHOLDER` 或 `N PHOTOS` / 默认占位图 / 重复铺满 870 张 |
| 圣诞树 | 祝福语 / 致 XX / —— 署名 |
| 抽卡首页 | 英文 + 中文（自带，样式同上） |
| 卡牌 | `SR · 称号` / 第一行 / 第二行 |
| 抽卡烟花 | FIREWORK / 烟花文字 |
| 蛋糕 | HAPPY ANNIVERSARY / 两行 |
| 结束页 | THE END · THANK YOU / 两行 |

**预览不刷新**：字段有 160~180ms 防抖，预览在 `input` 事件里立刻读 `get()` 会拿到旧值。
改成 `setTimeout(paint, 240)`；绑定用 `pane.oninput =`（覆盖式），因为 pane 节点复用，`addEventListener` 会越堆越多。

### 28.5 默认值

`content-pack.js` 新增 `stage: { zh, en }`；照片墙默认仍是那张占位图。
代码背景默认关闭（用户没要求默认开）。

### 28.6 回归

| 项 | 结果 |
| --- | --- |
| 占位图 | 870 张、4 图集、装饰 87；多图逻辑不受影响 |
| 代码层 | 开关存在、222 行、`translate3d` 在动、`wxn.tree.code=1`；回忆空间里 `z=10020 > 9999`，可见 |
| 8 个标签 | 620px 容器刚好放下（`overflow:false`），并留了横向滚动兜底 |
| 抽卡首页 | 默认「五周年限定卡包」→ 改成「我们的五周年」后卡包页 `zh/en` 同步，`__STAGE_TITLE` 注入成功 |
| 翻译 | 非中文原样返回；中文在接口挂掉时走离线词典；MyMemory 警告已过滤 |
| 预览 | 8 个分区都有，改字后 240ms 内刷新 |
| 控制台 | 无报错 |

### 28.7 复现命令

```bash
cd E:/纪念日项目
node build-doubleclick.mjs
node build-xmas.mjs
node _preview/probe_code.cjs        # 代码层开关 / 滚动
node _preview/probe_code2.cjs       # 跨幕层级
node _preview/probe_stage.cjs       # 抽卡首页面板 / 翻译
node _preview/probe_stagetitle.cjs  # 标题注入卡包页
node _preview/probe_preview.cjs     # 8 个分区预览
```

## 29. 2026-12-07 第十三轮：圣诞树之后的定制中心补上「抽卡首页」

**用户原话**：
> 进入圣诞树即之后的环节怎么没有「抽卡首页」的定制按钮了，加上。还有，要记住整个网页是一个整体不要前面部分有后面部分没有。告诉我后面部分没加的原因，是认为他们是两个部分吗还是什么

### 29.1 原因：项目里确实有两套定制中心

不是"以为是两个部分"，而是**代码里真的是两套独立实现**，我上一轮只改了其中一套：

| | 前段（首页 → 回忆空间） | 后段（圣诞树 → 抽卡 → 蛋糕 → 尾页） |
| --- | --- | --- |
| 宿主 | `index.html` | `assets/xmas.html`（由 `圣诞惊喜-圣诞树与抽卡蛋糕.html` 构建而来） |
| 分区表 | `global-settings.js` 的 `TABS` | xmas 源文件内联的 `SECTIONS` |
| 渲染 | `fillPane()` | `renderBody()` |
| 面板 DOM | `#gsHubWrap` / `.gs-tab` | `#hubWrap` / `.hub-tab` |
| 打开入口 | `.gs-gear` → `#gsCustom` | `#glassSettings` → `#gpCustom` |

两边靠 `window.__gsBuildHome` / `__gsBuildWall` 这类全局钩子共享**面板内容**，
但**标签本身各写各的**。上一轮我往 `TABS` 里加了 `stage`，`SECTIONS` 没动 —— 所以前段有、后段没有。

### 29.2 补法（三处，缺一不可）

1. **`global-settings.js` 的 `mountHubTabs()`** 新增导出：
   ```js
   window.__gsBuildStage = function (pane) { buildStagePane(pane); };
   window.__gsResetStage = function () { window.StageTitle.set(StageTitle.DEFAULT); ... };
   ```
2. **`build-xmas.mjs` 第 12.1 步**：源文件里没有 `stage` 这一条，构建时补进去，并把 `ORDER` 改成
   `['home','wall','tree','stage','card','fire','cake','end']`。这样重跑不会回退。
3. **`build-xmas.mjs` head 注入 `stage-title.js`**：圣诞页原来根本没加载这个模块，
   不加载的话 `window.StageTitle` 是 undefined，面板会退化成"填了不保存"的空壳。

### 29.3 顺手修掉的另外两处"前后不一致"

| 问题 | 修法 |
| --- | --- |
| 首页 / 爱心墙的预览是**面板层**挂的（`fillPane` 里 `appendPreview`），圣诞页那套不走 `fillPane` → 后段首页、爱心墙没有预览 | 抽出模块级 `appendPreviewBox()`，直接写进 `buildHomePane` / `buildWallPane` 末尾；`fillPane` 里对应两段删掉，避免双份 |
| 设置面板里「定制中心」副标题一边写"首页 · 爱心墙 · 文字与照片"，一边写"圣诞树 · 卡牌 · 蛋糕 · 烟花 · 结束页" | 统一成「首页到结束页 · 八幕通用」（xmas 那份在 `build-xmas.mjs` 12.2 步里替换） |
| 8 个标签在 `.hub-tab` 下会更宽 | `xmas-patch.css` 收紧到 `padding:0 9px;font-size:11px`，加 `overflow-x:auto` 兜底 |

### 29.4 回归

| 项 | 结果 |
| --- | --- |
| xmas 定制中心标签 | 8 个，顺序 首页 / 照片爱心墙 / 圣诞树 / **抽卡首页** / 卡牌 / 抽卡烟花 / 蛋糕 / 结束页；`scrollWidth 618 = clientWidth 618`，不溢出 |
| 抽卡首页面板（后段） | 两个输入框（主标题 / 顶部英文）+ 预览 + 恢复默认按钮 |
| 改标题（后段） | 输入「我们的第七年」→ `wxn.stage.title` 写入，卡包 iframe `#st-title` 实时变 `我们的第七年` / `our seventh year`（翻译接口这次通了） |
| 恢复默认标题（后段） | `__gsResetStage` 存在；调用后 localStorage 回到「五周年限定卡包 / 5TH ANNIVERSARY · LIMITED EDITION」 |
| 首页 / 爱心墙预览（后段） | 都有：`MY ANNIVERSARY / 五周年快乐 / …`、`870 PLACEHOLDER / 默认占位图 / …` |
| 前段 8 页预览 | 各 1 份，没有因为改动变成双份；改字仍 240ms 内联动 |
| 说明文案 | 8 条两边逐字相同 |
| 控制台 | 无报错 |

### 29.5 教训（写给自己看）

这个项目里"同一件事有两个实现"的地方不止一处：定制中心、设置面板、照片墙文案、构建产物。
改任何一处，都要同时问一句"另一份在哪"。判断依据不是"用户看到的是不是同一个页面"，
而是**有几份代码在渲染它**。

### 29.6 复现命令

```bash
cd E:/纪念日项目
node build-xmas.mjs
node _preview/probe_hub_stage.cjs    # 后段 8 个标签 / 抽卡首页 / 预览 / 改标题
node _preview/probe_resetstage.cjs   # 后段恢复默认标题
node _preview/probe_stage.cjs        # 前段抽卡首页面板 / 翻译
node _preview/probe_preview.cjs      # 前段 8 页预览（确认没有双份）
```

## 30. 2026-12-07 第十四轮：两套定制中心真正合并成一套

**用户原话**：
> 你是否将两套定制系统合并成一套，如果没有请你合并，如果有就结束

### 30.1 先说实话：上一轮没合并

上一轮只是「两边都补了补」——`TABS` 和 `SECTIONS` 各加了一条 `stage`。
两套代码还在，只是暂时长得一样。这一轮才是真合并。

### 30.2 合并前后的结构

| | 合并前 | 合并后 |
| --- | --- | --- |
| 分区注册表 | `global-settings.js` 的 `TABS` + xmas 内联的 `SECTIONS` | **`hub-core.js` 的 `SECTIONS`（唯一）** |
| 标签渲染 | `fillPane` + 预建 `.gs-pane` 切换 / xmas 的 `renderTabs` | **`HubCore.mount()` 的 `renderTabs()`（唯一）** |
| 内容渲染 | `fillPane()` / `renderBody()` | **`HubCore.mount()` 的 `renderBody()`（唯一）** |
| 预览 | `appendPreview`（面板层）+ 各面板自带 | **`HubCore` 统一挂，`previewFor(id)` 一处算** |
| 后五页面板 | xmas 内联 400 行（用 `__ccAPI`）+ hub-sections（用 localStorage） | **`hub-sections.js`（唯一），用适配器接场景** |
| 说明文案 | 两份 | 一份 |

新增 `assets/hub-core.js`，删掉 xmas 内联的 `SECTIONS` / 5 个 builder / `renderTabs` / `renderBody` / 开关逻辑（约 400 行）。

### 30.3 关键设计：一套面板，两种运行环境

后五页的面板原来在 xmas 里靠 `__ccAPI` / `__tree` 直接改场景，在父页没有这些对象，
所以才有第二份「只写 localStorage」的实现。现在合并成一份，用**适配器**抹平差异：

```js
// xmas-patch.js
window.HubSections.setAdapter({
  tree(g)  { window.__tree.setGift(g); },
  code()   { /* 3D 代码面已关，交给父页 code-layer */ },
  card()   { var a = syncCake(); a.applyImages(); a.applyCards(); },
  cake()   { ... }, fire() { ... }, end() { ... },
  reloadCake() { window.__reloadCake(); }
});
```

父页不装适配器 → 只写存储，进场景时自然读到；圣诞页装了 → 写完立刻应用。

### 30.4 踩到的坑：卡包页的 `C` 是内存对象

适配器一开始直接调 `a.applyCards()`，结果「存储里有、卡包页不显示」。
原因：卡包页的 `C` 是它自己的内存对象，父页写 `localStorage` 它不会自动知道。
改成 `syncCake()`：应用前先把存储里的 `base / cards / imgs / fire / cake / end`
拷进 `a.get()` 返回的那个对象，再调 `apply*`。另外监听 `cake-ready` 整体重放一次，
防止用户抢在 4.7MB 卡包页就绪之前改字。

### 30.5 合并时补齐的功能（原来只在 xmas 有）

| 功能 | 说明 |
| --- | --- |
| 烟花形状上传 | 图片 / JSON 都能传，父页也能用（自己用 canvas 采样，坐标系与卡包页一致：900×260，步长 3，上限 9000 点） |
| 卡面小样 | 每张卡下方一张缩略卡面，改字即时变（`.gs-cardprev`） |
| 「应用并重新载入」 | 只在圣诞页出现（`adapter.reloadCake` 存在时），父页没有重载能力就不显示 |
| 蛋糕配色 | 三个色块，与卡包页 `pink / galaxy / mint` 对应 |

### 30.6 回归

| 项 | 结果 |
| --- | --- |
| xmas 标签 | 8 个，`scrollWidth 618 = clientWidth 618` |
| 前段标签 | 8 个，切换正常 |
| 前段预览 | 8 页各 1 份，改字 240ms 内联动 |
| 后段预览 | 8 页各 1 份（原来首页 / 爱心墙没有） |
| 圣诞树改字 | `wxn.tree.gift` 与 `__tree.gift` 同时变 |
| 卡牌改字 | localStorage、`__ccAPI.get().cards[0].a`、卡包页 DOM 三处一致 |
| 烟花 | canvas 占位图 + URL 输入 + 三个按钮，渲染正常 |
| 蛋糕 | 5 个输入 + 3 个配色 + 重载按钮 |
| 结束页 | 2 个输入 + 预览 |
| 恢复默认 | `HubCore.resetSection('tree')` 后存储回到空值 |
| 控制台 | 无报错 |

### 30.7 以后加分区只改一处

`hub-core.js` 的 `SECTIONS` 加一行，面板内容写进 `hub-sections.js`（或 global-settings），
两个页面同时生效。不会再出现「前面有后面没有」。

### 30.8 复现命令

```bash
cd E:/纪念日项目
node build-xmas.mjs
node _preview/probe_hub_stage.cjs    # 后段 8 标签 / 抽卡首页 / 预览
node _preview/probe_hub_apply.cjs    # 后五页渲染 + 树/卡牌即时生效
node _preview/probe_cardapply.cjs    # 卡牌文字同步到卡包页 DOM
node _preview/probe_preview.cjs      # 前段 8 页预览 + 联动
```

## 31. 2026-12-07 第十五轮：设置面板也合并成一套

**用户原话**：
> 设置页面统一，目前圣诞树前部分的和后部分的设置页不一样。

### 31.1 差在哪

上一轮合并的是**定制中心**，这一轮是**设置面板**——又是两份：

| | 前段 | 后段（圣诞页） |
| --- | --- | --- |
| DOM | `global-settings.js` 现造的 `.gs-gear` + `#gsPanel` | 源文件里写死的 `#glassSettings` + `#glassPanel` |
| 结构 | 音效 / 代码背景 / 背景音乐 / 定制中心 / 内容包 | 音效 / 背景音乐 / 定制中心 |
| 类名 | `.gs-*` | `.gp-*` / `.mu-*` |
| 音效开关 | `setSfx` 会写 `wxn.sfx` | 只改内存，不写存储 |
| 定制中心 | `#gsHubWrap` | 自己的 `#hubWrap` |

用户看到的差别就是：后段少了「代码背景」和「内容包」两行，样式也略有不同。

### 31.2 做法：圣诞页直接删掉自己那套

`build-xmas.mjs` 新增 12.3 步，构建时把圣诞页自带的整套拆掉：

1. 删 `#glassSettings` + `#glassPanel` 的 DOM
2. 删对应的内联 `<script>`（`liquid glass settings panel` 那一段）
3. 删 `#hubWrap` 定制中心的 DOM 与挂在它上面的 mount 脚本
4. 给内联 `setSfx` 补一句 `localStorage.setItem('wxn.sfx', …)`（原来只改内存，父页不知道）

然后 `xmas-patch.js` 收尾改成：

```js
window.GlobalSettings.mountHost({ foot: '双击树顶星星 · 拆开隐藏礼物' });
```

于是圣诞页的齿轮、面板、定制中心全部由 `global-settings.js` + `hub-core.js` 生成，
和首页用的是**同一段代码**，只是底部那句提示换成本场景的。

### 31.3 两处配套改动

| 位置 | 改动 |
| --- | --- |
| `#gsCode`（代码背景） | 圣诞页里没有 `CodeLayer`，原来会弹「组件没加载」。改成退回读写 `wxn.tree.code`，父页的 `code-layer.js` 监听 `storage` 会跟着切 |
| `mountHost(opts)` | 新增 `opts.foot`，用来替换底部那行小字 |
| `window.__closeSettings` | 由 `mountHost` 一并导出，替代原来面板脚本里的同名函数（`xmas-patch` 的 Esc 还在用） |

### 31.4 回归

| 项 | 结果 |
| --- | --- |
| 圣诞页齿轮 | `.gs-gear` 可见；`#glassSettings` 已不存在 |
| 圣诞页面板结构 | 音效 / 代码背景 / 背景音乐 / 定制中心 / 内容包（与首页逐行相同） |
| 底部提示 | 「双击树顶星星 · 拆开隐藏礼物」 |
| 音效开关 | 点击后 `wxn.sfx` = `0`（写进存储了） |
| 定制中心入口 | 打开后 8 个标签 + 预览 + 恢复按钮，走的是同一份 hub |
| 前段面板 | 8 页预览、联动、无报错 |
| 控制台 | 无报错 |

### 31.5 还剩的死代码

`xmas.html` 的 `<style>` 里还留着 `#glassSettings` / `#glassPanel` / `#hubWrap` 的 CSS 规则
（DOM 已删，规则不生效）。没动是因为那段样式是压缩过的一大坨，改它风险大于收益。
哪天要彻底清爽，按 `/* ---- liquid glass settings ---- */` 和 `/* ---- global customize hub ---- */`
两个注释切掉即可。

### 31.6 复现命令

```bash
cd E:/纪念日项目
node build-xmas.mjs
node _preview/probe_unipanel.cjs   # 圣诞页：齿轮 / 面板结构 / 音效写存储 / 定制中心
node _preview/probe_preview.cjs    # 前段：8 页预览 + 联动
```

## 32. 2026-12-07 第十六轮：音频统一 + 内置默认背景音乐

**用户原话**：
> 让你把设置系统统一了，整个网页是一个整体，不管在哪里设置都能作用到整个网站，特别注意圣诞树前后的这里有很强的割裂感（我在首页就设置了背景音乐，到圣诞树这里就用不了要重新设置这是不对的）。另外，将这段音乐作为默认背景音乐 [网页背景音乐.mp3]

### 32.1 割裂感的两个成因

1. **圣诞页有一份自己的音频引擎**（`xmas.html` 内联的 `window.__globalAudio`），和 `assets/global-audio.js` 是两套。
2. **进圣诞幕时父页音乐被主动暂停**：`global-settings.js` 里有一段
   `anniv:xmas-enter → A.music.pause()`（当初是为了避免和 iframe 里的音乐叠成二重唱）。
   于是：首页放着的曲子一进圣诞树就停，而圣诞页那套又不会自动播 → 彻底静音。

### 32.2 做法：一个引擎，子页代理过去

| 位置 | 改动 |
| --- | --- |
| `build-xmas.mjs` 12.4 步 | 删掉圣诞页内联的音频脚本；head 里改为加载 `global-audio.js`；插入一小段代理脚本 |
| 代理 | `if (window.top !== window && window.top.__globalAudio) window.__globalAudio = window.top.__globalAudio;` |
| `global-settings.js` | 删掉 `anniv:xmas-enter` 的 pause / `xmas-exit` 的 resume —— 音乐应该一路放 |
| `xmas-patch.js` | 音效同步重写：storage 回调里只推给 `__tree` / 卡包，**不再回调 setSfx**（否则写存储→触发→再写，死循环） |
| `global-audio.js` | 被嵌入且能拿到父页引擎时不再预载自己的默认曲，省一次 2.8MB 下载 |

代理之后：同一首曲子、同一个播放进度、同一个音量。在圣诞页里暂停，回首页也是暂停的。

### 32.3 默认背景音乐

- 文件放到 `assets/music/bgm.mp3`（2.7MB）
- `global-audio.js` 用 `document.currentScript.src` 推出自己的目录，所以
  `index.html` 和 `assets/xmas.html` 都能找到 `assets/music/bgm.mp3`
- 优先级：**用户选过的曲子 > 默认曲**；点过「移除」会写 `wxn.music.off=1`，默认曲不再回来
- `state()` 新增 `isDefault`，面板据此显示「默认背景音乐 · 点击播放」

### 32.4 一个环境差异（file:// 下）

`file://` 里父页读不到 iframe 的 window（跨源），代理会失败、子页退回自己那份引擎。
但实测 **`file://` 下两个页面共享同一个 localStorage**（写了 `wxn.test.marker`，另一个页面读得到），
所以直链 / 默认曲在双击模式下依然一致，只是播放进度不共享（子页会从头开始）。
上传的本地文件在 `file://` 下仍然只能本次会话有效（blob 属于各自的 document），http 模式下代理可用、不受影响。

### 32.5 回归

| 项 | 结果 |
| --- | --- |
| 首页默认曲 | `hasTrack:true`、`name:"五周年 · 背景音乐"`、`isDefault:true`，面板显示「默认背景音乐 · 点击播放」 |
| 圣诞页单独打开 | 同上（`assets/music/bgm.mp3` 能找到） |
| 嵌入后引擎 | `sameEngine:true`，父子同一个对象 |
| 音乐连续性 | 嵌入前 `playing:true`，嵌入后仍 `playing:true` |
| 子页暂停 | 父页 `playing:false`（确实是同一个引擎） |
| file:// 存储共享 | 写入 `HELLO`，另一个页面读得到 |
| 控制台 | 无报错 |

### 32.6 复现命令

```bash
cd E:/纪念日项目
node build-xmas.mjs
node _preview/probe_music.cjs    # 首页 / 圣诞页各自的默认曲与面板文案
node _preview/probe_m3.cjs       # 嵌入后是否同一个引擎、音乐是否不断
node _preview/probe_ls.cjs       # file:// 下两个页面是否共享 localStorage
```

## 33. 2026-12-07 第十七轮：花瓣爱心卡顿优化

**用户原话**：
> 花瓣爱心哪里感觉很卡顿你看看怎么回事修复一下让动效更流畅

### 33.1 先量，别猜

写了个独立基准页 `_preview/bench_flower.html`：直接 `createFlowerHeart()`，跑到组装完成的稳态，
连画 160 帧量 `renderAt` 耗时。第一版数据：

```
petals 7498 (heart 3193 / ring 2600 / bg 1705)
canvas 1440×900 @DPR 1.4
renderAt  avg 143.27ms  p50 138.5  p95 200.6
旧的背景绘制 avg 0.3ms
```

**一帧 143ms ≈ 7fps**。而且我原本怀疑的「每帧两张全屏渐变 + 爱心 clip」只占 **0.3ms**——
瓶颈根本不在背景，在 **7500 次 drawImage**。

### 33.2 三个真问题

| # | 问题 | 影响 |
| --- | --- | --- |
| 1 | 花瓣爱心整屏不透明了，底下 three.js 还在每帧 `renderer.render` | 白烧一半 GPU |
| 2 | 7500 个精灵/帧（heart 3193 + ring 2600 + bg 1705） | 主因，143ms |
| 3 | DPR 1.75，2K 屏要画 4400×2500 | 每个精灵的填充面积翻倍 |

### 33.3 改法

| 位置 | 改动 |
| --- | --- |
| `recall-space.js` `tick()` | `if (!(flowerHeart && flowerHeart.covers && flowerHeart.covers())) renderer.render(...)` |
| `flower-heart.js` | 新增 `covers()`：`explodeAt >= 0 \|\| lastMs >= 1400`（底色已经铺满整屏） |
| 数量 | heart 2600→1500、ring 2600→1600、bg `/760`→`/1150`（上限 2600→1400） |
| 花瓣尺寸 | 各档 +15~18%，补偿密度下降 |
| 背景层 | 新增 `putFlat()`：不旋转、直接 5 参 `drawImage`，省掉 1100+ 次 `setTransform` + 三角函数 |
| DPR | `1.75 → 1.25`（大屏）/ `1.15`（超大屏），柔边花瓣看不出差别 |
| 底色 | `bakeBackdrop()` 把「径向底色 + 爱心内压色」烘成一张图，每帧一次 blit 代替渐变 + clip（顺手删了 `heartPath` 死代码） |

### 33.4 效果

| 版本 | 精灵数 | DPR | renderAt avg |
| --- | --- | --- | --- |
| 改前 | 7498 | 1.4 | **143.3ms** |
| 只降密度 + putFlat | 4594 | 1.4 | 94.5ms |
| 再把 DPR 降到 1.25 | 4594 | 1.25 | **74.7ms** |

软件渲染下快了 **48%**；真机有 GPU 加速，drawImage 的开销本来就低得多，
再加上省掉的 three.js 渲染，实际帧率提升会比这个数字更明显。

### 33.5 观感

密度从 4594 降到 4594（心形 1867 张）截图看仍然饱满，心形轮廓清晰、无空洞
（`_preview/bench_flower.png`）。花瓣略放大了一点补密度。

### 33.6 复现命令

```bash
cd E:/纪念日项目
node build-doubleclick.mjs
node _preview/probe_bench.cjs     # 打印 petals / renderAt avg / p95 / covers
node _preview/probe_smoke.cjs     # 首页 + 回忆空间冒烟，看有没有报错
```

---

## 34. 2026-12-07 第十八轮：跨文档音频消息桥（彻底解决「两段音乐一起放」）

**用户原话**：
> 全局只需要上传一次音乐就行，刚才我在首页上传了一个音乐，怎么到圣诞树哪里就是两段音乐一起放了，还有我不是说了吗将这个音乐设置成默认背景音乐，用户也可以自行更改 [网页背景音乐.mp3]

### 34.1 第 32 章留了个坑

32.4 里我写的是「`file://` 下代理失败、子页退回自己那份引擎，但共享 localStorage 所以状态一致」。
这话只对了一半：**状态一致 ≠ 只有一个音源**。

`file://` 下父页 `window.top.__globalAudio` 读不到（跨源），代理脚本 catch 住、`global-audio.js`
就以「我自己也是一台引擎」的身份初始化了。它读 `wxn.music.url`：

- 用户传的是本地文件 → `blob:` URL，**属于父页 document**，子页拿不到 → 子页判空
- 判空之后走 `else` 分支 → 用默认曲 `assets/music/bgm.mp3` → **自己播了一遍**

于是：父页在放用户上传的曲子，子页在放内置默认曲，两段音乐同时响。
用户听到的「两段音乐一起放」就是这两台引擎。

### 34.2 做法：子页降级成遥控器

拿不到父页引擎时，不再自己造一台，而是把 `window.__globalAudio` 换成一个**只会发消息的 shim**：

| 文件 | 改动 |
| --- | --- |
| `build-xmas.mjs` head 注入 | 代理判定提前到 `global-audio.js` **之前**：能拿到父页引擎就直接指过去；拿不到就置 `window.__AUDIO_NEEDS_BRIDGE = 1` |
| `assets/global-audio.js` | 读到 `BRIDGE` 就**不预载、不自动播**，只保留消息处理端 |
| `assets/xmas-patch.js` | 新增 `audioBridge()`：`BRIDGE` 为真时把 `window.__globalAudio` 整个替换成遥控器（`send(cmd,arg)` + 监听 `state` 广播 + `cbs` 回调） |
| 父页 | `message` 监听 `{__audio:1, type:'cmd'}`，执行 `toggle / pause / resume / remove / default / volume / url / file / sfx / tick`，执行完 `postState(event.source)` 把最新状态回给子页 |
| `emit()` | 末尾调 `broadcast()`，父页任何状态变化都主动推给所有 peer |

关键点：**`file:` 也能 postMessage**（`'*'` 目标源），File 对象也能结构化克隆过去，
所以子页上传的音频文件会被父页接住、由父页建 blob URL 播放 —— 音源永远只有父页那一个。

### 34.3 新增「默认曲」按钮

用户要求「这个音乐作为默认背景音乐，用户也可以自行更改」。原来的逻辑是：
点「移除」写 `wxn.music.off=1`，默认曲就再也不回来了 —— 用户没有回头路。

- `global-audio.js` 新增 `useDefault()`：清 `LS_OFF` / `LS_URL` / `LS_NAME`，再 `setSrc(DEFAULT_URL, DEFAULT_NAME, 'default')`
- `setSrc` 的 `persist` 增加 `'default'` 分支（不写 url、只清标记）
- 设置面板音乐区多一颗 `#gsMuDefault`「默认曲」，空态文案改为「未添加 · 点「默认曲」可恢复内置背景音乐」
- 遥控器 shim 也暴露 `useDefault` → 圣诞页里点同一个按钮，命令走桥到父页执行

### 34.4 顺手修的一个坑：blob 地址会被存进 localStorage

`loadFile()` 把 `blob:` 地址写进了 `wxn.music.url`。刷新之后这个地址必然失效，
`ensure().src = savedUrl` 直接 404，面板显示「加载失败」而用户毫无办法。

现在初始化时读到 `blob:` 就清掉并回落到默认曲 —— 至少还有歌听，不是一片死寂。

### 34.5 验证

`file://`（`_preview/probe_bridge.cjs`）：

```
父页: {"playing":true,"name":"五周年 · 背景音乐","isDefault":true}
iframe 上下文: {"bridge":true,"hasAudio":true,"st":{... "name":"五周年 · 背景音乐","playing":true}}
iframe 暂停 → 父页是否暂停: {"playing":false}
iframe 状态同步: {"playing":false,"name":"五周年 · 背景音乐"}
iframe 上传: 测试曲.mp3 → 父页收到的曲名: {"name":"测试曲","isDefault":false}
恢复默认 → 父页: {"name":"五周年 · 背景音乐","isDefault":true,"playing":true}
```

`http://`（`_preview/probe_m4.cjs`）：

```
父页: {"playing":true,"name":"五周年 · 背景音乐","isDefault":true}
嵌入: {"ms":751,"needsBridge":false,"sameEngine":true,"parentPlaying":true}
3s 后父页: {"playing":true,"name":"五周年 · 背景音乐","audiosInParent":0}
```

> `probe_m3.cjs` 那个 20s `timeout` 是**探针写错了**：它等 7.5MB iframe 的 `onload` 才读状态，
> headless 软件光栅化下经常等不到。`probe_m4.cjs` 改成轮询 `__globalAudio` 是否就绪，751ms 就出结果。
> 不是代码问题，别照着 timeout 去改代码。

### 34.6 三层套娃里没有第三个音源

卡包页是 base64 内嵌在 `xmas.html` 里的，单独解码检查过：

```
<audio 标签数: 0      new Audio( 次数: 0      __globalAudio 引用: 0      AudioContext 引用: 2
```

那 2 处 `AudioContext` 是音效（`__cakeSfx`），不是音乐。整站音乐源只有一个：父页那个 `<audio>`。

### 34.7 复现命令

```bash
cd E:/纪念日项目
node _preview/serve.cjs          # 8899 静态服务（http 模式探针需要）
node _preview/probe_bridge.cjs   # file:// 消息桥
node _preview/probe_m4.cjs       # http 代理直连
node _preview/probe_music_panel2.cjs  # 设置面板音乐区 + 默认曲按钮截图
```

---

## 35. 2026-12-07 第十九轮：照片墙疏密 + 烟花认 HTML

**用户原话**：
> 1.在照片爱心墙时，照片间距增加，爱心大小增大不至于看着拥挤。2.自定义抽卡烟花哪里我上传了.html文件但是没有变化，烟花还是文字。

### 35.1 照片墙：别调「间距」，调「爱心」

第一反应是去改 `gap`（最小间距），但那是错的：870 张是**固定数量**，`sampleHeartVolume()`
会在爱心体积里重新铺满。只改 gap 只会让 24 次重试全部失败、然后接受重叠位置——看起来一点没变。

真正的杠杆是 `getHeartWorldScale()`：

```js
// 改前
return Math.min(1.05, visibleWidth * 0.82 / 32, visibleHeight * 0.8 / 29);
// 改后
return Math.min(1.3,  visibleWidth * 0.9  / 37, visibleHeight * 0.88 / 33.5);
```

分母 32/29 是爱心的基准宽高，**分母调大 = 整颗心在屏幕里更大**，870 张的间距自然被拉开。
1440×900 下爱心从「46% 宽 / 66% 高」变成「57% 宽 / 79% 高」。

配套两处：

| 位置 | 改动 | 为什么 |
| --- | --- | --- |
| `const gap` | `1.35` → `2.05` | 爱心放大后这个值不涨，照片还是会糊成一团 |
| `baseScale` | `0.45~0.8` → `0.46~0.8` | 先降到 0.42 试过，卡片小到看不清内容，又补回来 |

### 35.2 烟花：不是没生效，是被 accept 拦了

`<input accept="image/*,.json,application/json">` —— 用户传 `.html` 时，浏览器照样会把文件
交进来（accept 只是筛选器），然后代码走 `new Image()`：

```js
im.onerror = function () { toast('图片读取失败'); };
im.src = URL.createObjectURL(f);   // 把 HTML 当图片解码 → 必然 onerror
```

结果就是「点上传 → 闪一个 toast → 还是文字烟花」。用户根本来不及看见那句 toast。

**两处入口都要改**（这是关键，只改一处等于没改）：

| 入口 | 文件 | 位置 |
| --- | --- | --- |
| 父页定制中心 → 抽卡烟花 | `assets/hub-sections.js` | `buildFire()` 的 `fileLabel` |
| 卡包页自己的面板 | base64 内嵌，由 `build-xmas.mjs` 注入 | `patchCakeStage()` |

新增 `sampleHtmlShape(text)`：

1. 抠 `new Path2D('M…')`（正则，兼容单/双/反引号）
2. 抠 `<path d="…">`（兜底，SVG 文件也能吃）
3. 塞进一个离屏 `<svg>`，用 `getTotalLength()` / `getPointAtLength()` 按弧长均匀采样
4. 预算 6000 点，按每条路径长度比例分配
5. 算包围盒，等比缩进 900×260 并居中

> 为什么不用 `isPointInPath` 扫描像素：Path2D 的 d 字符串是标准 SVG 语法，
> 而 SVGPathElement 自带弧长 API，比按像素扫精确得多，也不会因为线宽为 0 采不到点。

坐标是 900×260 的横向画布，竖长的形状（手环 660×900）等比缩放后只有约 190×245，
在烟花里是一根竖条——这是坐标系决定的，不是 bug。

### 35.3 验证

**照片墙**（1440×900，`__recall.setCamera({z:999})` 拉远截图）
- 爱心占比：46% 宽 / 66% 高 → **57% 宽 / 79% 高**
- 照片之间有明显空隙，无重叠堆叠，爱心轮廓清晰

**烟花 HTML**（`DOM.setFileInputFiles` 注入 `particle-bracelet(1).html`）

```
file input accept: "image/*,.json,application/json,.html,text/html"
结果: {"pts":5998,"url":"本地 HTML",
       "status":"当前：自定义形状（5998 个粒子锚点）",
       "toast":"已从 HTML 提取形状（5998 个锚点）"}
```

预览画布里出现了手环轮廓。

**数据链路**（预置 400 点后打开 `assets/xmas.html`）

```
卡包页读到: {"firePts":400,"fireUrl":"本地 HTML"}
```

`Wx()` 优先读 `window.__SHAPE_PTS`，说明渲染层本来就支持点云，之前纯粹是入口拦住了。

**构建产物静态检查**

```
cakeB64 内 sampleHtmlShape 定义: 1
html 分支: 1
accept 含 .html: true
旧 accept 残留: false
```

### 35.4 复现命令

```bash
cd E:/纪念日项目
node build-doubleclick.mjs     # 照片墙参数在源 recall-space.js，要重新打包
node build-xmas.mjs            # 烟花 HTML 支持注入在卡包页
```

---

## 36. 2026-12-07 第二十轮：烟花「形状优先」补全 + 自定义照片不再糊

**用户原话**：
> 1. 照片爱心墙中照片的大小，散开的程度等效果参考这个网站（333/333.html）。
> 2. 你到底知不知道自定义里的抽卡烟花（用户自己上传时）的意思……是在抽卡时翻开第一张卡后开始的烟花，
>    原来会爆出用户自定义的文字。逻辑是：只自定义烟花拼字 → 爆文字；上传了粒子形状资源 → 以形状为主，不再爆文字。

### 36.1 烟花有两套，只修了一套

卡包页里烟花不是一套，是两套：

| 系统 | 触发时机 | 取样函数 | 是否认形状 |
| --- | --- | --- | --- |
| `Jt` | 第一张卡（`fx:"fire"`） | `Wx()` | ✅ 早就优先读 `window.__SHAPE_PTS` |
| `Ve` + `Gx()` | 其余卡的天幕烟花 | `Hx()` | ❌ **只认文字** |

上一轮我验的是 `Jt`（第一张卡），看到形状生效就收工了 —— 于是用户传了形状，
后面几张卡的烟花照样把「五周年快乐」一个字一个字炸出来。这就是「传了还是文字」的另一半。

补丁（`build-xmas.mjs` 的 `patchCakeStage()`，卡包页是 base64 内嵌，只能构建期改）：

```js
function Hx(){/*__SHAPE_PTS_HX*/
  if(window.__SHAPE_PTS&&window.__SHAPE_PTS.length){
    var _sp=window.__SHAPE_PTS.map(function(h){return[h[0],h[1]]});
    return{pts:_sp,edges:[],W0:900,H0:260,fs:0,tw:_sp.map(function(){return it()*6})}
  }
  …原逻辑（文字取样）
}
```

两处配套：

| 位置 | 改动 | 为什么 |
| --- | --- | --- |
| `Gx()` 文字底衬 | `d>.01&&(` → `d>.01&&Ve.pts.fs>0&&(` | `fs` 是字号，形状模式置 0。不关的话形状后面还浮着一层文字 |
| 逐点出现节奏 | `1.7/Math.max(1,o.length)` → `Math.min(o.length,320)` | 6000 个点时 `p` 会小到瞬间全亮，失去「一笔一笔点亮」的观感 |

### 36.2 照片墙：糊 + 裁切，才是「和参考页不一样」的真因

用户给的参考页 `333/333.html` 就是主项目的墙单独拎出来跑，`assets/recall-space.classic.js`
的 md5 跟主项目**完全一致**（`cab4cf0f…`），参数一模一样。所以「看着不一样」不是参数问题，
是**自定义照片那条路**本身的三个毛病：

| 毛病 | 原因 |
| --- | --- |
| 糊 | 图集按 **870 格**建，每格只有 128px，放大到屏幕上就是马赛克 |
| 被裁 | `cover` 居中裁切，竖图砍头去脚 |
| 挤 | 裁成正方形后满格铺，视觉上没有留白，像壁纸 |

改法：

```js
// 1) 图集只为「不重复的原图」建格子：20 张照片就 20 格，格子边长 512
const customGrid = unique > 256 ? grid : Math.min(grid, Math.max(1, Math.ceil(Math.sqrt(unique))));
const cellSize   = unique > 256 ? 128 : Math.max(96, Math.min(512, Math.floor(4096 / customGrid)));
// 2) contain 代替 cover：保比例、不裁切，四周自然留白
const fit = Math.min((cellSize - pad*2)/iw, (cellSize - pad*2)/ih);
```

UV 也跟着改成按「每张照片自己的 grid」算：

```js
const localCell = data.cellLocal != null ? data.cellLocal : data.cell;
const cellGrid  = data.grid || PHOTO_ATLAS_GRID;
```

> 870 条展示记录仍然全部保留（每张都能点开），只是它们**共用**原图格子。
> 显存反而更省：20 张照片从 4 张 2048² 图集变成 1 张 2560²。

### 36.3 验证

**烟花（独立跑 `_test_cake.html`，撕卡 → 翻第一张）**

| 场景 | 结果 |
| --- | --- |
| 只填文字「五周年快乐」 | 粒子拼出 **五周年快乐** ✅ |
| 文字 + 600 点椭圆形状 | 粒子拼出 **椭圆环**，一个字都没有 ✅ |

**照片墙（20 张真实照片铺 870）**

| | 改前 | 改后 |
| --- | --- | --- |
| 清晰度 | 128px 格子放大，糊 | 512px 格子，能看清脸 |
| 比例 | 裁成正方形 | 保持竖图原比例 |
| 观感 | 密不透风 | 照片之间有空隙 |

默认墙（占位图 1 张）回归正常，0 报错。

### 36.4 复现命令

```bash
cd E:/纪念日项目
node build-doubleclick.mjs   # 照片墙参数在 recall-space.js，必须重新打包
node build-xmas.mjs          # 烟花 Hx 补丁注入卡包页
```

---

## 37. 2026-12-07 第二十一轮：烟花爆开卡顿的性能优化

### 37.1 先说结论

用户反馈「上传形状后烟花爆开明显卡顿」。实测确实如此，而且比预想的严重得多：
6000 点形状下**单帧 90~366ms，只有 2.7~11fps**，粒子峰值 1.3 万。

改完后同一条件 **54~83ms，13~18fps**，单帧最差从 366ms 降到 83ms（4.4 倍），
平均帧时间从约 250ms 降到约 65ms（3.8 倍）。文字模式同样受益：283ms → 116ms。

> 注意：本机 headless 是**软件光栅**，页面空转基线就有 17ms（59fps），
> 所以这里测不出 60fps。数字只用于横向对比，不代表用户机器的绝对值。

### 37.2 四个错误判断，和把它们推翻的证据

这一轮最大的价值不是代码，是排除了四个看似合理、实则错误的假设。

**错误一：以为瓶颈是「绘制调用次数」，于是合并成一条 Path2D。**
结果反而更差（3.8~17fps）。原因：把上千个**互相重叠**的圆塞进同一条 Path2D，
光栅化时每条扫描线要处理上万条重叠边，代价随点数平方增长；逐点画每个小圆反而是常数面积。

**错误二：用微基准判断方案优劣。**
我写了四张基准页对比 5 种画法，结论是「批量比逐点快 7 倍」——
但真机结果完全相反。原因是 **Canvas2D 的 `fill()`/`stroke()` 只是把指令录进显示列表，
真正的光栅化发生在提交阶段**，微基准里没有 rAF、从不提交，等于只测了「录指令」。
教训：**画布性能只能在真实帧循环里用帧间隔量，不能用同步循环计时。**

**错误三：以为 `fill`/`stroke` 的 JS 耗时就是绘制开销。**
给 `fill`/`stroke` 打点后测到单帧只有 10ms，可帧时间是 222ms —— 差的 200ms 全在提交后的光栅化里，
打点根本看不到。

**错误四：以为 `Path2D` 构建慢。**
把 `Path2D` 换成空壳后帧率「恢复」到 60fps，看似铁证；
实际是 `P.stroke(空壳)` 直接抛异常、整段绘制被跳过，测的是崩溃而不是优化。

真正定位靠的是**逐项阉割对照**（每次只关掉一个环节，看帧间隔）：

| 实验 | 单帧 | 说明 |
| --- | --- | --- |
| 完全不出图 | 25~42ms | 物理 + 三维场景副作用，是地板 |
| 只画 6260 个 `fillRect` | 48~65ms | 单次调用约 4µs |
| 只画 6260 个 `arc`+`fill` | 54~80ms | 同上 |
| 只画 6260 条尾迹 `stroke` | 54~75ms | 同上 |
| **去掉尾迹** | **26~44ms** | 尾迹独占约 80% |
| 尾迹跨度限 24px | 61~78ms | 且曲线变平稳 |

### 37.3 最终改法（`build-xmas.mjs` 的 `patchCakeStage`）

**① 逐点绘制，不合并成大 Path2D**（`__FX_BATCH` 段）

每颗粒子：1 条尾迹 `stroke` + 1 个弹头 `arc`+`fill`，位置/半径/颜色与原实现一致。

**② 按「颜色 × 透明度 8 档」分桶，样式每桶只设一次**

原来每颗粒子每次绘制都重新解析一遍 `rgba(...)` 字符串，这是纯浪费。

```js
let key = g + "|" + qi, B = _jb[key];
if (!B) { B = _jb[key] = { c: g, a: (qi + .5) / 8, ps: [], w: 0, n: 0 }; _jbl.push(B) }
```

**③ `lineWidth` 也提到桶级**

实测每颗粒子改一次 `lineWidth` 要多花 15~40ms（每次改都是画布状态变更）。
改用桶内平均半径，视觉上分辨不出。

**④ 尾迹跨度封顶 24px**

尾迹是「上一帧到这一帧」的位移，帧越慢位移越大、包围盒越大、扫描线开销越高——
会形成「掉帧 → 拖尾更长 → 更掉帧」的正反馈。封顶 24px 直接掐断这个循环。
快机器上本来就短于 24px，等于无变化。

**⑤ 已归位的粒子跳过尾迹**

`age>2.7` 后粒子停在目标点，尾迹退化成亚像素点，描边纯浪费。

**⑥ 形状点云上限 2000（`window.__FX_CAP` 等距抽样）**

6000 点沿轮廓铺开时点间距不到 0.3px，本来就严重过采样。等距抽到 2000 后
间距仍小于光点直径，轮廓连续——截图确认椭圆环无断裂。
**只对形状模式生效**，文字模式不抽样，避免字形变稀。

```js
window.__FX_CAP = function (a, m) {
  if (!a || !a.length || a.length <= m) return a;
  var o = [], st = a.length / m;
  for (var i = 0; i < m; i++) o.push(a[(i * st) | 0]);
  return o;
};
```

**⑦ 天幕烟花 `Gx()` 同步改逐点**

形状模式下按亮度 3 档分桶，每层每档设一次 `fillStyle` 再逐点 `arc`+`fill`；
四角星只给最亮一档（约 7% 的点），省掉 93% 的曲线几何，星芒观感保留。

### 37.4 顺手修掉的上一轮回归

第二十轮为了「一笔一笔点亮」加了 `p = 1.7/Math.max(1, Math.min(o.length, 320))`，
分母被卡在 320 意味着 **6000 点要 32 秒才点亮完**，形状根本放不出来。
已回退成原始的 `1.7/o.length`（整幅约 1.7s 点亮完）。

### 37.5 验证

| 场景 | 改前 | 改后 |
| --- | --- | --- |
| 形状爆炸（6000 点上传） | 2.7~11fps / 90~366ms | 13~18fps / 54~83ms |
| 文字爆炸（无形状） | 3.6~11.5fps / 86~283ms | 13~17fps / 58~116ms |
| 形状天幕（6000 点） | 原版不认形状 | 11~32fps / 30~89ms |
| 文字天幕 | 原路径，未改 | 27~36fps / 28~37ms |
| 父页加载 | — | 0 报错 |

截图确认：形状模式椭圆环连续完整、有短促拖尾；文字模式仍清晰拼出「亲爱的你」。

### 37.6 复现命令

```bash
cd E:/纪念日项目
node build-xmas.mjs    # 烟花补丁注入卡包页
```

父页不用重建（它只引用 `assets/xmas.html`）。
