(function () {
  "use strict";

  /** SHA-256 hex of seller access code — plaintext only in SELLER_CODE.txt */
  const UNLOCK_HASH =
    "41d75f899870005d5e201c57ee74ec39143222e3f853f4cc264a1109c5d46f7b";
  const LS_KEY = "bead_unlock_v1";

  const state = {
    unlocked: false,
    boardSize: 52,
    colorCount: 32,
    brand: "MARD",
    bgMode: "simplify", // keep | simplify | white
    /** @type {HTMLImageElement|null} */
    sourceImage: null,
    /** @type {{ grid:(number|null)[][], width:number, height:number, counts:Map<number,number>, total:number, brand:string }|null} */
    lastResult: null,
    palette: [],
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
    resultCard: document.getElementById("resultCard"),
    previewCanvas: document.getElementById("previewCanvas"),
    showGrid: document.getElementById("showGrid"),
    showRulers: document.getElementById("showRulers"),
    btnExportPng: document.getElementById("btnExportPng"),
    btnExportCsv: document.getElementById("btnExportCsv"),
    btnExportTxt: document.getElementById("btnExportTxt"),
    dlLockTip: document.getElementById("dlLockTip"),
    statsGrid: document.getElementById("statsGrid"),
    legendCard: document.getElementById("legendCard"),
    legendList: document.getElementById("legendList"),
    colorCountBadge: document.getElementById("colorCountBadge"),
    statTotal: document.getElementById("statTotal"),
    statColors: document.getElementById("statColors"),
    statSize: document.getElementById("statSize"),
    statBrand: document.getElementById("statBrand"),
  };

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function colorDistance(a, b) {
    const dr = a.r - b.r;
    const dg = a.g - b.g;
    const db = a.b - b.b;
    return 2 * dr * dr + 4 * dg * dg + 3 * db * db;
  }

  function loadPalette(brand) {
    const brands = window.BEAD_BRANDS || {};
    const list = brands[brand] || brands.MARD || window.BEAD_PALETTE || [];
    state.palette = list.map((c) => ({ ...c, rgb: hexToRgb(c.hex) }));
  }

  function nearestPaletteIndex(rgb) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < state.palette.length; i++) {
      const d = colorDistance(rgb, state.palette[i].rgb);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  function isNearWhite(rgb, threshold) {
    return rgb.r >= threshold && rgb.g >= threshold && rgb.b >= threshold;
  }

  function luminance(rgb) {
    return 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
  }

  /** 简化背景：高亮/低饱和区域倾向透明 */
  function shouldDropAsBg(rgb, mode) {
    if (mode === "keep") return false;
    if (mode === "white") return isNearWhite(rgb, 240);
    // simplify
    if (isNearWhite(rgb, 248)) return true;
    const max = Math.max(rgb.r, rgb.g, rgb.b);
    const min = Math.min(rgb.r, rgb.g, rgb.b);
    const sat = max === 0 ? 0 : (max - min) / max;
    if (luminance(rgb) > 230 && sat < 0.12) return true;
    return false;
  }

  function limitColorIndices(indices, maxColors) {
    if (maxColors >= state.palette.length) return indices;
    const freq = new Map();
    for (const idx of indices) {
      if (idx == null) continue;
      freq.set(idx, (freq.get(idx) || 0) + 1);
    }
    const ranked = [...freq.entries()].sort((a, b) => b[1] - a[1]);
    if (ranked.length <= maxColors) return indices;
    const keep = new Set(ranked.slice(0, maxColors).map(([i]) => i));
    const keepList = [...keep].map((i) => ({ i, rgb: state.palette[i].rgb }));
    const remap = new Map();
    for (const [idx] of ranked) {
      if (keep.has(idx)) {
        remap.set(idx, idx);
        continue;
      }
      let best = keepList[0].i;
      let bestD = Infinity;
      for (const k of keepList) {
        const d = colorDistance(state.palette[idx].rgb, k.rgb);
        if (d < bestD) {
          bestD = d;
          best = k.i;
        }
      }
      remap.set(idx, best);
    }
    return indices.map((idx) => (idx == null ? null : remap.get(idx)));
  }

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text.trim().toUpperCase());
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function setUnlocked(ok, msg) {
    state.unlocked = !!ok;
    el.gateCard.classList.toggle("is-unlocked", ok);
    el.btnGenerate.disabled = !ok;
    el.btnExportPng.disabled = !ok;
    el.btnExportCsv.disabled = !ok;
    el.btnExportTxt.disabled = !ok;
    el.genLockTip.hidden = ok;
    el.dlLockTip.hidden = ok;
    if (msg) {
      el.gateStatus.hidden = false;
      el.gateStatus.textContent = msg;
      el.gateStatus.className = "gate-status " + (ok ? "ok" : "err");
    }
    if (ok) {
      el.gateHint.innerHTML = "已解锁 ✅ 可以生成并下载图纸啦～";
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
      setUnlocked(true, "解锁成功！可以开始生成啦 💕");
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

  function updateReadyTags() {
    const bgLabel =
      state.bgMode === "keep" ? "保留背景" : state.bgMode === "white" ? "白底" : "简化背景";
    el.readyTags.innerHTML =
      `<span class="tag">${state.boardSize}×${state.boardSize}</span>` +
      `<span class="tag">${state.colorCount}色</span>` +
      `<span class="tag">${state.brand}</span>` +
      `<span class="tag">${bgLabel}</span>`;
  }

  function bindSegments() {
    document.querySelectorAll(".seg").forEach((group) => {
      const key = group.getAttribute("data-group");
      group.querySelectorAll(".seg-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const colorClass = key === "brand" || key === "bgMode" ? "is-green" : "is-red";
          group.querySelectorAll(".seg-btn").forEach((b) => {
            b.classList.remove("is-active", "is-red", "is-green");
          });
          btn.classList.add("is-active", colorClass);
          const val = btn.getAttribute("data-value");
          if (key === "boardSize") state.boardSize = Number(val);
          if (key === "colorCount") state.colorCount = Number(val);
          if (key === "brand") {
            state.brand = val;
            loadPalette(val);
          }
          if (key === "bgMode") state.bgMode = val;
          updateReadyTags();
        });
      });
    });
  }

  function generateBlueprint() {
    if (!state.unlocked) {
      el.genLockTip.hidden = false;
      el.gateCard.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!state.sourceImage) {
      alert("请先上传一张图片，或点示例试玩～");
      return;
    }

    loadPalette(state.brand);
    const targetW = state.boardSize;
    const targetH = state.boardSize;

    // cover-fit into square pegboard
    const sample = document.createElement("canvas");
    sample.width = targetW;
    sample.height = targetH;
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    sctx.fillStyle = "#FFFFFF";
    sctx.fillRect(0, 0, targetW, targetH);
    sctx.imageSmoothingEnabled = true;

    const img = state.sourceImage;
    const scale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (targetW - dw) / 2;
    const dy = (targetH - dh) / 2;
    sctx.drawImage(img, dx, dy, dw, dh);

    const data = sctx.getImageData(0, 0, targetW, targetH).data;
    const flat = [];
    for (let y = 0; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const i = (y * targetW + x) * 4;
        const a = data[i + 3];
        if (a < 32) {
          flat.push(null);
          continue;
        }
        const rgb = { r: data[i], g: data[i + 1], b: data[i + 2] };
        if (shouldDropAsBg(rgb, state.bgMode)) {
          flat.push(null);
          continue;
        }
        flat.push(nearestPaletteIndex(rgb));
      }
    }

    const limited = limitColorIndices(flat, state.colorCount);
    const grid = [];
    const counts = new Map();
    let total = 0;
    for (let y = 0; y < targetH; y++) {
      const row = [];
      for (let x = 0; x < targetW; x++) {
        const idx = limited[y * targetW + x];
        row.push(idx);
        if (idx != null) {
          counts.set(idx, (counts.get(idx) || 0) + 1);
          total++;
        }
      }
      grid.push(row);
    }

    state.lastResult = {
      grid,
      width: targetW,
      height: targetH,
      counts,
      total,
      brand: state.brand,
    };
    drawPreview();
    renderLegend();
    updateStats();
    el.resultCard.hidden = false;
    el.statsGrid.hidden = false;
    el.legendCard.hidden = false;
    el.resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function drawPreview() {
    if (!state.lastResult) return;
    const { grid, width, height } = state.lastResult;
    const showGrid = el.showGrid.checked;
    const showRulers = el.showRulers.checked;
    const cell = Math.max(6, Math.min(14, Math.floor(420 / width)));
    const ruler = showRulers ? Math.max(18, Math.floor(cell * 1.6)) : 8;
    const canvas = el.previewCanvas;
    canvas.width = width * cell + ruler + 8;
    canvas.height = height * cell + ruler + 8;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const ox = ruler;
    const oy = ruler;

    // checker for empty
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const px = ox + x * cell;
        const py = oy + y * cell;
        ctx.fillStyle = (x + y) % 2 === 0 ? "#F3F0EC" : "#FFFFFF";
        ctx.fillRect(px, py, cell, cell);
      }
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = grid[y][x];
        if (idx == null) continue;
        const px = ox + x * cell;
        const py = oy + y * cell;
        ctx.fillStyle = state.palette[idx].hex;
        if (cell >= 10) {
          const cx = px + cell / 2;
          const cy = py + cell / 2;
          const r = cell * 0.42;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.35)";
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.28, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(px, py, cell, cell);
        }
      }
    }

    if (showGrid) {
      ctx.strokeStyle = "rgba(0,0,0,0.1)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x++) {
        const px = ox + x * cell + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, oy);
        ctx.lineTo(px, oy + height * cell);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y++) {
        const py = oy + y * cell + 0.5;
        ctx.beginPath();
        ctx.moveTo(ox, py);
        ctx.lineTo(ox + width * cell, py);
        ctx.stroke();
      }
      // every 10 bold
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1.5;
      for (let x = 0; x <= width; x += 10) {
        const px = ox + x * cell + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, oy);
        ctx.lineTo(px, oy + height * cell);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += 10) {
        const py = oy + y * cell + 0.5;
        ctx.beginPath();
        ctx.moveTo(ox, py);
        ctx.lineTo(ox + width * cell, py);
        ctx.stroke();
      }
    }

    if (showRulers) {
      ctx.fillStyle = "#5A4A42";
      ctx.font = `bold ${Math.max(9, Math.min(11, cell))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let x = 0; x < width; x++) {
        const n = x + 1;
        if (n === 1 || n % 10 === 0 || n === width) {
          ctx.fillText(String(n), ox + x * cell + cell / 2, ruler / 2);
        }
      }
      ctx.textAlign = "right";
      for (let y = 0; y < height; y++) {
        const n = y + 1;
        if (n === 1 || n % 10 === 0 || n === height) {
          ctx.fillText(String(n), ox - 4, oy + y * cell + cell / 2);
        }
      }
    }
  }

  function renderExportCanvas() {
    if (!state.lastResult) return null;
    const { grid, width, height, counts, total, brand } = state.lastResult;
    const cell = 12;
    const ruler = 22;
    const pad = 16;
    const legendRowH = 22;
    const legendCols = 2;
    const legendEntries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const legendRows = Math.ceil(legendEntries.length / legendCols);
    const legendBlock = legendEntries.length ? 40 + legendRows * legendRowH + 8 : 0;

    const gridW = width * cell;
    const gridH = height * cell;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(pad * 2 + ruler + gridW, 400);
    canvas.height = pad + 36 + ruler + gridH + legendBlock + pad;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#1A1A1A";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("拼豆图纸 · " + brand, pad, 24);
    ctx.font = "12px sans-serif";
    ctx.fillStyle = "#8A7A72";
    ctx.fillText(`${width}×${height} · ${counts.size} 色 · ${total} 颗`, pad + 140, 24);

    const ox = pad + ruler;
    const oy = 40 + ruler;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = grid[y][x];
        const px = ox + x * cell;
        const py = oy + y * cell;
        if (idx == null) {
          ctx.fillStyle = "#F7F7F7";
          ctx.fillRect(px, py, cell, cell);
        } else {
          ctx.fillStyle = state.palette[idx].hex;
          ctx.fillRect(px, py, cell, cell);
        }
        ctx.strokeStyle = "rgba(0,0,0,0.12)";
        ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      }
    }

    // every 10
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= width; x += 10) {
      const px = ox + x * cell + 0.5;
      ctx.beginPath();
      ctx.moveTo(px, oy);
      ctx.lineTo(px, oy + gridH);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += 10) {
      const py = oy + y * cell + 0.5;
      ctx.beginPath();
      ctx.moveTo(ox, py);
      ctx.lineTo(ox + gridW, py);
      ctx.stroke();
    }

    // rulers
    ctx.fillStyle = "#5A4A42";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let x = 0; x < width; x++) {
      const n = x + 1;
      if (n === 1 || n % 10 === 0 || n === width) {
        ctx.fillText(String(n), ox + x * cell + cell / 2, oy - 10);
      }
    }
    ctx.textAlign = "right";
    for (let y = 0; y < height; y++) {
      const n = y + 1;
      if (n === 1 || n % 10 === 0 || n === height) {
        ctx.fillText(String(n), ox - 4, oy + y * cell + cell / 2);
      }
    }

    let ly = oy + gridH + 28;
    ctx.textAlign = "left";
    ctx.fillStyle = "#1A1A1A";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("用豆清单（参考色卡）", pad, ly);
    ly += 12;

    const colW = Math.floor((canvas.width - pad * 2) / legendCols);
    legendEntries.forEach(([idx, count], i) => {
      const col = i % legendCols;
      const row = Math.floor(i / legendCols);
      const x = pad + col * colW;
      const y = ly + row * legendRowH;
      const c = state.palette[idx];
      ctx.fillStyle = c.hex;
      ctx.beginPath();
      ctx.arc(x + 8, y + 8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.stroke();
      ctx.fillStyle = "#1A1A1A";
      ctx.font = "11px sans-serif";
      ctx.fillText(`${c.code} ${c.name}  ×${count}`, x + 20, y + 12);
    });

    return canvas;
  }

  function updateStats() {
    if (!state.lastResult) return;
    const r = state.lastResult;
    el.statTotal.textContent = String(r.total);
    el.statColors.textContent = String(r.counts.size);
    el.statSize.textContent = `${r.width} × ${r.height}`;
    el.statBrand.textContent = r.brand;
  }

  function renderLegend() {
    if (!state.lastResult) return;
    const entries = [...state.lastResult.counts.entries()].sort((a, b) => b[1] - a[1]);
    el.colorCountBadge.textContent = `${entries.length} 色`;
    el.legendList.innerHTML = "";
    for (const [idx, count] of entries) {
      const c = state.palette[idx];
      const item = document.createElement("div");
      item.className = "legend-item";
      item.innerHTML =
        `<div class="swatch" style="background:${c.hex}"></div>` +
        `<div class="legend-meta">` +
        `<strong>${c.code} · ${c.name}</strong>` +
        `<span>${c.hex}</span>` +
        `</div>` +
        `<div class="legend-count">${count}</div>`;
      el.legendList.appendChild(item);
    }
  }

  function downloadBlob(filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function requireUnlock() {
    if (!state.unlocked) {
      el.dlLockTip.hidden = false;
      el.gateCard.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  }

  function exportPng() {
    if (!requireUnlock()) return;
    const canvas = renderExportCanvas();
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(
        `拼豆图纸_${state.lastResult.brand}_${state.lastResult.width}x${state.lastResult.height}_${stamp}.png`,
        blob
      );
    }, "image/png");
  }

  function sortedCountRows() {
    if (!state.lastResult) return [];
    return [...state.lastResult.counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([idx, count]) => {
        const c = state.palette[idx];
        return { code: c.code, name: c.name, hex: c.hex, count };
      });
  }

  function exportCsv() {
    if (!requireUnlock()) return;
    const rows = sortedCountRows();
    const lines = ["色号,颜色名,HEX,数量,品牌"];
    for (const r of rows) {
      lines.push(`${r.code},${r.name},${r.hex},${r.count},${state.lastResult.brand}`);
    }
    lines.push(`合计,,,${state.lastResult.total},`);
    downloadBlob(
      `拼豆配色_${state.lastResult.brand}_${state.lastResult.width}x${state.lastResult.height}.csv`,
      new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" })
    );
  }

  function exportTxt() {
    if (!requireUnlock()) return;
    const rows = sortedCountRows();
    const lines = [
      "拼豆购物 / 备货清单",
      `品牌色卡：${state.lastResult.brand}（参考色卡）`,
      `尺寸：${state.lastResult.width} × ${state.lastResult.height}`,
      `颜色数：${rows.length}`,
      `总珠数：${state.lastResult.total}`,
      "",
      "色号\t颜色名\tHEX\t数量",
    ];
    for (const r of rows) {
      lines.push(`${r.code}\t${r.name}\t${r.hex}\t${r.count}`);
    }
    downloadBlob(
      `拼豆清单_${state.lastResult.brand}_${state.lastResult.width}x${state.lastResult.height}.txt`,
      new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" })
    );
  }

  function setImageFromUrl(url, revoke) {
    const img = new Image();
    img.onload = () => {
      state.sourceImage = img;
      el.sourcePreview.hidden = false;
      if (revoke) {
        const tc = document.createElement("canvas");
        const max = 160;
        const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        tc.width = Math.round(img.naturalWidth * s);
        tc.height = Math.round(img.naturalHeight * s);
        tc.getContext("2d").drawImage(img, 0, 0, tc.width, tc.height);
        el.sourceThumb.src = tc.toDataURL("image/jpeg", 0.85);
        URL.revokeObjectURL(url);
      } else {
        el.sourceThumb.src = url;
      }
      el.sourceDim.textContent = `${img.naturalWidth} × ${img.naturalHeight}`;
      state.lastResult = null;
      el.resultCard.hidden = true;
      el.statsGrid.hidden = true;
      el.legendCard.hidden = true;
    };
    img.onerror = () => {
      alert("图片加载失败，请换一张再试～");
      if (revoke) URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      alert("请选择图片文件（PNG / JPG / WebP）哦～");
      return;
    }
    setImageFromUrl(URL.createObjectURL(file), true);
  }

  function makeDemo(kind) {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 160, 160);

    if (kind === "heart") {
      ctx.fillStyle = "#FF4D6D";
      ctx.beginPath();
      const x = 80,
        y = 72;
      ctx.moveTo(x, y + 20);
      ctx.bezierCurveTo(x, y, x - 40, y, x - 40, y + 25);
      ctx.bezierCurveTo(x - 40, y + 50, x, y + 70, x, y + 70);
      ctx.bezierCurveTo(x, y + 70, x + 40, y + 50, x + 40, y + 25);
      ctx.bezierCurveTo(x + 40, y, x, y, x, y + 20);
      ctx.fill();
    } else if (kind === "star") {
      ctx.fillStyle = "#FFBE0B";
      drawStar(ctx, 80, 80, 5, 55, 24);
      ctx.fill();
      ctx.fillStyle = "#F77F00";
      drawStar(ctx, 80, 80, 5, 30, 12);
      ctx.fill();
    } else if (kind === "cat") {
      ctx.fillStyle = "#F5CBA7";
      ctx.beginPath();
      ctx.arc(80, 88, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(40, 55);
      ctx.lineTo(52, 18);
      ctx.lineTo(72, 48);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(120, 55);
      ctx.lineTo(108, 18);
      ctx.lineTo(88, 48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#FF8FAB";
      ctx.beginPath();
      ctx.moveTo(44, 50);
      ctx.lineTo(52, 28);
      ctx.lineTo(62, 48);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(116, 50);
      ctx.lineTo(108, 28);
      ctx.lineTo(98, 48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1A1A1A";
      ctx.beginPath();
      ctx.ellipse(60, 85, 8, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(100, 85, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(57, 81, 3, 0, Math.PI * 2);
      ctx.arc(97, 81, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FF4D6D";
      ctx.beginPath();
      ctx.moveTo(80, 98);
      ctx.lineTo(74, 106);
      ctx.lineTo(86, 106);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1A1A1A";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(72, 112, 8, 0, Math.PI * 0.8);
      ctx.arc(88, 112, 8, Math.PI * 0.2, Math.PI);
      ctx.stroke();
    }

    setImageFromUrl(c.toDataURL("image/png"), false);
  }

  function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  // —— events ——
  el.btnUnlock.addEventListener("click", () => tryUnlock(el.accessCodeInput.value, true));
  el.accessCodeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryUnlock(el.accessCodeInput.value, true);
  });

  function openPicker() {
    el.fileInput.click();
  }
  el.dropZone.addEventListener("click", openPicker);
  el.btnPickImage.addEventListener("click", openPicker);
  el.dropZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  });
  el.fileInput.addEventListener("change", () => {
    const f = el.fileInput.files && el.fileInput.files[0];
    if (f) loadFile(f);
  });

  ["dragenter", "dragover"].forEach((type) => {
    el.dropZone.addEventListener(type, (e) => {
      e.preventDefault();
      el.dropZone.classList.add("dragover");
    });
  });
  ["dragleave", "drop"].forEach((type) => {
    el.dropZone.addEventListener(type, (e) => {
      e.preventDefault();
      el.dropZone.classList.remove("dragover");
    });
  });
  el.dropZone.addEventListener("drop", (e) => {
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) loadFile(f);
  });

  el.btnReselect.addEventListener("click", () => {
    state.sourceImage = null;
    state.lastResult = null;
    el.fileInput.value = "";
    el.sourcePreview.hidden = true;
    el.resultCard.hidden = true;
    el.statsGrid.hidden = true;
    el.legendCard.hidden = true;
  });

  document.querySelectorAll("[data-demo]").forEach((btn) => {
    btn.addEventListener("click", () => makeDemo(btn.getAttribute("data-demo")));
  });

  el.btnGenerate.addEventListener("click", generateBlueprint);
  el.showGrid.addEventListener("change", () => {
    if (state.lastResult) drawPreview();
  });
  el.showRulers.addEventListener("change", () => {
    if (state.lastResult) drawPreview();
  });

  el.btnExportPng.addEventListener("click", exportPng);
  el.btnExportCsv.addEventListener("click", exportCsv);
  el.btnExportTxt.addEventListener("click", exportTxt);

  loadPalette(state.brand);
  bindSegments();
  updateReadyTags();
  initGate();
})();
