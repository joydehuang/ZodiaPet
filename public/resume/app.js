(function () {
  "use strict";

  /** SHA-256 hex of seller access code — plaintext only in SELLER_CODE.txt */
  const UNLOCK_HASH =
    "d03e3c266a227dd48fc6bd7fb58662f09bd033b7acd1557ae693b798a2db7c16";
  const LS_KEY = "resume_unlock_v1";

  const TPL_LABEL = { a: "一栏经典", b: "两栏简洁" };

  const state = {
    unlocked: false,
    template: "a",
    works: [],
    projects: [],
  };

  const el = {
    gateCard: document.getElementById("gateCard"),
    gateHint: document.getElementById("gateHint"),
    accessCodeInput: document.getElementById("accessCodeInput"),
    btnUnlock: document.getElementById("btnUnlock"),
    gateStatus: document.getElementById("gateStatus"),
    fName: document.getElementById("fName"),
    fIntent: document.getElementById("fIntent"),
    fContact: document.getElementById("fContact"),
    fEducation: document.getElementById("fEducation"),
    fSkills: document.getElementById("fSkills"),
    fSummary: document.getElementById("fSummary"),
    workList: document.getElementById("workList"),
    projectList: document.getElementById("projectList"),
    btnAddWork: document.getElementById("btnAddWork"),
    btnAddProject: document.getElementById("btnAddProject"),
    btnDemo: document.getElementById("btnDemo"),
    readyTags: document.getElementById("readyTags"),
    btnPreview: document.getElementById("btnPreview"),
    statusLine: document.getElementById("statusLine"),
    genLockTip: document.getElementById("genLockTip"),
    resultCard: document.getElementById("resultCard"),
    resumeSheet: document.getElementById("resumeSheet"),
    resultBadge: document.getElementById("resultBadge"),
    btnExportDoc: document.getElementById("btnExportDoc"),
    btnPrintPdf: document.getElementById("btnPrintPdf"),
    btnRefresh: document.getElementById("btnRefresh"),
    dlLockTip: document.getElementById("dlLockTip"),
    printRoot: document.getElementById("printRoot"),
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function nl2br(s) {
    return esc(s).replace(/\n/g, "<br>");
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
    el.btnExportDoc.disabled = !ok;
    el.btnPrintPdf.disabled = !ok;
    el.genLockTip.hidden = ok;
    el.dlLockTip.hidden = ok;
    if (msg) {
      el.gateStatus.hidden = false;
      el.gateStatus.textContent = msg;
      el.gateStatus.className = "gate-status " + (ok ? "ok" : "err");
    }
    if (ok) {
      el.gateHint.innerHTML = "已解锁 ✅ 可以预览并导出简历啦～";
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

  function updateReadyTags() {
    el.readyTags.innerHTML = `<span class="tag">${TPL_LABEL[state.template]}</span>`;
  }

  function uid() {
    return "e" + Math.random().toString(36).slice(2, 9);
  }

  function addWork(data) {
    const id = uid();
    state.works.push({
      id,
      company: (data && data.company) || "",
      title: (data && data.title) || "",
      period: (data && data.period) || "",
      desc: (data && data.desc) || "",
    });
    renderWorkList();
  }

  function addProject(data) {
    const id = uid();
    state.projects.push({
      id,
      name: (data && data.name) || "",
      role: (data && data.role) || "",
      period: (data && data.period) || "",
      desc: (data && data.desc) || "",
    });
    renderProjectList();
  }

  function syncWorksFromDom() {
    state.works.forEach((w) => {
      const root = el.workList.querySelector(`[data-id="${w.id}"]`);
      if (!root) return;
      w.company = root.querySelector('[data-f="company"]').value;
      w.title = root.querySelector('[data-f="title"]').value;
      w.period = root.querySelector('[data-f="period"]').value;
      w.desc = root.querySelector('[data-f="desc"]').value;
    });
  }

  function syncProjectsFromDom() {
    state.projects.forEach((p) => {
      const root = el.projectList.querySelector(`[data-id="${p.id}"]`);
      if (!root) return;
      p.name = root.querySelector('[data-f="name"]').value;
      p.role = root.querySelector('[data-f="role"]').value;
      p.period = root.querySelector('[data-f="period"]').value;
      p.desc = root.querySelector('[data-f="desc"]').value;
    });
  }

  function renderWorkList() {
    el.workList.innerHTML = state.works
      .map(
        (w) => `
      <div class="entry-card" data-id="${w.id}">
        <button type="button" class="btn-remove" data-remove-work="${w.id}">删除</button>
        <div class="field-row">
          <div class="field">
            <label>公司</label>
            <input data-f="company" type="text" value="${esc(w.company)}" placeholder="公司名称" maxlength="80" />
          </div>
          <div class="field">
            <label>职位</label>
            <input data-f="title" type="text" value="${esc(w.title)}" placeholder="职位名称" maxlength="60" />
          </div>
        </div>
        <div class="field">
          <label>时间</label>
          <input data-f="period" type="text" value="${esc(w.period)}" placeholder="2022.03–2024.10" maxlength="40" />
        </div>
        <div class="field">
          <label>工作内容</label>
          <textarea data-f="desc" placeholder="职责与成果，可多行">${esc(w.desc)}</textarea>
        </div>
      </div>`
      )
      .join("");
  }

  function renderProjectList() {
    el.projectList.innerHTML = state.projects
      .map(
        (p) => `
      <div class="entry-card" data-id="${p.id}">
        <button type="button" class="btn-remove" data-remove-project="${p.id}">删除</button>
        <div class="field-row">
          <div class="field">
            <label>项目名</label>
            <input data-f="name" type="text" value="${esc(p.name)}" placeholder="项目名称" maxlength="80" />
          </div>
          <div class="field">
            <label>角色</label>
            <input data-f="role" type="text" value="${esc(p.role)}" placeholder="例如：项目经理" maxlength="40" />
          </div>
        </div>
        <div class="field">
          <label>时间</label>
          <input data-f="period" type="text" value="${esc(p.period)}" placeholder="2023.01–2023.08" maxlength="40" />
        </div>
        <div class="field">
          <label>项目描述</label>
          <textarea data-f="desc" placeholder="背景、职责、结果">${esc(p.desc)}</textarea>
        </div>
      </div>`
      )
      .join("");
  }

  function collectData() {
    syncWorksFromDom();
    syncProjectsFromDom();
    return {
      name: el.fName.value.trim(),
      intent: el.fIntent.value.trim(),
      contact: el.fContact.value.trim(),
      education: el.fEducation.value.trim(),
      skills: el.fSkills.value.trim(),
      summary: el.fSummary.value.trim(),
      works: state.works.filter((w) => w.company || w.title || w.desc),
      projects: state.projects.filter((p) => p.name || p.role || p.desc),
      template: state.template,
    };
  }

  function renderItems(list, kind) {
    if (!list.length) {
      return `<div class="rv-empty">（暂未填写）</div>`;
    }
    return list
      .map((item) => {
        if (kind === "work") {
          const left = [item.company, item.title].filter(Boolean).join(" · ");
          return `<div class="rv-item">
            <div class="rv-item-h"><span>${esc(left || "工作经历")}</span><span>${esc(item.period)}</span></div>
            ${item.desc ? `<div class="rv-item-body">${nl2br(item.desc)}</div>` : ""}
          </div>`;
        }
        const left = [item.name, item.role].filter(Boolean).join(" · ");
        return `<div class="rv-item">
          <div class="rv-item-h"><span>${esc(left || "项目")}</span><span>${esc(item.period)}</span></div>
          ${item.desc ? `<div class="rv-item-body">${nl2br(item.desc)}</div>` : ""}
        </div>`;
      })
      .join("");
  }

  function buildHtmlA(d) {
    return `
      <div class="rv-name">${esc(d.name || "姓名")}</div>
      <div class="rv-meta">${esc(d.contact || "联系方式待填")}</div>
      ${d.intent ? `<div class="rv-intent">求职意向：${esc(d.intent)}</div>` : ""}
      ${
        d.summary
          ? `<div class="rv-sec"><div class="rv-sec-h">自我评价</div><div class="rv-item-body">${nl2br(d.summary)}</div></div>`
          : ""
      }
      <div class="rv-sec"><div class="rv-sec-h">教育经历</div>
        ${d.education ? `<div class="rv-item-body">${nl2br(d.education)}</div>` : `<div class="rv-empty">（暂未填写）</div>`}
      </div>
      <div class="rv-sec"><div class="rv-sec-h">工作经历</div>${renderItems(d.works, "work")}</div>
      ${
        d.projects.length
          ? `<div class="rv-sec"><div class="rv-sec-h">项目经历</div>${renderItems(d.projects, "project")}</div>`
          : ""
      }
      ${
        d.skills
          ? `<div class="rv-sec"><div class="rv-sec-h">技能 / 证书</div><div class="rv-item-body">${nl2br(d.skills)}</div></div>`
          : ""
      }
    `;
  }

  function buildHtmlB(d) {
    return `
      <div class="rv-side">
        <div class="rv-name">${esc(d.name || "姓名")}</div>
        ${d.intent ? `<div class="rv-intent-pill">${esc(d.intent)}</div>` : ""}
        <div class="rv-sec-h">联系方式</div>
        <p>${nl2br(d.contact || "待填")}</p>
        ${
          d.skills
            ? `<div class="rv-sec-h">技能 / 证书</div><div class="rv-item-body">${nl2br(d.skills)}</div>`
            : ""
        }
        ${
          d.summary
            ? `<div class="rv-sec-h">自我评价</div><div class="rv-item-body">${nl2br(d.summary)}</div>`
            : ""
        }
      </div>
      <div class="rv-main">
        <div class="rv-sec">
          <div class="rv-sec-h">教育经历</div>
          ${d.education ? `<div class="rv-item-body">${nl2br(d.education)}</div>` : `<div class="rv-empty">（暂未填写）</div>`}
        </div>
        <div class="rv-sec">
          <div class="rv-sec-h">工作经历</div>
          ${renderItems(d.works, "work")}
        </div>
        ${
          d.projects.length
            ? `<div class="rv-sec"><div class="rv-sec-h">项目经历</div>${renderItems(d.projects, "project")}</div>`
            : ""
        }
      </div>
    `;
  }

  function renderPreview() {
    const d = collectData();
    if (!d.name) {
      setStatus("请先填写姓名～", "err");
      return false;
    }
    const sheet = el.resumeSheet;
    sheet.className = "resume-sheet tpl-" + d.template;
    sheet.innerHTML = d.template === "b" ? buildHtmlB(d) : buildHtmlA(d);
    el.resultBadge.textContent = TPL_LABEL[d.template];
    el.resultCard.hidden = false;
    setStatus("预览已更新，可下载 Word 或打印 PDF～", "ok");
    el.resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return true;
  }

  function exportDocStyles() {
    return `
      body{font-family:"Microsoft YaHei","PingFang SC",sans-serif;font-size:12.5pt;color:#222;margin:24px;}
      .rv-name{font-size:22pt;font-weight:bold;margin:0 0 4px;}
      .rv-meta{color:#555;margin-bottom:8px;}
      .rv-intent{font-weight:bold;margin-bottom:10px;}
      .rv-sec{margin-top:14px;}
      .rv-sec-h{font-size:13.5pt;font-weight:bold;border-bottom:2px solid #222;padding-bottom:3px;margin-bottom:8px;}
      .rv-item{margin-bottom:10px;}
      .rv-item-h{font-weight:bold;}
      .rv-item-body{white-space:pre-wrap;}
      .rv-empty{color:#999;font-style:italic;}
      table.layout{width:100%;border-collapse:collapse;}
      td.side{width:32%;background:#2c3e50;color:#fff;vertical-align:top;padding:14px;}
      td.main{vertical-align:top;padding:14px;}
      td.side .rv-sec-h{border-bottom:1px solid rgba(255,255,255,0.35);color:#fff;font-size:11pt;}
      td.main .rv-sec-h{color:#2c3e50;border-bottom:2px solid #2c3e50;}
      .pill{display:inline-block;background:rgba(255,255,255,0.15);padding:3px 8px;border-radius:4px;font-size:10.5pt;}
    `;
  }

  function buildDocBody(d) {
    if (d.template === "b") {
      const side = `
        <div class="rv-name">${esc(d.name || "姓名")}</div>
        ${d.intent ? `<div class="pill">${esc(d.intent)}</div>` : ""}
        <div class="rv-sec-h">联系方式</div>
        <p>${nl2br(d.contact || "待填")}</p>
        ${d.skills ? `<div class="rv-sec-h">技能 / 证书</div><div class="rv-item-body">${nl2br(d.skills)}</div>` : ""}
        ${d.summary ? `<div class="rv-sec-h">自我评价</div><div class="rv-item-body">${nl2br(d.summary)}</div>` : ""}
      `;
      const main = `
        <div class="rv-sec"><div class="rv-sec-h">教育经历</div>
          ${d.education ? `<div class="rv-item-body">${nl2br(d.education)}</div>` : `<div class="rv-empty">（暂未填写）</div>`}
        </div>
        <div class="rv-sec"><div class="rv-sec-h">工作经历</div>${renderItems(d.works, "work")}</div>
        ${d.projects.length ? `<div class="rv-sec"><div class="rv-sec-h">项目经历</div>${renderItems(d.projects, "project")}</div>` : ""}
      `;
      return `<table class="layout"><tr><td class="side">${side}</td><td class="main">${main}</td></tr></table>`;
    }
    return buildHtmlA(d);
  }

  function downloadDoc() {
    if (!state.unlocked) {
      setUnlocked(false, "请先输入访问码解锁下载～");
      el.gateCard.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const d = collectData();
    if (!d.name) {
      setStatus("请先填写姓名～", "err");
      return;
    }
    if (el.resultCard.hidden) renderPreview();

    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->
<style>${exportDocStyles()}</style>
<title>${esc(d.name)}-简历</title>
</head>
<body>${buildDocBody(d)}</body>
</html>`;

    const blob = new Blob(["\ufeff", html], {
      type: "application/msword;charset=utf-8",
    });
    const a = document.createElement("a");
    const safe = (d.name || "resume").replace(/[\\/:*?"<>|]/g, "_");
    a.href = URL.createObjectURL(blob);
    a.download = `${safe}_简历.doc`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setStatus("已开始下载 Word（.doc）✅", "ok");
  }

  function printPdf() {
    if (!state.unlocked) {
      setUnlocked(false, "请先输入访问码解锁导出～");
      el.gateCard.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const d = collectData();
    if (!d.name) {
      setStatus("请先填写姓名～", "err");
      return;
    }
    if (el.resultCard.hidden) renderPreview();

    // Clone preview into print root so @media print can show only it
    el.printRoot.innerHTML = "";
    const clone = el.resumeSheet.cloneNode(true);
    clone.id = "printSheet";
    el.printRoot.appendChild(clone);
    el.printRoot.hidden = false;

    const after = () => {
      el.printRoot.hidden = true;
      el.printRoot.innerHTML = "";
      window.removeEventListener("afterprint", after);
    };
    window.addEventListener("afterprint", after);
    setStatus("已打开打印对话框，请选「另存为 PDF」～", "ok");
    setTimeout(() => window.print(), 50);
  }

  function fillDemo() {
    el.fName.value = "李小萌";
    el.fIntent.value = "数字化交付 / 数据平台项目经理";
    el.fContact.value = "138****0000 · demo@example.com · 北京";
    el.fEducation.value =
      "某某大学 · 信息管理与信息系统 · 本科 · 2015.09–2019.06\n校级优秀毕业生";
    el.fSkills.value =
      "项目管理（PMP）· SQL / Python 基础 · 数据分析\n熟练使用飞书 / Jira / Axure";
    el.fSummary.value =
      "5 年数字化交付经验，擅长跨部门协作与进度风险管控。\n带过 8–15 人交付小队，熟悉数据中台与业务系统落地。";
    state.works = [];
    state.projects = [];
    addWork({
      company: "某某科技",
      title: "项目经理",
      period: "2021.04–至今",
      desc: "负责数据平台二期交付，对接业务与研发，按时上线核心看板。\n推动需求优先级机制，迭代周期从 3 周压缩到 2 周。",
    });
    addWork({
      company: "某某咨询",
      title: "咨询顾问",
      period: "2019.07–2021.03",
      desc: "参与零售客户数字化诊断与落地方案，输出流程与指标设计。",
    });
    addProject({
      name: "经营分析看板项目",
      role: "项目负责人",
      period: "2023.02–2023.09",
      desc: "打通业务系统与数仓，落地 12 张经营看板，管理层周会使用率 >80%。",
    });
    setStatus("已填入示例，可直接改或点预览～", "ok");
  }

  function bindUi() {
    el.btnUnlock.addEventListener("click", () =>
      tryUnlock(el.accessCodeInput.value, true)
    );
    el.accessCodeInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") tryUnlock(el.accessCodeInput.value, true);
    });

    el.btnAddWork.addEventListener("click", () => {
      syncWorksFromDom();
      addWork();
    });
    el.btnAddProject.addEventListener("click", () => {
      syncProjectsFromDom();
      addProject();
    });

    el.workList.addEventListener("click", (e) => {
      const id = e.target.getAttribute("data-remove-work");
      if (!id) return;
      syncWorksFromDom();
      state.works = state.works.filter((w) => w.id !== id);
      renderWorkList();
    });
    el.projectList.addEventListener("click", (e) => {
      const id = e.target.getAttribute("data-remove-project");
      if (!id) return;
      syncProjectsFromDom();
      state.projects = state.projects.filter((p) => p.id !== id);
      renderProjectList();
    });

    document.querySelectorAll(".tpl-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tpl-card").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        state.template = btn.dataset.tpl;
        updateReadyTags();
      });
    });

    el.btnDemo.addEventListener("click", fillDemo);
    el.btnPreview.addEventListener("click", () => renderPreview());
    el.btnRefresh.addEventListener("click", () => renderPreview());
    el.btnExportDoc.addEventListener("click", downloadDoc);
    el.btnPrintPdf.addEventListener("click", printPdf);
  }

  async function boot() {
    bindUi();
    addWork();
    updateReadyTags();
    await initGate();
  }

  boot();
})();
