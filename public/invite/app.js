(function () {
  "use strict";

  /** SHA-256 hex of seller access code — plaintext only in SELLER_CODE.txt */
  const UNLOCK_HASH =
    "559f04f921945d14db93d90924162c64a9af68c597bb7cb59424a0eb4b587133";
  const LS_KEY = "invite_unlock_v1";

  /** Export canvas size (portrait invitation) */
  const W = 1080;
  const H = 1520;

  const EVENT_LABEL = {
    wedding: "婚礼",
    fullmoon: "满月",
    hundred: "百天",
    birthday: "生日",
    house: "乔迁",
  };

  const TPL_LABEL = {
    wedding: "红金婚礼",
    baby: "粉可爱庆典",
  };

  const NAME_LABEL = {
    wedding: "新人姓名",
    fullmoon: "宝宝姓名",
    hundred: "宝宝姓名",
    birthday: "寿星姓名",
    house: "房主 / 主人姓名",
  };

  const BANQUET_PLACEHOLDER = {
    wedding: "例如：婚礼喜宴 · 诚邀您的光临",
    fullmoon: "例如：满月之喜 · 诚邀您的光临",
    hundred: "例如：百日宴 · 欢迎来玩",
    birthday: "例如：生日派对 · 不见不散",
    house: "例如：乔迁新居 · 乔迁之喜",
  };

  const TITLE_BY_EVENT = {
    wedding: "婚礼邀请函",
    fullmoon: "满月宴邀请函",
    hundred: "百日宴邀请函",
    birthday: "生日邀请函",
    house: "乔迁邀请函",
  };

  const DEFAULT_WELCOME = {
    wedding: "恭候您的到来",
    fullmoon: "欢迎来见证宝宝满月",
    hundred: "欢迎来过百天",
    birthday: "期待您的祝福",
    house: "欢迎来新家做客",
  };

  const state = {
    unlocked: false,
    eventType: "wedding",
    template: "wedding",
    userPickedTpl: false,
  };

  const el = {
    gateCard: document.getElementById("gateCard"),
    gateHint: document.getElementById("gateHint"),
    accessCodeInput: document.getElementById("accessCodeInput"),
    btnUnlock: document.getElementById("btnUnlock"),
    gateStatus: document.getElementById("gateStatus"),
    eventTypeGroup: document.getElementById("eventTypeGroup"),
    labelNames: document.getElementById("labelNames"),
    fNames: document.getElementById("fNames"),
    fDate: document.getElementById("fDate"),
    fTime: document.getElementById("fTime"),
    fPlace: document.getElementById("fPlace"),
    fBanquet: document.getElementById("fBanquet"),
    fWelcome: document.getElementById("fWelcome"),
    btnDemo: document.getElementById("btnDemo"),
    readyTags: document.getElementById("readyTags"),
    btnPreview: document.getElementById("btnPreview"),
    statusLine: document.getElementById("statusLine"),
    genLockTip: document.getElementById("genLockTip"),
    resultCard: document.getElementById("resultCard"),
    previewCanvas: document.getElementById("previewCanvas"),
    resultBadge: document.getElementById("resultBadge"),
    metaRow: document.getElementById("metaRow"),
    btnExportPng: document.getElementById("btnExportPng"),
    btnRefresh: document.getElementById("btnRefresh"),
    dlLockTip: document.getElementById("dlLockTip"),
  };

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
      el.gateHint.innerHTML = "已解锁 ✅ 可以预览并下载请柬啦～";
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

  function suggestedTemplate(eventType) {
    return eventType === "wedding" ? "wedding" : "baby";
  }

  function updateLabels() {
    const et = state.eventType;
    el.labelNames.innerHTML =
      NAME_LABEL[et] + '<span class="req">*</span>';
    el.fBanquet.placeholder = BANQUET_PLACEHOLDER[et];
    if (!state.userPickedTpl) {
      setTemplate(suggestedTemplate(et), false);
    }
    updateReadyTags();
  }

  function setTemplate(tpl, fromUser) {
    state.template = tpl;
    if (fromUser) state.userPickedTpl = true;
    document.querySelectorAll(".tpl-card").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tpl === tpl);
    });
    updateReadyTags();
  }

  function updateReadyTags() {
    el.readyTags.innerHTML =
      '<span class="tag">' +
      EVENT_LABEL[state.eventType] +
      "</span>" +
      '<span class="tag">' +
      TPL_LABEL[state.template] +
      "</span>";
  }

  function readForm() {
    return {
      eventType: state.eventType,
      template: state.template,
      names: (el.fNames.value || "").trim(),
      date: (el.fDate.value || "").trim(),
      time: (el.fTime.value || "").trim(),
      place: (el.fPlace.value || "").trim(),
      banquet: (el.fBanquet.value || "").trim(),
      welcome: (el.fWelcome.value || "").trim(),
    };
  }

  function validate(data) {
    if (!data.names) return "请填写姓名哦～";
    if (!data.date) return "请填写日期哦～";
    if (!data.place) return "请填写地点哦～";
    return null;
  }

  function fillDemo() {
    const et = state.eventType;
    const demos = {
      wedding: {
        names: "张三 & 李四",
        date: "2026年11月8日（周六）",
        time: "中午 12:00 入席",
        place: "北京市朝阳区 · 牡丹厅大酒店",
        banquet: "婚礼喜宴",
        welcome: "恭候您的到来",
      },
      fullmoon: {
        names: "豆豆宝宝",
        date: "2026年11月15日",
        time: "下午 14:00",
        place: "家宴 / XX酒楼",
        banquet: "满月之喜",
        welcome: "欢迎来见证宝宝满月",
      },
      hundred: {
        names: "豆豆宝宝",
        date: "2026年12月1日",
        time: "中午 11:30",
        place: "XX亲子餐厅",
        banquet: "百日宴",
        welcome: "欢迎来过百天",
      },
      birthday: {
        names: "小明",
        date: "2026年11月20日",
        time: "下午 15:00",
        place: "家里 / XX派对屋",
        banquet: "生日派对",
        welcome: "期待您的祝福",
      },
      house: {
        names: "王先生一家",
        date: "2026年11月22日",
        time: "中午 12:00",
        place: "新居地址（私信告知）",
        banquet: "乔迁之喜",
        welcome: "欢迎来新家做客",
      },
    };
    const d = demos[et] || demos.wedding;
    el.fNames.value = d.names;
    el.fDate.value = d.date;
    el.fTime.value = d.time;
    el.fPlace.value = d.place;
    el.fBanquet.value = d.banquet;
    el.fWelcome.value = d.welcome;
    setStatus("已填入示例，可直接改～", "ok");
  }

  /* ---------- Canvas drawing helpers ---------- */

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawTextCenter(ctx, text, x, y, maxWidth) {
    ctx.fillText(text, x, y, maxWidth);
  }

  function wrapLines(ctx, text, maxWidth) {
    if (!text) return [];
    const chars = String(text).split("");
    const lines = [];
    let line = "";
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = chars[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function fontStack(weight, sizePx) {
    return (
      weight +
      " " +
      sizePx +
      'px "PingFang SC","Hiragino Sans GB","Noto Sans SC","Microsoft YaHei",sans-serif'
    );
  }

  function drawOrnamentLine(ctx, cx, y, color, width) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - width / 2, y);
    ctx.lineTo(cx - 28, y);
    ctx.moveTo(cx + 28, y);
    ctx.lineTo(cx + width / 2, y);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(ctx, x, y, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.3);
    ctx.bezierCurveTo(-size, -size * 0.4, -size * 0.5, -size, 0, -size * 0.55);
    ctx.bezierCurveTo(size * 0.5, -size, size, -size * 0.4, 0, size * 0.3);
    ctx.fill();
    ctx.restore();
  }

  function drawBalloon(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.78, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y + r);
    ctx.lineTo(x - 6, y + r + 12);
    ctx.lineTo(x + 6, y + r + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(26,26,26,0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + r + 12);
    ctx.quadraticCurveTo(x + 8, y + r + 40, x - 4, y + r + 70);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.25, r * 0.18, r * 0.28, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ---------- Template: Wedding (red / gold) ---------- */

  function drawWeddingTemplate(ctx, data) {
    const title = TITLE_BY_EVENT[data.eventType] || "婚礼邀请函";
    const welcome =
      data.welcome || DEFAULT_WELCOME[data.eventType] || "恭候您的到来";

    // Background gradient
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#6B0F1A");
    g.addColorStop(0.45, "#8B1E2D");
    g.addColorStop(1, "#4A0A12");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Soft vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 900);
    vg.addColorStop(0, "rgba(255,200,120,0.08)");
    vg.addColorStop(1, "rgba(0,0,0,0.25)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // Outer gold frame
    ctx.strokeStyle = "#D4AF37";
    ctx.lineWidth = 8;
    roundRect(ctx, 48, 48, W - 96, H - 96, 28);
    ctx.stroke();
    ctx.strokeStyle = "rgba(212,175,55,0.45)";
    ctx.lineWidth = 2;
    roundRect(ctx, 68, 68, W - 136, H - 136, 22);
    ctx.stroke();

    // Corner flourishes (simple arcs)
    ctx.strokeStyle = "#E8C76B";
    ctx.lineWidth = 2.5;
    [
      [100, 100],
      [W - 100, 100],
      [100, H - 100],
      [W - 100, H - 100],
    ].forEach(([cx, cy], i) => {
      ctx.beginPath();
      const sx = i % 2 === 0 ? 1 : -1;
      const sy = i < 2 ? 1 : -1;
      ctx.arc(cx, cy, 36, 0, Math.PI / 2);
      ctx.stroke();
      drawHeart(ctx, cx + sx * 8, cy + sy * 8, 14, "#E8C76B");
    });

    // Top emblem
    ctx.fillStyle = "#F5D76E";
    ctx.font = fontStack("900", 72);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawTextCenter(ctx, "囍", W / 2, 180);

    ctx.fillStyle = "#F0D78C";
    ctx.font = fontStack("700", 36);
    drawTextCenter(ctx, title, W / 2, 260);

    drawOrnamentLine(ctx, W / 2, 310, "#D4AF37", 280);

    // Names
    ctx.fillStyle = "#FFF8E7";
    ctx.font = fontStack("800", 64);
    const nameLines = wrapLines(ctx, data.names, W - 200);
    let y = 400;
    nameLines.forEach((line) => {
      drawTextCenter(ctx, line, W / 2, y, W - 200);
      y += 78;
    });

    drawOrnamentLine(ctx, W / 2, y + 20, "#D4AF37", 200);
    y += 80;

    // Info card
    ctx.fillStyle = "rgba(255,248,231,0.1)";
    roundRect(ctx, 140, y, W - 280, 420, 20);
    ctx.fill();
    ctx.strokeStyle = "rgba(212,175,55,0.55)";
    ctx.lineWidth = 2;
    roundRect(ctx, 140, y, W - 280, 420, 20);
    ctx.stroke();

    let iy = y + 70;
    const rows = [
      { label: "日期", value: data.date },
      { label: "时间", value: data.time || "———" },
      { label: "地点", value: data.place },
    ];
    if (data.banquet) rows.push({ label: "宴名", value: data.banquet });

    rows.forEach((row) => {
      ctx.fillStyle = "#E8C76B";
      ctx.font = fontStack("600", 26);
      ctx.textAlign = "center";
      drawTextCenter(ctx, row.label, W / 2, iy);
      iy += 40;
      ctx.fillStyle = "#FFF8E7";
      ctx.font = fontStack("700", 34);
      const lines = wrapLines(ctx, row.value, W - 340);
      lines.forEach((ln) => {
        drawTextCenter(ctx, ln, W / 2, iy, W - 340);
        iy += 42;
      });
      iy += 18;
    });

    // Welcome
    ctx.fillStyle = "#F5D76E";
    ctx.font = fontStack("600", 30);
    ctx.textAlign = "center";
    drawTextCenter(ctx, welcome, W / 2, H - 160);

    ctx.fillStyle = "rgba(240,215,140,0.65)";
    ctx.font = fontStack("500", 22);
    drawTextCenter(ctx, "诚挚邀请 · 敬请光临", W / 2, H - 110);
  }

  /* ---------- Template: Baby / cute pink ---------- */

  function drawBabyTemplate(ctx, data) {
    const title = TITLE_BY_EVENT[data.eventType] || "邀请函";
    const welcome =
      data.welcome || DEFAULT_WELCOME[data.eventType] || "期待您的到来";

    // Soft pink cream background
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#FFF0F5");
    g.addColorStop(0.5, "#FFE4EC");
    g.addColorStop(1, "#FFD6E4");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Polka dots
    ctx.fillStyle = "rgba(255,90,122,0.12)";
    for (let i = 0; i < 40; i++) {
      const px = (i * 137 + 40) % W;
      const py = (i * 97 + 60) % H;
      ctx.beginPath();
      ctx.arc(px, py, 6 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }

    // White card panel
    ctx.fillStyle = "#FFFFFF";
    roundRect(ctx, 70, 90, W - 140, H - 180, 36);
    ctx.fill();
    ctx.strokeStyle = "#1A1A1A";
    ctx.lineWidth = 4;
    roundRect(ctx, 70, 90, W - 140, H - 180, 36);
    ctx.stroke();

    // Inner soft border
    ctx.strokeStyle = "#FF8FA8";
    ctx.lineWidth = 3;
    roundRect(ctx, 96, 116, W - 192, H - 232, 28);
    ctx.stroke();

    // Balloons
    drawBalloon(ctx, 180, 220, 42, "#FF8FA8");
    drawBalloon(ctx, 900, 240, 38, "#7EC8FF");
    drawBalloon(ctx, 160, 1280, 36, "#FFD36E");
    drawBalloon(ctx, 920, 1260, 40, "#C9A0FF");

    // Stars
    drawStar(ctx, 260, 340, 16, "#FFB3C6");
    drawStar(ctx, 820, 360, 14, "#A8D8FF");
    drawStar(ctx, 300, 1180, 12, "#FFE08A");
    drawStar(ctx, 780, 1160, 15, "#D4B5FF");

    // Top emoji-ish circle
    ctx.fillStyle = "#FFE4EC";
    ctx.beginPath();
    ctx.arc(W / 2, 250, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1A1A1A";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#FF5A7A";
    ctx.font = fontStack("900", 48);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const emoji =
      data.eventType === "house"
        ? "🏠"
        : data.eventType === "birthday"
          ? "🎂"
          : "👶";
    drawTextCenter(ctx, emoji, W / 2, 252);

    ctx.fillStyle = "#E8436A";
    ctx.font = fontStack("800", 40);
    drawTextCenter(ctx, title, W / 2, 360);

    drawOrnamentLine(ctx, W / 2, 410, "#FF8FA8", 240);

    // Names
    ctx.fillStyle = "#1A1A1A";
    ctx.font = fontStack("900", 58);
    const nameLines = wrapLines(ctx, data.names, W - 260);
    let y = 490;
    nameLines.forEach((line) => {
      drawTextCenter(ctx, line, W / 2, y, W - 260);
      y += 70;
    });

    // Heart divider
    drawHeart(ctx, W / 2, y + 10, 18, "#FF5A7A");
    y += 60;

    // Info rows
    const rows = [
      { icon: "📅", label: "日期", value: data.date },
      { icon: "⏰", label: "时间", value: data.time || "———" },
      { icon: "📍", label: "地点", value: data.place },
    ];
    if (data.banquet) rows.push({ icon: "🎀", label: "备注", value: data.banquet });

    rows.forEach((row) => {
      ctx.fillStyle = "#FFF5F8";
      roundRect(ctx, 180, y, W - 360, 88, 16);
      ctx.fill();
      ctx.strokeStyle = "#FFB3C6";
      ctx.lineWidth = 2;
      roundRect(ctx, 180, y, W - 360, 88, 16);
      ctx.stroke();

      ctx.fillStyle = "#8A7A72";
      ctx.font = fontStack("600", 22);
      ctx.textAlign = "left";
      ctx.fillText(row.icon + " " + row.label, 210, y + 30);

      ctx.fillStyle = "#1A1A1A";
      ctx.font = fontStack("700", 28);
      const lines = wrapLines(ctx, row.value, W - 420);
      const startY = y + (lines.length > 1 ? 58 : 62);
      lines.slice(0, 2).forEach((ln, idx) => {
        ctx.fillText(ln, 210, startY + idx * 30, W - 420);
      });
      y += 104;
    });

    // Welcome footer
    ctx.textAlign = "center";
    ctx.fillStyle = "#E8436A";
    ctx.font = fontStack("700", 32);
    drawTextCenter(ctx, welcome, W / 2, H - 200);

    ctx.fillStyle = "#8A7A72";
    ctx.font = fontStack("500", 22);
    drawTextCenter(ctx, "期待与您一起留下美好回忆 💕", W / 2, H - 150);
  }

  function renderInvite(data) {
    const canvas = el.previewCanvas;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = "middle";

    if (data.template === "wedding") {
      drawWeddingTemplate(ctx, data);
    } else {
      drawBabyTemplate(ctx, data);
    }
  }

  function doPreview() {
    const data = readForm();
    const err = validate(data);
    if (err) {
      setStatus(err, "err");
      return;
    }
    setStatus("正在生成预览…", "busy");
    try {
      renderInvite(data);
      el.resultCard.hidden = false;
      el.resultBadge.textContent = TPL_LABEL[data.template];
      el.metaRow.innerHTML =
        '<span class="meta-pill">' +
        EVENT_LABEL[data.eventType] +
        "</span>" +
        '<span class="meta-pill">' +
        TPL_LABEL[data.template] +
        "</span>" +
        '<span class="meta-pill">' +
        W +
        "×" +
        H +
        "</span>";
      el.btnExportPng.disabled = !state.unlocked;
      el.dlLockTip.hidden = state.unlocked;
      setStatus("预览已生成～" + (state.unlocked ? "可以下载啦" : "解锁后可下载"), "ok");
      el.resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (e) {
      console.error(e);
      setStatus("生成失败，请重试或换短一点文案～", "err");
    }
  }

  function exportPng() {
    if (!state.unlocked) {
      setStatus("请先输入访问码解锁下载～", "err");
      el.dlLockTip.hidden = false;
      return;
    }
    const canvas = el.previewCanvas;
    if (!canvas.width) {
      setStatus("请先生成预览～", "err");
      return;
    }
    const data = readForm();
    const safeName = (data.names || "invite")
      .replace(/[\\/:*?"<>|]/g, "")
      .slice(0, 20);
    const filename =
      "请柬-" +
      (EVENT_LABEL[data.eventType] || "") +
      "-" +
      safeName +
      ".png";
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setStatus("导出失败，请换浏览器再试～", "err");
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        setStatus("已开始下载 PNG 💕", "ok");
      },
      "image/png"
    );
  }

  /* ---------- Events ---------- */

  el.btnUnlock.addEventListener("click", () => {
    tryUnlock(el.accessCodeInput.value, true);
  });
  el.accessCodeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryUnlock(el.accessCodeInput.value, true);
  });

  el.eventTypeGroup.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      el.eventTypeGroup.querySelectorAll(".seg-btn").forEach((b) => {
        b.classList.remove("is-active", "is-red");
      });
      btn.classList.add("is-active", "is-red");
      state.eventType = btn.dataset.value;
      state.userPickedTpl = false;
      updateLabels();
    });
  });

  document.querySelectorAll(".tpl-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      setTemplate(btn.dataset.tpl, true);
    });
  });

  el.btnDemo.addEventListener("click", fillDemo);
  el.btnPreview.addEventListener("click", doPreview);
  el.btnRefresh.addEventListener("click", doPreview);
  el.btnExportPng.addEventListener("click", exportPng);

  updateLabels();
  initGate();
})();
