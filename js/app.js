(() => {
  "use strict";
  const S = window.SEED, T = window.TEMPLATES, Q = window.QUESTIONS, TYPES = window.ASSET_TYPES, CPGS = window.CPGS;
  const STORE = "greenlink-grc-v2";
  const DAY = 864e5;

  /* ================= helpers ================= */
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const off = (n) => (n === null || n === undefined ? null : iso(new Date(today.getTime() + n * DAY)));
  const parse = (s) => { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => iso(new Date(parse(s).getTime() + n * DAY));
  const until = (s) => Math.round((parse(s) - today) / DAY);
  const fmt = (s) => (s ? parse(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : "#");
  const uid = () => Math.random().toString(36).slice(2, 9);
  const level = (score) => (score >= 15 ? "High" : score >= 8 ? "Medium" : "Low");
  const when = (d) => (d < 0 ? `${plural(-d, "day")} overdue` : d === 0 ? "Due today" : `in ${plural(d, "day")}`);

  /* ================= state (this browser only) ================= */
  function seedState() {
    return {
      v: 2,
      workforce: S.workforce.map((w) => ({ id: uid(), name: w.name, role: w.role, trainedDate: off(w.trained === null ? null : -w.trained), mfa: w.mfa, device: w.device })),
      assets: S.assets.map((a) => ({ id: uid(), ...a, answers: { ...a.answers } })),
      sra: { completed: off(S.sra.completed), signedBy: S.sra.signedBy, assetsChanged: false },
      controlStatus: {},
      tasks: S.tasks.map((t) => ({ id: uid(), title: t.title, type: t.type, priority: t.priority, dueDate: off(t.due), done: !!t.done, risk: null })),
      vendors: S.vendors.map((v) => ({ id: uid(), name: v.name, service: v.service, phi: v.phi, baa: v.baa, signedDate: off(v.signed), expiresDate: off(v.expires), soc2: v.soc2, data: v.data })),
      access: S.accessRequests.map((r) => ({ id: uid(), ref: r.ref, received: off(r.received), channel: r.channel, format: r.format, status: r.status, fulfilled: off(r.fulfilled ?? null) })),
      incidents: S.incidents.map((i) => ({ id: uid(), ...i, discovered: off(i.discovered), notifiedIndividuals: null, notifiedHHS: null })),
      adopted: Object.fromEntries(Object.entries(S.adopted).map(([k, v]) => [k, off(v)])),
      details: { ...S.details },
      prepared: null
    };
  }
  function emptyState() {
    return { v: 2, workforce: [], assets: [], sra: { completed: null, signedBy: "", assetsChanged: false }, controlStatus: Object.fromEntries(S.controls.filter((c) => c.status).map((c) => [c.id, "review"])), tasks: [], vendors: [], access: [], incidents: [], adopted: {}, details: {}, prepared: null };
  }
  let state;
  try { state = JSON.parse(localStorage.getItem(STORE)); if (!state || state.v !== 2) state = seedState(); } catch { state = seedState(); }
  const save = () => localStorage.setItem(STORE, JSON.stringify(state));
  let updates = { regulatory: [], security: [], fetchedAt: null, error: null };
  const ui = { editing: null, onlyMine: true };

  /* ================= vulnerability alerts matched to your systems ================= */
  const GENERIC = new Set(["multiple", "products", "product", "and", "software", "the", "for", "series", "system", "systems", "server", "secure", "service"]);
  const words = (s) => (String(s || "").toLowerCase().match(/[a-z0-9]+/g) || []);
  function matchAlert(alert) {
    const vend = words(alert.vendor)[0];
    const pt = words(alert.product).filter((w) => !GENERIC.has(w) && w.length > 1);
    const hits = [];
    for (const a of state.assets) for (const entry of String(a.stack || "").split(",").map((e) => e.trim()).filter(Boolean)) {
      const ew = new Set(words(entry));
      let ok;
      if (pt.includes("chromium")) ok = ew.has("chrome") || ew.has("edge") || ew.has("chromium");
      else if (!pt.length) ok = ew.has(vend);
      else { const hit = pt.filter((w) => ew.has(w)); ok = hit.length > 0 && (ew.has(vend) || hit.some((w) => w.length >= 5)); }
      if (ok) { hits.push(`${a.name} (${entry})`); break; }
    }
    return hits;
  }

  /* ================= derived model: every number is calculated ================= */
  function model() {
    const wf = state.workforce, n = wf.length;
    const trainedOk = (w) => w.trainedDate && until(w.trainedDate) >= -365;
    const trained = wf.filter(trainedOk).length;
    const mfa = wf.filter((w) => w.mfa).length, dev = wf.filter((w) => w.device).length;
    const phiVendors = state.vendors.filter((v) => v.phi);
    const baaOk = (v) => v.baa === "current" && (!v.expiresDate || until(v.expiresDate) >= 0);
    const baaCurrent = phiVendors.filter(baaOk).length;

    // access requests
    const access = state.access.map((r) => {
      const due = addDays(r.received, r.status === "extended" ? 60 : 30);
      const closed = r.status === "fulfilled" || r.status === "denied";
      const late = closed ? (r.fulfilled ? parse(r.fulfilled) > parse(due) : false) : until(due) < 0;
      return { ...r, due, closed, late, days: until(due) };
    }).sort((a, b) => a.closed - b.closed || a.due.localeCompare(b.due));
    const accessOpen = access.filter((r) => !r.closed), accessOverdue = accessOpen.filter((r) => r.late);
    const accessClosed = access.filter((r) => r.closed), onTime = accessClosed.filter((r) => !r.late).length;

    // incidents and breach deadlines
    const incidents = state.incidents.map((i) => {
      const high = ["f1", "f2", "f3", "f4"].some((f) => i[f] === "high");
      const breach = i.phi && high;
      const result = !i.phi ? "Security incident, no PHI involved" : breach ? "Reportable breach (presumed)" : "Low probability of compromise: keep the assessment on file";
      const deadlines = [];
      if (breach) {
        deadlines.push({ who: "Notify affected individuals", due: addDays(i.discovered, 60), done: i.notifiedIndividuals });
        const y = parse(i.discovered).getFullYear();
        deadlines.push({ who: i.individuals >= 500 ? "Notify HHS (500 or more)" : "Report to HHS (annual log, under 500)", due: i.individuals >= 500 ? addDays(i.discovered, 60) : addDays(`${y}-12-31`, 60), done: i.notifiedHHS });
        if (i.individuals > 500) deadlines.push({ who: "Notify media (more than 500 in a state)", due: addDays(i.discovered, 60), done: null });
      }
      return { ...i, breach, result, deadlines };
    }).sort((a, b) => b.discovered.localeCompare(a.discovered));

    // risk analysis
    const qFor = (a) => Q.filter((q) => q.types.includes(a.type));
    let qTotal = 0, qDone = 0;
    const sraRisks = [];
    for (const a of state.assets) for (const q of qFor(a)) {
      qTotal++; const ans = a.answers[q.id]; if (ans) qDone++;
      if (ans === "no" || ans === "unsure") sraRisks.push({ id: `${a.id}:${q.id}`, title: q.risk, where: a.name, l: q.l, i: q.i, unsure: ans === "unsure", source: "Risk analysis", cfr: q.cfr });
    }
    const sraAge = state.sra.completed ? -until(state.sra.completed) : null;
    const sraCurrent = sraAge !== null && sraAge <= 365 && !state.sra.assetsChanged && qDone === qTotal && qTotal > 0;

    // alerts
    const alerts = updates.security.map((s) => ({ ...s, matches: matchAlert(s) }));
    const mine = alerts.filter((s) => s.matches.length);

    // risks from every source
    const risks = [
      ...sraRisks,
      ...phiVendors.filter((v) => !baaOk(v)).map((v) => ({ id: "v-baa:" + v.id, title: "Vendor handles PHI without a current BAA", where: v.name, l: 3, i: 4, source: "Vendors", cfr: "164.308(b)" })),
      ...phiVendors.filter((v) => !v.soc2).map((v) => ({ id: "v-soc:" + v.id, title: "No security attestation (SOC 2 / HITRUST) from vendor", where: v.name, l: 2, i: 3, source: "Vendors", cfr: "164.308(b)" })),
      ...(n - trained ? [{ id: "training", title: `${plural(n - trained, "workforce member")} overdue for HIPAA training`, where: "Workforce", l: 3, i: 3, source: "Workforce", cfr: "164.308(a)(5)" }] : []),
      ...(accessOverdue.length ? [{ id: "access", title: `${plural(accessOverdue.length, "records request")} past the deadline`, where: "Right of access", l: 4, i: 3, source: "Access requests", cfr: "164.524" }] : []),
      ...mine.map((s) => ({ id: "kev:" + s.cve, title: `Actively exploited ${s.vendor} ${s.product} vulnerability (${s.cve})${s.ransomware ? ", used in ransomware" : ""}`, where: s.matches.join("; "), l: s.ransomware ? 5 : 4, i: s.ransomware ? 5 : 4, source: "Security alerts", cfr: "164.308(a)(5)(ii)(B)" }))
    ].map((r) => ({ ...r, score: r.l * r.i, level: level(r.l * r.i), task: state.tasks.find((t) => t.risk === r.id) })).sort((a, b) => b.score - a.score);
    const riskScore = risks.length ? Math.round((risks.reduce((s, r) => s + r.score, 0) / risks.length / 25) * 100) : 0;
    const riskLevel = riskScore >= 60 ? "High" : riskScore >= 35 ? "Medium" : "Low";
    const highUnplanned = risks.filter((r) => r.level === "High" && !r.task);

    // controls
    const auto = {
      mfa: [mfa === n && n ? "pass" : "fail", `Enforced for ${mfa} of ${n} users`],
      device: [dev === n && n ? "pass" : "review", `${dev} of ${n} devices meet security policy`],
      sra: [sraCurrent ? "pass" : sraAge !== null && sraAge <= 365 ? "review" : "fail", state.sra.completed ? `Signed ${fmt(state.sra.completed)}${state.sra.assetsChanged ? ", changed since sign-off" : ""}` : "Never signed"],
      training: [trained === n && n ? "pass" : trained / (n || 1) >= 0.9 ? "review" : "fail", `${trained} of ${n} workforce members current`],
      baa: [baaCurrent === phiVendors.length ? "pass" : "fail", `${baaCurrent} of ${phiVendors.length} PHI vendors have a current BAA`],
      irp: [state.adopted.irp && state.adopted.breach ? "pass" : "fail", state.adopted.irp && state.adopted.breach ? "Incident response and breach policies adopted" : "Adopt the incident response plan and breach policy templates"],
      officers: [state.details.privacy && state.details.security ? "pass" : "fail", state.details.privacy && state.details.security ? `Privacy: ${state.details.privacy} · Security: ${state.details.security}` : "Name both officers in Settings"],
      access: [accessOverdue.length ? "fail" : "pass", accessOverdue.length ? `${plural(accessOverdue.length, "request")} overdue` : `${accessOpen.length} open, none overdue`]
    };
    const controls = S.controls.map((c) => {
      if (c.auto) { const [status, detail] = auto[c.auto]; return { ...c, status, detail, source: "Calculated" }; }
      if (c.fromQ) {
        const rel = state.assets.filter((a) => (!c.types || c.types.includes(a.type)) && a.answers[c.fromQ]);
        const no = rel.filter((a) => a.answers[c.fromQ] === "no"), un = rel.filter((a) => a.answers[c.fromQ] === "unsure");
        const status = !rel.length ? "review" : no.length ? "fail" : un.length ? "review" : "pass";
        const detail = !rel.length ? "Not assessed yet" : no.length ? `No: ${no.map((a) => a.name).join(", ")}` : un.length ? `Unsure: ${un.map((a) => a.name).join(", ")}` : `Yes on all ${rel.length} assets`;
        return { ...c, status, detail, source: "Risk analysis" };
      }
      const o = state.controlStatus[c.id];
      return { ...c, status: o || c.status, source: "Manual" };
    });
    const cnt = (s) => controls.filter((c) => c.status === s).length;
    const cpg = CPGS.map((g) => {
      const cs = controls.filter((c) => c.cpg === g.id), p = cs.filter((c) => c.status === "pass").length;
      return { ...g, controls: cs, status: cs.length && p === cs.length ? "pass" : p ? "review" : "fail" };
    });

    const tasks = state.tasks.map((t) => ({ ...t, days: until(t.dueDate), overdue: !t.done && until(t.dueDate) < 0 })).sort((a, b) => a.done - b.done || a.dueDate.localeCompare(b.dueDate));
    const open = tasks.filter((t) => !t.done);
    const tmpl = T.map((t) => ({ ...t, ...templateStatus(t) }));

    const base = { n, mfa, dev, trained, trainedOk, phiVendors, baaOk, baaCurrent, access, accessOpen, accessOverdue, accessClosed, onTime, incidents,
      qTotal, qDone, sraAge, sraCurrent, risks, riskScore, riskLevel, highUnplanned, controls, pass: cnt("pass"), review: cnt("review"), fail: cnt("fail"),
      score: pct(cnt("pass"), controls.length), cpg, tasks, open, overdue: open.filter((t) => t.overdue), tmpl, alerts, mine };
    base.steps = steps(base);
    base.audit = audit(base);
    base.readiness = pct(base.audit.filter((a) => a.ready).length, base.audit.length);
    base.deadlines = deadlines(base);
    return base;
  }

  function templateStatus(t) {
    const rules = t.rule.split(",");
    const hits = updates.regulatory.filter((u) => u.affects.some((a) => rules.includes(a)) && u.date > t.lastReviewed);
    return { reviewBecause: hits.filter((u) => u.type === "Rule"), watch: hits.filter((u) => u.type === "Proposed Rule") };
  }

  // The guided path, in the order OCR enforcement shows matters most.
  function steps(m) {
    const notCurrent = m.phiVendors.filter((v) => !m.baaOk(v)).length;
    return [
      { done: m.sraCurrent, text: m.sraCurrent ? `Risk analysis signed ${fmt(state.sra.completed)}` : m.qDone < m.qTotal ? `Finish your risk analysis (${m.qDone} of ${m.qTotal} questions answered), then sign it` : "Sign your risk analysis (required at least yearly and after changes)", href: "sra", why: "The #1 finding in OCR settlements" },
      { done: !m.highUnplanned.length, text: m.highUnplanned.length ? `Plan fixes for ${plural(m.highUnplanned.length, "high risk")} with an owner and due date` : "Every high risk has a remediation task", href: "risks", why: "Your risk management plan" },
      { done: !notCurrent, text: notCurrent ? `Get current BAAs from ${plural(notCurrent, "vendor")}` : "All PHI vendors have current BAAs", href: "vendors", why: "Missing BAAs expose both you and the vendor" },
      { done: !m.accessOverdue.length && !!state.adopted["access-procedure"], text: m.accessOverdue.length ? `Answer ${plural(m.accessOverdue.length, "overdue records request")}` : !state.adopted["access-procedure"] ? "Adopt the Right of Access procedure and log every request" : "Records requests are on time", href: m.accessOverdue.length ? "access" : "templates/access-procedure", why: "OCR's most frequent enforcement action" },
      { done: m.trained === m.n && m.n > 0, text: m.trained === m.n ? "All workforce training is current" : `Train ${plural(m.n - m.trained, "workforce member")} who are overdue`, href: "workforce", why: "Annual training is required" },
      { done: !!(state.adopted.irp && state.adopted.breach), text: state.adopted.irp && state.adopted.breach ? "Incident response and breach policies adopted" : "Adopt the incident response plan and breach notification policy", href: "templates/irp", why: "Ransomware investigations ask for these first" },
      { done: !m.mine.filter((s) => !state.tasks.some((t) => t.risk === "kev:" + s.cve && t.done)).length, text: m.mine.length ? `Patch ${m.mine.length} actively exploited ${m.mine.length === 1 ? "vulnerability" : "vulnerabilities"} found in your systems` : "No known exploited vulnerabilities match your systems", href: "updates", why: "These are being used in attacks right now" }
    ];
  }

  // What OCR typically asks for in an investigation or audit.
  function audit(m) {
    const req = ["npp", "sra", "rmp", "irp", "breach", "access", "mfa", "sanctions", "training", "contingency", "media", "encryption", "audit", "access-procedure", "baa", "minimum"];
    const adoptedReq = req.filter((id) => state.adopted[id]);
    const c = (id) => m.controls.find((x) => x.id === id);
    return [
      { item: "Security risk analysis", ready: m.sraCurrent, evidence: state.sra.completed ? `Signed ${fmt(state.sra.completed)} by ${state.sra.signedBy || "—"} · ${state.assets.length} assets · ${m.qDone}/${m.qTotal} questions answered${state.sra.assetsChanged ? " · changed since sign-off" : ""}` : "Not completed", href: "sra" },
      { item: "Risk management plan", ready: !m.highUnplanned.length, evidence: `${m.risks.length} risks · ${m.risks.filter((r) => r.task).length} with tasks · ${m.open.length} open tasks, ${m.overdue.length} overdue`, href: "risks" },
      { item: "Written policies and procedures", ready: adoptedReq.length === req.length, evidence: `${adoptedReq.length} of ${req.length} core templates adopted`, href: "templates" },
      { item: "Privacy and Security Officer designation", ready: c("C23").status === "pass", evidence: c("C23").detail, href: "settings" },
      { item: "Workforce training records", ready: m.trained === m.n && m.n > 0, evidence: `${m.trained} of ${m.n} current within 12 months`, href: "workforce" },
      { item: "Sanctions policy", ready: !!state.adopted.sanctions, evidence: state.adopted.sanctions ? `Adopted ${fmt(state.adopted.sanctions)}` : "Not adopted", href: "templates/sanctions" },
      { item: "Business associate agreements", ready: m.baaCurrent === m.phiVendors.length, evidence: `${m.baaCurrent} of ${m.phiVendors.length} PHI vendors current`, href: "vendors" },
      { item: "Security incident and breach log", ready: !!state.adopted.breach && !m.incidents.some((i) => i.deadlines.some((d) => !d.done && until(d.due) < 0)), evidence: `${m.incidents.length} incidents logged · ${m.incidents.filter((i) => i.breach).length} breaches`, href: "incidents" },
      { item: "Right of access request log", ready: !m.accessOverdue.length && m.access.length > 0, evidence: `${m.access.length} requests · ${m.onTime} of ${m.accessClosed.length} closed on time · ${m.accessOverdue.length} overdue`, href: "access" },
      { item: "Contingency plan and backup testing", ready: !!state.adopted.contingency && c("C14").status === "pass", evidence: `${state.adopted.contingency ? "Plan adopted" : "Plan not adopted"} · Backups: ${c("C14").detail}`, href: "sra" },
      { item: "Notice of Privacy Practices", ready: !!state.adopted.npp, evidence: state.adopted.npp ? `Adopted ${fmt(state.adopted.npp)}` : "Not adopted", href: "templates/npp" },
      { item: "Website tracking technology review", ready: c("C25").status === "pass", evidence: c("C25").detail, href: "sra" }
    ];
  }

  // Every dated obligation in one list.
  function deadlines(m) {
    const d = [];
    m.open.forEach((t) => d.push({ title: t.title, date: t.dueDate, href: "risks" }));
    m.accessOpen.forEach((r) => d.push({ title: `Records request ${r.ref} due`, date: r.due, href: "access" }));
    m.incidents.forEach((i) => i.deadlines.filter((x) => !x.done).forEach((x) => d.push({ title: `${x.who}: ${i.title}`, date: x.due, href: "incidents" })));
    m.phiVendors.filter((v) => v.expiresDate).forEach((v) => d.push({ title: `BAA renewal: ${v.name}`, date: v.expiresDate, href: "vendors" }));
    if (state.sra.completed) d.push({ title: "Annual risk analysis due", date: addDays(state.sra.completed, 365), href: "sra" });
    state.workforce.filter((w) => w.trainedDate).forEach((w) => { const due = addDays(w.trainedDate, 365); if (until(due) <= 45) d.push({ title: `Training renewal: ${w.name}`, date: due, href: "workforce" }); });
    return d.sort((a, b) => a.date.localeCompare(b.date));
  }

  /* ================= UI pieces ================= */
  const BADGES = { pass: ["ok", "Pass"], review: ["warn", "Review"], fail: ["bad", "Fail"], High: ["bad", "High"], Medium: ["warn", "Medium"], Low: ["ok", "Low"],
    current: ["ok", "Current"], expired: ["bad", "Expired"], missing: ["bad", "Missing"], "n/a": ["muted", "Not needed"], yes: ["ok", "Yes"], no: ["bad", "No"], unsure: ["warn", "Unsure"] };
  const badge = (s, label) => { const [c, l] = BADGES[s] || ["muted", s]; return `<span class="badge ${c}">${esc(label || l)}</span>`; };
  const dayBadge = (d, done) => `<span class="badge ${done ? "ok" : d < 0 ? "bad" : d <= 7 ? "warn" : "muted"}">${done ? "Done" : when(d)}</span>`;
  const card = (title, body, cls = "") => `<section class="card ${cls}"><h2>${title}</h2>${body}</section>`;
  const more = (h, t) => `<a class="more" href="#${h}">${t} →</a>`;
  const actions = (coll, id) => `<span class="row-actions"><button class="link" data-edit="${coll}:${id}">Edit</button><button class="link red" data-del="${coll}:${id}">Delete</button></span>`;
  const addBtn = (coll, label) => `<button class="btn small" data-add="${coll}">+ ${label}</button>`;
  const empty = (txt) => `<p class="muted">${txt}</p>`;

  /* ---------- generic add/edit form ---------- */
  const opt = (arr) => arr.map((x) => (Array.isArray(x) ? x : [x, x]));
  const FIELDS = {
    workforce: [["name", "Name", "text"], ["role", "Role", "text"], ["trainedDate", "Last HIPAA training", "date"], ["mfa", "MFA enabled", "check"], ["device", "Device meets policy", "check"]],
    vendors: [["name", "Vendor", "text"], ["service", "Service", "text"], ["data", "PHI they handle", "text"], ["phi", "Handles PHI", "check"], ["baa", "BAA status", "select", opt([["current", "Current"], ["missing", "Missing"], ["expired", "Expired"], ["n/a", "Not needed"]])], ["signedDate", "BAA signed", "date"], ["expiresDate", "BAA expires / renews", "date"], ["soc2", "SOC 2 / HITRUST report on file", "check"]],
    tasks: [["title", "Task", "text"], ["type", "Type", "text"], ["priority", "Priority", "select", opt(["High", "Medium", "Low"])], ["dueDate", "Due date", "date"]],
    access: [["ref", "Request number (no patient names)", "text"], ["received", "Date received", "date"], ["channel", "How received", "select", opt(["In person", "Phone", "Mail", "Email", "Patient portal", "Fax"])], ["format", "Format requested", "select", opt(["Electronic", "Paper", "Send to third party"])], ["status", "Status", "select", opt([["open", "Open"], ["extended", "Extended (written notice sent)"], ["fulfilled", "Fulfilled"], ["denied", "Denied in writing"]])], ["fulfilled", "Date fulfilled / denied", "date"]],
    incidents: [["title", "What happened (no patient names)", "text"], ["discovered", "Date discovered", "date"], ["type", "Type", "select", opt(["Phishing", "Ransomware / malware", "Lost or stolen device", "Misdirected communication", "Unauthorized access", "Vendor incident", "Other"])], ["phi", "PHI involved", "check"], ["individuals", "Number of individuals", "number"],
      ["f1", "1. Nature and extent of PHI", "select", opt([["low", "Low risk"], ["high", "High risk"]])], ["f2", "2. Who received it", "select", opt([["low", "Low risk (e.g. another covered entity)"], ["high", "High risk"]])], ["f3", "3. Was it actually viewed or acquired", "select", opt([["low", "No / unlikely"], ["high", "Yes / unknown"]])], ["f4", "4. Risk mitigated", "select", opt([["low", "Yes (e.g. written assurance of destruction)"], ["high", "No"]])],
      ["notifiedIndividuals", "Individuals notified on", "date"], ["notifiedHHS", "HHS notified on", "date"], ["notes", "Notes", "text"]],
    assets: [["name", "Name", "text"], ["type", "Type", "select", Object.entries(TYPES)], ["stack", "Software / products (comma-separated, e.g. Microsoft Windows 11, Google Chrome)", "text"]]
  };
  function form(coll) {
    const e = ui.editing; if (!e || e.coll !== coll) return "";
    const item = e.id ? state[coll].find((x) => x.id === e.id) || {} : {};
    return `<form class="form edit" data-form="${coll}">${FIELDS[coll].map(([k, label, type, options]) => {
      const v = item[k];
      if (type === "check") return `<label class="chk"><input type="checkbox" name="${k}" ${v ? "checked" : ""}> ${esc(label)}</label>`;
      if (type === "select") return `<label>${esc(label)}<select name="${k}">${options.map(([val, l]) => `<option value="${esc(val)}" ${v === val ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
      return `<label>${esc(label)}<input type="${type}" name="${k}" value="${esc(v ?? "")}" ${k === "name" || k === "title" || k === "ref" ? "required" : ""}></label>`;
    }).join("")}<div class="actions"><button class="btn">${e.id ? "Save" : "Add"}</button><button type="button" class="btn ghost" data-cancel>Cancel</button></div></form>`;
  }

  function md(text) {
    const lines = esc(text).split("\n"), out = [];
    let list = null, table = null;
    const inline = (s) => s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    const close = () => { if (list) { out.push(`</${list}>`); list = null; } if (table) { out.push("</tbody></table>"); table = null; } };
    for (const raw of lines) {
      const l = raw.trimEnd(); let m;
      if (/^\|/.test(l)) {
        if (/^\|[\s|-]+\|$/.test(l)) continue;
        const cells = l.slice(1, -1).split("|").map((c) => inline(c.trim()));
        if (!table) { close(); out.push(`<table><thead><tr>${cells.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>`); table = true; }
        else out.push(`<tr>${cells.map((c) => `<td>${c || "&nbsp;"}</td>`).join("")}</tr>`);
        continue;
      }
      if (table) close();
      if ((m = l.match(/^(#{1,2}) (.*)/))) { close(); out.push(`<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`); }
      else if ((m = l.match(/^- (.*)/))) { if (list !== "ul") { close(); out.push("<ul>"); list = "ul"; } out.push(`<li>${inline(m[1])}</li>`); }
      else if ((m = l.match(/^\d+\. (.*)/))) { if (list !== "ol") { close(); out.push("<ol>"); list = "ol"; } out.push(`<li>${inline(m[1])}</li>`); }
      else if (!l.trim()) close();
      else { close(); out.push(`<p>${inline(l)}</p>`); }
    }
    close();
    return out.join("\n");
  }
  function fill(text) {
    const d = state.details;
    const map = { "Practice Name": d.practice || S.practice.name, "Privacy Officer": d.privacy, "Security Officer": d.security, Phone: d.phone, Address: d.address, "Effective Date": d.effective };
    return text.replace(/\[(Practice Name|Privacy Officer|Security Officer|Phone|Address|Effective Date)\]/g, (x, k) => map[k] || x);
  }
  const feedTime = () => (updates.fetchedAt ? `Feeds updated ${new Date(updates.fetchedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : esc(updates.error || "Loading feeds…"));

  /* ================= views ================= */
  const views = {
    dashboard(m) {
      const att = m.controls.filter((c) => c.status !== "pass").sort((a, b) => (b.status === "fail") - (a.status === "fail"));
      const doneSteps = m.steps.filter((s) => s.done).length;
      const rule = updates.regulatory.find((u) => u.type === "Rule");
      const review = m.tmpl.filter((t) => t.reviewBecause.length);
      return `
      <div class="kpis">
        <a class="kpi" href="#controls"><span>Compliance score</span><strong>${m.score}%</strong><em>${m.pass} of ${m.controls.length} controls pass · ${m.fail} failing</em><div class="bar"><i style="width:${m.score}%"></i></div></a>
        <a class="kpi" href="#audit"><span>Audit readiness</span><strong>${m.readiness}%</strong><em>${m.audit.filter((a) => a.ready).length} of ${m.audit.length} OCR document requests ready</em><div class="bar"><i style="width:${m.readiness}%"></i></div></a>
        <a class="kpi" href="#risks"><span>Risk level</span><strong>${m.riskLevel}</strong><em>${m.risks.filter((r) => r.level === "High").length} high risks · score ${m.riskScore}/100</em></a>
        <a class="kpi" href="#risks"><span>Open tasks</span><strong>${m.open.length}</strong><em class="${m.overdue.length ? "red" : ""}">${m.overdue.length} overdue</em></a>
        <a class="kpi" href="#access"><span>Records requests</span><strong>${m.accessOpen.length}</strong><em class="${m.accessOverdue.length ? "red" : ""}">open · ${m.accessOverdue.length} past 30-day deadline</em></a>
      </div>
      ${card(`Your next steps <small class="muted">${doneSteps} of ${m.steps.length} done</small>`, `<ol class="steps">${m.steps.map((s) => `<li class="${s.done ? "done" : ""}"><a href="#${s.href}"><span class="tick">${s.done ? "✓" : ""}</span><span><b>${esc(s.text)}</b><small>${esc(s.why)}</small></span></a></li>`).join("")}</ol>`, "wide")}
      <div class="grid">
        ${card("Alerts that match your systems", (m.mine.length ? `<ul class="rows">${m.mine.slice(0, 5).map((s) => `<li><div><b>${esc(s.vendor)} ${esc(s.product)}</b><small>${esc(s.cve)} · ${esc(s.matches.join("; "))}</small></div>${s.ransomware ? badge("fail", "Ransomware") : badge("review", "Exploited")}</li>`).join("")}</ul>` : empty("None of the current alerts match the software in your risk analysis.") + `<small class="muted">${m.alerts.length} alerts checked against ${state.assets.length} assets.</small>`) + more("updates", "All security alerts"))}
        ${card("Controls needing attention", `<ul class="rows">${att.slice(0, 6).map((c) => `<li><div><b>${esc(c.name)}</b><small>${esc(c.detail)}</small></div>${badge(c.status)}</li>`).join("")}</ul>${more("controls", `All ${m.controls.length} controls`)}`)}
        ${card("Top risks", `<ul class="rows">${m.risks.slice(0, 5).map((r) => `<li><div><b>${esc(r.title)}</b><small>${esc(r.where)} · ${r.l}×${r.i}=${r.score}</small></div>${badge(r.level)}</li>`).join("")}</ul>${more("risks", `All ${m.risks.length} risks`)}`)}
        ${card("Upcoming deadlines", `<ul class="rows">${m.deadlines.slice(0, 7).map((d) => `<li><div><a href="#${d.href}"><b>${esc(d.title)}</b></a><small>${fmt(d.date)}</small></div>${dayBadge(until(d.date))}</li>`).join("") || "<li>No deadlines.</li>"}</ul>`)}
        ${card("Compliance updates", `${rule ? `<p class="alert"><b>New HIPAA final rule:</b> <a href="${safeUrl(rule.url)}" target="_blank" rel="noopener">${esc(rule.title)}</a> (${fmt(rule.date)})</p>` : ""}<p>${review.length ? `<b>${plural(review.length, "template")}</b> should be checked against rules published since their last review.` : "Templates are current with published final rules."}</p><small class="muted">${feedTime()}</small>${more("updates", "All updates")}`)}
        ${card("Templates", `<p><b>${Object.keys(state.adopted).length} of ${T.length}</b> templates adopted.</p>${more("templates", "Template library")}`)}
      </div>`;
    },

    sra(m) {
      const status = m.sraCurrent ? badge("pass", "Current") : badge("fail", state.sra.completed ? (state.sra.assetsChanged ? "Changed since sign-off" : m.sraAge > 365 ? "Out of date" : "Incomplete") : "Not signed");
      return `<h1>Security risk analysis</h1>
      <p class="lead">List every system that creates, receives, stores or sends ePHI, then answer the questions for each one. Every "No" or "Unsure" becomes a risk on the risk register, sets the matching controls, and the software you list is checked against live vulnerability alerts. Sign it when done; it must be redone at least yearly and after big changes.</p>
      ${card(`Status ${status}`, `<div class="statrow"><div><strong>${state.assets.length}</strong><span>assets</span></div><div><strong>${m.qDone}/${m.qTotal}</strong><span>questions answered</span></div><div><strong>${m.risks.filter((r) => r.source === "Risk analysis").length}</strong><span>risks found</span></div><div><strong>${state.sra.completed ? fmt(state.sra.completed) : "—"}</strong><span>last signed${state.sra.signedBy ? " by " + esc(state.sra.signedBy) : ""}</span></div></div>
        <form class="form inline" data-sign><label>Signed by (name and role)<input name="by" required value="${esc(state.sra.signedBy || "")}"></label><button class="btn" ${m.qDone < m.qTotal ? "disabled title='Answer every question first'" : ""}>Sign off risk analysis</button>${m.qDone < m.qTotal ? `<small class="muted">Answer all ${m.qTotal - m.qDone} remaining questions to sign.</small>` : ""}</form>`)}
      <div class="bar-actions">${addBtn("assets", "Add asset")}</div>${form("assets")}
      ${state.assets.map((a) => `<section class="card asset"><div class="thead"><div><h2>${esc(a.name)}</h2><small class="muted">${esc(TYPES[a.type] || a.type)}${a.stack ? " · " + esc(a.stack) : ""}</small></div>${actions("assets", a.id)}</div>
        ${Q.filter((q) => q.types.includes(a.type)).map((q) => { const v = a.answers[q.id]; return `<div class="q"><div><b>${esc(q.q)}</b><small>${esc(q.why)} · 45 CFR ${esc(q.cfr)}</small></div><div class="seg">${["yes", "no", "unsure"].map((x) => `<label class="${v === x ? "on " + x : ""}"><input type="radio" name="${a.id}-${q.id}" data-ans="${a.id}:${q.id}" value="${x}" ${v === x ? "checked" : ""}>${x[0].toUpperCase() + x.slice(1)}</label>`).join("")}</div></div>`; }).join("")}
      </section>`).join("") || empty("No assets yet. Add your EHR, email, laptops, phones, network, backups and website.")}`;
    },

    controls(m) {
      const areas = [...new Set(m.controls.map((c) => c.area))];
      return `<h1>Security controls</h1>
      <p class="lead">${m.pass} passing, ${m.review} to review and ${m.fail} failing out of ${m.controls.length}. <b>Score ${m.score}%</b> (passing ÷ total). Most rows are calculated from your risk analysis, workforce, vendors and logs, so they change when the underlying facts change. Manual rows can be set here.</p>
      ${card("HHS Cybersecurity Performance Goals (essential)", `<p class="muted">The 10 essential goals HHS recommends for every healthcare organization, and the controls that show each one.</p><table class="t"><thead><tr><th>Goal</th><th>Controls</th><th>Status</th></tr></thead><tbody>${m.cpg.map((g) => `<tr><td>${esc(g.name)}</td><td>${g.controls.map((c) => esc(c.name)).join("<br>") || "—"}</td><td>${badge(g.status, g.status === "pass" ? "Met" : g.status === "review" ? "Partly met" : "Not met")}</td></tr>`).join("")}</tbody></table>`)}
      ${areas.map((a) => card(esc(a), `<table class="t"><thead><tr><th>Control</th><th>HIPAA</th><th>Detail</th><th>Source</th><th>Status</th></tr></thead><tbody>
        ${m.controls.filter((c) => c.area === a).map((c) => `<tr><td>${esc(c.name)}</td><td>45 CFR ${esc(c.cfr)}</td><td>${esc(c.detail)}</td><td>${c.source}</td><td>${c.source === "Manual" ? `<select data-ctl="${c.id}">${["pass", "review", "fail"].map((s) => `<option value="${s}" ${c.status === s ? "selected" : ""}>${BADGES[s][1]}</option>`).join("")}</select>` : badge(c.status)}</td></tr>`).join("")}</tbody></table>`)).join("")}`;
    },

    risks(m) {
      return `<h1>Risks & remediation</h1>
      <p class="lead">${m.risks.length} risks gathered from your risk analysis, vendors, workforce, records requests and live security alerts. Overall score <b>${m.riskScore}/100 (${m.riskLevel})</b>, the average likelihood × impact. Give every high risk a task: that is your risk management plan.</p>
      ${card("Risk register", m.risks.length ? `<table class="t"><thead><tr><th>Risk</th><th>Where</th><th>Source</th><th>L×I</th><th>Level</th><th>Plan</th></tr></thead><tbody>
        ${m.risks.map((r) => `<tr><td>${esc(r.title)}${r.unsure ? ' <span class="badge warn">Unconfirmed</span>' : ""}</td><td>${esc(r.where)}</td><td>${esc(r.source)}</td><td>${r.l}×${r.i}=${r.score}</td><td>${badge(r.level)}</td><td>${r.task ? `${r.task.done ? "Done" : "Due " + fmt(r.task.dueDate)}` : `<button class="btn small ghost" data-risktask="${esc(r.id)}">Add task</button>`}</td></tr>`).join("")}</tbody></table>` : empty("No risks. Complete the risk analysis to find them."))}
      ${card(`Tasks: ${m.open.length} open, ${m.overdue.length} overdue ${addBtn("tasks", "Add task")}`, `${form("tasks")}<table class="t"><thead><tr><th></th><th>Task</th><th>Type</th><th>Priority</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>
        ${m.tasks.map((t) => `<tr class="${t.done ? "done" : ""}"><td><input type="checkbox" data-task="${t.id}" ${t.done ? "checked" : ""} aria-label="Done"></td><td>${esc(t.title)}</td><td>${esc(t.type)}</td><td>${esc(t.priority)}</td><td>${fmt(t.dueDate)}</td><td>${dayBadge(t.days, t.done)}</td><td>${actions("tasks", t.id)}</td></tr>`).join("")}</tbody></table>`)}`;
    },

    vendors(m) {
      return `<h1>Vendors & business associate agreements</h1>
      <p class="lead">${m.phiVendors.length} of ${state.vendors.length} vendors handle PHI; ${m.baaCurrent} have a current BAA. Keep the inventory current: OCR treats a missing or lapsed BAA as a violation for both sides. Use the <a href="#templates/baa">BAA template</a> and <a href="#templates/vendor-q">vendor questionnaire</a>.</p>
      ${card(`Vendor inventory ${addBtn("vendors", "Add vendor")}`, `${form("vendors")}<table class="t"><thead><tr><th>Vendor</th><th>Service</th><th>PHI</th><th>BAA</th><th>Signed</th><th>Renews</th><th>Security report</th><th></th></tr></thead><tbody>
        ${state.vendors.map((v) => { const exp = v.expiresDate ? until(v.expiresDate) : null; const st = v.baa === "current" && exp !== null && exp < 0 ? "expired" : v.baa; return `<tr><td>${esc(v.name)}</td><td>${esc(v.service)}</td><td>${v.phi ? esc(v.data || "Yes") : "No"}</td><td>${badge(st)}</td><td>${fmt(v.signedDate)}</td><td>${v.expiresDate ? fmt(v.expiresDate) + (exp !== null && exp >= 0 && exp <= 60 ? ` ${badge("review", "in " + exp + " days")}` : "") : "—"}</td><td>${v.phi ? (v.soc2 ? "On file" : '<span class="red">Missing</span>') : "—"}</td><td>${actions("vendors", v.id)}</td></tr>`; }).join("")}</tbody></table>`)}`;
    },

    workforce(m) {
      return `<h1>Workforce & training</h1>
      <p class="lead">${m.trained} of ${m.n} (${pct(m.trained, m.n)}%) trained in the last 12 months · ${m.mfa} of ${m.n} with MFA · ${m.dev} of ${m.n} on compliant devices. Use the <a href="#templates/training">training attestation</a> and <a href="#templates/confidentiality">confidentiality agreement</a>.</p>
      ${card(`Workforce ${addBtn("workforce", "Add person")}`, `${form("workforce")}<table class="t"><thead><tr><th>Name</th><th>Role</th><th>Last training</th><th>Training</th><th>MFA</th><th>Device</th><th></th></tr></thead><tbody>
        ${state.workforce.map((w) => `<tr><td>${esc(w.name)}</td><td>${esc(w.role)}</td><td>${w.trainedDate ? fmt(w.trainedDate) : "Never"}</td><td>${badge(m.trainedOk(w) ? "pass" : "fail", m.trainedOk(w) ? "Current" : "Overdue")}</td><td>${badge(w.mfa ? "yes" : "no")}</td><td>${badge(w.device ? "yes" : "unsure", w.device ? "Yes" : "Review")}</td><td><button class="link" data-trained="${w.id}">Trained today</button> ${actions("workforce", w.id)}</td></tr>`).join("")}</tbody></table>`)}`;
    },

    access(m) {
      return `<h1>Patient right of access requests</h1>
      <p class="lead">Every request for records gets logged here the day it arrives, in person or on the phone too. The deadline is <b>30 days</b>, with one 30-day extension only if the patient is told in writing. Right of access is OCR's most frequent enforcement action.</p>
      <p class="note">Use your EHR's request number. Do not enter patient names or other PHI in this demo.</p>
      <div class="kpis small"><div class="kpi"><span>Open</span><strong>${m.accessOpen.length}</strong></div><div class="kpi"><span>Overdue</span><strong class="${m.accessOverdue.length ? "red" : ""}">${m.accessOverdue.length}</strong></div><div class="kpi"><span>Closed on time</span><strong>${m.accessClosed.length ? pct(m.onTime, m.accessClosed.length) + "%" : "—"}</strong></div></div>
      ${card(`Request log ${addBtn("access", "Log a request")}`, `${form("access")}<table class="t"><thead><tr><th>Request #</th><th>Received</th><th>How</th><th>Format</th><th>Status</th><th>Deadline</th><th></th></tr></thead><tbody>
        ${m.access.map((r) => `<tr><td>${esc(r.ref)}</td><td>${fmt(r.received)}</td><td>${esc(r.channel)}</td><td>${esc(r.format)}</td><td>${esc(r.status[0].toUpperCase() + r.status.slice(1))}${r.closed ? ` ${fmt(r.fulfilled)}` : ""}</td><td>${fmt(r.due)} ${r.closed ? (r.late ? badge("fail", "Late") : badge("pass", "On time")) : dayBadge(r.days)}</td><td>${!r.closed ? `<button class="link" data-fulfil="${r.id}">Mark fulfilled</button> ` : ""}${actions("access", r.id)}</td></tr>`).join("")}</tbody></table>`)}`;
    },

    incidents(m) {
      return `<h1>Security incidents & breaches</h1>
      <p class="lead">Log every incident, even small ones. For incidents involving PHI, answer the four-factor risk assessment: any high-risk factor means the incident is presumed a reportable breach, and the notification deadlines appear below.</p>
      <p class="note">Describe what happened without patient names or other PHI.</p>
      ${card(`Incident log ${addBtn("incidents", "Log an incident")}`, `${form("incidents")}${m.incidents.map((i) => `<div class="incident"><div class="thead"><div><b>${esc(i.title)}</b><small class="muted">${fmt(i.discovered)} · ${esc(i.type)} · ${i.phi ? plural(i.individuals || 0, "individual") : "no PHI"}</small></div>${actions("incidents", i.id)}</div>
        <p>${i.breach ? badge("fail", "Breach") : badge("pass", "Not a breach")} ${esc(i.result)}</p>
        ${i.deadlines.length ? `<ul class="rows">${i.deadlines.map((d) => `<li><div><b>${esc(d.who)}</b><small>Deadline ${fmt(d.due)}</small></div>${d.done ? badge("pass", "Done " + fmt(d.done)) : dayBadge(until(d.due))}</li>`).join("")}</ul>` : ""}
        ${i.notes ? `<small class="muted">${esc(i.notes)}</small>` : ""}</div>`).join("") || empty("No incidents logged.")}`)}
      <p class="muted">Deadlines follow 45 CFR 164.404-408. Check state law, which can be stricter. See the <a href="#templates/breach">breach notification policy</a> and <a href="#templates/irp">incident response plan</a>.</p>`;
    },

    templates(m, sub) {
      if (sub) return templateDetail(m.tmpl.find((t) => t.id === sub));
      const cats = [...new Set(T.map((t) => t.category))];
      return `<h1>Compliance templates</h1>
      <p class="lead">${T.length} templates healthcare practices use most. Your <a href="#settings">practice details</a> fill in automatically. Mark each one adopted once it is customized and in use; the audit report tracks them. Templates are flagged when a newer final rule is published.</p>
      <p class="note">Templates are a starting point, not legal advice. Review them for your practice and state law.</p>
      <div class="filters"><input id="tsearch" type="search" placeholder="Search templates…" aria-label="Search templates"></div>
      ${cats.map((c) => `<h2 class="section">${esc(c)}</h2><div class="tgrid">${m.tmpl.filter((t) => t.category === c).map((t) => `<a class="tcard" href="#templates/${t.id}" data-search="${esc((t.title + " " + t.summary + " " + t.cfr.join(" ")).toLowerCase())}">
        <div class="thead"><b>${esc(t.title)}</b>${t.reviewBecause.length ? badge("review", "Review recommended") : state.adopted[t.id] ? badge("pass", "Adopted") : ""}</div><p>${esc(t.summary)}</p><small>${esc(t.cfr.join(" · "))}</small></a>`).join("")}</div>`).join("")}`;
    },

    updates(m) {
      const list = ui.onlyMine ? m.mine : m.alerts;
      return `<h1>Compliance & security updates</h1>
      <p class="lead">Two public feeds, refreshed daily: the <b>Federal Register API</b> for changes to the HIPAA rules, and <b>CISA's Known Exploited Vulnerabilities</b> catalog, matched against the software in your risk analysis.</p>
      <p class="muted">${feedTime()}${updates.kevCatalogVersion ? ` · CISA catalog ${esc(updates.kevCatalogVersion)}` : ""} <button class="btn small" id="live">Check Federal Register now</button> <span id="livemsg"></span></p>
      ${card(`Actively exploited vulnerabilities <label class="chk inline"><input type="checkbox" id="onlymine" ${ui.onlyMine ? "checked" : ""}> Only ones that match my systems (${m.mine.length} of ${m.alerts.length})</label>`, list.length ? `<ul class="feed">${list.map((s) => { const has = state.tasks.some((t) => t.risk === "kev:" + s.cve); return `<li>
        <div class="fhead">${s.ransomware ? badge("fail", "Ransomware") : ""} ${s.matches.length ? badge("review", "Matches your systems") : ""} <b>${esc(s.vendor)} ${esc(s.product)}</b> <small>${esc(s.cve)} · added ${fmt(s.added)}</small></div>
        <p>${esc(s.description)}</p>${s.matches.length ? `<p class="affected">Found in: ${esc(s.matches.join("; "))}</p>` : ""}
        <div class="actions"><a href="${safeUrl(s.link)}" target="_blank" rel="noopener">Vendor advisory</a> <button class="btn small" data-kev="${esc(s.cve)}" ${has ? "disabled" : ""}>${has ? "Task added" : "Add patch task"}</button></div></li>`; }).join("")}</ul>` : empty(ui.onlyMine ? "No alerts match the software listed in your risk analysis. Untick the box to see all alerts." : "No alerts loaded."))}
      ${card("HIPAA regulatory updates", updates.regulatory.length ? `<ul class="feed">${updates.regulatory.map((u) => `<li>
        <div class="fhead">${badge(u.type === "Rule" ? "fail" : u.type === "Proposed Rule" ? "review" : "n/a", u.type === "Rule" ? "Final rule" : u.type)} <b><a href="${safeUrl(u.url)}" target="_blank" rel="noopener">${esc(u.title)}</a></b></div>
        <small>Published ${fmt(u.date)}${u.affects.length ? ` · Affects: ${u.affects.map((a) => a[0].toUpperCase() + a.slice(1) + " Rule").join(", ")}` : ""}</small><p>${esc(u.abstract)}</p>${affected(u)}</li>`).join("")}</ul>` : empty("No updates loaded."))}`;
    },

    audit(m) {
      return `<h1>Audit-ready report</h1>
      <p class="lead">The documents OCR typically requests in an investigation or audit, with what you have today. Print or save as PDF to keep a dated copy. <b>${m.readiness}% ready</b> (${m.audit.filter((a) => a.ready).length} of ${m.audit.length}).</p>
      <div class="actions noprint"><button class="btn" onclick="print()">Print / save as PDF</button>
        <form class="form inline" data-prepared><label>Prepared by<input name="by" value="${esc(state.prepared?.by || state.details.privacy || "")}" required></label><button class="btn ghost">Record sign-off</button></form></div>
      <article class="doc report"><h2>${esc(state.details.practice || S.practice.name)}: HIPAA compliance evidence summary</h2>
        <p class="muted">Generated ${fmt(iso(today))}${state.prepared ? ` · Signed off by ${esc(state.prepared.by)} on ${fmt(state.prepared.date)}` : ""} · Compliance score ${m.score}% · Risk level ${m.riskLevel}</p>
        <table><thead><tr><th>#</th><th>Document requested</th><th>Evidence on file</th><th>Status</th></tr></thead><tbody>
        ${m.audit.map((a, i) => `<tr><td>${i + 1}</td><td><a href="#${a.href}">${esc(a.item)}</a></td><td>${esc(a.evidence)}</td><td>${a.ready ? badge("pass", "Ready") : badge("fail", "Gap")}</td></tr>`).join("")}</tbody></table>
        <h3>Adopted policies and procedures</h3><ul>${Object.entries(state.adopted).sort().map(([id, d]) => { const t = T.find((x) => x.id === id); return t ? `<li>${esc(t.title)}: adopted ${fmt(d)}</li>` : ""; }).join("") || "<li>None yet</li>"}</ul>
        <h3>Open high risks</h3><ul>${m.risks.filter((r) => r.level === "High").map((r) => `<li>${esc(r.title)} (${esc(r.where)}): ${r.task ? (r.task.done ? "remediated" : "task due " + fmt(r.task.dueDate)) : "no plan yet"}</li>`).join("") || "<li>None</li>"}</ul>
        <p class="muted">This summary is generated from records kept in this tool and is not legal advice.</p></article>`;
    },

    settings() {
      const d = state.details;
      return `<h1>Settings</h1>
      ${card("Practice details", `<form class="form" data-details>${[["practice", "Practice name", S.practice.name], ["privacy", "Privacy Officer", ""], ["security", "Security Officer", ""], ["phone", "Phone", ""], ["address", "Address", ""], ["effective", "Policy effective date", ""]]
        .map(([k, l, ph]) => `<label>${l}<input name="${k}" value="${esc(d[k] || "")}" placeholder="${esc(ph)}"></label>`).join("")}<div class="actions"><button class="btn">Save details</button><span id="saved" class="muted"></span></div></form><small class="muted">These fill in every template and the audit report.</small>`)}
      ${card("Your data", `<p>Everything is stored in this browser only. Export a backup file regularly, and import it on another computer.</p>
        <div class="actions"><button class="btn" id="export">Export backup (JSON)</button><label class="btn ghost">Import backup<input type="file" id="import" accept="application/json" hidden></label></div>
        <hr><div class="actions"><button class="btn ghost" id="reset">Reload sample data</button><button class="btn ghost red" id="blank">Start with an empty workspace</button></div>
        <p class="note">This is a demo with no login. Do not enter patient information.</p>`)}`;
    }
  };

  function affected(u) {
    if (u.type !== "Rule" && u.type !== "Proposed Rule") return "";
    const list = T.filter((t) => t.rule.split(",").some((r) => u.affects.includes(r)) && u.date > t.lastReviewed);
    return list.length ? `<div class="affected">${u.type === "Rule" ? "Review these templates:" : "Templates to watch:"} ${list.map((t) => `<a href="#templates/${t.id}">${esc(t.title)}</a>`).join(", ")}</div>` : "";
  }

  function templateDetail(t) {
    if (!t) return `<p>Template not found. <a href="#templates">Back to templates</a></p>`;
    const ad = state.adopted[t.id];
    return `<p class="noprint"><a href="#templates">← All templates</a></p>
    <div class="doc-head"><div><h1>${esc(t.title)}</h1><p class="muted">${esc(t.category)} · ${esc(t.cfr.join(", "))} · Version ${window.TEMPLATE_VERSION} · Content reviewed ${fmt(t.lastReviewed)}</p></div>
      <div class="actions"><button class="btn" data-dl="doc">Download Word</button><button class="btn ghost" data-dl="md">Download Markdown</button><button class="btn ghost" onclick="print()">Print</button>
      <button class="btn ${ad ? "ghost" : ""}" data-adopt="${t.id}">${ad ? `Adopted ${fmt(ad)} · undo` : "Mark as adopted"}</button></div></div>
    ${t.reviewBecause.map((u) => `<p class="alert"><b>Review recommended:</b> a final rule affecting this template was published after its last review: <a href="${safeUrl(u.url)}" target="_blank" rel="noopener">${esc(u.title)}</a> (${fmt(u.date)}).</p>`).join("")}
    ${t.watch.map((u) => `<p class="note"><b>Proposed change to watch:</b> <a href="${safeUrl(u.url)}" target="_blank" rel="noopener">${esc(u.title)}</a> (${fmt(u.date)}). Not yet in force.</p>`).join("")}
    <article class="doc">${md(fill(t.body))}</article><p class="note">Template only, not legal advice.</p>`;
  }

  function download(name, blob) {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function downloadTemplate(t, kind) {
    const text = fill(t.body);
    download(t.id + (kind === "doc" ? ".doc" : ".md"), kind === "doc"
      ? new Blob([`<html><head><meta charset="utf-8"><title>${esc(t.title)}</title><style>body{font-family:Calibri,Arial;font-size:11pt}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px}</style></head><body>${md(text)}<p><i>Template only, not legal advice.</i></p></body></html>`], { type: "application/msword" })
      : new Blob([text + "\n\n_Template only, not legal advice._\n"], { type: "text/markdown" }));
  }

  /* ================= feeds ================= */
  async function loadUpdates() {
    try { const r = await fetch("data/updates.json", { cache: "no-cache" }); if (!r.ok) throw 0; updates = { ...(await r.json()), error: null }; }
    catch { updates.error = "Couldn't load the update feeds."; }
    render();
  }
  function classify(t) {
    const a = [];
    if (/privacy rule|privacy of individually identifiable|reproductive health care privacy|individual engagement|coordinated care/i.test(t)) a.push("privacy");
    if (/security rule|cybersecurity|electronic protected health information|security standards/i.test(t)) a.push("security");
    if (/breach notification|breach of unsecured/i.test(t)) a.push("breach");
    return a;
  }
  async function liveCheck() {
    const msg = $("#livemsg"); msg.textContent = "Checking…";
    const p = new URLSearchParams({ "conditions[cfr][title]": "45", "conditions[cfr][part]": "164", order: "newest", per_page: "10" });
    ["title", "publication_date", "html_url", "type", "abstract", "document_number"].forEach((f) => p.append("fields[]", f));
    try {
      const ctl = new AbortController(); setTimeout(() => ctl.abort(), 8000);
      const j = await (await fetch("https://www.federalregister.gov/api/v1/documents.json?" + p, { signal: ctl.signal })).json();
      const known = new Set(updates.regulatory.map((u) => u.id));
      const fresh = (j.results || []).filter((d) => !known.has(d.document_number));
      fresh.forEach((d) => updates.regulatory.push({ id: d.document_number, title: d.title, type: d.type, date: d.publication_date, url: d.html_url, abstract: (d.abstract || "").slice(0, 420), affects: classify(d.title + " " + (d.abstract || "")) }));
      updates.regulatory.sort((a, b) => b.date.localeCompare(a.date));
      render(); $("#livemsg").textContent = fresh.length ? `${plural(fresh.length, "new document")} found.` : "No new documents since the last refresh.";
    } catch { msg.textContent = "Live check unavailable from this browser; showing the daily feed."; }
  }

  /* ================= routing & events ================= */
  function render() {
    const [route, sub] = (location.hash.slice(1) || "dashboard").split("/");
    const view = views[route] ? route : "dashboard";
    document.querySelectorAll("nav.tabs a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + view));
    const m = model();
    $("#view").innerHTML = views[view](m, sub);
    $("#today").textContent = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: S.practice.timezone });
    $("#practice").textContent = state.details.practice || S.practice.name;
    $("#tbadge").textContent = m.tmpl.filter((t) => t.reviewBecause.length).length || "";
    $("#abadge").textContent = m.mine.length || "";
    const s = $("#tsearch");
    if (s) s.addEventListener("input", () => document.querySelectorAll(".tcard").forEach((c) => { c.hidden = !c.dataset.search.includes(s.value.toLowerCase().trim()); }));
    const ed = $("form.edit"); if (ed) ed.scrollIntoView({ block: "center" });
  }
  const commit = () => { save(); render(); };
  const changedAssets = () => { if (state.sra.completed) state.sra.assetsChanged = true; };

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.task) { state.tasks.find((x) => x.id === t.dataset.task).done = t.checked; commit(); }
    else if (t.dataset.ans) { const [aid, qid] = t.dataset.ans.split(":"); state.assets.find((a) => a.id === aid).answers[qid] = t.value; changedAssets(); commit(); }
    else if (t.dataset.ctl) { state.controlStatus[t.dataset.ctl] = t.value; commit(); }
    else if (t.id === "onlymine") { ui.onlyMine = t.checked; render(); }
    else if (t.id === "import" && t.files[0]) {
      t.files[0].text().then((txt) => { const d = JSON.parse(txt); if (d.v !== 2) throw 0; state = d; commit(); alert("Backup imported."); }).catch(() => alert("That file isn't a valid backup."));
    }
  });

  document.addEventListener("submit", (e) => {
    const f = e.target; e.preventDefault();
    const fd = new FormData(f);
    if (f.dataset.form) {
      const coll = f.dataset.form, rec = {};
      for (const [k, , type] of FIELDS[coll]) rec[k] = type === "check" ? fd.has(k) : type === "number" ? Number(fd.get(k) || 0) : type === "date" ? fd.get(k) || null : String(fd.get(k) || "").trim();
      if (coll === "tasks" && !rec.dueDate) rec.dueDate = off(30);
      if (["access"].includes(coll) && !rec.received) rec.received = iso(today);
      if (coll === "incidents" && !rec.discovered) rec.discovered = iso(today);
      const e2 = ui.editing;
      if (e2.id) Object.assign(state[coll].find((x) => x.id === e2.id), rec);
      else state[coll].push({ id: uid(), ...(coll === "assets" ? { answers: {} } : {}), ...(coll === "tasks" ? { done: false, risk: null } : {}), ...rec });
      if (coll === "assets") changedAssets();
      ui.editing = null; commit();
    } else if (f.hasAttribute("data-sign")) {
      state.sra = { completed: iso(today), signedBy: fd.get("by"), assetsChanged: false }; commit();
    } else if (f.hasAttribute("data-details")) {
      state.details = Object.fromEntries(fd); commit(); $("#saved").textContent = "Saved.";
    } else if (f.hasAttribute("data-prepared")) {
      state.prepared = { by: fd.get("by"), date: iso(today) }; commit();
    }
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.add) { ui.editing = { coll: d.add, id: null }; render(); }
    else if (d.edit) { const [coll, id] = d.edit.split(":"); ui.editing = { coll, id }; render(); }
    else if (d.del) { const [coll, id] = d.del.split(":"); if (confirm("Delete this item?")) { state[coll] = state[coll].filter((x) => x.id !== id); if (coll === "assets") changedAssets(); commit(); } }
    else if ("cancel" in d) { ui.editing = null; render(); }
    else if (d.trained) { state.workforce.find((w) => w.id === d.trained).trainedDate = iso(today); commit(); }
    else if (d.fulfil) { const r = state.access.find((x) => x.id === d.fulfil); r.status = "fulfilled"; r.fulfilled = iso(today); commit(); }
    else if (d.risktask) {
      const r = model().risks.find((x) => x.id === d.risktask);
      state.tasks.push({ id: uid(), title: `Fix: ${r.title} (${r.where})`, type: r.source, priority: r.level, dueDate: off(r.level === "High" ? 30 : r.level === "Medium" ? 60 : 90), done: false, risk: r.id }); commit();
    } else if (d.kev) {
      const s = updates.security.find((x) => x.cve === d.kev);
      state.tasks.push({ id: uid(), title: `Patch ${s.vendor} ${s.product} (${s.cve})`, type: "Patch", priority: s.ransomware ? "High" : "Medium", dueDate: off(s.ransomware ? 7 : 14), done: false, risk: "kev:" + s.cve }); commit();
    } else if (d.dl) { const [, sub] = location.hash.slice(1).split("/"); downloadTemplate(T.find((t) => t.id === sub), d.dl); }
    else if (d.adopt) { if (state.adopted[d.adopt]) delete state.adopted[d.adopt]; else state.adopted[d.adopt] = iso(today); commit(); }
    else if (b.id === "live") liveCheck();
    else if (b.id === "export") download(`greenlink-backup-${iso(today)}.json`, new Blob([JSON.stringify(state, null, 1)], { type: "application/json" }));
    else if (b.id === "reset" && confirm("Replace everything with the sample data?")) { state = seedState(); commit(); }
    else if (b.id === "blank" && confirm("Clear everything and start with an empty workspace? Export a backup first if you need one.")) { state = emptyState(); commit(); location.hash = "#sra"; }
  });
  window.addEventListener("hashchange", () => { ui.editing = null; render(); scrollTo(0, 0); });

  render();
  loadUpdates();
})();
