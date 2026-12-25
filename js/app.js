(() => {
  "use strict";
  const S = window.SEED, T = window.TEMPLATES;
  const STORE = "greenlink-grc-v1";
  const DAY = 864e5;

  /* ---------- helpers ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
  const fromOffset = (n) => new Date(today.getTime() + n * DAY);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const parseISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const daysUntil = (d) => Math.round((d - today) / DAY);
  const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : "#");

  /* ---------- state (saved in this browser only) ---------- */
  function freshState() {
    return { tasks: S.tasks.map((t) => ({ ...t, dueDate: iso(fromOffset(t.due)), done: !!t.done })), adopted: {}, details: {} };
  }
  let state;
  try { state = JSON.parse(localStorage.getItem(STORE)) || freshState(); } catch { state = freshState(); }
  const save = () => localStorage.setItem(STORE, JSON.stringify(state));

  let updates = { regulatory: [], security: [], fetchedAt: null, error: null };

  /* ---------- derived numbers: every figure comes from the lists ---------- */
  function model() {
    const wf = S.workforce, n = wf.length;
    const mfa = wf.filter((w) => w.mfa).length;
    const dev = wf.filter((w) => w.device).length;
    const trained = wf.filter((w) => w.trained !== null && w.trained <= 365).length;
    const phiVendors = S.vendors.filter((v) => v.phi);
    const baaCurrent = phiVendors.filter((v) => v.baa === "current").length;
    const auto = {
      mfa: { status: mfa === n ? "pass" : "fail", detail: `Enforced for ${mfa} of ${n} users` },
      device: { status: dev === n ? "pass" : "review", detail: `${dev} of ${n} devices meet security policy` },
      sra: { status: S.sraCompletedDaysAgo <= 365 ? "pass" : "fail", detail: `Completed ${fmt(fromOffset(-S.sraCompletedDaysAgo))}` },
      training: { status: trained === n ? "pass" : trained / n >= 0.9 ? "review" : "fail", detail: `${trained} of ${n} workforce members current` },
      baa: { status: baaCurrent === phiVendors.length ? "pass" : "fail", detail: `${baaCurrent} of ${phiVendors.length} PHI vendors have a current BAA` }
    };
    const controls = S.controls.map((c) => (c.auto ? { ...c, ...auto[c.auto], source: "Calculated" } : { ...c, source: "Sample" }));
    const count = (s) => controls.filter((c) => c.status === s).length;

    const risks = S.risks.map((r) => {
      const score = r.likelihood * r.impact;
      return { ...r, score, level: score >= 15 ? "High" : score >= 8 ? "Medium" : "Low" };
    }).sort((a, b) => b.score - a.score);
    const riskScore = Math.round((risks.reduce((s, r) => s + r.score, 0) / risks.length / 25) * 100);
    const riskLevel = riskScore >= 60 ? "High" : riskScore >= 35 ? "Medium" : "Low";

    const tasks = state.tasks.map((t) => {
      const due = parseISO(t.dueDate), d = daysUntil(due);
      return { ...t, due, days: d, overdue: !t.done && d < 0 };
    }).sort((a, b) => a.done - b.done || a.due - b.due);
    const open = tasks.filter((t) => !t.done);

    const tmpl = T.map((t) => ({ ...t, ...templateStatus(t) }));

    return {
      n, mfa, dev, trained, phiVendors, baaCurrent, controls, risks, riskScore, riskLevel, tasks, open,
      overdue: open.filter((t) => t.overdue), pass: count("pass"), review: count("review"), fail: count("fail"),
      score: pct(count("pass"), controls.length), tmpl
    };
  }

  // A template needs review when a FINAL rule for the HIPAA rule it implements was published after its last review.
  function templateStatus(t) {
    const rules = t.rule.split(",");
    const hits = updates.regulatory.filter((u) => u.affects.some((a) => rules.includes(a)) && u.date > t.lastReviewed);
    return { reviewBecause: hits.filter((u) => u.type === "Rule"), watch: hits.filter((u) => u.type === "Proposed Rule") };
  }

  /* ---------- small UI pieces ---------- */
  const badge = (s) => {
    const map = { pass: ["ok", "Pass"], review: ["warn", "Review"], fail: ["bad", "Fail"], High: ["bad", "High"], Medium: ["warn", "Medium"], Low: ["ok", "Low"],
      current: ["ok", "Current"], expired: ["bad", "Expired"], missing: ["bad", "Missing"], "n/a": ["muted", "Not needed"] };
    const [c, l] = map[s] || ["muted", s];
    return `<span class="badge ${c}">${esc(l)}</span>`;
  };
  const dueText = (t) => (t.done ? "Done" : t.days < 0 ? `${plural(-t.days, "day")} overdue` : t.days === 0 ? "Due today" : `Due in ${plural(t.days, "day")}`);
  const card = (title, body, extra = "") => `<section class="card ${extra}"><h2>${title}</h2>${body}</section>`;
  const link = (hash, text) => `<a class="more" href="#${hash}">${text} →</a>`;

  function fillPlaceholders(text) {
    const d = state.details;
    const map = { "Practice Name": d.practice || S.practice.name, "Privacy Officer": d.privacy, "Security Officer": d.security, Phone: d.phone, Address: d.address, "Effective Date": d.effective };
    return text.replace(/\[(Practice Name|Privacy Officer|Security Officer|Phone|Address|Effective Date)\]/g, (m, k) => (map[k] ? map[k] : m));
  }

  function md(text) {
    const lines = esc(text).split("\n"), out = [];
    let list = null, table = null;
    const inline = (s) => s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    const close = () => { if (list) { out.push(`</${list}>`); list = null; } if (table) { out.push("</tbody></table>"); table = null; } };
    for (const raw of lines) {
      const l = raw.trimEnd();
      if (/^\|/.test(l)) {
        if (/^\|[\s|-]+\|$/.test(l)) continue;
        const cells = l.slice(1, -1).split("|").map((c) => inline(c.trim()));
        if (!table) { close(); out.push(`<table><thead><tr>${cells.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>`); table = true; }
        else out.push(`<tr>${cells.map((c) => `<td>${c || "&nbsp;"}</td>`).join("")}</tr>`);
        continue;
      }
      if (table) close();
      let m;
      if ((m = l.match(/^(#{1,2}) (.*)/))) { close(); out.push(`<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`); }
      else if ((m = l.match(/^- (.*)/))) { if (list !== "ul") { close(); out.push("<ul>"); list = "ul"; } out.push(`<li>${inline(m[1])}</li>`); }
      else if ((m = l.match(/^\d+\. (.*)/))) { if (list !== "ol") { close(); out.push("<ol>"); list = "ol"; } out.push(`<li>${inline(m[1])}</li>`); }
      else if (!l.trim()) close();
      else { close(); out.push(`<p>${inline(l)}</p>`); }
    }
    close();
    return out.join("\n");
  }

  /* ---------- views ---------- */
  const views = {
    dashboard(m) {
      const attention = m.controls.filter((c) => c.status !== "pass").sort((a, b) => (a.status === "fail" ? -1 : 1) - (b.status === "fail" ? -1 : 1));
      const needReview = m.tmpl.filter((t) => t.reviewBecause.length);
      const ransom = updates.security.filter((s) => s.ransomware);
      const latestRule = updates.regulatory.find((u) => u.type === "Rule");
      return `
      <div class="kpis">
        <a class="kpi" href="#controls"><span>Compliance score</span><strong>${m.score}%</strong><em>${m.pass} of ${m.controls.length} controls passing · ${m.review} to review · ${m.fail} failing</em>
          <div class="bar"><i style="width:${m.score}%"></i></div></a>
        <a class="kpi" href="#risks"><span>Open tasks</span><strong>${m.open.length}</strong><em class="${m.overdue.length ? "red" : ""}">${m.overdue.length} overdue</em></a>
        <a class="kpi" href="#risks"><span>Risk level</span><strong>${m.riskLevel}</strong><em>Risk score ${m.riskScore} / 100</em></a>
        <a class="kpi" href="#training"><span>Training</span><strong>${pct(m.trained, m.n)}%</strong><em>${m.trained} of ${m.n} staff current</em></a>
        <a class="kpi" href="#vendors"><span>Business associates</span><strong>${m.baaCurrent} / ${m.phiVendors.length}</strong><em>PHI vendors with a current BAA</em></a>
      </div>
      <div class="grid">
        ${card("Controls needing attention", `<ul class="rows">${attention.slice(0, 6).map((c) => `<li><div><b>${esc(c.name)}</b><small>${esc(c.detail)}</small></div>${badge(c.status)}</li>`).join("")}</ul>${link("controls", `All ${m.controls.length} controls`)}`)}
        ${card("Top risks", `<ul class="rows">${m.risks.slice(0, 3).map((r) => `<li><div><b>${esc(r.title)}</b><small>Likelihood ${r.likelihood} × impact ${r.impact} = ${r.score}</small></div>${badge(r.level)}</li>`).join("")}</ul>${link("risks", "Full risk register")}`)}
        ${card("Remediation tasks", `<ul class="rows">${m.open.slice(0, 5).map((t) => `<li><div><b>${esc(t.title)}</b><small>${esc(t.type)} · ${fmt(t.due)}</small></div><span class="badge ${t.overdue ? "bad" : t.days <= 7 ? "warn" : "muted"}">${dueText(t)}</span></li>`).join("")}</ul>${link("risks", `All ${m.open.length} open tasks`)}`)}
        ${card("Compliance updates", `
          ${latestRule ? `<p class="alert"><b>New HIPAA final rule:</b> <a href="${safeUrl(latestRule.url)}" target="_blank" rel="noopener">${esc(latestRule.title)}</a> (${fmt(parseISO(latestRule.date))})</p>` : ""}
          <p>${needReview.length ? `<b>${plural(needReview.length, "template")}</b> should be reviewed against rules published since their last review.` : "All templates are up to date with published final rules."}</p>
          <p><b>${updates.security.length}</b> actively exploited vulnerabilities in common clinic products in the last 120 days${ransom.length ? `, <b class="red">${ransom.length} used in ransomware</b>` : ""}.</p>
          <small class="muted">${updates.fetchedAt ? `Feeds updated ${new Date(updates.fetchedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : esc(updates.error || "Loading feeds…")}</small>
          ${link("updates", "See all updates")}`)}
        ${card("Templates", `<p><b>${Object.keys(state.adopted).length} of ${T.length}</b> templates adopted by the practice.</p><ul class="rows">${needReview.slice(0, 4).map((t) => `<li><div><b>${esc(t.title)}</b><small>${esc(t.cfr.join(", "))}</small></div><span class="badge warn">Review</span></li>`).join("")}</ul>${link("templates", "Template library")}`)}
        ${card("Upcoming dates", `<ul class="rows">${S.calendar.map((e) => ({ ...e, d: fromOffset(e.due) })).map((e) => `<li><div><b>${esc(e.title)}</b><small>${fmt(e.d)}</small></div><span class="badge muted">in ${plural(e.due, "day")}</span></li>`).join("")}</ul>`)}
        ${card("Dashboard users", `<ul class="rows">${S.appUsers.map((u) => `<li><div><b>${esc(u.role)} (${u.count})</b><small>${esc(u.desc)}</small></div></li>`).join("")}</ul><small class="muted">${S.appUsers.reduce((s, u) => s + u.count, 0)} people can sign in to this dashboard. The ${m.n} workforce members are tracked under Training.</small>`)}
      </div>`;
    },

    controls(m) {
      const areas = [...new Set(m.controls.map((c) => c.area))];
      return `<h1>Security controls</h1>
      <p class="lead">${m.pass} passing, ${m.review} to review and ${m.fail} failing, out of ${m.controls.length}. Score: <b>${m.score}%</b> (passing ÷ total). "Calculated" rows are computed from the workforce, training and vendor lists; "Sample" rows are demo values until a system such as Microsoft 365 is connected.</p>
      ${areas.map((a) => card(esc(a), `<table class="t"><thead><tr><th>Control</th><th>HIPAA citation</th><th>Detail</th><th>Source</th><th>Status</th></tr></thead><tbody>
        ${m.controls.filter((c) => c.area === a).map((c) => `<tr><td>${esc(c.name)}</td><td>45 CFR ${esc(c.cfr)}</td><td>${esc(c.detail)}</td><td>${c.source}</td><td>${badge(c.status)}</td></tr>`).join("")}
      </tbody></table>`)).join("")}`;
    },

    risks(m) {
      return `<h1>Risks & remediation</h1>
      <p class="lead">Overall risk score <b>${m.riskScore} / 100 (${m.riskLevel})</b>: the average of likelihood × impact across ${m.risks.length} risks, out of a maximum of 25.</p>
      ${card("Risk register", `<table class="t"><thead><tr><th>Risk</th><th>Likelihood</th><th>Impact</th><th>Score</th><th>Level</th></tr></thead><tbody>
        ${m.risks.map((r) => `<tr><td>${esc(r.title)}</td><td>${r.likelihood}</td><td>${r.impact}</td><td>${r.score}</td><td>${badge(r.level)}</td></tr>`).join("")}</tbody></table>`)}
      ${card(`Tasks: ${m.open.length} open, ${m.overdue.length} overdue`, `<table class="t"><thead><tr><th></th><th>Task</th><th>Type</th><th>Priority</th><th>Due</th><th>Status</th></tr></thead><tbody>
        ${m.tasks.map((t) => `<tr class="${t.done ? "done" : ""}"><td><input type="checkbox" data-task="${esc(t.id)}" ${t.done ? "checked" : ""} aria-label="Mark done"></td><td>${esc(t.title)}</td><td>${esc(t.type)}</td><td>${esc(t.priority)}</td><td>${fmt(t.due)}</td><td><span class="badge ${t.done ? "ok" : t.overdue ? "bad" : t.days <= 7 ? "warn" : "muted"}">${dueText(t)}</span></td></tr>`).join("")}
      </tbody></table>`)}`;
    },

    vendors(m) {
      return `<h1>Vendors & business associate agreements</h1>
      <p class="lead">${m.phiVendors.length} of ${S.vendors.length} vendors handle PHI and need a BAA; ${m.baaCurrent} are current. Use the <a href="#templates/baa">BAA template</a> and the <a href="#templates/vendor-q">vendor security questionnaire</a>.</p>
      ${card("Vendor list", `<table class="t"><thead><tr><th>Vendor</th><th>Service</th><th>Handles PHI</th><th>BAA</th><th>BAA renewal</th><th>SOC 2 report</th></tr></thead><tbody>
        ${S.vendors.map((v) => `<tr><td>${esc(v.name)}</td><td>${esc(v.service)}</td><td>${v.phi ? "Yes" : "No"}</td><td>${badge(v.baa)}</td><td>${v.expires === null ? "—" : `${fmt(fromOffset(v.expires))}${v.expires < 0 ? " (lapsed)" : ""}`}</td><td>${v.phi ? (v.soc2 ? "On file" : '<span class="red">Missing</span>') : "—"}</td></tr>`).join("")}
      </tbody></table>`)}`;
    },

    training(m) {
      return `<h1>Workforce training</h1>
      <p class="lead">${m.trained} of ${m.n} workforce members (${pct(m.trained, m.n)}%) completed HIPAA training in the last 12 months. ${m.mfa} of ${m.n} have MFA enabled.</p>
      ${card("Workforce", `<table class="t"><thead><tr><th>Name</th><th>Role</th><th>Last training</th><th>Training</th><th>MFA</th><th>Compliant device</th></tr></thead><tbody>
        ${S.workforce.map((w) => { const cur = w.trained !== null && w.trained <= 365; return `<tr><td>${esc(w.name)}</td><td>${esc(w.role)}</td><td>${w.trained === null ? "Never" : fmt(fromOffset(-w.trained))}</td><td>${badge(cur ? "pass" : "fail")}</td><td>${badge(w.mfa ? "pass" : "fail")}</td><td>${badge(w.device ? "pass" : "review")}</td></tr>`; }).join("")}
      </tbody></table>`)}`;
    },

    templates(m, sub) {
      if (sub) return templateDetail(m.tmpl.find((t) => t.id === sub));
      const cats = [...new Set(T.map((t) => t.category))];
      const d = state.details;
      return `<h1>Compliance templates</h1>
      <p class="lead">${T.length} templates healthcare practices use most for HIPAA Privacy, Security and Breach Notification Rule compliance. Fill in your details once and they appear in every template. Template content last reviewed ${fmt(parseISO("2026-06-01"))}; templates are flagged automatically when a newer final rule is published.</p>
      <p class="note">Templates are a starting point, not legal advice. Have them reviewed for your practice and state law before use.</p>
      ${card("Your practice details", `<form id="details" class="form">
        ${[["practice", "Practice name", S.practice.name], ["privacy", "Privacy Officer", ""], ["security", "Security Officer", ""], ["phone", "Phone", ""], ["address", "Address", ""], ["effective", "Effective date", ""]]
          .map(([k, l, ph]) => `<label>${l}<input name="${k}" value="${esc(d[k] || "")}" placeholder="${esc(ph)}"></label>`).join("")}
        <button class="btn">Save details</button><span id="saved" class="muted"></span></form>`)}
      <div class="filters"><input id="tsearch" type="search" placeholder="Search templates…" aria-label="Search templates"></div>
      ${cats.map((c) => `<h2 class="section">${esc(c)}</h2><div class="tgrid">${m.tmpl.filter((t) => t.category === c).map(tCard).join("")}</div>`).join("")}`;
    },

    updates() {
      const reg = updates.regulatory, sec = updates.security;
      return `<h1>Compliance & security updates</h1>
      <p class="lead">Two public feeds keep this page current: the <b>Federal Register API</b> (rules that change HIPAA, 45 CFR Parts 160 and 164) and <b>CISA's Known Exploited Vulnerabilities</b> catalog (filtered to products common in medical practices). A scheduled job refreshes them daily.</p>
      <p class="muted">${updates.fetchedAt ? `Last refreshed ${new Date(updates.fetchedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : esc(updates.error || "")}${updates.kevCatalogVersion ? ` · CISA catalog version ${esc(updates.kevCatalogVersion)}` : ""}
        <button class="btn small" id="live">Check Federal Register now</button> <span id="livemsg"></span></p>
      ${card("HIPAA regulatory updates", reg.length ? `<ul class="feed">${reg.map((u) => `<li>
        <div class="fhead"><span class="badge ${u.type === "Rule" ? "bad" : u.type === "Proposed Rule" ? "warn" : "muted"}">${u.type === "Rule" ? "Final rule" : esc(u.type)}</span> <b><a href="${safeUrl(u.url)}" target="_blank" rel="noopener">${esc(u.title)}</a></b></div>
        <small>Published ${fmt(parseISO(u.date))}${u.affects.length ? ` · Affects: ${u.affects.map((a) => esc(a[0].toUpperCase() + a.slice(1)) + " Rule").join(", ")}` : ""}</small>
        <p>${esc(u.abstract)}</p>
        ${affected(u)}</li>`).join("")}</ul>` : "<p>No updates loaded.</p>")}
      ${card("Actively exploited vulnerabilities", sec.length ? `<p class="muted">Only act on items for products your practice uses. "Add task" puts a patch task on the remediation list (7 days if used in ransomware, otherwise 14).</p><ul class="feed">${sec.map((s) => `<li>
        <div class="fhead">${s.ransomware ? '<span class="badge bad">Ransomware</span>' : ""} <b>${esc(s.vendor)} ${esc(s.product)}</b> <small>${esc(s.cve)} · added ${fmt(parseISO(s.added))}</small></div>
        <p>${esc(s.description)}</p>
        <div class="actions"><a href="${safeUrl(s.link)}" target="_blank" rel="noopener">Vendor advisory</a> <button class="btn small" data-kev="${esc(s.cve)}" ${state.tasks.some((t) => t.id === "KEV-" + s.cve) ? "disabled" : ""}>${state.tasks.some((t) => t.id === "KEV-" + s.cve) ? "Task added" : "Add task"}</button></div></li>`).join("")}</ul>` : "<p>No updates loaded.</p>")}`;
    }
  };

  function affected(u) {
    if (u.type !== "Rule" && u.type !== "Proposed Rule") return "";
    const list = T.filter((t) => t.rule.split(",").some((r) => u.affects.includes(r)) && u.date > t.lastReviewed);
    if (!list.length) return "";
    return `<div class="affected">${u.type === "Rule" ? "Review these templates:" : "Templates to watch:"} ${list.map((t) => `<a href="#templates/${t.id}">${esc(t.title)}</a>`).join(", ")}</div>`;
  }

  function tCard(t) {
    const adopted = state.adopted[t.id];
    return `<a class="tcard" href="#templates/${t.id}" data-search="${esc((t.title + " " + t.summary + " " + t.cfr.join(" ")).toLowerCase())}">
      <div class="thead"><b>${esc(t.title)}</b>${t.reviewBecause.length ? '<span class="badge warn">Review recommended</span>' : adopted ? '<span class="badge ok">Adopted</span>' : ""}</div>
      <p>${esc(t.summary)}</p><small>${esc(t.cfr.join(" · "))}</small></a>`;
  }

  function templateDetail(t) {
    if (!t) return `<p>Template not found. <a href="#templates">Back to templates</a></p>`;
    const adopted = state.adopted[t.id];
    return `<p><a href="#templates">← All templates</a></p>
    <div class="doc-head"><div><h1>${esc(t.title)}</h1><p class="muted">${esc(t.category)} · ${esc(t.cfr.join(", "))} · Version ${window.TEMPLATE_VERSION} · Content last reviewed ${fmt(parseISO(t.lastReviewed))}</p></div>
      <div class="actions"><button class="btn" data-dl="doc">Download Word</button><button class="btn ghost" data-dl="md">Download Markdown</button><button class="btn ghost" onclick="print()">Print</button>
      <button class="btn ${adopted ? "ghost" : ""}" data-adopt="${t.id}">${adopted ? `Adopted ${fmt(parseISO(adopted))} · undo` : "Mark as adopted"}</button></div></div>
    ${t.reviewBecause.map((u) => `<p class="alert"><b>Review recommended:</b> a final rule affecting this template was published after its last review: <a href="${safeUrl(u.url)}" target="_blank" rel="noopener">${esc(u.title)}</a> (${fmt(parseISO(u.date))}). Check the template against it before use.</p>`).join("")}
    ${t.watch.map((u) => `<p class="note"><b>Proposed change to watch:</b> <a href="${safeUrl(u.url)}" target="_blank" rel="noopener">${esc(u.title)}</a> (${fmt(parseISO(u.date))}). Not yet in force.</p>`).join("")}
    <article class="doc" id="doc">${md(fillPlaceholders(t.body))}</article>
    <p class="note">Template only, not legal advice. Review with qualified counsel and check state law.</p>`;
  }

  function download(t, kind) {
    const text = fillPlaceholders(t.body), name = t.id + (kind === "doc" ? ".doc" : ".md");
    const blob = kind === "doc"
      ? new Blob([`<html><head><meta charset="utf-8"><title>${esc(t.title)}</title><style>body{font-family:Calibri,Arial;font-size:11pt}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px}</style></head><body>${md(text)}<p><i>Template only, not legal advice.</i></p></body></html>`], { type: "application/msword" })
      : new Blob([text + "\n\n_Template only, not legal advice._\n"], { type: "text/markdown" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- feeds ---------- */
  async function loadUpdates() {
    try {
      const r = await fetch("data/updates.json", { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      updates = { ...(await r.json()), error: null };
    } catch {
      updates.error = "Couldn't load the update feeds.";
    }
    render();
  }

  // Live check straight from the Federal Register API (works where the browser allows the request).
  async function liveCheck() {
    const msg = $("#livemsg"); msg.textContent = "Checking…";
    const p = new URLSearchParams({ "conditions[cfr][title]": "45", "conditions[cfr][part]": "164", order: "newest", per_page: "10" });
    ["title", "publication_date", "html_url", "type", "abstract", "document_number"].forEach((f) => p.append("fields[]", f));
    try {
      const ctl = new AbortController(); setTimeout(() => ctl.abort(), 8000);
      const r = await fetch("https://www.federalregister.gov/api/v1/documents.json?" + p, { signal: ctl.signal });
      const j = await r.json();
      const known = new Set(updates.regulatory.map((u) => u.id));
      const fresh = (j.results || []).filter((d) => !known.has(d.document_number));
      fresh.forEach((d) => updates.regulatory.push({ id: d.document_number, title: d.title, type: d.type, date: d.publication_date, url: d.html_url, abstract: (d.abstract || "").slice(0, 420), affects: classify(d.title + " " + (d.abstract || "")) }));
      updates.regulatory.sort((a, b) => b.date.localeCompare(a.date));
      render();
      $("#livemsg").textContent = fresh.length ? `${plural(fresh.length, "new document")} found.` : "No new documents since the last refresh.";
    } catch {
      msg.textContent = "Live check unavailable from this browser; showing the daily feed.";
    }
  }
  // Same rules as scripts/update-feeds.mjs
  function classify(t) {
    const a = [];
    if (/privacy rule|privacy of individually identifiable|reproductive health care privacy|individual engagement|coordinated care/i.test(t)) a.push("privacy");
    if (/security rule|cybersecurity|electronic protected health information|security standards/i.test(t)) a.push("security");
    if (/breach notification|breach of unsecured/i.test(t)) a.push("breach");
    return a;
  }

  /* ---------- routing & events ---------- */
  function render() {
    const [route, sub] = (location.hash.slice(1) || "dashboard").split("/");
    const view = views[route] ? route : "dashboard";
    document.querySelectorAll("nav.tabs a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + view));
    const m = model();
    $("#view").innerHTML = views[view](m, sub);
    $("#today").textContent = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: S.practice.timezone });
    $("#practice").textContent = state.details.practice || S.practice.name;
    const reviewCount = m.tmpl.filter((t) => t.reviewBecause.length).length;
    $("#tbadge").textContent = reviewCount || "";
    const s = $("#tsearch");
    if (s) s.addEventListener("input", () => document.querySelectorAll(".tcard").forEach((c) => { c.hidden = !c.dataset.search.includes(s.value.toLowerCase().trim()); }));
  }

  document.addEventListener("change", (e) => {
    const id = e.target.dataset.task;
    if (id) { const t = state.tasks.find((x) => x.id === id); t.done = e.target.checked; save(); render(); }
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "details") return;
    e.preventDefault();
    state.details = Object.fromEntries(new FormData(e.target)); save(); render();
    $("#saved").textContent = "Saved in this browser.";
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const [, sub] = location.hash.slice(1).split("/");
    if (b.dataset.dl) download(T.find((t) => t.id === sub), b.dataset.dl);
    if (b.dataset.adopt) { const id = b.dataset.adopt; if (state.adopted[id]) delete state.adopted[id]; else state.adopted[id] = iso(today); save(); render(); }
    if (b.dataset.kev) {
      const s = updates.security.find((x) => x.cve === b.dataset.kev);
      state.tasks.push({ id: "KEV-" + s.cve, title: `Patch ${s.vendor} ${s.product} (${s.cve}) if used`, type: "Patch", priority: s.ransomware ? "High" : "Medium", dueDate: iso(fromOffset(s.ransomware ? 7 : 14)), done: false });
      save(); render();
    }
    if (b.id === "live") liveCheck();
    if (b.id === "reset" && confirm("Reset all sample data in this browser?")) { localStorage.removeItem(STORE); state = freshState(); render(); }
  });
  window.addEventListener("hashchange", () => { render(); scrollTo(0, 0); });

  render();
  loadUpdates();
})();
