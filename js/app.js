window.startGreenlink = (backend) => {
  "use strict";
  const CLOUD = !!backend, RO = CLOUD && backend.role === "viewer", ADMIN = !CLOUD || backend.role === "admin";
  const S = window.SEED, T = window.TEMPLATES, Q = window.QUESTIONS, TYPES = window.ASSET_TYPES;
  const STORE = "greenlink-grc-v3", OLD = "greenlink-grc-v2";
  const DAY = 864e5;

  /* ================= helpers ================= */
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const TODAY = iso(today);
  const off = (n) => (n === null || n === undefined ? null : iso(new Date(today.getTime() + n * DAY)));
  const parse = (s) => { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => iso(new Date(parse(s).getTime() + n * DAY));
  const until = (s) => Math.round((parse(s) - today) / DAY);
  const ago = (s) => (s ? -until(s) : null);
  const fmt = (s) => (s ? parse(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + "s"}`;
  const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : "#");
  const uid = () => Math.random().toString(36).slice(2, 9);
  const level = (score) => (score >= 15 ? "High" : score >= 8 ? "Medium" : "Low");
  const when = (d) => (d < 0 ? `${plural(-d, "day")} overdue` : d === 0 ? "Due today" : `in ${plural(d, "day")}`);
  const cap = (s) => String(s || "").charAt(0).toUpperCase() + String(s || "").slice(1);
  const val = { yes: 1, unsure: 0.5, review: 0.5, pass: 1 };
  const SZ = () => window.SIZES[state.profile?.size] || window.SIZES.medium;

  /* ================= state (this browser only) ================= */
  const newCollections = () => ({ thirdAccess: [], phishing: [], vulns: [], kevStatus: {}, aiTools: [], irTeam: {}, irChecks: {}, exercises: [], evidence: [], privacy: {} });
  function seedState() {
    return {
      v: 3, profile: { size: S.profile.size, setupDone: false },
      workforce: S.workforce.map((w) => ({ id: uid(), name: w.name, role: w.role, dept: window.DEPT_BY_ROLE[w.role] || "", trainedDate: off(w.trained === null ? null : -w.trained),
        ackDate: S.ackMissing.includes(w.name) ? null : off(w.trained === null ? null : -Math.min(w.trained, 300)), mfa: w.mfa, device: w.device })),
      assets: S.assets.map((a) => ({ id: uid(), ...a, answers: { ...a.answers } })),
      sra: { completed: off(S.sra.completed), signedBy: S.sra.signedBy, assetsChanged: false },
      controlStatus: {},
      tasks: S.tasks.map((t) => ({ id: uid(), title: t.title, type: t.type, priority: t.priority, dueDate: off(t.due), done: !!t.done, risk: null })),
      vendors: S.vendors.map((v) => ({ id: uid(), name: v.name, service: v.service, phi: v.phi, baa: v.baa, signedDate: off(v.signed), expiresDate: off(v.expires), soc2: v.soc2, data: v.data, tier: v.tier, assessed: off(v.assessed), va: { ...v.va } })),
      thirdAccess: S.thirdAccess.map((a) => ({ id: uid(), ...a, lastReview: off(a.lastReview), expires: off(a.expires) })),
      phishing: S.phishing.map((p) => ({ id: uid(), ...p, date: off(p.date) })),
      vulns: S.vulns.map((v) => ({ id: uid(), ...v, found: off(v.found), fixed: off(v.fixed ?? null), until: off(v.until ?? null) })),
      kevStatus: {},
      aiTools: S.aiTools.map((a) => ({ id: uid(), ...a, reviewed: off(a.reviewed) })),
      irTeam: { ...S.irTeam }, irChecks: { ...S.irChecks },
      exercises: S.exercises.map((e) => ({ id: uid(), ...e, date: off(e.date) })),
      evidence: S.evidence.map((e) => ({ id: uid(), ...e, date: off(e.date) })),
      privacy: { p_accounting: "yes", p_complaints: "unsure", p_marketing: "yes", p_amend: "unsure" },
      access: S.accessRequests.map((r) => ({ id: uid(), ref: r.ref, received: off(r.received), channel: r.channel, format: r.format, status: r.status, fulfilled: off(r.fulfilled ?? null) })),
      incidents: S.incidents.map((i) => ({ id: uid(), ...i, discovered: off(i.discovered), notifiedIndividuals: null, notifiedHHS: null })),
      adopted: Object.fromEntries(Object.entries(S.adopted).map(([k, v]) => [k, off(v)])),
      details: { ...S.details }, prepared: null
    };
  }
  function emptyState(size) {
    return { v: 3, profile: { size, setupDone: true }, workforce: [], assets: [], sra: { completed: null, signedBy: "", assetsChanged: false },
      controlStatus: Object.fromEntries(S.controls.filter((c) => c.status).map((c) => [c.id, "review"])), tasks: [], vendors: [], access: [], incidents: [],
      adopted: {}, details: {}, prepared: null, ...newCollections() };
  }
  let state;
  if (CLOUD) state = backend.data && backend.data.v === 3 ? backend.data : { ...seedState(), details: { practice: backend.org.name } };
  else try {
    state = JSON.parse(localStorage.getItem(STORE));
    if (!state || state.v !== 3) {
      const old = JSON.parse(localStorage.getItem(OLD) || "null");
      state = old && old.v === 2
        ? { ...newCollections(), ...old, v: 3, profile: { size: "medium", setupDone: true }, vendors: old.vendors.map((v) => ({ tier: v.phi ? "high" : "low", assessed: null, va: {}, ...v })),
            workforce: old.workforce.map((w) => ({ dept: "", ackDate: null, ...w })) }
        : seedState();
    }
  } catch { state = seedState(); }
  const save = () => { if (CLOUD) { if (!RO) backend.queueSave(state); } else localStorage.setItem(STORE, JSON.stringify(state)); };
  let updates = { regulatory: [], security: [], fetchedAt: null, error: null };
  const ui = { editing: null, onlyMine: true, assessing: null };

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
    const sz = SZ();
    const wf = state.workforce, n = wf.length;
    const trainedOk = (w) => w.trainedDate && ago(w.trainedDate) <= 365;
    const ackOk = (w) => w.ackDate && ago(w.ackDate) <= 365;
    const trained = wf.filter(trainedOk).length, acked = wf.filter(ackOk).length;
    const mfa = wf.filter((w) => w.mfa).length, dev = wf.filter((w) => w.device).length;
    const phiVendors = state.vendors.filter((v) => v.phi);
    const baaOk = (v) => v.baa === "current" && (!v.expiresDate || until(v.expiresDate) >= 0);
    const baaCurrent = phiVendors.filter(baaOk).length;
    const baaSoon = phiVendors.filter((v) => baaOk(v) && v.expiresDate && until(v.expiresDate) <= 60);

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
    const sraAge = state.sra.completed ? ago(state.sra.completed) : null;
    const sraCurrent = sraAge !== null && sraAge <= 365 && !state.sra.assetsChanged && qDone === qTotal && qTotal > 0;

    // vendor security assessments
    const tierW = { critical: 3, high: 2, medium: 1, low: 0.5 };
    const vassess = state.vendors.map((v) => {
      const cadence = sz.vendor[v.tier] || sz.vendor.medium;
      const due = v.assessed ? addDays(v.assessed, cadence) : null;
      const answers = window.VENDOR_QUESTIONS.map((q) => v.va?.[q.id]);
      const no = answers.filter((a) => a === "no").length, un = answers.filter((a) => a === "unsure").length;
      const pts = (no + un * 0.5) * (tierW[v.tier] || 1);
      const result = !v.assessed ? null : pts >= 4 ? "High" : pts >= 2 ? "Medium" : "Low";
      const overdue = v.phi && (!v.assessed || until(due) < 0);
      return { ...v, cadence, due, no, un, result, overdue };
    });
    const phiAssess = vassess.filter((v) => v.phi);

    // third-party access to ePHI
    const tp = state.thirdAccess.map((a) => {
      const reviewDue = a.lastReview ? addDays(a.lastReview, sz.tpReview) : null;
      const issues = [];
      if (!a.mfa) issues.push(["fail", "No MFA"]);
      if (!a.named) issues.push(["fail", "Shared login"]);
      if (!a.lastReview) issues.push(["review", "Never reviewed"]); else if (until(reviewDue) < 0) issues.push(["review", `Review ${plural(-until(reviewDue), "day")} overdue`]);
      if (a.expires && until(a.expires) < 0) issues.push(["fail", "Past end date, still active"]);
      if (!phiVendors.some((v) => v.name === a.vendor && baaOk(v))) issues.push(["review", "No current BAA on file"]);
      return { ...a, reviewDue, issues };
    });

    // phishing simulations
    const phish = [...state.phishing].sort((a, b) => b.date.localeCompare(a.date)).map((p) => ({ ...p, rate: p.sent ? p.clicked / p.sent : 0, rep: p.sent ? p.reported / p.sent : 0 }));
    const lastPhish = phish[0] || null;
    const phishDue = lastPhish ? addDays(lastPhish.date, sz.phish) : null;

    // alerts and vulnerabilities
    const alerts = updates.security.map((s) => ({ ...s, matches: matchAlert(s) }));
    const mine = alerts.filter((s) => s.matches.length);
    const SLA = window.VULN_SLA;
    const vulns = [
      ...mine.map((s) => {
        const st = state.kevStatus[s.cve] || {};
        return { id: "kev:" + s.cve, kev: true, cve: s.cve, title: `${s.vendor} ${s.product} (${s.cve})`, asset: s.matches.join("; "), severity: "Critical",
          source: s.ransomware ? "CISA KEV · used in ransomware" : "CISA KEV · actively exploited", found: s.added, due: addDays(s.added, s.ransomware ? SLA["KEV-ransomware"] : SLA.KEV),
          status: st.status || "open", fixed: st.date, acceptedBy: st.by, until: st.until, ransomware: s.ransomware, link: s.link };
      }),
      ...state.vulns.map((v) => ({ ...v, due: addDays(v.found, SLA[v.severity] || 90) }))
    ].map((v) => ({ ...v, days: until(v.due), late: v.status === "open" && until(v.due) < 0, acceptExpired: v.status === "accepted" && v.until && until(v.until) < 0 }));
    const vOpen = vulns.filter((v) => v.status === "open" || v.acceptExpired), vLate = vOpen.filter((v) => v.late || v.acceptExpired);

    // AI tools
    const ai = state.aiTools.map((t) => {
      const issues = [];
      const phi = t.phi !== "no";
      if (phi && !t.baa) issues.push(["High", t.phi === "unknown" ? "May receive PHI, no BAA" : "Receives PHI without a BAA"]);
      if (phi && !t.enterprise) issues.push(["High", "Personal or free accounts"]);
      if (phi && !t.noTraining) issues.push(["Medium", "Vendor may train AI on your data"]);
      if (!t.approved) issues.push(["Medium", "Not approved (shadow AI)"]);
      if (t.phi === "unknown") issues.push(["Medium", "Unknown whether PHI is entered"]);
      if (!t.reviewed || ago(t.reviewed) > 365) issues.push(["Low", "Not reviewed in the last 12 months"]);
      const lvl = issues.some((x) => x[0] === "High") ? "High" : issues.some((x) => x[0] === "Medium") ? "Medium" : "Low";
      return { ...t, issues, lvl };
    });

    // incident response readiness
    const lastEx = [...state.exercises].sort((a, b) => b.date.localeCompare(a.date))[0] || null;
    const exDue = lastEx ? addDays(lastEx.date, sz.tabletop) : null;
    const exOk = !!lastEx && until(exDue) >= 0;
    const keyRoles = window.IR_ROLES.filter((r) => r.key), rolesFilled = keyRoles.filter((r) => (state.irTeam[r.id] || "").trim()).length;

    // risks from every source
    const sev = { Critical: [4, 5], High: [4, 4], Medium: [3, 3], Low: [2, 2] };
    const risks = [
      ...sraRisks,
      ...phiVendors.filter((v) => !baaOk(v)).map((v) => ({ id: "v-baa:" + v.id, title: "Vendor handles PHI without a current BAA", where: v.name, l: 3, i: 4, source: "Vendors", cfr: "164.308(b)" })),
      ...phiAssess.filter((v) => v.result === "High").map((v) => ({ id: "v-ass:" + v.id, title: "Vendor security assessment found serious gaps", where: v.name, l: 3, i: 4, source: "Vendor assessments", cfr: "164.308(b)" })),
      ...tp.filter((a) => !a.mfa || !a.named).map((a) => ({ id: "tp:" + a.id, title: `Third-party access to ePHI ${!a.mfa ? "without MFA" : "through a shared login"}`, where: `${a.vendor} → ${a.system}`, l: 4, i: 5, source: "Third-party access", cfr: "164.312(d)" })),
      ...ai.filter((t) => t.lvl !== "Low").map((t) => ({ id: "ai:" + t.id, title: `AI tool may expose patient information (${t.issues[0][1]})`, where: t.name, l: t.lvl === "High" ? 4 : 3, i: t.lvl === "High" ? 5 : 3, source: "AI tools", cfr: "164.502(e)" })),
      ...vOpen.filter((v) => v.kev).map((v) => ({ id: "kev:" + v.cve, title: `Actively exploited vulnerability ${v.title}${v.ransomware ? ", used in ransomware" : ""}`, where: v.asset, l: v.ransomware ? 5 : 4, i: v.ransomware ? 5 : 4, source: "Vulnerabilities", cfr: "164.308(a)(5)(ii)(B)" })),
      ...vLate.filter((v) => !v.kev).map((v) => ({ id: "vu:" + v.id, title: `${v.severity} vulnerability past its fix deadline: ${v.title}`, where: v.asset, l: sev[v.severity][0], i: sev[v.severity][1], source: "Vulnerabilities", cfr: "164.308(a)(1)(ii)(B)" })),
      ...(n - trained ? [{ id: "training", title: `${plural(n - trained, "workforce member")} overdue for HIPAA training`, where: "Workforce", l: 3, i: 3, source: "Awareness", cfr: "164.308(a)(5)" }] : []),
      ...(lastPhish && lastPhish.rate > 0.1 ? [{ id: "phish", title: `${Math.round(lastPhish.rate * 100)}% of staff clicked the last phishing test`, where: "Workforce", l: 4, i: 4, source: "Awareness", cfr: "164.308(a)(5)(ii)(A)" }] : []),
      ...(!exOk ? [{ id: "exercise", title: "Incident response plan not exercised on schedule", where: "Incident response", l: 3, i: 4, source: "Incident response", cfr: "164.308(a)(7)(ii)(D)" }] : []),
      ...(accessOverdue.length ? [{ id: "access", title: `${plural(accessOverdue.length, "records request")} past the deadline`, where: "Right of access", l: 4, i: 3, source: "Privacy", cfr: "164.524" }] : [])
    ].map((r) => ({ ...r, score: r.l * r.i, level: level(r.l * r.i), task: state.tasks.find((t) => t.risk === r.id) })).sort((a, b) => b.score - a.score);
    const riskScore = risks.length ? Math.round((risks.reduce((s, r) => s + r.score, 0) / risks.length / 25) * 100) : 0;
    const riskLevel = riskScore >= 60 ? "High" : riskScore >= 35 ? "Medium" : "Low";
    const highUnplanned = risks.filter((r) => r.level === "High" && !r.task);

    // controls
    const status3 = (bad, mid) => (bad ? "fail" : mid ? "review" : "pass");
    const notify = phiAssess.filter((v) => v.va?.va_notify === "yes").length;
    const aiHigh = ai.filter((t) => t.lvl === "High"), aiMed = ai.filter((t) => t.lvl === "Medium");
    const auto = {
      mfa: [mfa === n && n ? "pass" : "fail", `Enforced for ${mfa} of ${n} users`],
      device: [dev === n && n ? "pass" : "review", `${dev} of ${n} devices meet security policy`],
      sra: [sraCurrent ? "pass" : sraAge !== null && sraAge <= 365 ? "review" : "fail", state.sra.completed ? `Signed ${fmt(state.sra.completed)}${state.sra.assetsChanged ? ", changed since sign-off" : ""}` : "Never signed"],
      training: [trained === n && n ? "pass" : trained / (n || 1) >= 0.9 ? "review" : "fail", `${trained} of ${n} workforce members current`],
      baa: [baaCurrent === phiVendors.length ? "pass" : "fail", `${baaCurrent} of ${phiVendors.length} PHI vendors have a current BAA`],
      irp: [state.adopted.irp && state.adopted.breach ? "pass" : "fail", state.adopted.irp && state.adopted.breach ? "Incident response and breach policies adopted" : "Adopt the incident response plan and breach policy templates"],
      officers: [state.details.privacy && state.details.security ? "pass" : "fail", state.details.privacy && state.details.security ? `Privacy: ${state.details.privacy} · Security: ${state.details.security}` : "Name both officers in Settings"],
      access: [accessOverdue.length ? "fail" : "pass", accessOverdue.length ? `${plural(accessOverdue.length, "request")} overdue` : `${accessOpen.length} open, none overdue`],
      inventory: [!state.assets.length ? "fail" : qDone === qTotal ? "pass" : "review", `${plural(state.assets.length, "system")} listed in the risk analysis`],
      vendorNotify: [!phiAssess.length ? "review" : status3(notify === 0, notify < phiAssess.length), `${notify} of ${phiAssess.length} PHI vendors must notify you of incidents`],
      vassess: [status3(phiAssess.some((v) => v.overdue && v.tier === "critical"), phiAssess.some((v) => v.overdue)), `${phiAssess.filter((v) => !v.overdue).length} of ${phiAssess.length} PHI vendors assessed on schedule`],
      tpaccess: [!tp.length ? "review" : status3(tp.some((a) => a.issues.some((x) => x[0] === "fail")), tp.some((a) => a.issues.length)), tp.length ? `${tp.filter((a) => !a.issues.length).length} of ${tp.length} vendor connections fully controlled` : "No third-party access listed"],
      vulns: [status3(vLate.some((v) => v.severity === "Critical"), vLate.length), `${vOpen.length} open · ${vLate.length} past deadline`],
      exercise: [exOk ? "pass" : "fail", lastEx ? `Last exercise ${fmt(lastEx.date)} (every ${sz.tabletop} days for your size)` : "No exercise recorded"],
      phishing: [!lastPhish || until(phishDue) < 0 ? "fail" : lastPhish.rate <= 0.05 ? "pass" : "review", lastPhish ? `Last test ${fmt(lastPhish.date)}: ${Math.round(lastPhish.rate * 100)}% clicked` : "No phishing test recorded"],
      ai: [!ai.length ? "review" : status3(aiHigh.length, aiMed.length), ai.length ? `${aiHigh.length} high-risk and ${aiMed.length} medium-risk AI tools` : "No AI tools listed"]
    };
    const controls = S.controls.map((c) => {
      let r;
      if (c.auto) { const [status, detail] = auto[c.auto]; r = { ...c, status, detail, source: "Calculated" }; }
      else if (c.fromQ) {
        const rel = state.assets.filter((a) => (!c.types || c.types.includes(a.type)) && a.answers[c.fromQ]);
        const no = rel.filter((a) => a.answers[c.fromQ] === "no"), un = rel.filter((a) => a.answers[c.fromQ] === "unsure");
        const status = !rel.length ? "review" : no.length ? "fail" : un.length ? "review" : "pass";
        const detail = !rel.length ? "Not assessed yet" : no.length ? `No: ${no.map((a) => a.name).join(", ")}` : un.length ? `Unsure: ${un.map((a) => a.name).join(", ")}` : `Yes on all ${rel.length} assets`;
        r = { ...c, status, detail, source: "Risk analysis" };
      } else r = { ...c, status: state.controlStatus[c.id] || c.status, source: "Manual" };
      r.safeguard = ["Administrative", "Vendors"].includes(c.area) ? "Administrative" : c.area === "Physical" ? "Physical" : c.area === "Privacy" ? "Privacy" : "Technical";
      r.cpgs = (c.cpg || "").split(",").filter(Boolean);
      return r;
    });
    const C = (id) => controls.find((x) => x.id === id);
    const secControls = controls.filter((c) => c.safeguard !== "Privacy");
    const cnt = (s, list = secControls) => list.filter((c) => c.status === s).length;
    const goals = [...window.CPGS.map((g) => ({ ...g, kind: "Essential" })), ...(sz.enhanced ? window.CPGS_ENHANCED.map((g) => ({ ...g, kind: "Enhanced" })) : [])].map((g) => {
      const cs = controls.filter((c) => c.cpgs.includes(g.id)), p = cs.filter((c) => c.status === "pass").length;
      return { ...g, controls: cs, status: cs.length && p === cs.length ? "pass" : p ? "review" : "fail" };
    });

    const tasks = state.tasks.map((t) => ({ ...t, days: until(t.dueDate), overdue: !t.done && until(t.dueDate) < 0 })).sort((a, b) => a.done - b.done || a.dueDate.localeCompare(b.dueDate));
    const open = tasks.filter((t) => !t.done);
    const tmpl = T.map((t) => ({ ...t, ...templateStatus(t) }));

    // Privacy Rule checklist
    const privAuto = {
      npp: state.adopted.npp ? "yes" : "no", access: accessOverdue.length ? "no" : state.adopted["access-procedure"] ? "yes" : "unsure",
      minimum: state.adopted.minimum ? "yes" : "no", authorization: state.adopted.authorization ? "yes" : "no",
      training: trained === n && n ? "yes" : trained / (n || 1) >= 0.9 ? "unsure" : "no", sanctions: state.adopted.sanctions ? "yes" : "no",
      tracking: { pass: "yes", review: "unsure", fail: "no" }[C("C25").status],
      rule: tmpl.some((t) => t.rule.includes("privacy") && t.reviewBecause.length && state.adopted[t.id]) ? "no" : tmpl.some((t) => t.rule.includes("privacy") && t.reviewBecause.length) ? "unsure" : "yes"
    };
    const privacy = window.PRIVACY_CHECKS.map((p) => ({ ...p, ans: p.auto ? privAuto[p.auto] : state.privacy[p.id] }));

    const irItems = [
      { q: "Incident response plan adopted", ok: state.adopted.irp ? "yes" : "no", href: "templates/irp" },
      { q: "Breach notification policy adopted", ok: state.adopted.breach ? "yes" : "no", href: "templates/breach" },
      { q: `Key incident roles named (${rolesFilled} of ${keyRoles.length})`, ok: rolesFilled === keyRoles.length ? "yes" : rolesFilled >= keyRoles.length - 2 ? "unsure" : "no" },
      { q: `Tabletop exercise in the last ${sz.tabletop} days`, ok: exOk ? "yes" : "no" },
      ...window.IR_CHECKS.map((c) => ({ q: c.q, ok: state.irChecks[c.id], id: c.id }))
    ];

    const base = { sz, n, mfa, dev, trained, acked, trainedOk, ackOk, phiVendors, baaOk, baaCurrent, baaSoon, access, accessOpen, accessOverdue, accessClosed, onTime, incidents,
      qTotal, qDone, sraAge, sraCurrent, vassess, phiAssess, tp, phish, lastPhish, phishDue, alerts, mine, vulns, vOpen, vLate, ai, lastEx, exDue, exOk, rolesFilled, keyRoles,
      risks, riskScore, riskLevel, highUnplanned, controls, C, secControls, pass: cnt("pass"), review: cnt("review"), fail: cnt("fail"),
      score: pct(cnt("pass"), secControls.length), goals, tasks, open, overdue: open.filter((t) => t.overdue), tmpl, privacy, irItems };
    base.audit = audit(base);
    base.readiness = Math.round(base.audit.reduce((s, a) => s + (a.status === "Ready" ? 1 : a.status === "Partial" ? 0.5 : 0), 0) / base.audit.length * 100);
    base.areas = areas(base);
    base.health = Math.round(base.areas.reduce((s, a) => s + a.score, 0) / base.areas.length);
    base.steps = steps(base);
    base.deadlines = deadlines(base);
    return base;
  }

  function templateStatus(t) {
    const rules = t.rule.split(",");
    const hits = updates.regulatory.filter((u) => u.affects.some((a) => rules.includes(a)) && u.date > t.lastReviewed);
    return { reviewBecause: hits.filter((u) => u.type === "Rule"), watch: hits.filter((u) => u.type === "Proposed Rule") };
  }

  /* ---------- the 11 HIPAA program areas ---------- */
  const avg = (xs) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 100) : 0);
  function areas(m) {
    const A = (id, name, href, score, metric, issue) => ({ id, name, href, score, metric, issue, status: score >= 85 ? "good" : score >= 60 ? "work" : "risk" });
    const fails = (list) => list.filter((c) => c.status !== "pass").sort((a, b) => (b.status === "fail") - (a.status === "fail"));
    const secIssue = fails(m.secControls)[0];
    const privBad = m.privacy.filter((p) => p.ans !== "yes");
    const rw = m.areasRansom = [
      ["MFA on email", m.C("C01").status === "pass" && state.assets.filter((a) => a.type === "email").every((a) => a.answers.q_mfa === "yes") ? "pass" : "fail", "sra"],
      ["MFA on remote access", m.C("C17").status, "sra"], ["Offline, tested backups", m.C("C14").status, "sra"],
      ["Endpoint detection (EDR) on computers", m.C("C09").status, "sra"], ["Patching on schedule", m.C("C08").status, "sra"],
      ["No open ransomware-linked vulnerabilities", m.vOpen.some((v) => v.ransomware) ? "fail" : "pass", "vulns"],
      ["Separate admin accounts", m.C("C05").status, "security"], ["Network segmentation", m.C("C18").status, "security"],
      ["Email filtering and DMARC", m.C("C11").status === "pass" && m.C("C12").status === "pass" ? "pass" : "review", "security"],
      ["Phishing click rate under 5%", m.C("C35").status, "workforce"], ["Ransomware playbook and IR exercise", state.irChecks.ir_ransom === "yes" && m.exOk ? "pass" : m.exOk || state.irChecks.ir_ransom === "yes" ? "review" : "fail", "ir"],
      ["Third-party remote access protected", m.C("C30").status, "tpaccess"]
    ].map(([name, status, href]) => ({ name, status, href }));
    const tpBad = m.tp.filter((a) => a.issues.length);
    const vaBad = m.phiAssess.filter((v) => v.overdue || v.result === "High");
    const aiBad = m.ai.filter((t) => t.lvl !== "Low");
    const phishScore = !m.lastPhish ? 0 : Math.max(0, Math.min(1, (0.3 - m.lastPhish.rate) / 0.25)) * (until(m.phishDue) < 0 ? 0.5 : 1);
    const vScore = !state.assets.length ? 0 : !m.vulns.length ? 1 : 1 - m.vLate.length / Math.max(m.vOpen.length, 1) * (m.vOpen.length ? 1 : 0);
    const auditBad = m.audit.filter((a) => a.status !== "Ready");
    return [
      A("security", "Security Rule", "security", avg(m.secControls.map((c) => val[c.status] || 0)), `${m.pass} of ${m.secControls.length} safeguards in place`, secIssue ? `${secIssue.name}: ${secIssue.detail}` : "All safeguards in place"),
      A("privacy", "Privacy Rule", "privacy", avg(m.privacy.map((p) => val[p.ans] || 0)), `${m.privacy.filter((p) => p.ans === "yes").length} of ${m.privacy.length} requirements met`, privBad[0] ? privBad[0].q : "All requirements met"),
      A("baa", "BAA management", "vendors", m.phiVendors.length ? pct(m.baaCurrent, m.phiVendors.length) : 0, `${m.baaCurrent} of ${m.phiVendors.length} PHI vendors covered`, !m.phiVendors.length ? "List the vendors that handle PHI" : m.phiVendors.filter((v) => !m.baaOk(v)).map((v) => v.name).join(", ") || (m.baaSoon.length ? `${plural(m.baaSoon.length, "BAA")} renew within 60 days` : "All BAAs current")),
      A("vassess", "Vendor security assessments", "vassess", m.phiAssess.length ? pct(m.phiAssess.length - vaBad.length, m.phiAssess.length) : 0, `${m.phiAssess.filter((v) => !v.overdue).length} of ${m.phiAssess.length} assessed on schedule`, !m.phiAssess.length ? "List the vendors that handle PHI" : vaBad[0] ? `${vaBad[0].name}: ${vaBad[0].overdue ? (vaBad[0].assessed ? "reassessment overdue" : "never assessed") : "serious gaps found"}` : "All on schedule"),
      A("tpaccess", "Third-party ePHI access", "tpaccess", m.tp.length ? pct(m.tp.length - tpBad.length, m.tp.length) : 0, `${plural(m.tp.length, "vendor connection")} · ${m.tp.filter((a) => !a.mfa).length} without MFA`, tpBad[0] ? `${tpBad[0].vendor}: ${tpBad[0].issues.map((x) => x[1]).join(", ")}` : m.tp.length ? "All connections controlled" : "List every vendor that can reach ePHI"),
      A("ransomware", "Ransomware & phishing exposure", "ransomware", avg(rw.map((r) => val[r.status] || 0)), `${rw.filter((r) => r.status === "pass").length} of ${rw.length} defenses in place`, (rw.find((r) => r.status === "fail") || rw.find((r) => r.status !== "pass") || { name: "All defenses in place" }).name),
      A("vulns", "Vulnerability management", "vulns", Math.round(vScore * 100), `${m.vOpen.length} open · ${m.vLate.length} past deadline`, !state.assets.length ? "List your systems in the risk analysis so alerts can be matched" : m.vLate[0] ? `${m.vLate[0].title} (${m.vLate[0].severity})` : "Nothing past its deadline"),
      A("awareness", "Employee security awareness", "workforce", Math.round(((m.n ? m.trained / m.n : 0) + (m.n ? m.acked / m.n : 0) + phishScore) / 3 * 100), `${pct(m.trained, m.n)}% trained · ${pct(m.acked, m.n)}% acknowledged policies`, m.lastPhish ? `Last phishing test: ${Math.round(m.lastPhish.rate * 100)}% clicked` : "No phishing test recorded"),
      A("ir", "Incident response planning", "ir", avg(m.irItems.map((x) => val[x.ok] || 0)), `${m.irItems.filter((x) => x.ok === "yes").length} of ${m.irItems.length} readiness checks`, (m.irItems.find((x) => x.ok !== "yes") || { q: "Ready" }).q),
      A("ai", "AI tools & patient data", "ai", m.ai.length ? Math.round((pct(m.ai.length - aiBad.length, m.ai.length) * 0.8) + (state.adopted["ai-policy"] ? 20 : 0)) : 0, `${plural(m.ai.length, "tool")} · ${m.ai.filter((t) => t.lvl === "High").length} high risk`, aiBad[0] ? `${aiBad[0].name}: ${aiBad[0].issues[0][1]}` : !state.adopted["ai-policy"] ? "Adopt the AI acceptable use policy" : m.ai.length ? "All tools approved and covered" : "List the AI tools staff use"),
      A("audit", "Audit preparation & evidence", "audit", m.readiness, `${m.audit.filter((a) => a.status === "Ready").length} of ${m.audit.length} audit requests ready`, auditBad[0] ? `${auditBad[0].item}: ${auditBad[0].status === "Partial" ? (auditBad[0].ready ? "evidence missing or older than 12 months" : "records incomplete") : "not started"}` : "Audit ready")
    ];
  }

  // The guided path: what OCR investigates first, then what attackers exploit most.
  function steps(m) {
    const notCurrent = m.phiVendors.filter((v) => !m.baaOk(v)).length;
    const aiHigh = m.ai.filter((t) => t.lvl === "High");
    const tpBad = m.tp.filter((a) => !a.mfa || !a.named);
    const exploited = m.vOpen.filter((v) => v.kev);
    const vaLate = m.phiAssess.filter((v) => v.overdue);
    const evGap = m.audit.filter((a) => a.ready && !a.evCurrent);
    return [
      { done: m.sraCurrent, text: m.sraCurrent ? `Risk analysis signed ${fmt(state.sra.completed)}` : m.qDone < m.qTotal ? `Finish your risk analysis (${m.qDone} of ${m.qTotal} questions), then sign it` : "Sign your risk analysis", href: "sra", why: "The #1 finding in OCR settlements" },
      { done: !m.highUnplanned.length, text: m.highUnplanned.length ? `Plan fixes for ${plural(m.highUnplanned.length, "high risk")}` : "Every high risk has a remediation task", href: "risks", why: "Your risk management plan" },
      { done: !exploited.length, text: exploited.length ? `Patch ${exploited.length} actively exploited ${exploited.length === 1 ? "vulnerability" : "vulnerabilities"} in your systems` : "No exploited vulnerabilities open", href: "vulns", why: "Attackers are using these right now" },
      { done: !aiHigh.length, text: aiHigh.length ? `Stop PHI going into ${plural(aiHigh.length, "AI tool")} without a BAA` : "AI tools that touch PHI are covered", href: "ai", why: "An unapproved AI tool is an impermissible disclosure" },
      { done: !tpBad.length, text: tpBad.length ? `Require MFA and named logins for ${plural(tpBad.length, "vendor connection")}` : "Vendor access to ePHI is protected", href: "tpaccess", why: "Vendor remote access is a top ransomware entry point" },
      { done: !notCurrent, text: notCurrent ? `Get current BAAs from ${plural(notCurrent, "vendor")}` : "All PHI vendors have current BAAs", href: "vendors", why: "Missing BAAs expose both you and the vendor" },
      { done: !m.accessOverdue.length && !!state.adopted["access-procedure"], text: m.accessOverdue.length ? `Answer ${plural(m.accessOverdue.length, "overdue records request")}` : !state.adopted["access-procedure"] ? "Adopt the Right of Access procedure" : "Records requests are on time", href: m.accessOverdue.length ? "access" : "templates/access-procedure", why: "OCR's most frequent enforcement action" },
      { done: m.trained === m.n && m.n > 0, text: m.trained === m.n ? "All workforce training is current" : `Train ${plural(m.n - m.trained, "workforce member")} who are overdue`, href: "workforce", why: "Annual training is required" },
      { done: m.exOk, text: m.exOk ? "Incident response exercise on schedule" : "Run an incident response tabletop exercise", href: "ir", why: "Proves your plan works before a real attack" },
      { done: !vaLate.length, text: vaLate.length ? `Assess ${plural(vaLate.length, "PHI vendor")} that are due` : "Vendor assessments on schedule", href: "vassess", why: "Vendors cause a large share of healthcare breaches" },
      { done: !evGap.length, text: evGap.length ? `Attach current evidence for ${plural(evGap.length, "audit item")}` : "Evidence is current for completed items", href: "audit", why: "Auditors ask for documents, not dashboards" }
    ];
  }

  // What OCR typically asks for, with the evidence on file for each.
  function audit(m) {
    const req = ["npp", "sra", "rmp", "irp", "breach", "access", "mfa", "sanctions", "training", "contingency", "media", "encryption", "audit", "access-procedure", "baa", "minimum"];
    const adoptedReq = req.filter((id) => state.adopted[id]);
    const C = m.C;
    const items = [
      ["sra", "Security risk analysis", m.sraCurrent, state.sra.completed ? `Signed ${fmt(state.sra.completed)} by ${state.sra.signedBy || "—"} · ${state.assets.length} systems · ${m.qDone}/${m.qTotal} questions` : "Not completed", "sra"],
      ["rmp", "Risk management plan", !m.highUnplanned.length, `${m.risks.length} risks · ${m.risks.filter((r) => r.task).length} with tasks · ${m.overdue.length} tasks overdue`, "risks"],
      ["policies", "Written policies and procedures", adoptedReq.length === req.length, `${adoptedReq.length} of ${req.length} core policies adopted`, "templates"],
      ["officers", "Privacy and Security Officer designation", C("C23").status === "pass", C("C23").detail, "settings"],
      ["training", "Workforce training and policy acknowledgments", m.trained === m.n && m.acked === m.n && m.n > 0, `${m.trained} of ${m.n} trained · ${m.acked} of ${m.n} acknowledged policies`, "workforce"],
      ["phishing", "Security awareness testing (phishing)", C("C35").status === "pass", C("C35").detail, "workforce"],
      ["sanctions", "Sanctions policy", !!state.adopted.sanctions, state.adopted.sanctions ? `Adopted ${fmt(state.adopted.sanctions)}` : "Not adopted", "templates/sanctions"],
      ["baa", "Business associate agreements", m.baaCurrent === m.phiVendors.length, `${m.baaCurrent} of ${m.phiVendors.length} PHI vendors current`, "vendors"],
      ["vassess", "Vendor security assessments", C("C29").status === "pass", C("C29").detail, "vassess"],
      ["tpaccess", "Third-party access reviews", C("C30").status === "pass", C("C30").detail, "tpaccess"],
      ["vulns", "Vulnerability management records", C("C31").status === "pass", C("C31").detail, "vulns"],
      ["ir", "Incident response plan and exercise", C("C22").status === "pass" && m.exOk, `${C("C22").detail} · ${C("C34").detail}`, "ir"],
      ["incidents", "Security incident and breach log", !!state.adopted.breach && !m.incidents.some((i) => i.deadlines.some((d) => !d.done && until(d.due) < 0)), `${m.incidents.length} incidents · ${m.incidents.filter((i) => i.breach).length} breaches`, "ir"],
      ["access", "Right of access request log", !m.accessOverdue.length && m.access.length > 0, `${m.access.length} requests · ${m.onTime} of ${m.accessClosed.length} closed on time`, "access"],
      ["contingency", "Contingency plan and backup testing", !!state.adopted.contingency && C("C14").status === "pass", `${state.adopted.contingency ? "Plan adopted" : "Plan not adopted"} · Backups: ${C("C14").detail}`, "sra"],
      ["npp", "Notice of Privacy Practices", !!state.adopted.npp, state.adopted.npp ? `Adopted ${fmt(state.adopted.npp)}` : "Not adopted", "privacy"],
      ["tracking", "Website tracking technology review", C("C25").status === "pass", C("C25").detail, "privacy"],
      ["ai", "AI tools inventory and policy", C("C36").status === "pass" && !!state.adopted["ai-policy"], `${C("C36").detail} · policy ${state.adopted["ai-policy"] ? "adopted" : "not adopted"}`, "ai"]
    ];
    return items.map(([id, item, ready, detail, href]) => {
      const ev = state.evidence.filter((e) => e.item === id);
      const evCurrent = ev.some((e) => e.date && ago(e.date) <= 365);
      return { id, item, ready, detail, href, ev, evCurrent, status: ready && evCurrent ? "Ready" : ready || evCurrent ? "Partial" : "Gap" };
    });
  }

  // Every dated obligation in one list.
  function deadlines(m) {
    const d = [];
    m.open.forEach((t) => d.push({ title: t.title, date: t.dueDate, href: "risks" }));
    m.accessOpen.forEach((r) => d.push({ title: `Records request ${r.ref} due`, date: r.due, href: "access" }));
    m.incidents.forEach((i) => i.deadlines.filter((x) => !x.done).forEach((x) => d.push({ title: `${x.who}: ${i.title}`, date: x.due, href: "ir" })));
    m.phiVendors.filter((v) => v.expiresDate).forEach((v) => d.push({ title: `BAA renewal: ${v.name}`, date: v.expiresDate, href: "vendors" }));
    m.phiAssess.filter((v) => v.due).forEach((v) => d.push({ title: `Vendor reassessment: ${v.name}`, date: v.due, href: "vassess" }));
    m.tp.filter((a) => a.reviewDue).forEach((a) => d.push({ title: `Access review: ${a.vendor}`, date: a.reviewDue, href: "tpaccess" }));
    m.vOpen.forEach((v) => d.push({ title: `Fix: ${v.title}`, date: v.due, href: "vulns" }));
    if (m.exDue) d.push({ title: "Incident response exercise due", date: m.exDue, href: "ir" });
    if (m.phishDue) d.push({ title: "Phishing simulation due", date: m.phishDue, href: "workforce" });
    if (state.sra.completed) d.push({ title: "Annual risk analysis due", date: addDays(state.sra.completed, 365), href: "sra" });
    return d.sort((a, b) => a.date.localeCompare(b.date));
  }

  /* ================= UI pieces ================= */
  const BADGES = { pass: ["ok", "Pass"], review: ["warn", "Review"], fail: ["bad", "Fail"], High: ["bad", "High"], Medium: ["warn", "Medium"], Low: ["ok", "Low"], Critical: ["bad", "Critical"],
    current: ["ok", "Current"], expired: ["bad", "Expired"], missing: ["bad", "Missing"], "n/a": ["muted", "Not needed"], yes: ["ok", "Yes"], no: ["bad", "No"], unsure: ["warn", "Unsure"], unknown: ["warn", "Unknown"],
    good: ["ok", "On track"], work: ["warn", "Needs work"], risk: ["bad", "At risk"], Ready: ["ok", "Ready"], Partial: ["warn", "Partial"], Gap: ["bad", "Gap"],
    open: ["warn", "Open"], fixed: ["ok", "Fixed"], accepted: ["muted", "Risk accepted"] };
  const badge = (s, label) => { const [c, l] = BADGES[s] || ["muted", s]; return `<span class="badge ${c}">${esc(label || l)}</span>`; };
  const dayBadge = (d, done) => `<span class="badge ${done ? "ok" : d < 0 ? "bad" : d <= 7 ? "warn" : "muted"}">${done ? "Done" : when(d)}</span>`;
  const card = (title, body, cls = "") => `<section class="card ${cls}"><h2>${title}</h2>${body}</section>`;
  const more = (h, t) => `<a class="more" href="#${h}">${t} →</a>`;
  const actions = (coll, id) => `<span class="row-actions"><button class="link" data-edit="${coll}:${id}">Edit</button><button class="link red" data-del="${coll}:${id}">Delete</button></span>`;
  const addBtn = (coll, label) => `<button class="btn small" data-add="${coll}">+ ${label}</button>`;
  const empty = (txt) => `<p class="muted">${txt}</p>`;
  const seg = (attr, v) => `<div class="seg">${["yes", "no", "unsure"].map((x) => `<label class="${v === x ? "on " + x : ""}"><input type="radio" name="${attr}" data-seg="${attr}" value="${x}" ${v === x ? "checked" : ""}>${cap(x)}</label>`).join("")}</div>`;
  const meter = (n) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, n))}%"></i></div>`;
  const deptCol = () => SZ().depts;
  function head(title, m, areaId, intro, good) {
    const a = areaId && m.areas.find((x) => x.id === areaId);
    return `<div class="phead"><div><h1>${title}</h1><p class="lead">${intro}</p></div>${a ? `<div class="pscore ${a.status}"><strong>${a.score}%</strong>${badge(a.status)}<small>${esc(a.metric)}</small></div>` : ""}</div>
      ${good ? `<details class="good"><summary>What good looks like</summary><ul>${good.map((g) => `<li>${g}</li>`).join("")}</ul></details>` : ""}`;
  }

  /* ---------- generic add/edit form ---------- */
  const opt = (arr) => arr.map((x) => (Array.isArray(x) ? x : [x, x]));
  const AUDIT_ITEMS = [["sra", "Security risk analysis"], ["rmp", "Risk management plan"], ["policies", "Written policies and procedures"], ["officers", "Privacy and Security Officer designation"], ["training", "Workforce training and policy acknowledgments"], ["phishing", "Security awareness testing (phishing)"], ["sanctions", "Sanctions policy"], ["baa", "Business associate agreements"], ["vassess", "Vendor security assessments"], ["tpaccess", "Third-party access reviews"], ["vulns", "Vulnerability management records"], ["ir", "Incident response plan and exercise"], ["incidents", "Security incident and breach log"], ["access", "Right of access request log"], ["contingency", "Contingency plan and backup testing"], ["npp", "Notice of Privacy Practices"], ["tracking", "Website tracking technology review"], ["ai", "AI tools inventory and policy"]];
  const FIELDS = () => ({
    workforce: [["name", "Name", "text"], ["role", "Role", "text"], ["dept", "Department", "text"], ["trainedDate", "Last HIPAA training", "date"], ["ackDate", "Policies acknowledged on", "date"], ["mfa", "MFA enabled", "check"], ["device", "Device meets policy", "check"]],
    vendors: [["name", "Vendor", "text"], ["service", "Service", "text"], ["data", "PHI they handle", "text"], ["phi", "Handles PHI", "check"], ["tier", "Risk tier", "select", opt([["critical", "Critical (core systems, large PHI volume)"], ["high", "High"], ["medium", "Medium"], ["low", "Low"]])], ["baa", "BAA status", "select", opt([["current", "Current"], ["missing", "Missing"], ["expired", "Expired"], ["n/a", "Not needed"]])], ["signedDate", "BAA signed", "date"], ["expiresDate", "BAA expires / renews", "date"], ["soc2", "SOC 2 / HITRUST report on file", "check"]],
    tasks: [["title", "Task", "text"], ["type", "Type", "text"], ["priority", "Priority", "select", opt(["High", "Medium", "Low"])], ["dueDate", "Due date", "date"]],
    access: [["ref", "Request number (no patient names)", "text"], ["received", "Date received", "date"], ["channel", "How received", "select", opt(["In person", "Phone", "Mail", "Email", "Patient portal", "Fax"])], ["format", "Format requested", "select", opt(["Electronic", "Paper", "Send to third party"])], ["status", "Status", "select", opt([["open", "Open"], ["extended", "Extended (written notice sent)"], ["fulfilled", "Fulfilled"], ["denied", "Denied in writing"]])], ["fulfilled", "Date fulfilled / denied", "date"]],
    incidents: [["title", "What happened (no patient names)", "text"], ["discovered", "Date discovered", "date"], ["type", "Type", "select", opt(["Phishing", "Ransomware / malware", "Lost or stolen device", "Misdirected communication", "Unauthorized access", "Vendor incident", "AI tool disclosure", "Other"])], ["phi", "PHI involved", "check"], ["individuals", "Number of individuals", "number"],
      ["f1", "1. Nature and extent of PHI", "select", opt([["low", "Low risk"], ["high", "High risk"]])], ["f2", "2. Who received it", "select", opt([["low", "Low risk (e.g. another covered entity)"], ["high", "High risk"]])], ["f3", "3. Was it actually viewed or acquired", "select", opt([["low", "No / unlikely"], ["high", "Yes / unknown"]])], ["f4", "4. Risk mitigated", "select", opt([["low", "Yes (e.g. written assurance of destruction)"], ["high", "No"]])],
      ["notifiedIndividuals", "Individuals notified on", "date"], ["notifiedHHS", "HHS notified on", "date"], ["notes", "Notes", "text"]],
    assets: [["name", "Name", "text"], ["type", "Type", "select", Object.entries(TYPES)], ["stack", "Software / products (comma-separated, e.g. Microsoft Windows 11, Google Chrome)", "text"]],
    thirdAccess: [["vendor", "Vendor or contractor", "text"], ["system", "System they reach", "text"], ["method", "How they connect", "select", opt(["Vendor remote support tool", "VPN", "Remote desktop", "API / interface", "Direct EHR login", "On-site", "Other"])], ["accounts", "Number of accounts", "number"], ["purpose", "Why they need access", "text"], ["mfa", "MFA required", "check"], ["named", "Named accounts (no shared logins)", "check"], ["lastReview", "Last access review", "date"], ["expires", "Access ends on", "date"]],
    phishing: [["name", "Campaign name", "text"], ["date", "Date sent", "date"], ["sent", "Emails sent", "number"], ["clicked", "People who clicked", "number"], ["creds", "People who entered a password", "number"], ["reported", "People who reported it", "number"]],
    vulns: [["title", "Finding", "text"], ["asset", "Affected system", "text"], ["severity", "Severity", "select", opt(["Critical", "High", "Medium", "Low"])], ["source", "Found by", "select", opt(["Vulnerability scan", "Penetration test", "Vendor advisory", "Audit", "Staff report", "Other"])], ["found", "Date found", "date"], ["status", "Status", "select", opt([["open", "Open"], ["fixed", "Fixed"], ["accepted", "Risk accepted"]])], ["fixed", "Date fixed", "date"], ["acceptedBy", "Accepted by (if accepted)", "text"], ["until", "Acceptance expires", "date"], ["notes", "Notes / compensating controls", "text"]],
    aiTools: [["name", "AI tool", "text"], ["vendor", "Vendor", "text"], ["use", "What staff use it for", "text"], ["dept", "Departments", "text"], ["phi", "Does PHI go into it?", "select", opt([["yes", "Yes"], ["no", "No"], ["unknown", "Unknown"]])], ["baa", "BAA signed with the vendor", "check"], ["enterprise", "Organization (enterprise) accounts only", "check"], ["noTraining", "Vendor does not train AI on your data", "check"], ["approved", "Approved by Security Officer", "check"], ["reviewed", "Last reviewed", "date"]],
    exercises: [["date", "Date", "date"], ["scenario", "Scenario", "text"], ["participants", "Participants", "text"], ["lessons", "Gaps found and fixes", "text"]],
    evidence: [["item", "Audit item", "select", AUDIT_ITEMS], ["title", "Document", "text"], ["location", "Where it is kept (folder path or https link)", "text"], ["owner", "Owner", "text"], ["date", "Document date", "date"]]
  });
  function form(coll) {
    const e = ui.editing; if (!e || e.coll !== coll) return "";
    const item = e.id ? state[coll].find((x) => x.id === e.id) || {} : e.preset || {};
    return `<form class="form edit" data-form="${coll}">${FIELDS()[coll].map(([k, label, type, options]) => {
      const v = item[k];
      if (type === "check") return `<label class="chk"><input type="checkbox" name="${k}" ${v ? "checked" : ""}> ${esc(label)}</label>`;
      if (type === "select") return `<label>${esc(label)}<select name="${k}">${options.map(([val, l]) => `<option value="${esc(val)}" ${v === val ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
      return `<label>${esc(label)}<input type="${type}" name="${k}" value="${esc(v ?? "")}" ${["name", "title", "ref", "vendor"].includes(k) ? "required" : ""}></label>`;
    }).join("")}<div class="actions"><button class="btn">${e.id ? "Save" : "Add"}</button><button type="button" class="btn ghost" data-cancel>Cancel</button></div></form>`;
  }

  function md(text) {
    const lines = esc(text).split("\n"), out = [];
    let list = null, table = null;
    const inline = (s) => s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    const close = () => { if (list) { out.push(`</${list}>`); list = null; } if (table) { out.push("</tbody></table>"); table = null; } };
    for (const raw of lines) {
      const l = raw.trimEnd(); let mm;
      if (/^\|/.test(l)) {
        if (/^\|[\s|-]+\|$/.test(l)) continue;
        const cells = l.slice(1, -1).split("|").map((c) => inline(c.trim()));
        if (!table) { close(); out.push(`<table><thead><tr>${cells.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>`); table = true; }
        else out.push(`<tr>${cells.map((c) => `<td>${c || "&nbsp;"}</td>`).join("")}</tr>`);
        continue;
      }
      if (table) close();
      if ((mm = l.match(/^(#{1,2}) (.*)/))) { close(); out.push(`<h${mm[1].length + 1}>${inline(mm[2])}</h${mm[1].length + 1}>`); }
      else if ((mm = l.match(/^- (.*)/))) { if (list !== "ul") { close(); out.push("<ul>"); list = "ul"; } out.push(`<li>${inline(mm[1])}</li>`); }
      else if ((mm = l.match(/^\d+\. (.*)/))) { if (list !== "ol") { close(); out.push("<ol>"); list = "ol"; } out.push(`<li>${inline(mm[1])}</li>`); }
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
  const orgName = () => state.details.practice || (state.workforce.length || state.assets.length ? S.practice.name : "Your organization");

  /* ================= views ================= */
  const views = {
    waiting() {
      return `<div class="setup"><h1>Almost ready</h1><p class="lead">An admin at ${esc(backend.org.name)} needs to finish setting up the workspace. Check back soon.</p></div>`;
    },

    setup() {
      const cur = state.profile.size || "medium";
      return `<div class="setup"><h1>Welcome to Greenlink CyberGRC</h1>
      <p class="lead">Three quick choices set up your HIPAA program. You can change all of them later in Settings.</p>
      <form data-setup class="setup-form">
        <h2>1. How large is your organization?</h2>
        <div class="sizes">${Object.entries(window.SIZES).map(([k, s]) => `<label class="size ${k === cur ? "on" : ""}"><input type="radio" name="size" value="${k}" ${k === cur ? "checked" : ""}><b>${s.label}</b><span>${esc(s.who)}</span>
          <small>Vendor access reviews every ${s.tpReview} days · phishing tests every ${s.phish} days · tabletop exercise every ${s.tabletop} days${s.enhanced ? " · essential + enhanced HHS goals" : " · essential HHS goals"}</small></label>`).join("")}</div>
        <h2>2. Who is responsible?</h2>
        <div class="form"><label>Organization name<input name="practice" value="${esc(state.details.practice || "")}" placeholder="e.g. Riverside Community Hospital"></label><label>Privacy Officer<input name="privacy"></label><label>Security Officer<input name="security"></label></div>
        <h2>3. How do you want to start?</h2>
        <div class="sizes two"><label class="size on"><input type="radio" name="start" value="sample" checked><b>Explore with sample data</b><span>A filled-in example hospital so you can see how everything works. Clear it when you're ready.</span></label>
          <label class="size"><input type="radio" name="start" value="empty"><b>Start with my own organization</b><span>An empty workspace. You'll be guided to list your systems first.</span></label></div>
        <div class="actions"><button class="btn big">Start</button></div>
        <p class="note">${CLOUD ? "Everyone in your organization will see this workspace. Don't enter patient information unless your Supabase plan includes a signed BAA." : "This is a browser-only demo with no login. Don't enter patient information."}</p>
      </form></div>`;
    },

    help(m) {
      const ar = (id) => m.areas.find((x) => x.id === id);
      const path = [
        ["Set up your organization", "Size, officers and contact details. These fill every template.", "settings", state.profile.setupDone],
        ["Do the security risk analysis", "List every system that holds patient data and answer the questions. HIPAA requires this in writing.", "sra", !!state.sra.completed],
        ["Plan fixes for high risks", "Give each high risk an owner and a due date.", "risks", !m.highUnplanned.length && m.risks.length > 0],
        ["Cover your vendors", "Collect signed BAAs and check how vendors reach your systems.", "vendors", ar("baa").status === "good"],
        ["Train your staff", "Record training, policy sign-offs and a phishing test.", "workforce", ar("awareness").status === "good"],
        ["Prepare for an audit", "Attach evidence for each item an HHS auditor asks for, then print the report.", "audit", ar("audit").status === "good"]
      ];
      const tasks = [["Add a vendor or BAA", "vendors"], ["Add a system or software", "sra"], ["Record a security incident", "ir"], ["Log a patient records request", "access"], ["Record staff training", "workforce"], ["Run a phishing test result", "ransomware"], ["Download a policy template", "templates"], ["Print the audit report", "audit"], ["Invite a colleague", "settings"], ["Export a backup", "settings"]];
      const terms = [["PHI / ePHI", "Protected health information: anything that identifies a patient and relates to their health or care. ePHI is the electronic form."],
        ["Covered entity", "A health plan, clearinghouse or provider that bills electronically. HIPAA applies to you directly."],
        ["Business associate & BAA", "A vendor that handles PHI for you. HIPAA requires a signed Business Associate Agreement before they get access."],
        ["Risk analysis (SRA)", "A written review of where ePHI is stored and what could go wrong. OCR asks for it in almost every investigation."],
        ["OCR", "The HHS Office for Civil Rights, which investigates complaints and breaches and issues fines."],
        ["Minimum necessary", "Use or share only the patient information a task needs."],
        ["MFA", "Multi-factor authentication: a password plus a second step such as an app code."],
        ["KEV", "CISA's list of Known Exploited Vulnerabilities: software flaws attackers are using right now. Fix these first."],
        ["Breach", "Unauthorized use or disclosure of PHI. Affected patients must be notified within 60 days, and HHS too."],
        ["HHS performance goals (CPGs)", "HHS's recommended cybersecurity practices for healthcare, in essential and enhanced levels."]];
      const links = [["HHS: HIPAA Security Rule", "https://www.hhs.gov/hipaa/for-professionals/security/index.html"], ["HHS: HIPAA Privacy Rule", "https://www.hhs.gov/hipaa/for-professionals/privacy/index.html"], ["HHS Security Risk Assessment Tool", "https://www.healthit.gov/topic/privacy-security-and-hipaa/security-risk-assessment-tool"], ["HHS healthcare cybersecurity performance goals", "https://hhscyber.hhs.gov/performance-goals.html"], ["CISA Known Exploited Vulnerabilities", "https://www.cisa.gov/known-exploited-vulnerabilities-catalog"], ["Report a breach to HHS", "https://ocrportal.hhs.gov/ocr/breach/"]];
      const done = path.filter((p) => p[3]).length;
      return `<div class="phead"><div><h1>Help</h1><p class="lead">How Greenlink works, where to find things, and what the terms mean.</p></div></div>
      ${card(`Getting started <small class="muted">${done} of ${path.length} done</small>`, `<ol class="steps path">${path.map(([t, d, h, ok], i) => `<li class="${ok ? "done" : ""}"><a href="#${h}"><span class="num">${ok ? "✓" : i + 1}</span><span><b>${t}</b><small>${d}</small></span><span class="go" aria-hidden="true">→</span></a></li>`).join("")}</ol>`, "wide")}
      <div class="grid">
        ${card("Where do I…?", `<ul class="rows">${tasks.map(([t, h]) => `<li><a href="#${h}">${t}</a><span class="muted">→</span></li>`).join("")}</ul>`)}
        ${card("Common questions", `<dl class="faq">
          <dt>Where is my information saved?</dt><dd>${CLOUD ? "In your organization's shared workspace. Everyone you invite sees the same data, and each change is saved within a second." : "Only in this browser. Export a backup from Settings regularly; clearing the browser deletes it."}</dd>
          <dt>Can I enter patient information?</dt><dd>No. Use reference numbers for incidents and record requests. Greenlink tracks your program, not patients.</dd>
          <dt>How is the score worked out?</dt><dd>Each of the 11 areas scores 0 to 100% from what you've recorded. "Partly" answers count as half. Program health is their average.</dd>
          <dt>What should I do first?</dt><dd>Follow the steps on the Program overview from the top. They're ordered by what HHS investigators ask for first.</dd>
          <dt>Is this legal advice?</dt><dd>No. It organizes your program against HIPAA and HHS guidance. Have counsel review policies before you adopt them.</dd></dl>`)}
        ${card("Official resources", `<ul class="rows">${links.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a><span class="muted">↗</span></li>`).join("")}</ul>`)}
      </div>
      ${card("Terms used in Greenlink", `<dl class="glossary">${terms.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>`, "wide")}`;
    },

    dashboard(m) {
      const doneSteps = m.steps.filter((s) => s.done).length, todo = m.steps.filter((s) => !s.done);
      const rule = updates.regulatory.find((u) => u.type === "Rule");
      const first = todo[0], sec = m.areas.find((x) => x.id === "security");
      const partly = m.secControls.length - m.pass - m.fail;
      const hour = new Date().getHours();
      const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
      return `
      <section class="hero ${m.health >= 85 ? "good" : m.health >= 60 ? "work" : "risk"}">
        <div class="hero-main"><p class="eyebrow">${hello} · ${esc(orgName())} · ${esc(SZ().label)} organization</p>
          <h1>Your HIPAA program is ${m.health}% in place</h1>
          ${first ? `<p class="lead">${plural(todo.length, "step")} left. Most important right now:</p>
          <a class="hero-step" href="#${first.href}"><b>${esc(first.text)}</b><small>${esc(first.why)}</small></a>
          <div class="actions"><a class="btn big" href="#${first.href}">Start this step →</a><a class="btn ghost big" href="#audit">View audit report</a></div>`
          : `<p class="lead">Every step on the list is done. Keep reviews on schedule and re-run the risk analysis yearly.</p><div class="actions"><a class="btn big" href="#audit">View audit report</a></div>`}
        </div>
        <div class="hero-ring" style="--p:${m.health}"><strong>${m.health}%</strong><span>Program health</span><small>Average of the 11 areas below</small></div>
      </section>
      <div class="kpis">
        <a class="kpi" href="#security"><span>Security Rule safeguards</span><strong>${sec.score}%</strong><em>${m.pass} in place${partly ? ` · ${partly} partly` : ""} · ${m.fail} missing</em>${meter(sec.score)}</a>
        <a class="kpi" href="#audit"><span>Audit readiness</span><strong>${m.readiness}%</strong><em>${m.audit.filter((a) => a.status === "Ready").length} of ${m.audit.length} OCR requests ready</em>${meter(m.readiness)}</a>
        <a class="kpi" href="#risks"><span>Risk level</span><strong>${m.riskLevel}</strong><em>${m.risks.filter((r) => r.level === "High").length} high risks · ${m.highUnplanned.length} without a plan</em></a>
        <a class="kpi" href="#risks"><span>Open tasks</span><strong>${m.open.length}</strong><em class="${m.overdue.length ? "red" : ""}">${m.overdue.length} overdue</em></a>
      </div>
      ${todo.length > 1 ? card(`Then do these <small class="muted">${doneSteps} of ${m.steps.length} done · in the order regulators look at first</small>`, `<ol class="steps">${todo.slice(1, 7).map((s, i) => `<li><a href="#${s.href}"><span class="num">${i + 2}</span><span><b>${esc(s.text)}</b><small>${esc(s.why)}</small></span><span class="go" aria-hidden="true">→</span></a></li>`).join("")}</ol>${todo.length > 7 ? `<small class="muted">${todo.length - 7} more after these.</small>` : ""}`, "wide") : ""}
      <h2 class="section">Program areas <small class="muted">Click any area to work on it</small></h2>
      <div class="areas">${m.areas.map((a) => `<a class="area ${a.status}" href="#${a.href}"><div class="ahead"><b>${esc(a.name)}</b><span class="ascore">${a.score}%</span></div>${meter(a.score)}<small>${esc(a.metric)}</small><p>${a.status === "good" ? "✓ " : "→ "}${esc(a.issue)}</p></a>`).join("")}</div>
      <div class="grid">
        ${card("Upcoming deadlines", `<ul class="rows">${m.deadlines.filter((d) => until(d.date) <= 30).slice(0, 8).map((d) => `<li><div><a href="#${d.href}"><b>${esc(d.title)}</b></a><small>${fmt(d.date)}</small></div>${dayBadge(until(d.date))}</li>`).join("") || "<li>Nothing due in the next 30 days.</li>"}</ul>`)}
        ${card("Top risks", `<ul class="rows">${m.risks.slice(0, 6).map((r) => `<li><div><b>${esc(r.title)}</b><small>${esc(r.where)} · ${esc(r.source)}</small></div>${badge(r.level)}</li>`).join("") || "<li>No risks recorded.</li>"}</ul>${more("risks", `All ${m.risks.length} risks`)}`)}
        ${card("Compliance updates", `${rule ? `<p class="alert"><b>New HIPAA final rule:</b> <a href="${safeUrl(rule.url)}" target="_blank" rel="noopener">${esc(rule.title)}</a> (${fmt(rule.date)})</p>` : ""}<p>${m.tmpl.filter((t) => t.reviewBecause.length).length ? `<b>${plural(m.tmpl.filter((t) => t.reviewBecause.length).length, "template")}</b> should be checked against rules published since their last review.` : "Templates are current."} <b>${m.mine.length}</b> exploited-vulnerability alerts match your systems.</p><small class="muted">${feedTime()}</small>${more("updates", "All updates")}`)}
      </div>`;
    },

    sra(m) {
      const status = m.sraCurrent ? badge("pass", "Current") : badge("fail", state.sra.completed ? (state.sra.assetsChanged ? "Changed since sign-off" : m.sraAge > 365 ? "Out of date" : "Incomplete") : "Not signed");
      return `${head("Security risk analysis", m, null, "List every system that creates, receives, stores or sends ePHI, then answer the questions for each. Every \"No\" or \"Unsure\" becomes a risk, sets the matching Security Rule safeguards, and the software you list is checked against live vulnerability alerts. Sign it when done; redo it at least yearly and after big changes.")}
      ${card(`Status ${status}`, `<div class="statrow"><div><strong>${state.assets.length}</strong><span>systems</span></div><div><strong>${m.qDone}/${m.qTotal}</strong><span>questions answered</span></div><div><strong>${m.risks.filter((r) => r.source === "Risk analysis").length}</strong><span>risks found</span></div><div><strong>${state.sra.completed ? fmt(state.sra.completed) : "—"}</strong><span>last signed${state.sra.signedBy ? " by " + esc(state.sra.signedBy) : ""}</span></div></div>
        <form class="form inline" data-sign><label>Signed by (name and role)<input name="by" required value="${esc(state.sra.signedBy || "")}"></label><button class="btn" ${m.qDone < m.qTotal || !m.qTotal ? "disabled" : ""}>Sign off risk analysis</button>${m.qDone < m.qTotal ? `<small class="muted">Answer all ${m.qTotal - m.qDone} remaining questions to sign.</small>` : ""}</form>`)}
      <div class="bar-actions">${addBtn("assets", "Add system")}</div>${form("assets")}
      ${state.assets.map((a) => `<section class="card asset"><div class="thead"><div><h2>${esc(a.name)}</h2><small class="muted">${esc(TYPES[a.type] || a.type)}${a.stack ? " · " + esc(a.stack) : ""}</small></div>${actions("assets", a.id)}</div>
        ${Q.filter((q) => q.types.includes(a.type)).map((q) => `<div class="q"><div><b>${esc(q.q)}</b><small>${esc(q.why)} · 45 CFR ${esc(q.cfr)}</small></div>${seg(`ans:${a.id}:${q.id}`, a.answers[q.id])}</div>`).join("")}
      </section>`).join("") || card("Start here", `<p>Add the systems that hold patient data. Most organizations start with: the EHR, email, laptops and workstations, phones, servers or storage, backups, firewall and VPN, the website or patient portal, networked medical devices and paper records.</p>`)}`;
    },

    security(m) {
      const groups = ["Administrative", "Physical", "Technical"];
      return `${head("Security Rule compliance", m, "security", `The administrative, physical and technical safeguards the HIPAA Security Rule requires (45 CFR 164.308–164.316). Most rows are calculated from your risk analysis and other pages, so they update on their own. Rows marked Manual can be set here.`,
        ["A current, signed risk analysis covering every system with ePHI", "Every failing safeguard has a remediation task with a date", "MFA, encryption, backups, patching and audit logs in place everywhere", `HHS Cybersecurity Performance Goals met (${SZ().enhanced ? "essential and enhanced goals for your size" : "the 10 essential goals"})`])}
      ${groups.map((g) => { const cs = m.controls.filter((c) => c.safeguard === g); return card(`${g} safeguards <small class="muted">${cs.filter((c) => c.status === "pass").length} of ${cs.length} in place</small>`, `<table class="t"><thead><tr><th>Safeguard</th><th>45 CFR</th><th>Detail</th><th>Source</th><th>Status</th></tr></thead><tbody>
        ${cs.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.cfr)}</td><td>${esc(c.detail)}</td><td>${c.source}</td><td>${c.source === "Manual" ? `<select data-ctl="${c.id}">${["pass", "review", "fail"].map((s) => `<option value="${s}" ${c.status === s ? "selected" : ""}>${BADGES[s][1]}</option>`).join("")}</select>` : badge(c.status)}</td></tr>`).join("")}</tbody></table>`); }).join("")}
      ${card(`HHS Cybersecurity Performance Goals <small class="muted">${SZ().enhanced ? "essential + enhanced, recommended for your size" : "essential goals; enhanced goals appear for medium and large organizations"}</small>`, `<table class="t"><thead><tr><th>Goal</th><th>Type</th><th>Shown by</th><th>Status</th></tr></thead><tbody>${m.goals.map((g) => `<tr><td>${esc(g.name)}</td><td>${g.kind}</td><td>${g.controls.map((c) => esc(c.name)).join("<br>") || "—"}</td><td>${badge(g.status, g.status === "pass" ? "Met" : g.status === "review" ? "Partly met" : "Not met")}</td></tr>`).join("")}</tbody></table>`)}`;
    },

    privacy(m) {
      return `${head("Privacy Rule compliance", m, "privacy", "The patient rights and use-and-disclosure rules in the HIPAA Privacy Rule (45 CFR 164.500–164.534). Items marked Calculated come from your policies and logs; answer the rest here.",
        ["Notice of Privacy Practices current, posted and on the website", "Every records request answered within 30 days", "Minimum necessary access set by role", "Privacy policies updated when the rule changes", "Complaints, amendments and disclosures logged"])}
      ${card("Privacy Rule checklist", m.privacy.map((p) => `<div class="q"><div><b>${esc(p.q)}</b><small>45 CFR ${esc(p.cfr)}${p.auto ? " · Calculated" : ""}</small></div>${p.auto ? badge(p.ans || "unsure") : seg(`priv:${p.id}`, p.ans)}</div>`).join(""))}
      <div class="grid">
        ${card("Patient right of access", `<p><b>${m.accessOpen.length}</b> open requests · <b class="${m.accessOverdue.length ? "red" : ""}">${m.accessOverdue.length}</b> overdue.</p>${more("access", "Records request log")}`)}
        ${card("Privacy templates", `<ul class="rows">${["npp", "minimum", "authorization", "access-procedure", "tracking", "confidentiality"].map((id) => { const t = m.tmpl.find((x) => x.id === id); return `<li><a href="#templates/${id}">${esc(t.title)}</a>${t.reviewBecause.length ? badge("review", "Review recommended") : state.adopted[id] ? badge("pass", "Adopted") : badge("muted", "Not adopted")}</li>`; }).join("")}</ul>`)}
      </div>`;
    },

    risks(m) {
      return `${head("Risks & remediation", m, null, `${m.risks.length} risks gathered from the risk analysis, vendors, third-party access, AI tools, vulnerabilities, awareness and incident readiness. Overall <b>${m.riskScore}/100 (${m.riskLevel})</b>. Giving every high risk a task with an owner and date is your risk management plan.`)}
      ${card("Risk register", m.risks.length ? `<table class="t"><thead><tr><th>Risk</th><th>Where</th><th>Source</th><th>L×I</th><th>Level</th><th>Plan</th></tr></thead><tbody>
        ${m.risks.map((r) => `<tr><td>${esc(r.title)}${r.unsure ? ' <span class="badge warn">Unconfirmed</span>' : ""}</td><td>${esc(r.where)}</td><td>${esc(r.source)}</td><td>${r.l}×${r.i}=${r.score}</td><td>${badge(r.level)}</td><td>${r.task ? `${r.task.done ? "Done" : "Due " + fmt(r.task.dueDate)}` : `<button class="btn small ghost" data-risktask="${esc(r.id)}">Add task</button>`}</td></tr>`).join("")}</tbody></table>` : empty("No risks. Complete the risk analysis to find them."))}
      ${card(`Tasks: ${m.open.length} open, ${m.overdue.length} overdue ${addBtn("tasks", "Add task")}`, `${form("tasks")}<table class="t"><thead><tr><th></th><th>Task</th><th>Type</th><th>Priority</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>
        ${m.tasks.map((t) => `<tr class="${t.done ? "done" : ""}"><td><input type="checkbox" data-task="${t.id}" ${t.done ? "checked" : ""} aria-label="Done"></td><td>${esc(t.title)}</td><td>${esc(t.type)}</td><td>${esc(t.priority)}</td><td>${fmt(t.dueDate)}</td><td>${dayBadge(t.days, t.done)}</td><td>${actions("tasks", t.id)}</td></tr>`).join("")}</tbody></table>`)}`;
    },

    vendors(m) {
      const bad = m.phiVendors.filter((v) => !m.baaOk(v));
      return `${head("Business associate agreement management", m, "baa", `${m.phiVendors.length} of ${state.vendors.length} vendors handle PHI. Every one needs a signed BAA before it gets PHI, and the agreement must stay current. Use the <a href="#templates/baa">BAA template</a>.`,
        ["A BAA on file for every vendor that creates, receives, keeps or sends PHI", "Renewal dates tracked, with 60 days' notice", "BAAs require incident notice within a set time and flow down to subcontractors"])}
      <div class="kpis small"><div class="kpi"><span>Current</span><strong>${m.baaCurrent}</strong></div><div class="kpi"><span>Missing or expired</span><strong class="${bad.length ? "red" : ""}">${bad.length}</strong></div><div class="kpi"><span>Renew within 60 days</span><strong>${m.baaSoon.length}</strong></div></div>
      ${card(`Vendor inventory ${addBtn("vendors", "Add vendor")}`, `${form("vendors")}<table class="t"><thead><tr><th>Vendor</th><th>Service</th><th>PHI</th><th>Tier</th><th>BAA</th><th>Signed</th><th>Renews</th><th></th></tr></thead><tbody>
        ${state.vendors.map((v) => { const exp = v.expiresDate ? until(v.expiresDate) : null; const st = v.baa === "current" && exp !== null && exp < 0 ? "expired" : v.baa; return `<tr><td>${esc(v.name)}</td><td>${esc(v.service)}</td><td>${v.phi ? esc(v.data || "Yes") : "No"}</td><td>${cap(v.tier)}</td><td>${badge(st)}</td><td>${fmt(v.signedDate)}</td><td>${v.expiresDate ? fmt(v.expiresDate) + (exp !== null && exp >= 0 && exp <= 60 ? ` ${badge("review", "in " + exp + " days")}` : "") : "—"}</td><td>${actions("vendors", v.id)}</td></tr>`; }).join("")}</tbody></table>`)}`;
    },

    vassess(m) {
      const v = ui.assessing && state.vendors.find((x) => x.id === ui.assessing);
      return `${head("Vendor security assessments", m, "vassess", `Assess each vendor that handles PHI with a short questionnaire. Higher-risk vendors are reassessed more often: for a ${SZ().label.toLowerCase()} organization, critical vendors every ${SZ().vendor.critical} days, high every ${SZ().vendor.high}, medium every ${SZ().vendor.medium}. Send vendors the <a href="#templates/vendor-q">security questionnaire template</a>.`,
        ["Every PHI vendor has a risk tier and a dated assessment", "Critical vendors have a current SOC 2 / HITRUST report", "Contracts require incident notice and vulnerability disclosure", "Serious gaps become risks with a follow-up task"])}
      ${v ? card(`Assessing ${esc(v.name)} <small class="muted">${cap(v.tier)} tier</small>`, `${window.VENDOR_QUESTIONS.map((q) => `<div class="q"><div><b>${esc(q.q)}</b></div>${seg(`va:${v.id}:${q.id}`, v.va?.[q.id])}</div>`).join("")}
        <div class="actions"><button class="btn" data-vdone="${v.id}">Complete assessment (dated today)</button><button class="btn ghost" data-vclose>Close</button></div>`, "focus") : ""}
      ${card("PHI vendors", `<table class="t"><thead><tr><th>Vendor</th><th>Tier</th><th>Last assessed</th><th>Next due</th><th>Gaps</th><th>Result</th><th></th></tr></thead><tbody>
        ${m.vassess.filter((x) => x.phi).map((x) => `<tr><td>${esc(x.name)}</td><td><select data-tier="${x.id}">${["critical", "high", "medium", "low"].map((t) => `<option value="${t}" ${x.tier === t ? "selected" : ""}>${cap(t)}</option>`).join("")}</select></td><td>${fmt(x.assessed)}</td><td>${x.due ? fmt(x.due) + " " + (x.overdue ? badge("fail", "Overdue") : "") : badge("fail", "Never assessed")}</td><td>${x.assessed ? `${x.no} no · ${x.un} unsure` : "—"}</td><td>${x.result ? badge(x.result, x.result + " risk") : "—"}</td><td><button class="btn small ${x.overdue ? "" : "ghost"}" data-assess="${x.id}">${x.assessed ? "Reassess" : "Assess"}</button></td></tr>`).join("") || `<tr><td colspan="7">Add vendors that handle PHI on the <a href="#vendors">BAA page</a> first.</td></tr>`}</tbody></table>`)}`;
    },

    tpaccess(m) {
      return `${head("Third-party access to ePHI", m, "tpaccess", `Every vendor, contractor or partner that can connect to a system holding ePHI. Remote vendor access is one of the most common ways ransomware gets into hospitals. Review each connection every ${SZ().tpReview} days (your size). Policy: <a href="#templates/third-party-access">Third-Party Remote Access Policy</a>.`,
        ["Named accounts, never shared vendor logins", "MFA on every vendor connection", "A current BAA for every vendor with access", "Access turned off when the contract ends", `Reviewed at least every ${SZ().tpReview} days`])}
      ${card(`Access register ${addBtn("thirdAccess", "Add connection")}`, `${form("thirdAccess")}<table class="t"><thead><tr><th>Vendor</th><th>System</th><th>Method</th><th>Accounts</th><th>MFA</th><th>Named</th><th>Last review</th><th>Issues</th><th></th></tr></thead><tbody>
        ${m.tp.map((a) => `<tr><td>${esc(a.vendor)}<small class="muted block">${esc(a.purpose || "")}</small></td><td>${esc(a.system)}</td><td>${esc(a.method)}</td><td>${a.accounts ?? "—"}</td><td>${badge(a.mfa ? "yes" : "no")}</td><td>${badge(a.named ? "yes" : "no", a.named ? "Yes" : "Shared")}</td><td>${fmt(a.lastReview)}</td><td>${a.issues.map(([s, t]) => badge(s, t)).join(" ") || badge("pass", "OK")}</td><td><button class="link" data-tpreview="${a.id}">Reviewed today</button> ${actions("thirdAccess", a.id)}</td></tr>`).join("") || `<tr><td colspan="9">No connections listed. Start with your EHR vendor, IT support company, billing company and medical device vendors.</td></tr>`}</tbody></table>`)}`;
    },

    ransomware(m) {
      const rw = m.areasRansom, lp = m.lastPhish;
      const ransomV = m.vOpen.filter((v) => v.ransomware);
      return `${head("Ransomware & phishing exposure", m, "ransomware", "The defenses that most often decide whether a phishing email or a vulnerable device turns into a hospital-wide outage. Each line is calculated from other pages; click it to fix it.",
        ["MFA on email, remote access and vendor connections", "Offline or immutable backups, restored in a test", "Endpoint detection on every computer and server", "Exploited vulnerabilities patched within days", "Staff click fewer than 5% of phishing tests and report them", "A practised ransomware playbook"])}
      ${card("Defenses", `<ul class="rows">${rw.map((r) => `<li><div><a href="#${r.href}"><b>${esc(r.name)}</b></a></div>${badge(r.status, r.status === "pass" ? "In place" : r.status === "review" ? "Partly" : "Missing")}</li>`).join("")}</ul>`)}
      <div class="grid">
        ${card("Phishing", lp ? `<div class="statrow"><div><strong>${Math.round(lp.rate * 100)}%</strong><span>clicked last test</span></div><div><strong>${Math.round(lp.rep * 100)}%</strong><span>reported it</span></div><div><strong>${lp.creds}</strong><span>entered a password</span></div></div><p class="muted">Last test ${fmt(lp.date)} · next due ${fmt(m.phishDue)} ${dayBadge(until(m.phishDue))}</p>${more("workforce", "Phishing campaigns")}` : empty("No phishing tests recorded.") + more("workforce", "Record a campaign"))}
        ${card("Ransomware-linked vulnerabilities", ransomV.length ? `<ul class="rows">${ransomV.map((v) => `<li><div><b>${esc(v.title)}</b><small>${esc(v.asset)}</small></div>${dayBadge(v.days)}</li>`).join("")}</ul>${more("vulns", "Vulnerabilities")}` : empty("None of your systems match vulnerabilities currently used in ransomware attacks."))}
      </div>`;
    },

    vulns(m) {
      const SLA = window.VULN_SLA;
      return `${head("Vulnerability management", m, "vulns", `Findings from scans, penetration tests and vendor advisories, plus every CISA exploited-vulnerability alert that matches your software. Fix deadlines: ransomware-linked ${SLA["KEV-ransomware"]} days, other exploited ${SLA.KEV} days, critical ${SLA.Critical}, high ${SLA.High}, medium ${SLA.Medium}, low ${SLA.Low}. A finding you can't fix yet can be risk-accepted with an owner and an end date.`,
        ["Regular scans of every system that holds ePHI", "Exploited vulnerabilities fixed within days", "Nothing past its deadline without a signed risk acceptance", "Medical devices that can't be patched are isolated on their own network"])}
      <div class="kpis small"><div class="kpi"><span>Open</span><strong>${m.vOpen.length}</strong></div><div class="kpi"><span>Past deadline</span><strong class="${m.vLate.length ? "red" : ""}">${m.vLate.length}</strong></div><div class="kpi"><span>Exploited, open</span><strong>${m.vOpen.filter((v) => v.kev).length}</strong></div></div>
      ${card(`Findings ${addBtn("vulns", "Add finding")}`, `${form("vulns")}<table class="t"><thead><tr><th>Finding</th><th>System</th><th>Severity</th><th>Source</th><th>Deadline</th><th>Status</th><th></th></tr></thead><tbody>
        ${[...m.vulns].sort((a, b) => (a.status !== "open") - (b.status !== "open") || a.due.localeCompare(b.due)).map((v) => `<tr class="${v.status === "fixed" ? "done" : ""}"><td>${esc(v.title)}${v.notes ? `<small class="muted block">${esc(v.notes)}</small>` : ""}</td><td>${esc(v.asset || "—")}</td><td>${badge(v.severity)}</td><td>${esc(v.source)}</td><td>${fmt(v.due)} ${v.status === "open" ? dayBadge(v.days) : ""}</td><td>${badge(v.status)}${v.status === "accepted" ? `<small class="muted block">by ${esc(v.acceptedBy || "—")} until ${fmt(v.until)}${v.acceptExpired ? " (expired)" : ""}</small>` : v.status === "fixed" ? `<small class="muted block">${fmt(v.fixed)}</small>` : ""}</td>
          <td>${v.kev ? (v.status === "open" ? `<button class="link" data-kevfix="${esc(v.cve)}">Mark fixed</button><button class="link" data-kevaccept="${esc(v.cve)}">Accept 90 days</button>${state.tasks.some((t) => t.risk === v.id) ? "" : `<button class="link" data-kev="${esc(v.cve)}">Add task</button>`}` : `<button class="link" data-kevreopen="${esc(v.cve)}">Reopen</button>`) : `${v.status === "open" ? `<button class="link" data-vfix="${v.id}">Mark fixed</button>` : ""}${actions("vulns", v.id)}`}</td></tr>`).join("") || `<tr><td colspan="7">No findings.</td></tr>`}</tbody></table>`)}
      <p class="muted">Exploited-vulnerability alerts come from CISA's catalog and are matched to the software listed in your <a href="#sra">risk analysis</a>. <a href="#updates">See all alerts</a>.</p>`;
    },

    ai(m) {
      return `${head("AI tools & patient information", m, "ai", "Every AI tool staff use: scribes, chatbots, coding and writing assistants, and AI features inside existing software. Putting PHI into a tool without a BAA, or into a personal account, is an impermissible disclosure. Policy: <a href=\"#templates/ai-policy\">AI Tools Acceptable Use Policy</a>" + (state.adopted["ai-policy"] ? " (adopted)." : " (not yet adopted)."),
        ["An inventory of every AI tool, including AI features in existing software", "A BAA and organization accounts for any tool that receives PHI", "The vendor contractually does not train models on your data", "Unapproved AI sites blocked or monitored on work devices", "An acceptable use policy that staff have acknowledged"])}
      ${card(`AI tools inventory ${addBtn("aiTools", "Add AI tool")}`, `${form("aiTools")}<table class="t"><thead><tr><th>Tool</th><th>Used for</th>${deptCol() ? "<th>Departments</th>" : ""}<th>PHI?</th><th>BAA</th><th>Org accounts</th><th>No training</th><th>Approved</th><th>Risk</th><th></th></tr></thead><tbody>
        ${m.ai.map((t) => `<tr><td><b>${esc(t.name)}</b><small class="muted block">${esc(t.vendor)}</small></td><td>${esc(t.use)}</td>${deptCol() ? `<td>${esc(t.dept)}</td>` : ""}<td>${badge(t.phi)}</td><td>${badge(t.baa ? "yes" : "no")}</td><td>${badge(t.enterprise ? "yes" : "no")}</td><td>${badge(t.noTraining ? "yes" : "no")}</td><td>${badge(t.approved ? "yes" : "no")}</td><td>${badge(t.lvl)}${t.issues.filter((x) => x[0] !== "Low").map((x) => `<small class="muted block">${esc(x[1])}</small>`).join("")}</td><td>${actions("aiTools", t.id)}</td></tr>`).join("") || `<tr><td colspan="10">No AI tools listed. Ask each department what AI tools they use, including free websites and AI features in the EHR.</td></tr>`}</tbody></table>`)}
      <p class="note">If PHI was already entered into an unapproved tool, log it on the <a href="#ir">Incident response</a> page and run the breach risk assessment.</p>`;
    },

    workforce(m) {
      const depts = deptCol() ? [...new Set(state.workforce.map((w) => w.dept || "Unassigned"))].sort() : [];
      return `${head("Employee security awareness", m, "awareness", `${m.trained} of ${m.n} trained in the last 12 months · ${m.acked} of ${m.n} acknowledged security policies · phishing tests every ${SZ().phish} days for your size. Use the <a href="#templates/training">training attestation</a>.`,
        ["Everyone trained at hire and at least yearly", "Everyone has signed the security policies in the last 12 months", "Regular phishing tests with a click rate under 5% and rising report rate", "Extra training for people who click"])}
      ${deptCol() && depts.length ? card("By department", `<table class="t"><thead><tr><th>Department</th><th>People</th><th>Trained</th><th>Policies acknowledged</th><th>MFA</th></tr></thead><tbody>${depts.map((d) => { const ws = state.workforce.filter((w) => (w.dept || "Unassigned") === d); const tr = ws.filter(m.trainedOk).length, ak = ws.filter(m.ackOk).length; return `<tr><td>${esc(d)}</td><td>${ws.length}</td><td>${pct(tr, ws.length)}% ${tr < ws.length ? badge("fail", `${ws.length - tr} overdue`) : ""}</td><td>${pct(ak, ws.length)}%</td><td>${pct(ws.filter((w) => w.mfa).length, ws.length)}%</td></tr>`; }).join("")}</tbody></table>`) : ""}
      ${card(`Phishing simulations ${addBtn("phishing", "Record campaign")}`, `${form("phishing")}<table class="t"><thead><tr><th>Date</th><th>Campaign</th><th>Sent</th><th>Clicked</th><th>Entered password</th><th>Reported</th><th></th></tr></thead><tbody>${m.phish.map((p) => `<tr><td>${fmt(p.date)}</td><td>${esc(p.name)}</td><td>${p.sent}</td><td>${Math.round(p.rate * 100)}% ${badge(p.rate <= 0.05 ? "pass" : p.rate <= 0.1 ? "review" : "fail", p.rate <= 0.05 ? "Good" : p.rate <= 0.1 ? "Watch" : "High")}</td><td>${p.creds}</td><td>${Math.round(p.rep * 100)}%</td><td>${actions("phishing", p.id)}</td></tr>`).join("") || `<tr><td colspan="7">No campaigns recorded.</td></tr>`}</tbody></table>${m.phishDue ? `<small class="muted">Next test due ${fmt(m.phishDue)} ${dayBadge(until(m.phishDue))}</small>` : ""}`)}
      ${card(`Workforce ${addBtn("workforce", "Add person")}`, `${form("workforce")}<table class="t"><thead><tr><th>Name</th><th>Role</th>${deptCol() ? "<th>Department</th>" : ""}<th>Training</th><th>Policies</th><th>MFA</th><th>Device</th><th></th></tr></thead><tbody>
        ${state.workforce.map((w) => `<tr><td>${esc(w.name)}</td><td>${esc(w.role)}</td>${deptCol() ? `<td>${esc(w.dept)}</td>` : ""}<td>${badge(m.trainedOk(w) ? "pass" : "fail", m.trainedOk(w) ? fmt(w.trainedDate) : w.trainedDate ? "Overdue" : "Never")}</td><td>${badge(m.ackOk(w) ? "pass" : "fail", m.ackOk(w) ? "Signed" : "Missing")}</td><td>${badge(w.mfa ? "yes" : "no")}</td><td>${badge(w.device ? "yes" : "unsure", w.device ? "Yes" : "Review")}</td><td><button class="link" data-trained="${w.id}">Trained today</button><button class="link" data-ack="${w.id}">Signed today</button> ${actions("workforce", w.id)}</td></tr>`).join("")}</tbody></table>`)}`;
    },

    ir(m) {
      return `${head("Incident response planning", m, "ir", `Be ready before an incident: a plan, named people, practised procedures, then a log of every incident with breach deadlines. Exercise the plan every ${SZ().tabletop} days for your size; the <a href="#templates/ir-tabletop">tabletop exercise kit</a> takes an hour.`,
        ["A written incident response plan and breach policy", "Named people for every key role, with backups", "A tabletop exercise on schedule, with gaps fixed", "Downtime procedures and an offline contact list", "Every incident logged with a breach risk assessment"])}
      ${card("Readiness", m.irItems.map((x) => `<div class="q"><div><b>${x.href ? `<a href="#${x.href}">${esc(x.q)}</a>` : esc(x.q)}</b></div>${x.id ? seg(`irc:${x.id}`, x.ok) : badge(x.ok || "unsure")}</div>`).join(""))}
      <div class="grid">
        ${card("Incident response team", `<form class="form" data-irteam>${window.IR_ROLES.map((r) => `<label>${esc(r.label)}${r.key ? " *" : ""}<input name="${r.id}" value="${esc(state.irTeam[r.id] || "")}"></label>`).join("")}<div class="actions"><button class="btn small">Save team</button><span id="irsaved" class="muted"></span></div></form><small class="muted">* key role. Print this list and keep it offline.</small>`)}
        ${card(`Exercises ${addBtn("exercises", "Record exercise")}`, `${form("exercises")}<ul class="rows">${[...state.exercises].sort((a, b) => b.date.localeCompare(a.date)).map((e) => `<li><div><b>${esc(e.scenario)}</b><small>${fmt(e.date)} · ${esc(e.participants)}</small><small>${esc(e.lessons)}</small></div>${actions("exercises", e.id)}</li>`).join("") || "<li>No exercises recorded.</li>"}</ul>${m.exDue ? `<small class="muted">Next due ${fmt(m.exDue)} ${dayBadge(until(m.exDue))}</small>` : ""}`)}
      </div>
      ${card(`Incident log ${addBtn("incidents", "Log an incident")}`, `<p class="note">Describe what happened without patient names or other PHI. Any high-risk answer in the four-factor assessment means the incident is presumed a reportable breach.</p>${form("incidents")}${m.incidents.map((i) => `<div class="incident"><div class="thead"><div><b>${esc(i.title)}</b><small class="muted block">${fmt(i.discovered)} · ${esc(i.type)} · ${i.phi ? plural(i.individuals || 0, "individual") : "no PHI"}</small></div>${actions("incidents", i.id)}</div>
        <p>${i.breach ? badge("fail", "Breach") : badge("pass", "Not a breach")} ${esc(i.result)}</p>
        ${i.deadlines.length ? `<ul class="rows">${i.deadlines.map((d) => `<li><div><b>${esc(d.who)}</b><small>Deadline ${fmt(d.due)}</small></div>${d.done ? badge("pass", "Done " + fmt(d.done)) : dayBadge(until(d.due))}</li>`).join("")}</ul>` : ""}
        ${i.notes ? `<small class="muted">${esc(i.notes)}</small>` : ""}</div>`).join("") || empty("No incidents logged.")}<p class="muted">Deadlines follow 45 CFR 164.404–408. State law can be stricter.</p>`)}`;
    },

    access(m) {
      return `${head("Patient right of access requests", m, null, "Log every request for records the day it arrives, including in person and by phone. The deadline is <b>30 days</b>, with one 30-day extension only if the patient is told in writing. Right of access is OCR's most frequent enforcement action.")}
      <p class="note">Use your EHR's request number. Don't enter patient names or other PHI in this demo.</p>
      <div class="kpis small"><div class="kpi"><span>Open</span><strong>${m.accessOpen.length}</strong></div><div class="kpi"><span>Overdue</span><strong class="${m.accessOverdue.length ? "red" : ""}">${m.accessOverdue.length}</strong></div><div class="kpi"><span>Closed on time</span><strong>${m.accessClosed.length ? pct(m.onTime, m.accessClosed.length) + "%" : "—"}</strong></div></div>
      ${card(`Request log ${addBtn("access", "Log a request")}`, `${form("access")}<table class="t"><thead><tr><th>Request #</th><th>Received</th><th>How</th><th>Format</th><th>Status</th><th>Deadline</th><th></th></tr></thead><tbody>
        ${m.access.map((r) => `<tr><td>${esc(r.ref)}</td><td>${fmt(r.received)}</td><td>${esc(r.channel)}</td><td>${esc(r.format)}</td><td>${esc(cap(r.status))}${r.closed ? ` ${fmt(r.fulfilled)}` : ""}</td><td>${fmt(r.due)} ${r.closed ? (r.late ? badge("fail", "Late") : badge("pass", "On time")) : dayBadge(r.days)}</td><td>${!r.closed ? `<button class="link" data-fulfil="${r.id}">Mark fulfilled</button> ` : ""}${actions("access", r.id)}</td></tr>`).join("")}</tbody></table>`)}`;
    },

    audit(m) {
      return `${head("Audit preparation & evidence", m, "audit", `The documents OCR typically asks for in an investigation or audit. An item is <b>Ready</b> when your records meet the requirement <i>and</i> a dated document from the last 12 months is on file. Record where each document is kept (a folder path or link), then print or save the binder as PDF.`,
        ["Every item Ready, with evidence dated in the last 12 months", "Each document has an owner who keeps it current", "A dated, signed copy of this summary kept for 6 years"])}
      <div class="actions noprint"><span class="ro-ok"><button class="btn" onclick="print()">Print / save as PDF</button></span>
        <form class="form inline" data-prepared><label>Prepared by<input name="by" value="${esc(state.prepared?.by || state.details.privacy || "")}" required></label><button class="btn ghost">Record sign-off</button></form></div>
      ${form("evidence")}
      <article class="doc report"><h2>${esc(orgName())}: HIPAA compliance evidence summary</h2>
        <p class="muted">Generated ${fmt(TODAY)}${state.prepared ? ` · Signed off by ${esc(state.prepared.by)} on ${fmt(state.prepared.date)}` : ""} · Program health ${m.health}% · Security Rule safeguards ${m.areas.find((x) => x.id === "security").score}% · Risk level ${m.riskLevel}</p>
        <table><thead><tr><th>#</th><th>Document requested</th><th>Records</th><th>Evidence on file</th><th>Status</th></tr></thead><tbody>
        ${m.audit.map((a, i) => `<tr><td>${i + 1}</td><td><a href="#${a.href}">${esc(a.item)}</a></td><td>${esc(a.detail)}</td><td>${a.ev.map((e) => `<div>${esc(e.title)}<small class="muted block">${esc(e.location || "")} · ${fmt(e.date)}${ago(e.date) > 365 ? " (older than 12 months)" : ""}</small></div>`).join("") || '<span class="muted">None</span>'}<button class="link noprint" data-addev="${a.id}">+ Add evidence</button></td><td>${badge(a.status)}</td></tr>`).join("")}</tbody></table>
        <h3>Adopted policies and procedures</h3><ul>${Object.entries(state.adopted).sort().map(([id, d]) => { const t = T.find((x) => x.id === id); return t ? `<li>${esc(t.title)}: adopted ${fmt(d)}</li>` : ""; }).join("") || "<li>None yet</li>"}</ul>
        <h3>Open high risks</h3><ul>${m.risks.filter((r) => r.level === "High").map((r) => `<li>${esc(r.title)} (${esc(r.where)}): ${r.task ? (r.task.done ? "remediated" : "task due " + fmt(r.task.dueDate)) : "no plan yet"}</li>`).join("") || "<li>None</li>"}</ul>
        <p class="muted">Generated from records kept in this tool. Not legal advice.</p></article>
      ${card("Evidence register", `<table class="t"><thead><tr><th>Document</th><th>Audit item</th><th>Where kept</th><th>Owner</th><th>Date</th><th></th></tr></thead><tbody>${state.evidence.map((e) => `<tr><td>${esc(e.title)}</td><td>${esc((m.audit.find((a) => a.id === e.item) || {}).item || e.item)}</td><td>${/^https:\/\//.test(e.location || "") ? `<a href="${safeUrl(e.location)}" target="_blank" rel="noopener">Open link</a>` : esc(e.location)}</td><td>${esc(e.owner)}</td><td>${fmt(e.date)} ${ago(e.date) > 365 ? badge("review", "Stale") : ""}</td><td>${actions("evidence", e.id)}</td></tr>`).join("") || `<tr><td colspan="6">No evidence recorded.</td></tr>`}</tbody></table>`, "noprint")}`;
    },

    templates(m, sub) {
      if (sub) return templateDetail(m.tmpl.find((t) => t.id === sub));
      const cats = [...new Set(T.map((t) => t.category))];
      return `${head("Compliance templates", m, null, `${T.length} templates healthcare organizations use most. Your <a href="#settings">organization details</a> fill in automatically. Mark each one adopted once it is customized and in use; the audit report tracks them. Templates are flagged when a newer final rule is published.`)}
      <p class="note">Templates are a starting point, not legal advice. Review them for your organization and state law.</p>
      <div class="filters ro-ok"><input id="tsearch" type="search" placeholder="Search templates…" aria-label="Search templates"></div>
      ${cats.map((c) => `<h2 class="section">${esc(c)}</h2><div class="tgrid">${m.tmpl.filter((t) => t.category === c).map((t) => `<a class="tcard" href="#templates/${t.id}" data-search="${esc((t.title + " " + t.summary + " " + t.cfr.join(" ")).toLowerCase())}">
        <div class="thead"><b>${esc(t.title)}</b>${t.reviewBecause.length ? badge("review", "Review recommended") : state.adopted[t.id] ? badge("pass", "Adopted") : ""}</div><p>${esc(t.summary)}</p><small>${esc(t.cfr.join(" · "))}</small></a>`).join("")}</div>`).join("")}`;
    },

    updates(m) {
      const list = ui.onlyMine ? m.mine : m.alerts;
      return `${head("Compliance & security updates", m, null, "Two public feeds, refreshed daily: the <b>Federal Register API</b> for changes to the HIPAA rules, and <b>CISA's Known Exploited Vulnerabilities</b> catalog, matched against the software in your risk analysis. Matches appear on the Vulnerabilities page with fix deadlines.")}
      <p class="muted">${feedTime()}${updates.kevCatalogVersion ? ` · CISA catalog ${esc(updates.kevCatalogVersion)}` : ""} <span class="ro-ok"><button class="btn small" id="live">Check Federal Register now</button></span> <span id="livemsg"></span></p>
      ${card(`Actively exploited vulnerabilities <label class="chk inline ro-ok"><input type="checkbox" id="onlymine" ${ui.onlyMine ? "checked" : ""}> Only ones that match my systems (${m.mine.length} of ${m.alerts.length})</label>`, list.length ? `<ul class="feed">${list.map((s) => `<li>
        <div class="fhead">${s.ransomware ? badge("fail", "Ransomware") : ""} ${s.matches.length ? badge("review", "Matches your systems") : ""} <b>${esc(s.vendor)} ${esc(s.product)}</b> <small>${esc(s.cve)} · added ${fmt(s.added)}</small></div>
        <p>${esc(s.description)}</p>${s.matches.length ? `<p class="affected">Found in: ${esc(s.matches.join("; "))}</p>` : ""}
        <div class="actions"><a href="${safeUrl(s.link)}" target="_blank" rel="noopener">Vendor advisory</a>${s.matches.length ? ` <a href="#vulns">Track on Vulnerabilities →</a>` : ""}</div></li>`).join("")}</ul>` : empty(ui.onlyMine ? "No alerts match the software listed in your risk analysis. Untick the box to see all alerts." : "No alerts loaded."))}
      ${card("HIPAA regulatory updates", updates.regulatory.length ? `<ul class="feed">${updates.regulatory.map((u) => `<li>
        <div class="fhead">${badge(u.type === "Rule" ? "fail" : u.type === "Proposed Rule" ? "review" : "n/a", u.type === "Rule" ? "Final rule" : u.type)} <b><a href="${safeUrl(u.url)}" target="_blank" rel="noopener">${esc(u.title)}</a></b></div>
        <small>Published ${fmt(u.date)}${u.affects.length ? ` · Affects: ${u.affects.map((a) => cap(a) + " Rule").join(", ")}` : ""}</small><p>${esc(u.abstract)}</p>${affected(u)}</li>`).join("")}</ul>` : empty("No updates loaded."))}`;
    },

    settings(m) {
      const d = state.details, cur = state.profile.size;
      return `<h1>Settings</h1>
      ${CLOUD ? `<div id="cloud-account" class="ro-ok"></div>${ADMIN ? `<div id="cloud-users"></div>` : ""}` : card("Sign-in", `<p>Sign-in isn't connected, so this is a browser-only demo. To give each person their own login with roles and a shared workspace for your organization, follow <a href="https://github.com/dayohassan/greenlink-cybergrc/blob/main/docs/login-setup.md" target="_blank" rel="noopener">the login setup guide</a>.</p>`)}
      ${card("Organization size", `<p class="muted">Size sets review schedules and which HHS goals are shown. Change it any time.</p><div class="sizes">${Object.entries(window.SIZES).map(([k, s]) => `<label class="size ${k === cur ? "on" : ""}"><input type="radio" name="sizeset" data-size="${k}" value="${k}" ${k === cur ? "checked" : ""}><b>${s.label}</b><span>${esc(s.who)}</span></label>`).join("")}</div>
        <table class="t"><thead><tr><th>Schedule</th>${Object.values(window.SIZES).map((s) => `<th>${s.label}</th>`).join("")}</tr></thead><tbody>
        ${[["Third-party access review", (s) => s.tpReview + " days"], ["Phishing simulation", (s) => s.phish + " days"], ["Incident response exercise", (s) => s.tabletop + " days"], ["Critical vendor reassessment", (s) => s.vendor.critical + " days"], ["High-risk vendor reassessment", (s) => s.vendor.high + " days"], ["HHS performance goals", (s) => (s.enhanced ? "Essential + enhanced" : "Essential")], ["Department views", (s) => (s.depts ? "Yes" : "No")]]
          .map(([l, f]) => `<tr><td>${l}</td>${Object.values(window.SIZES).map((s) => `<td>${f(s)}</td>`).join("")}</tr>`).join("")}</tbody></table>`)}
      ${card("Organization details", `<form class="form" data-details>${[["practice", "Organization name", S.practice.name], ["privacy", "Privacy Officer", ""], ["security", "Security Officer", ""], ["phone", "Phone", ""], ["address", "Address", ""], ["effective", "Policy effective date", ""]]
        .map(([k, l, ph]) => `<label>${l}<input name="${k}" value="${esc(d[k] || "")}" placeholder="${esc(ph)}"></label>`).join("")}<div class="actions"><button class="btn">Save details</button><span id="saved" class="muted"></span></div></form><small class="muted">These fill in every template and the audit report.</small>`)}
      ${card("Your data", `<p>${CLOUD ? `Saved to ${esc(backend.org.name)}'s shared workspace. Export a backup file regularly.` : "Everything is stored in this browser only. Export a backup file regularly, and import it on another computer."}</p>
        <div class="actions"><span class="ro-ok"><button class="btn" id="export">Export backup (JSON)</button></span>${ADMIN ? `<label class="btn ghost">Import backup<input type="file" id="import" accept="application/json" hidden></label>` : ""}</div>
        ${ADMIN ? `<hr><div class="actions"><button class="btn ghost" id="reset">Reload sample data</button><button class="btn ghost red" id="blank">Start with an empty workspace</button><button class="btn ghost" id="rerun">Run setup again</button></div>` : ""}
        <p class="note">${CLOUD ? "Don't enter patient information unless your Supabase plan includes a signed BAA." : "This is a demo with no login. Don't enter patient information."}</p>`)}`;
    }
  };
  const ALIAS = { controls: "security", incidents: "ir" };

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
      <div class="actions ro-ok"><button class="btn" data-dl="doc">Download Word</button><button class="btn ghost" data-dl="md">Download Markdown</button><button class="btn ghost" onclick="print()">Print</button>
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
  let lastView = null;
  function render() {
    let [route, sub] = (location.hash.slice(1) || "dashboard").split("/");
    route = ALIAS[route] || route;
    if (!state.profile.setupDone && route !== "settings") route = RO ? "waiting" : "setup";
    const view = views[route] ? route : "dashboard";
    document.body.classList.toggle("is-setup", view === "setup");
    const m = model();
    document.querySelectorAll("nav.mainnav a").forEach((a) => {
      a.classList.toggle("active", a.getAttribute("href") === "#" + view);
      const ar = a.dataset.area && m.areas.find((x) => x.id === a.dataset.area);
      const dot = a.querySelector(".dot"); if (dot) dot.className = "dot " + (ar ? ar.status : "");
    });
    if (view !== lastView) { window.scrollTo(0, 0); lastView = view; }
    $("#view").innerHTML = (RO && view !== "waiting" ? `<p class="note ro-note">You have view-only access. An admin can change your role in Settings.</p>` : "") + views[view](m, sub);
    if (RO) $("#view").querySelectorAll("input, select, textarea, button").forEach((el) => { if (!el.closest(".ro-ok")) el.disabled = true; });
    // Each dropdown shows its worst area status and is highlighted when it holds the current page.
    const rank = { risk: 3, work: 2, good: 1 };
    document.querySelectorAll("nav.mainnav .dd").forEach((g) => {
      const worst = [...g.querySelectorAll(".dot")].map((d) => d.className.replace("dot", "").trim()).filter((s) => rank[s]).sort((x, y) => rank[y] - rank[x])[0];
      g.querySelector(".gdot").className = "gdot " + (worst || "");
      g.classList.toggle("active", !!g.querySelector("a.active"));
      g.classList.remove("open"); g.querySelector(".navbtn").setAttribute("aria-expanded", "false");
    });
    $("#practice").textContent = `${orgName()} · ${SZ().label}`;
    $("#tbadge").textContent = m.tmpl.filter((t) => t.reviewBecause.length).length || "";
    $("#vbadge").textContent = m.vLate.length || "";
    const s = $("#tsearch");
    if (s) s.addEventListener("input", () => document.querySelectorAll(".tcard").forEach((c) => { c.hidden = !c.dataset.search.includes(s.value.toLowerCase().trim()); }));
    const ed = $("form.edit") || $(".card.focus"); if (ed) ed.scrollIntoView({ block: "center" });
    document.body.classList.remove("nav-open");
    if (CLOUD) backend.afterRender(view);
  }
  const commit = () => { save(); render(); };
  const changedAssets = () => { if (state.sra.completed) state.sra.assetsChanged = true; };

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (RO && t.id !== "onlymine") return;
    if (t.dataset.seg) {
      const [kind, a, b] = t.dataset.seg.split(":");
      if (kind === "ans") { state.assets.find((x) => x.id === a).answers[b] = t.value; changedAssets(); }
      else if (kind === "va") { const v = state.vendors.find((x) => x.id === a); v.va = { ...(v.va || {}), [b]: t.value }; }
      else if (kind === "priv") state.privacy[a] = t.value;
      else if (kind === "irc") state.irChecks[a] = t.value;
      commit();
    }
    else if (t.dataset.task) { state.tasks.find((x) => x.id === t.dataset.task).done = t.checked; commit(); }
    else if (t.dataset.ctl) { state.controlStatus[t.dataset.ctl] = t.value; commit(); }
    else if (t.dataset.tier) { state.vendors.find((x) => x.id === t.dataset.tier).tier = t.value; commit(); }
    else if (t.dataset.size) { state.profile.size = t.value; commit(); }
    else if (t.name === "size" || t.name === "start") { t.closest(".sizes").querySelectorAll(".size").forEach((l) => l.classList.toggle("on", l.contains(t))); }
    else if (t.id === "onlymine") { ui.onlyMine = t.checked; render(); }
    else if (t.id === "import" && t.files[0]) {
      t.files[0].text().then((txt) => { const d = JSON.parse(txt); if (d.v !== 3) throw 0; state = d; commit(); if (CLOUD) backend.log("backup_imported"); alert("Backup imported."); }).catch(() => alert("That file isn't a valid backup."));
    }
  });

  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (f.closest("[data-auth]") || f.closest("#cloud-account") || f.closest("#cloud-users")) return;
    e.preventDefault();
    if (RO) return;
    const fd = new FormData(f);
    if (f.dataset.form) {
      const coll = f.dataset.form, rec = {};
      for (const [k, , type] of FIELDS()[coll]) rec[k] = type === "check" ? fd.has(k) : type === "number" ? Number(fd.get(k) || 0) : type === "date" ? fd.get(k) || null : String(fd.get(k) || "").trim();
      if (coll === "tasks" && !rec.dueDate) rec.dueDate = off(30);
      if (coll === "access" && !rec.received) rec.received = TODAY;
      if (coll === "incidents" && !rec.discovered) rec.discovered = TODAY;
      if (coll === "vulns" && !rec.found) rec.found = TODAY;
      if (["phishing", "exercises", "evidence"].includes(coll) && !rec.date) rec.date = TODAY;
      const e2 = ui.editing;
      if (e2.id) Object.assign(state[coll].find((x) => x.id === e2.id), rec);
      else state[coll].push({ id: uid(), ...(coll === "assets" ? { answers: {} } : {}), ...(coll === "tasks" ? { done: false, risk: null } : {}), ...(coll === "vendors" ? { va: {}, assessed: null } : {}), ...rec });
      if (coll === "assets") changedAssets();
      ui.editing = null; commit();
    } else if (f.hasAttribute("data-setup")) {
      const size = fd.get("size") || "medium";
      if (fd.get("start") === "empty") state = emptyState(size); else { state.profile.size = size; state.profile.setupDone = true; }
      for (const k of ["practice", "privacy", "security"]) if (fd.get(k)) state.details[k] = String(fd.get(k)).trim();
      save(); location.hash = fd.get("start") === "empty" ? "#sra" : "#dashboard"; render();
    } else if (f.hasAttribute("data-sign")) {
      state.sra = { completed: TODAY, signedBy: fd.get("by"), assetsChanged: false }; commit();
    } else if (f.hasAttribute("data-details")) {
      state.details = Object.fromEntries(fd); commit(); $("#saved").textContent = "Saved.";
    } else if (f.hasAttribute("data-irteam")) {
      state.irTeam = Object.fromEntries([...fd].map(([k, v]) => [k, String(v).trim()])); commit(); $("#irsaved").textContent = "Saved.";
    } else if (f.hasAttribute("data-prepared")) {
      state.prepared = { by: fd.get("by"), date: TODAY }; commit();
    }
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (b.id === "menu") { b.setAttribute("aria-expanded", String(document.body.classList.toggle("nav-open"))); return; }
    if (b.classList.contains("navbtn")) {
      const g = b.parentElement, open = !g.classList.contains("open");
      document.querySelectorAll("nav.mainnav .dd.open").forEach((x) => { x.classList.remove("open"); x.querySelector(".navbtn").setAttribute("aria-expanded", "false"); });
      g.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open)); return;
    }
    if (d.add) { ui.editing = { coll: d.add, id: null }; render(); }
    else if (d.addev) { ui.editing = { coll: "evidence", id: null, preset: { item: d.addev, date: TODAY } }; render(); }
    else if (d.edit) { const [coll, id] = d.edit.split(":"); ui.editing = { coll, id }; render(); }
    else if (d.del) { const [coll, id] = d.del.split(":"); if (confirm("Delete this item?")) { state[coll] = state[coll].filter((x) => x.id !== id); if (coll === "assets") changedAssets(); commit(); } }
    else if ("cancel" in d) { ui.editing = null; render(); }
    else if (d.trained) { state.workforce.find((w) => w.id === d.trained).trainedDate = TODAY; commit(); }
    else if (d.ack) { state.workforce.find((w) => w.id === d.ack).ackDate = TODAY; commit(); }
    else if (d.fulfil) { const r = state.access.find((x) => x.id === d.fulfil); r.status = "fulfilled"; r.fulfilled = TODAY; commit(); }
    else if (d.tpreview) { state.thirdAccess.find((x) => x.id === d.tpreview).lastReview = TODAY; commit(); }
    else if (d.assess) { ui.assessing = d.assess; render(); }
    else if (d.vdone) { const v = state.vendors.find((x) => x.id === d.vdone); v.assessed = TODAY; ui.assessing = null; commit(); }
    else if ("vclose" in d) { ui.assessing = null; render(); }
    else if (d.vfix) { const v = state.vulns.find((x) => x.id === d.vfix); v.status = "fixed"; v.fixed = TODAY; commit(); }
    else if (d.kevfix) { state.kevStatus[d.kevfix] = { status: "fixed", date: TODAY }; commit(); }
    else if (d.kevaccept) { state.kevStatus[d.kevaccept] = { status: "accepted", date: TODAY, by: state.details.security || "Security Officer", until: off(90) }; commit(); }
    else if (d.kevreopen) { delete state.kevStatus[d.kevreopen]; commit(); }
    else if (d.risktask) {
      const r = model().risks.find((x) => x.id === d.risktask);
      state.tasks.push({ id: uid(), title: `Fix: ${r.title} (${r.where})`, type: r.source, priority: r.level, dueDate: off(r.level === "High" ? 30 : r.level === "Medium" ? 60 : 90), done: false, risk: r.id }); commit();
    } else if (d.kev) {
      const s = updates.security.find((x) => x.cve === d.kev);
      state.tasks.push({ id: uid(), title: `Patch ${s.vendor} ${s.product} (${s.cve})`, type: "Patch", priority: "High", dueDate: off(s.ransomware ? 7 : 15), done: false, risk: "kev:" + s.cve }); commit();
    } else if (d.dl) { const [, sub] = location.hash.slice(1).split("/"); downloadTemplate(T.find((t) => t.id === sub), d.dl); }
    else if (d.adopt) { if (state.adopted[d.adopt]) delete state.adopted[d.adopt]; else state.adopted[d.adopt] = TODAY; commit(); }
    else if (b.id === "live") liveCheck();
    else if (b.id === "export") download(`greenlink-backup-${TODAY}.json`, new Blob([JSON.stringify(state, null, 1)], { type: "application/json" }));
    else if (b.id === "reset" && confirm("Replace everything with the sample data?")) { const size = state.profile.size; state = seedState(); state.profile = { size, setupDone: true }; commit(); if (CLOUD) backend.log("workspace_reset", "sample data"); }
    else if (b.id === "blank" && confirm("Clear everything and start with an empty workspace? Export a backup first if you need one.")) { state = emptyState(state.profile.size); commit(); if (CLOUD) backend.log("workspace_reset", "empty"); location.hash = "#sra"; }
    else if (b.id === "rerun") { state.profile.setupDone = false; save(); location.hash = "#setup"; render(); }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest("nav.mainnav .dd, .acct")) document.querySelectorAll(".dd.open, .acct.open").forEach((x) => x.classList.remove("open")); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.querySelectorAll(".dd.open, .acct.open").forEach((x) => x.classList.remove("open")); });
  window.addEventListener("hashchange", () => { ui.editing = null; ui.assessing = null; render(); scrollTo(0, 0); });

  render();
  loadUpdates();
};
