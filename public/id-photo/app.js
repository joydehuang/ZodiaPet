(function () {
  "use strict";

  /** SHA-256 hex of seller access code — plaintext only in SELLER_CODE.txt */
  const UNLOCK_HASH =
    "6c27bb7ec0d8b9ff272eb074dea7760b48501699ebff867e0d3c85bcda7c0ecb";
  const LS_KEY = "idphoto_unlock_v1";

  /** Chinese common ID photo sizes @ ~300 DPI */
  const SIZES = {
    one_inch: {
      key: "one_inch",
      label: "一寸",
      mmW: 25,
      mmH: 35,
      pxW: 295,
      pxH: 413,
    },
    two_inch: {
      key: "two_inch",
      label: "二寸",
      mmW: 35,
      mmH: 49,
      pxW: 413,
      pxH: 579,
    },
    small_two: {
      key: "small_two",
      label: "简历小二寸",
      mmW: 33,
      mmH: 48,
      pxW: 390,
      pxH: 567,
    },
  };

  const BG_COLORS = {
    white: { key: "white", label: "白底", hex: "#FFFFFF" },
    blue: { key: "blue", label: "蓝底", hex: "#438EDB" },
    red: { key: "red", label: "红底", hex: "#D9001B" },
  };

  const IMGLY_ESM =
    "https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm";

  const state = {
    unlocked: false,
    bg: "white",
    size: "one_inch",
    cutMode: "ai", // ai | simple
    brightness: 0,
    contrast: 0,
    /** @type {HTMLImageElement|null} */
    sourceImage: null,
    /** @type {HTMLImageElement|null} cutout with alpha */
    cutoutImage: null,
    cutoutSourceKey: "",
    busy: false,
    removeBgFn: null,
  };

  const el = {
    gateCard: document.getElementById("gateCard"),
    gateHint: document.getElementById("gateHint"),
    accessCodeInput: document.getElementById("accessCodeInput"),
    btnUnlock: document.getElementById("btnUnlock"),
    gateStatus: document.getElementById("gateStatus"),
    dropZone: document.getElementById("dropZone"),
    fileInput: document.getElementById("fileInput"),
    btnPickImage: document.getElementById("btnPickImage"),
    sourcePreview: document.getElementById("sourcePreview"),
    sourceThumb: document.getElementById("sourceThumb"),
    sourceDim: document.getElementById("sourceDim"),
    btnReselect: document.getElementById("btnReselect"),
    readyTags: document.getElementById("readyTags"),
    btnGenerate: document.getElementById("btnGenerate"),
    genLockTip: document.getElementById("genLockTip"),
    progressBar: document.getElementById("progressBar"),
    progressFill: document.getElementById("progressFill"),
    statusLine: document.getElementById("statusLine"),
    resultCard: document.getElementById("resultCard"),
    previewCanvas: document.getElementById("previewCanvas"),
    resultBadge: document.getElementById("resultBadge"),
    metaRow: document.getElementById("metaRow"),
    btnExportPng: document.getElementById("btnExportPng"),
    btnRegen: document.getElementById("btnRegen"),
    dlLockTip: document.getElementById("dlLockTip"),
    brightness: document.getElementById("brightness"),
    contrast: document.getElementById("contrast"),
    brightnessVal: document.getElementById("brightnessVal"),
    contrastVal: document.getElementById("contrastVal"),
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text.trim().toUpperCase());
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function setUnlocked(ok, msg) {
    state.unlocked = !!ok;
    el.gateCard.classList.toggle("is-unlocked", ok);
    el.btnExportPng.disabled = !ok;
    el.genLockTip.hidden = ok;
    el.dlLockTip.hidden = ok;
    if (msg) {
      el.gateStatus.hidden = false;
      el.gateStatus.textContent = msg;
      el.gateStatus.className = "gate-status " + (ok ? "ok" : "err");
    }
    if (ok) {
      el.gateHint.innerHTML = "已解锁 ✅ 可以生成并下载证件照啦～";
      el.accessCodeInput.disabled = true;
      el.btnUnlock.disabled = true;
      el.btnUnlock.textContent = "已解锁";
    }
  }

  async function tryUnlock(code, persist) {
    if (!code || !code.trim()) {
      setUnlocked(false, "请输入访问码哦～");
      return false;
    }
    const hash = await sha256Hex(code);
    if (hash === UNLOCK_HASH) {
      if (persist) localStorage.setItem(LS_KEY, hash);
      setUnlocked(true, "解锁成功！可以开始制作啦 💕");
      return true;
    }
    setUnlocked(false, "访问码不对，请核对卖家私信～");
    return false;
  }

  async function initGate() {
    setUnlocked(false);
    const params = new URLSearchParams(location.search);
    const fromUrl = params.get("k");
    if (fromUrl) {
      const ok = await tryUnlock(fromUrl, true);
      if (ok) return;
    }
    const saved = localStorage.getItem(LS_KEY);
    if (saved && saved === UNLOCK_HASH) {
      setUnlocked(true, "欢迎回来，已自动解锁 ✨");
    }
  }

  function setStatus(text, kind) {
    el.statusLine.textContent = text || "";
    el.statusLine.className = "status-line" + (kind ? " " + kind : "");
  }

  function setProgress(on, pct) {
    el.progressBar.classList.toggle("is-on", !!on);
    el.progressBar.setAttribute("aria-hidden", on ? "false" : "true");
    el.progressFill.style.width = clamp(pct || 0, 0, 100) + "%";
  }

  function updateReadyTags() {
    const size = SIZES[state.size];
    const bg = BG_COLORS[state.bg];
    const cut = state.cutMode === "ai" ? "AI 抠图" : "简易去底";
    el.readyTags.innerHTML = [
      `<span class="tag">${bg.label}</span>`,
      `<span class="tag">${size.label} ${size.pxW}×${size.pxH}</span>`,
      `<span class="tag">${cut}</span>`,
    ].join("");
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("图片读取失败"));
      };
      img.src = url;
    });
  }

  function loadImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("抠图结果读取失败"));
      };
      img.src = url;
    });
  }

  async function onFileChosen(file) {
    if (!file || !file.type.startsWith("image/")) {
      setStatus("请选择图片文件～", "err");
      return;
    }
    try {
      const img = await loadImageFromFile(file);
      state.sourceImage = img;
      state.cutoutImage = null;
      state.cutoutSourceKey = "";
      el.sourceThumb.src = img.src;
      el.sourceDim.textContent = `${img.naturalWidth} × ${img.naturalHeight}px`;
      el.sourcePreview.hidden = false;
      setStatus("已选图，点「生成证件照」开始～", "ok");
    } catch (e) {
      setStatus(e.message || "读图失败", "err");
    }
  }

  /** Downscale for AI cutout speed while keeping quality for final composite */
  function imageToBlobForCutout(img, maxSide) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    const c = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, cw, ch);
    return new Promise((resolve) => c.toBlob((b) => resolve(b), "image/png"));
  }

  async function ensureRemoveBg() {
    if (state.removeBgFn) return state.removeBgFn;
    setStatus("正在加载 AI 抠图库（首次较慢）…", "busy");
    setProgress(true, 8);
    const mod = await import(IMGLY_ESM);
    const fn = mod.default || mod.removeBackground;
    if (typeof fn !== "function") {
      throw new Error("抠图库加载异常");
    }
    state.removeBgFn = fn;
    return fn;
  }

  /** Estimate background RGB from image corners / border samples */
  function estimateBorderBg(data, w, h) {
    function sample(x, y) {
      const i = (y * w + x) * 4;
      return { r: data[i], g: data[i + 1], b: data[i + 2] };
    }
    const pts = [
      sample(2, 2),
      sample(w - 3, 2),
      sample(2, h - 3),
      sample(w - 3, h - 3),
      sample(Math.floor(w / 2), 2),
      sample(2, Math.floor(h / 2)),
      sample(w - 3, Math.floor(h / 2)),
      sample(Math.floor(w / 2), h - 3),
    ];
    return {
      r: Math.round(pts.reduce((s, p) => s + p.r, 0) / pts.length),
      g: Math.round(pts.reduce((s, p) => s + p.g, 0) / pts.length),
      b: Math.round(pts.reduce((s, p) => s + p.b, 0) / pts.length),
    };
  }

  /**
   * Harden soft matte + remove background color bleed from semi-transparent pixels.
   * Fixes washed-out fair skin when cutout is composited onto white/light BG.
   */
  function hardenMatteAndDecontaminate(imageData, bgRgb) {
    const d = imageData.data;
    const w = imageData.width;
    const h = imageData.height;
    const br = bgRgb ? bgRgb.r : 255;
    const bg = bgRgb ? bgRgb.g : 255;
    const bb = bgRgb ? bgRgb.b : 255;

    for (let i = 0; i < d.length; i += 4) {
      let a = d[i + 3];
      if (a < 18) {
        d[i] = 0;
        d[i + 1] = 0;
        d[i + 2] = 0;
        d[i + 3] = 0;
        continue;
      }
      // Push soft interior toward fully opaque — keeps face solid on white BG
      if (a >= 96) {
        a = 255;
      } else if (a >= 40) {
        // Smooth ramp 40..96 → ~140..255
        a = Math.round(140 + ((a - 40) / 56) * 115);
      }
      a = clamp(a, 0, 255);
      const aa = a / 255;

      // Color decontamination: undo bg mixed into RGB by soft matte / light wall
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];
      if (aa > 0.02 && aa < 0.999) {
        r = (r - br * (1 - aa)) / aa;
        g = (g - bg * (1 - aa)) / aa;
        b = (b - bb * (1 - aa)) / aa;
      }
      d[i] = clamp(r, 0, 255);
      d[i + 1] = clamp(g, 0, 255);
      d[i + 2] = clamp(b, 0, 255);
      d[i + 3] = a;
    }

    // Second pass: flood-fill-ish protect — any nearly-opaque neighbor cluster
    // already handled by harden. Optional hole fill for tiny transparent speckles
    // inside the subject (common when fair skin ≈ white wall).
    const alpha = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) alpha[p] = d[p * 4 + 3];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (alpha[p] >= 40) continue;
        let opaqueN = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (alpha[(y + dy) * w + (x + dx)] >= 200) opaqueN++;
          }
        }
        // Surrounded by solid subject → treat as subject hole (keep original RGB)
        if (opaqueN >= 6) {
          const i = p * 4;
          d[i + 3] = 255;
        }
      }
    }
  }

  /** Apply grayscale/alpha mask image onto source RGB at working resolution */
  function applyMaskToSource(srcImg, maskImg, maxSide) {
    const w0 = srcImg.naturalWidth || srcImg.width;
    const h0 = srcImg.naturalHeight || srcImg.height;
    const scale = Math.min(1, maxSide / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * scale));
    const h = Math.max(1, Math.round(h0 * scale));

    const srcC = document.createElement("canvas");
    srcC.width = w;
    srcC.height = h;
    const sctx = srcC.getContext("2d", { willReadFrequently: true });
    sctx.drawImage(srcImg, 0, 0, w, h);
    const srcData = sctx.getImageData(0, 0, w, h);
    const bgEst = estimateBorderBg(srcData.data, w, h);

    const maskC = document.createElement("canvas");
    maskC.width = w;
    maskC.height = h;
    const mctx = maskC.getContext("2d", { willReadFrequently: true });
    mctx.drawImage(maskImg, 0, 0, w, h);
    const maskData = mctx.getImageData(0, 0, w, h);

    const out = sctx.createImageData(w, h);
    const od = out.data;
    const sd = srcData.data;
    const md = maskData.data;
    for (let i = 0; i < od.length; i += 4) {
      // Mask may be RGB or alpha; use max channel as coverage
      const m = Math.max(md[i], md[i + 1], md[i + 2], md[i + 3]);
      od[i] = sd[i];
      od[i + 1] = sd[i + 1];
      od[i + 2] = sd[i + 2];
      od[i + 3] = m;
    }
    hardenMatteAndDecontaminate(out, bgEst);
    sctx.putImageData(out, 0, 0);
    return new Promise((resolve, reject) =>
      srcC.toBlob(
        (b) => (b ? loadImageFromBlob(b).then(resolve, reject) : reject(new Error("导出失败"))),
        "image/png"
      )
    );
  }

  /** Fix already-produced RGBA foreground (when mask API unavailable) */
  function refineForegroundCutout(fgImg, srcImg, maxSide) {
    const w0 = srcImg.naturalWidth || srcImg.width;
    const h0 = srcImg.naturalHeight || srcImg.height;
    const scale = Math.min(1, maxSide / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * scale));
    const h = Math.max(1, Math.round(h0 * scale));

    const srcC = document.createElement("canvas");
    srcC.width = w;
    srcC.height = h;
    const sctx = srcC.getContext("2d", { willReadFrequently: true });
    sctx.drawImage(srcImg, 0, 0, w, h);
    const srcData = sctx.getImageData(0, 0, w, h);
    const bgEst = estimateBorderBg(srcData.data, w, h);

    const fgC = document.createElement("canvas");
    fgC.width = w;
    fgC.height = h;
    const fctx = fgC.getContext("2d", { willReadFrequently: true });
    fctx.drawImage(fgImg, 0, 0, w, h);
    const fgData = fctx.getImageData(0, 0, w, h);

    // Prefer original RGB; keep FG alpha as matte
    const out = fctx.createImageData(w, h);
    const od = out.data;
    const sd = srcData.data;
    const fd = fgData.data;
    for (let i = 0; i < od.length; i += 4) {
      od[i] = sd[i];
      od[i + 1] = sd[i + 1];
      od[i + 2] = sd[i + 2];
      od[i + 3] = fd[i + 3];
    }
    hardenMatteAndDecontaminate(out, bgEst);
    fctx.putImageData(out, 0, 0);
    return new Promise((resolve, reject) =>
      fgC.toBlob(
        (b) => (b ? loadImageFromBlob(b).then(resolve, reject) : reject(new Error("导出失败"))),
        "image/png"
      )
    );
  }

  async function simpleCutoutAsync(img) {
    const maxSide = 1280;
    const w0 = img.naturalWidth || img.width;
    const h0 = img.naturalHeight || img.height;
    const scale = Math.min(1, maxSide / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * scale));
    const h = Math.max(1, Math.round(h0 * scale));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const bg = estimateBorderBg(data, w, h);

    // Protect an elliptical center region (typical portrait) from being keyed out
    // when subject skin is close to a light/white wall.
    const cx = w / 2;
    const cy = h * 0.42;
    const rx = w * 0.34;
    const ry = h * 0.42;

    const thr = 38;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const dr = data[i] - bg.r;
        const dg = data[i + 1] - bg.g;
        const db = data[i + 2] - bg.b;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const inPortrait = nx * nx + ny * ny <= 1;
        if (inPortrait && dist < thr + 50) {
          // Keep face/torso even if color ≈ background
          data[i + 3] = 255;
          continue;
        }
        if (dist < thr) {
          data[i + 3] = 0;
        } else if (dist < thr + 28) {
          data[i + 3] = Math.round(((dist - thr) / 28) * 255);
        } else {
          data[i + 3] = 255;
        }
      }
    }
    hardenMatteAndDecontaminate(imageData, bg);
    ctx.putImageData(imageData, 0, 0);
    const blob = await new Promise((resolve, reject) =>
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("导出失败"))), "image/png")
    );
    return loadImageFromBlob(blob);
  }

  async function getCutout(img) {
    const key = `${state.cutMode}|${img.naturalWidth}x${img.naturalHeight}|${img.src.slice(0, 40)}`;
    if (state.cutoutImage && state.cutoutSourceKey === key) {
      return state.cutoutImage;
    }

    if (state.cutMode === "simple") {
      setStatus("简易去底处理中…", "busy");
      setProgress(true, 40);
      const cut = await simpleCutoutAsync(img);
      state.cutoutImage = cut;
      state.cutoutSourceKey = key;
      return cut;
    }

    try {
      const removeBg = await ensureRemoveBg();
      setStatus("AI 抠图中（首次需下载模型）…", "busy");
      setProgress(true, 20);
      const blobIn = await imageToBlobForCutout(img, 1280);
      setProgress(true, 35);
      const progressCb = (pkey, current, total) => {
        if (!total) return;
        const pct = 35 + Math.round((current / total) * 45);
        setProgress(true, pct);
        setStatus(`AI 抠图：${pkey || "处理中"}…`, "busy");
      };

      let cut;
      try {
        // Prefer mask + original RGB — avoids washed skin from soft foreground mattes
        const maskBlob = await removeBg(blobIn, {
          model: "isnet_fp16",
          output: { format: "image/png", type: "mask" },
          progress: progressCb,
        });
        setProgress(true, 82);
        setStatus("保留原图肤色、加固边缘…", "busy");
        const maskImg = await loadImageFromBlob(maskBlob);
        cut = await applyMaskToSource(img, maskImg, 1600);
      } catch (maskErr) {
        console.warn("mask path failed, refining foreground:", maskErr);
        const fgBlob = await removeBg(blobIn, {
          model: "isnet_fp16",
          output: { format: "image/png", type: "foreground" },
          progress: progressCb,
        });
        setProgress(true, 82);
        setStatus("修复肤色过曝…", "busy");
        const fgImg = await loadImageFromBlob(fgBlob);
        cut = await refineForegroundCutout(fgImg, img, 1600);
      }

      setProgress(true, 90);
      state.cutoutImage = cut;
      state.cutoutSourceKey = key;
      return cut;
    } catch (err) {
      console.warn("AI cutout failed, falling back to simple:", err);
      setStatus("AI 抠图失败，改用简易去底…", "busy");
      const cut = await simpleCutoutAsync(img);
      state.cutoutImage = cut;
      state.cutoutSourceKey = key.replace(/^ai/, "simple");
      return cut;
    }
  }

  function applyBrightnessContrast(ctx, w, h, brightness, contrast) {
    if (brightness === 0 && contrast === 0) return;
    const imageData = ctx.getImageData(0, 0, w, h);
    const d = imageData.data;
    const b = brightness * 2.55; // -40..40 → approx -102..102
    const c = clamp(contrast, -40, 40);
    const factor = (259 * (c + 100)) / (100 * (259 - c));
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let r = d[i];
      let g = d[i + 1];
      let bl = d[i + 2];
      r = factor * (r - 128) + 128 + b;
      g = factor * (g - 128) + 128 + b;
      bl = factor * (bl - 128) + 128 + b;
      d[i] = clamp(r, 0, 255);
      d[i + 1] = clamp(g, 0, 255);
      d[i + 2] = clamp(bl, 0, 255);
    }
    ctx.putImageData(imageData, 0, 0);
  }

  /**
   * Pull back near-clipped highlights on the subject so fair skin does not
   * disappear into a white ID background. Skips pure background pixels.
   */
  function recoverBlownHighlights(ctx, w, h, bgHex) {
    const bg = hexToRgb(bgHex);
    const imageData = ctx.getImageData(0, 0, w, h);
    const d = imageData.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      // Skip pixels that are essentially the chosen background
      if (
        Math.abs(r - bg.r) < 3 &&
        Math.abs(g - bg.g) < 3 &&
        Math.abs(b - bg.b) < 3
      ) {
        continue;
      }
      const maxc = Math.max(r, g, b);
      const minc = Math.min(r, g, b);
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      // Only touch very bright, low-saturation pixels (washed skin / glare)
      if (lum < 225 || maxc - minc > 28) continue;
      const t = clamp((lum - 225) / 30, 0, 1); // 0..1 how blown
      const pull = 18 + t * 22; // pull toward warmer mid skin a bit
      d[i] = clamp(r - pull * 0.85, 0, 255);
      d[i + 1] = clamp(g - pull * 1.05, 0, 255);
      d[i + 2] = clamp(b - pull * 1.15, 0, 255);
    }
    ctx.putImageData(imageData, 0, 0);
  }

  /**
   * Fit subject into ID frame: head roughly upper-center (common ID crop).
   * Uses alpha bbox of cutout.
   */
  function compositeIdPhoto(cutout, sizeSpec, bgHex) {
    const out = document.createElement("canvas");
    out.width = sizeSpec.pxW;
    out.height = sizeSpec.pxH;
    const ctx = out.getContext("2d");

    const bg = hexToRgb(bgHex);
    ctx.fillStyle = `rgb(${bg.r},${bg.g},${bg.b})`;
    ctx.fillRect(0, 0, out.width, out.height);

    // Measure opaque bbox
    const tmp = document.createElement("canvas");
    const tw = cutout.naturalWidth || cutout.width;
    const th = cutout.naturalHeight || cutout.height;
    tmp.width = tw;
    tmp.height = th;
    const tctx = tmp.getContext("2d", { willReadFrequently: true });
    tctx.drawImage(cutout, 0, 0);
    const id = tctx.getImageData(0, 0, tw, th);
    const d = id.data;
    let minX = tw,
      minY = th,
      maxX = 0,
      maxY = 0;
    for (let y = 0; y < th; y++) {
      for (let x = 0; x < tw; x++) {
        const a = d[(y * tw + x) * 4 + 3];
        if (a > 16) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) {
      // fallback: draw full image centered
      minX = 0;
      minY = 0;
      maxX = tw - 1;
      maxY = th - 1;
    }

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;

    // Target: subject height ~ 85% of frame, top margin ~ 8%
    const targetH = out.height * 0.85;
    const scale = targetH / bh;
    const dw = bw * scale;
    const dh = bh * scale;
    const dx = (out.width - dw) / 2;
    const dy = out.height * 0.08;

    // Draw cutout with source-over onto solid BG (opaque canvas → no checker bleed)
    ctx.drawImage(cutout, minX, minY, bw, bh, dx, dy, dw, dh);
    // Flatten: re-encode as opaque RGB so soft alpha cannot wash into white BG later
    const flat = ctx.getImageData(0, 0, out.width, out.height);
    const fd = flat.data;
    for (let i = 0; i < fd.length; i += 4) {
      fd[i + 3] = 255;
    }
    ctx.putImageData(flat, 0, 0);

    recoverBlownHighlights(ctx, out.width, out.height, bgHex);
    applyBrightnessContrast(ctx, out.width, out.height, state.brightness, state.contrast);
    return out;
  }

  async function generate() {
    if (state.busy) return;
    if (!state.sourceImage) {
      setStatus("请先上传照片～", "err");
      return;
    }
    state.busy = true;
    el.btnGenerate.disabled = true;
    setProgress(true, 5);
    try {
      const cut = await getCutout(state.sourceImage);
      setProgress(true, 92);
      setStatus("合成标准尺寸中…", "busy");
      const size = SIZES[state.size];
      const bg = BG_COLORS[state.bg];
      const canvas = compositeIdPhoto(cut, size, bg.hex);

      const preview = el.previewCanvas;
      preview.width = canvas.width;
      preview.height = canvas.height;
      const pctx = preview.getContext("2d");
      pctx.clearRect(0, 0, preview.width, preview.height);
      pctx.drawImage(canvas, 0, 0);

      el.resultBadge.textContent = size.label;
      el.metaRow.innerHTML = [
        `<span class="meta-pill">${size.label}</span>`,
        `<span class="meta-pill">${size.mmW}×${size.mmH} mm</span>`,
        `<span class="meta-pill">${size.pxW}×${size.pxH} px</span>`,
        `<span class="meta-pill">${bg.label}</span>`,
      ].join("");
      el.resultCard.hidden = false;
      setProgress(true, 100);
      setStatus("完成啦，可以下载 PNG～", "ok");
      el.resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (err) {
      console.error(err);
      setStatus("生成失败：" + (err && err.message ? err.message : String(err)), "err");
    } finally {
      state.busy = false;
      el.btnGenerate.disabled = false;
      setTimeout(() => setProgress(false, 0), 600);
    }
  }

  function downloadPng() {
    if (!state.unlocked) {
      setUnlocked(false, "请先输入访问码解锁下载～");
      el.gateCard.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const c = el.previewCanvas;
    if (!c.width) {
      setStatus("请先生成证件照～", "err");
      return;
    }
    const size = SIZES[state.size];
    const bg = BG_COLORS[state.bg];
    const name = `idphoto_${size.key}_${bg.key}_${size.pxW}x${size.pxH}.png`;
    c.toBlob((blob) => {
      if (!blob) {
        setStatus("导出失败", "err");
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setStatus("已开始下载 PNG ✅", "ok");
    }, "image/png");
  }

  function bindSeg(group, onChange) {
    const root = document.querySelector(`[data-group="${group}"]`);
    if (!root) return;
    root.addEventListener("click", (e) => {
      const btn = e.target.closest(".seg-btn");
      if (!btn || !root.contains(btn)) return;
      root.querySelectorAll(".seg-btn").forEach((b) => {
        b.classList.remove("is-active", "is-red", "is-green");
      });
      const accent = group === "cutMode" ? "is-green" : "is-red";
      btn.classList.add("is-active", accent);
      onChange(btn.dataset.value);
      updateReadyTags();
      // invalidate cutout if mode changes
      if (group === "cutMode") {
        state.cutoutImage = null;
        state.cutoutSourceKey = "";
      }
    });
  }

  function bindUi() {
    el.btnUnlock.addEventListener("click", () =>
      tryUnlock(el.accessCodeInput.value, true)
    );
    el.accessCodeInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") tryUnlock(el.accessCodeInput.value, true);
    });

    el.btnPickImage.addEventListener("click", () => el.fileInput.click());
    el.dropZone.addEventListener("click", () => el.fileInput.click());
    el.dropZone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        el.fileInput.click();
      }
    });
    el.fileInput.addEventListener("change", () => {
      const f = el.fileInput.files && el.fileInput.files[0];
      if (f) onFileChosen(f);
    });
    el.btnReselect.addEventListener("click", () => {
      el.fileInput.value = "";
      el.fileInput.click();
    });

    ["dragenter", "dragover"].forEach((ev) => {
      el.dropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        el.dropZone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((ev) => {
      el.dropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        el.dropZone.classList.remove("dragover");
      });
    });
    el.dropZone.addEventListener("drop", (e) => {
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) onFileChosen(f);
    });

    document.querySelectorAll(".bg-swatch").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".bg-swatch").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        state.bg = btn.dataset.bg;
        updateReadyTags();
      });
    });

    bindSeg("size", (v) => {
      state.size = v;
    });
    bindSeg("cutMode", (v) => {
      state.cutMode = v;
    });

    el.brightness.addEventListener("input", () => {
      state.brightness = Number(el.brightness.value);
      el.brightnessVal.textContent = String(state.brightness);
    });
    el.contrast.addEventListener("input", () => {
      state.contrast = Number(el.contrast.value);
      el.contrastVal.textContent = String(state.contrast);
    });

    el.btnGenerate.addEventListener("click", generate);
    el.btnRegen.addEventListener("click", generate);
    el.btnExportPng.addEventListener("click", downloadPng);
  }

  async function boot() {
    bindUi();
    updateReadyTags();
    await initGate();
  }

  boot();
})();
