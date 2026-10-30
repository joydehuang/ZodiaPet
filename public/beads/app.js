(function () {
  "use strict";

  const palette = (window.BEAD_PALETTE || []).map((c) => ({
    ...c,
    rgb: hexToRgb(c.hex),
  }));

  /** @type {HTMLImageElement|null} */
  let sourceImage = null;
  /** @type {{ grid: (number|null)[][], width: number, height: number, counts: Map<number, number>, total: number }|null} */
  let lastResult = null;

  const el = {
    dropZone: document.getElementById("dropZone"),
    fileInput: document.getElementById("fileInput"),
    controlsPanel: document.getElementById("controlsPanel"),
    previewPanel: document.getElementById("previewPanel"),
    legendPanel: document.getElementById("legendPanel"),
    gridWidth: document.getElementById("gridWidth"),
    gridWidthVal: document.getElementById("gridWidthVal"),
    brightness: document.getElementById("brightness"),
    brightnessVal: document.getElementById("brightnessVal"),
    contrast: document.getElementById("contrast"),
    contrastVal: document.getElementById("contrastVal"),
    maxColors: document.getElementById("maxColors"),
    maxColorsVal: document.getElementById("maxColorsVal"),
    transparentBg: document.getElementById("transparentBg"),
    showGrid: document.getElementById("showGrid"),
    btnGenerate: document.getElementById("btnGenerate"),
    btnReset: document.getElementById("btnReset"),
    previewCanvas: document.getElementById("previewCanvas"),
    statsLine: document.getElementById("statsLine"),
    legendList: document.getElementById("legendList"),
    colorCountBadge: document.getElementById("colorCountBadge"),
    btnExportPng: document.getElementById("btnExportPng"),
    btnExportCsv: document.getElementById("btnExportCsv"),
    btnExportTxt: document.getElementById("btnExportTxt"),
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
    // 感知加权欧氏距离
    const dr = a.r - b.r;
    const dg = a.g - b.g;
    const db = a.b - b.b;
    return 2 * dr * dr + 4 * dg * dg + 3 * db * db;
  }

  function nearestPaletteIndex(rgb, subset) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < subset.length; i++) {
      const d = colorDistance(rgb, subset[i].rgb);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  function applyBrightnessContrast(r, g, b, brightness, contrast) {
    // brightness: -50..50 → add; contrast: -50..50 → factor
    const bAdd = (brightness / 50) * 64;
    const cFactor = (259 * (contrast + 128)) / (255 * (128 - contrast));
    const adj = (ch) => {
      let v = ch + bAdd;
      v = cFactor * (v - 128) + 128;
      return clamp(Math.round(v), 0, 255);
    };
    return { r: adj(r), g: adj(g), b: adj(b) };
  }

  function isNearWhite(rgb, threshold) {
    return rgb.r >= threshold && rgb.g >= threshold && rgb.b >= threshold;
  }

  /** 用频率截断最多颜色数，保留出现最多的色，其余映到最近保留色 */
  function limitColorIndices(indices, maxColors) {
    if (maxColors >= palette.length) return indices;
    const freq = new Map();
    for (const idx of indices) {
      if (idx == null) continue;
      freq.set(idx, (freq.get(idx) || 0) + 1);
    }
    const ranked = [...freq.entries()].sort((a, b) => b[1] - a[1]);
    if (ranked.length <= maxColors) return indices;
    const keep = new Set(ranked.slice(0, maxColors).map(([i]) => i));
    const keepList = [...keep].map((i) => ({ i, rgb: palette[i].rgb }));
    const remap = new Map();
    for (const [idx] of ranked) {
      if (keep.has(idx)) {
        remap.set(idx, idx);
        continue;
      }
      let best = keepList[0].i;
      let bestD = Infinity;
      for (const k of keepList) {
        const d = colorDistance(palette[idx].rgb, k.rgb);
        if (d < bestD) {
          bestD = d;
          best = k.i;
        }
      }
      remap.set(idx, best);
    }
    return indices.map((idx) => (idx == null ? null : remap.get(idx)));
  }

  function generateBlueprint() {
    if (!sourceImage) return;

    const targetW = Number(el.gridWidth.value);
    const aspect = sourceImage.naturalHeight / sourceImage.naturalWidth;
    const targetH = Math.max(1, Math.round(targetW * aspect));

    const sample = document.createElement("canvas");
    sample.width = targetW;
    sample.height = targetH;
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(sourceImage, 0, 0, targetW, targetH);
    const data = sctx.getImageData(0, 0, targetW, targetH).data;

    const brightness = Number(el.brightness.value);
    const contrast = Number(el.contrast.value);
    const maxColors = Number(el.maxColors.value);
    const killWhite = el.transparentBg.checked;

    const flat = [];
    for (let y = 0; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const i = (y * targetW + x) * 4;
        const a = data[i + 3];
        if (a < 32) {
          flat.push(null);
          continue;
        }
        let rgb = applyBrightnessContrast(data[i], data[i + 1], data[i + 2], brightness, contrast);
        if (killWhite && isNearWhite(rgb, 245)) {
          flat.push(null);
          continue;
        }
        flat.push(nearestPaletteIndex(rgb, palette));
      }
    }

    const limited = limitColorIndices(flat, maxColors);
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

    lastResult = { grid, width: targetW, height: targetH, counts, total };
    drawPreview();
    renderLegend();
    el.previewPanel.hidden = false;
    el.legendPanel.hidden = false;
  }

  function drawPreview() {
    if (!lastResult) return;
    const { grid, width, height, total, counts } = lastResult;
    const cell = Math.max(8, Math.min(18, Math.floor(560 / width)));
    const pad = 8;
    const legendH = 0; // legend separate
    const showGrid = el.showGrid.checked;
    const canvas = el.previewCanvas;
    canvas.width = width * cell + pad * 2;
    canvas.height = height * cell + pad * 2 + legendH;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // checker bg for transparent
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const px = pad + x * cell;
        const py = pad + y * cell;
        if ((x + y) % 2 === 0) {
          ctx.fillStyle = "#f0f0f0";
        } else {
          ctx.fillStyle = "#ffffff";
        }
        ctx.fillRect(px, py, cell, cell);
      }
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = grid[y][x];
        if (idx == null) continue;
        const px = pad + x * cell;
        const py = pad + y * cell;
        ctx.fillStyle = palette[idx].hex;
        // bead-like circle with slight inset
        const cx = px + cell / 2;
        const cy = py + cell / 2;
        const r = cell * 0.42;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        // hole
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (showGrid) {
      ctx.strokeStyle = "rgba(0,0,0,0.12)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x++) {
        const px = pad + x * cell + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, pad);
        ctx.lineTo(px, pad + height * cell);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y++) {
        const py = pad + y * cell + 0.5;
        ctx.beginPath();
        ctx.moveTo(pad, py);
        ctx.lineTo(pad + width * cell, py);
        ctx.stroke();
      }
    }

    el.statsLine.textContent =
      `尺寸 ${width} × ${height} 格 · 用色 ${counts.size} 种 · 共 ${total} 颗珠` +
      (total > 0 ? ` · 约需备货按色表采购` : "");
  }

  /** 导出用：方格实心图纸（更适合打印拼豆） */
  function renderExportCanvas() {
    if (!lastResult) return null;
    const { grid, width, height, counts, total } = lastResult;
    const cell = 14;
    const pad = 16;
    const legendRowH = 22;
    const legendCols = 2;
    const legendEntries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const legendRows = Math.ceil(legendEntries.length / legendCols);
    const legendBlock = legendEntries.length
      ? 36 + legendRows * legendRowH + 8
      : 0;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(width * cell + pad * 2, 360);
    canvas.height = height * cell + pad * 2 + legendBlock + 40;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#1f1a1c";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("拼豆图纸", pad, 22);
    ctx.font = "12px sans-serif";
    ctx.fillStyle = "#6b5f64";
    ctx.fillText(`${width}×${height} · ${counts.size} 色 · ${total} 颗`, pad + 80, 22);

    const originY = 36;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = grid[y][x];
        const px = pad + x * cell;
        const py = originY + y * cell;
        if (idx == null) {
          ctx.fillStyle = "#f7f7f7";
          ctx.fillRect(px, py, cell, cell);
        } else {
          ctx.fillStyle = palette[idx].hex;
          ctx.fillRect(px, py, cell, cell);
        }
        ctx.strokeStyle = "rgba(0,0,0,0.15)";
        ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      }
    }

    let ly = originY + height * cell + 20;
    ctx.fillStyle = "#1f1a1c";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("配色与数量", pad, ly);
    ly += 10;

    const colW = Math.floor((canvas.width - pad * 2) / legendCols);
    legendEntries.forEach(([idx, count], i) => {
      const col = i % legendCols;
      const row = Math.floor(i / legendCols);
      const x = pad + col * colW;
      const y = ly + row * legendRowH;
      ctx.fillStyle = palette[idx].hex;
      ctx.fillRect(x, y, 14, 14);
      ctx.strokeStyle = "rgba(0,0,0,0.2)";
      ctx.strokeRect(x + 0.5, y + 0.5, 13, 13);
      ctx.fillStyle = "#1f1a1c";
      ctx.font = "12px sans-serif";
      ctx.fillText(`${palette[idx].name} ${palette[idx].hex} × ${count}`, x + 20, y + 12);
    });

    return canvas;
  }

  function renderLegend() {
    if (!lastResult) return;
    const entries = [...lastResult.counts.entries()].sort((a, b) => b[1] - a[1]);
    el.colorCountBadge.textContent = `${entries.length} 色`;
    el.legendList.innerHTML = "";
    for (const [idx, count] of entries) {
      const item = document.createElement("div");
      item.className = "legend-item";
      item.innerHTML =
        `<div class="swatch" style="background:${palette[idx].hex}"></div>` +
        `<div class="legend-meta">` +
        `<strong>${palette[idx].name}</strong>` +
        `<span>${palette[idx].hex} · ${count} 颗</span>` +
        `</div>`;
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

  function exportPng() {
    const canvas = renderExportCanvas();
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const stamp = new Date().toISOString().slice(0, 10);
      downloadBlob(`拼豆图纸_${lastResult.width}x${lastResult.height}_${stamp}.png`, blob);
    }, "image/png");
  }

  function sortedCountRows() {
    if (!lastResult) return [];
    return [...lastResult.counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([idx, count]) => ({
        name: palette[idx].name,
        hex: palette[idx].hex,
        count,
      }));
  }

  function exportCsv() {
    const rows = sortedCountRows();
    const lines = ["颜色名,HEX,数量"];
    for (const r of rows) {
      lines.push(`${r.name},${r.hex},${r.count}`);
    }
    lines.push(`合计,,${lastResult.total}`);
    const bom = "\uFEFF";
    downloadBlob(
      `拼豆配色_${lastResult.width}x${lastResult.height}.csv`,
      new Blob([bom + lines.join("\n")], { type: "text/csv;charset=utf-8" })
    );
  }

  function exportTxt() {
    const rows = sortedCountRows();
    const lines = [
      "拼豆购物 / 备货清单",
      `尺寸：${lastResult.width} × ${lastResult.height}`,
      `颜色数：${rows.length}`,
      `总珠数：${lastResult.total}`,
      "",
      "颜色名\tHEX\t数量",
    ];
    for (const r of rows) {
      lines.push(`${r.name}\t${r.hex}\t${r.count}`);
    }
    downloadBlob(
      `拼豆清单_${lastResult.width}x${lastResult.height}.txt`,
      new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" })
    );
  }

  function setImageFromUrl(url, revoke) {
    const img = new Image();
    img.onload = () => {
      sourceImage = img;
      if (revoke) URL.revokeObjectURL(url);
      el.controlsPanel.hidden = false;
      el.btnReset.hidden = false;
      el.previewPanel.hidden = true;
      el.legendPanel.hidden = true;
      lastResult = null;
      generateBlueprint();
    };
    img.onerror = () => {
      alert("图片加载失败，请换一张再试。");
      if (revoke) URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      alert("请选择图片文件（PNG / JPG / WebP）。");
      return;
    }
    setImageFromUrl(URL.createObjectURL(file), true);
  }

  function makeDemo(kind) {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 160, 160);

    if (kind === "heart") {
      ctx.fillStyle = "#FF4D6D";
      ctx.beginPath();
      const x = 80, y = 72;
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
      // simple abstract cat face — not a copyrighted character
      ctx.fillStyle = "#F5CBA7";
      ctx.beginPath();
      ctx.arc(80, 88, 48, 0, Math.PI * 2);
      ctx.fill();
      // ears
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
      // eyes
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
      // nose + mouth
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
      // whiskers
      ctx.beginPath();
      ctx.moveTo(30, 100);
      ctx.lineTo(55, 105);
      ctx.moveTo(30, 110);
      ctx.lineTo(55, 110);
      ctx.moveTo(130, 100);
      ctx.lineTo(105, 105);
      ctx.moveTo(130, 110);
      ctx.lineTo(105, 110);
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

  function syncLabels() {
    el.gridWidthVal.textContent = el.gridWidth.value;
    el.brightnessVal.textContent = el.brightness.value;
    el.contrastVal.textContent = el.contrast.value;
    const mc = Number(el.maxColors.value);
    el.maxColorsVal.textContent = mc >= palette.length ? "不限" : String(mc);
  }

  // events
  el.dropZone.addEventListener("click", () => el.fileInput.click());
  el.dropZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      el.fileInput.click();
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

  document.querySelectorAll("[data-demo]").forEach((btn) => {
    btn.addEventListener("click", () => makeDemo(btn.getAttribute("data-demo")));
  });

  [
    el.gridWidth,
    el.brightness,
    el.contrast,
    el.maxColors,
    el.transparentBg,
    el.showGrid,
  ].forEach((input) => {
    input.addEventListener("input", () => {
      syncLabels();
      if (input === el.showGrid && lastResult) {
        drawPreview();
        return;
      }
      if (sourceImage) generateBlueprint();
    });
  });

  el.btnGenerate.addEventListener("click", generateBlueprint);
  el.btnReset.addEventListener("click", () => {
    sourceImage = null;
    lastResult = null;
    el.fileInput.value = "";
    el.controlsPanel.hidden = true;
    el.previewPanel.hidden = true;
    el.legendPanel.hidden = true;
    el.btnReset.hidden = true;
  });

  el.btnExportPng.addEventListener("click", exportPng);
  el.btnExportCsv.addEventListener("click", exportCsv);
  el.btnExportTxt.addEventListener("click", exportTxt);

  syncLabels();
})();
