/* Greenlink CyberGRC sign-in, organizations, roles and the shared workspace (Supabase).
 * With no Supabase settings in js/config.js the app runs as the browser-only demo. */
(() => {
  "use strict";
  const CFG = window.GREENLINK_CONFIG || {};
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (s, el = document) => el.querySelector(s);
  const view = () => $("#view");

  if (!CFG.supabaseUrl || !CFG.supabaseKey) { window.startGreenlink(null); return; }

  const ROLES = { admin: "Admin", privacy: "Privacy Officer", security: "Security Officer", viewer: "Viewer" };
  const ROLE_HELP = { admin: "Everything, plus users and sign-in rules", privacy: "Edit the whole program", security: "Edit the whole program", viewer: "Read only (board members, auditors)" };
  const SITE = location.origin + location.pathname;
  const IDLE = Math.max(2, Number(CFG.idleMinutes) || 15) * 60e3;
  const MIN_PW = 12;

  // Refuse secret keys: they bypass every database rule and must never be in a web page.
  function secretKey(k) {
    if (/^sb_secret_/.test(k)) return true;
    try { return JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; } catch { return false; }
  }
  if (secretKey(CFG.supabaseKey) || !window.supabase) {
    view().innerHTML = `<div class="auth"><div class="auth-card"><h1>Sign-in is misconfigured</h1><p>${window.supabase ? "js/config.js contains a <b>secret</b> (service role) key. Remove it now, rotate it in Supabase (Settings → API keys), and use the publishable or anon key instead." : "The sign-in library didn't load."}</p></div></div>`;
    document.body.classList.add("is-auth");
    return;
  }

  // Read the link's details before the client consumes them.
  const HASH = location.hash;
  const urlError = new URLSearchParams(HASH.slice(1)).get("error_description");
  const fromLink = /access_token/.test(HASH), recoveryLink = /type=recovery/.test(HASH);

  // "Explore the demo" from the sign-in page: the browser-only sample, never mixed with the shared workspace.
  const SITE0 = location.origin + location.pathname;
  if (fromLink || urlError) sessionStorage.removeItem("greenlink-demo");
  if (sessionStorage.getItem("greenlink-demo")) {
    const d = $(".demo");
    if (d) d.innerHTML = `You're exploring the demo with sample data, saved only in this browser. Don't enter patient information. <button class="link light" id="exitdemo">Exit demo and sign in</button>`;
    $(".topbar .meta").insertAdjacentHTML("afterbegin", `<button class="textlink" id="demosignin">Sign in</button>`);
    const exit = () => { sessionStorage.removeItem("greenlink-demo"); location.replace(SITE0); };
    $("#exitdemo").addEventListener("click", exit); $("#demosignin").addEventListener("click", exit);
    window.startGreenlink(null);
    return;
  }

  { const d = $(".demo"); if (d) d.textContent = "Sign in to continue. Don't enter patient information (PHI) unless your Supabase plan includes a signed BAA."; }

  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "greenlink-auth" }
  });

  let started = false, recovering = false, backend = null, user = null;
  const cleanUrl = () => { if (/access_token|error_description|type=/.test(location.hash)) history.replaceState(null, "", SITE + "#dashboard"); };

  /* ---------- screens ---------- */
  const PITCH = `<div class="pitch"><p class="eyebrow">HIPAA compliance for clinics and hospitals</p>
      <h2>Run your whole HIPAA program in one place, with the next step always clear</h2>
      <ul class="ticks"><li>Tells you what to fix first, in the order HHS investigators check</li><li>Risk analysis, BAAs, vendors, ransomware defenses, staff training and incident response</li><li>Healthcare policy templates and daily HIPAA rule and exploited-vulnerability alerts</li><li>Audit evidence ready when OCR asks</li></ul>
      <div class="pitch-demo"><button class="btn pill light" data-a="demo">Explore the demo →</button><small>No account needed. Sample data, saved only in your browser.</small></div></div>`;
  function screen(title, body, foot = "", pitch = false) {
    document.body.classList.add("is-auth");
    view().innerHTML = `<div class="auth${pitch ? " landing" : ""}">${pitch ? PITCH : ""}<div class="auth-card"><h1>${title}</h1>${body}${foot ? `<div class="auth-foot">${foot}</div>` : ""}</div></div>`;
    const first = $("#view input:not([type=hidden])"); if (first) first.focus();
  }
  const msg = (text, kind = "bad") => { const m = $("#authmsg"); if (m) { m.className = "authmsg " + kind; m.textContent = text; } };
  const busy = (form, on) => form.querySelectorAll("button").forEach((b) => { b.disabled = on; });
  const pwField = (name = "password", label = "Password", auto = "current-password") => `<label>${label}<input type="password" name="${name}" required autocomplete="${auto}" ${auto === "new-password" ? `minlength="${MIN_PW}"` : ""}></label>`;
  const note = sessionStorage.getItem("greenlink-note"); sessionStorage.removeItem("greenlink-note");

  const show = {
    signin(text, kind) {
      screen("Sign in to Greenlink CyberGRC", `<p class="authmsg ${kind || (text ? "bad" : "")}" id="authmsg">${esc(text || "")}</p>
        <form data-auth="signin" class="auth-form"><label>Work email<input type="email" name="email" required autocomplete="username"></label>${pwField()}<button class="btn big">Sign in</button></form>`,
        `<button class="link" data-a="forgot">Forgot password?</button> · New here? <button class="link" data-a="signup">Create an account</button>`, true);
    },
    signup() {
      screen("Create your account", `<p class="muted">Use your work email. If your organization already uses Greenlink, an admin must invite this address first; you'll join automatically.</p><p class="authmsg" id="authmsg"></p>
        <form data-auth="signup" class="auth-form"><label>Work email<input type="email" name="email" required autocomplete="username"></label>${pwField("password", `Password (at least ${MIN_PW} characters)`, "new-password")}${pwField("password2", "Repeat password", "new-password")}<button class="btn big">Create account</button></form>`,
        `Already have an account? <button class="link" data-a="signin">Sign in</button>`);
    },
    forgot() {
      screen("Reset your password", `<p class="muted">We'll email you a link to choose a new password.</p><p class="authmsg" id="authmsg"></p>
        <form data-auth="forgot" class="auth-form"><label>Work email<input type="email" name="email" required autocomplete="username"></label><button class="btn big">Send reset link</button></form>`,
        `<button class="link" data-a="signin">Back to sign in</button>`);
    },
    checkEmail(email, why) {
      screen("Check your email", `<p>We sent a link to <b>${esc(email)}</b>. ${why === "reset" ? "Open it to choose a new password." : "Open it to confirm your address, then sign in."}</p><p class="muted">No email after a few minutes? Check spam, or ask your administrator whether this address can sign up.</p><p class="authmsg" id="authmsg"></p>`,
        `${why === "reset" ? "" : `<button class="link" data-a="resend" data-email="${esc(email)}">Send it again</button> · `}<button class="link" data-a="signin">Back to sign in</button>`);
    },
    recovery() {
      screen("Choose a new password", `<p class="authmsg" id="authmsg"></p><form data-auth="recovery" class="auth-form">${pwField("password", `New password (at least ${MIN_PW} characters)`, "new-password")}${pwField("password2", "Repeat new password", "new-password")}<button class="btn big">Save password</button></form>`);
    },
    async mfa() {
      const { data } = await sb.auth.mfa.listFactors();
      const f = data?.totp?.[0];
      if (!f) return show.signin("Two-step sign-in is required but no authenticator is set up. Contact your administrator.");
      screen("Two-step sign-in", `<p>Enter the 6-digit code from your authenticator app.</p><p class="authmsg" id="authmsg"></p>
        <form data-auth="mfa" class="auth-form"><input type="hidden" name="factor" value="${esc(f.id)}"><label>Code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="btn big">Verify</button></form>`,
        `<button class="link" data-a="signout">Sign out</button>`);
    },
    async enrollRequired(org) {
      screen("Set up two-step sign-in", `<p>${esc(org.name)} requires two-step sign-in. Scan this code with an authenticator app (Microsoft Authenticator, Google Authenticator, 1Password or similar), then enter the 6-digit code.</p><div id="enroll"></div>`, `<button class="link" data-a="signout">Sign out</button>`);
      await enrollInto($("#enroll"), () => start(true));
    },
    async noOrg() {
      screen("Join or create an organization", `<p>You're signed in as <b>${esc(user.email)}</b>, but you aren't part of an organization yet.</p>
        <div class="note">If your hospital or clinic already uses Greenlink, ask an admin to invite <b>${esc(user.email)}</b> in Settings → Users, then <button class="link" data-a="recheck">check again</button>.</div>
        <h2>Or create a new organization</h2><p class="muted">You'll be its admin and can invite colleagues.</p><p class="authmsg" id="authmsg"></p>
        <form data-auth="createorg" class="auth-form"><label>Organization name<input name="name" required maxlength="200" placeholder="e.g. Riverside Community Hospital"></label><button class="btn big">Create organization</button></form>`,
        `<button class="link" data-a="signout">Sign out</button>`);
    },
    chooseOrg(list) {
      screen("Choose an organization", `<ul class="rows">${list.map((m) => `<li><div><b>${esc(m.organizations.name)}</b><small>${ROLES[m.role]}</small></div><button class="btn small" data-a="pick" data-org="${esc(m.org_id)}">Open</button></li>`).join("")}</ul>`,
        `<button class="link" data-a="signout">Sign out</button>`);
    }
  };

  /* ---------- authenticator enrollment (used on the setup screen and in Settings) ---------- */
  async function enrollInto(box, done) {
    box.innerHTML = `<p class="muted">Preparing…</p>`;
    const { data: list } = await sb.auth.mfa.listFactors();
    for (const f of (list?.all || []).filter((x) => x.status !== "verified")) await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator " + new Date().toISOString().slice(0, 16) });
    if (error) { box.innerHTML = `<p class="authmsg bad">${esc(error.message)}</p>`; return; }
    const qr = String(data.totp.qr_code || "");
    box.innerHTML = `<div class="enroll"><img alt="QR code for your authenticator app" src="${/^data:image\/svg\+xml/.test(qr) ? esc(qr) : ""}" width="180" height="180">
      <div><p class="muted">Can't scan? Enter this key in the app:</p><code class="secret">${esc(data.totp.secret)}</code>
      <form data-auth="enroll" class="auth-form"><input type="hidden" name="factor" value="${esc(data.id)}"><label>6-digit code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="btn">Turn on two-step sign-in</button></form><p class="authmsg" id="enrollmsg"></p></div></div>`;
    enrollDone = done;
  }
  let enrollDone = null;

  /* ---------- after sign-in: MFA, organization, workspace ---------- */
  async function start(fresh) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return show.signin();
    user = session.user;
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") return show.mfa();
    await sb.rpc("accept_invites");
    const { data: mems, error } = await sb.from("members").select("org_id, role, organizations(id, name, require_mfa)").eq("user_id", user.id);
    if (error) return show.signin("Couldn't load your organizations: " + error.message);
    if (!mems.length) return show.noOrg();
    const saved = localStorage.getItem("greenlink-org");
    const mem = mems.length === 1 ? mems[0] : mems.find((m) => m.org_id === saved);
    if (!mem) return show.chooseOrg(mems);
    const org = mem.organizations;
    if (org.require_mfa && aal?.currentLevel !== "aal2") return show.enrollRequired(org);
    const { data: ws, error: wErr } = await sb.from("workspaces").select("data, version, updated_at, updated_by_email").eq("org_id", org.id).maybeSingle();
    if (wErr || !ws) return show.signin("Couldn't open the workspace" + (wErr ? ": " + wErr.message : ". Two-step sign-in may be required."));
    localStorage.setItem("greenlink-org", org.id);
    if (fresh) log("signed_in", org.id);
    launch(org, mem.role, ws, mems.length > 1);
  }

  function log(action, orgId, detail) {
    return sb.rpc("log_event", { p_org: orgId || backend?.org.id, p_action: action, p_detail: detail || null }).then(() => {}, () => {});
  }

  /* ---------- shared workspace saving with conflict detection ---------- */
  let version = 0, pending = null, timer = null, saving = Promise.resolve(), conflict = false;
  function setStatus(text, kind = "") { const s = $("#savestate"); if (s) { s.textContent = text; s.className = "savestate " + kind; } }
  function queueSave(state) {
    if (conflict) return;
    pending = state; clearTimeout(timer); setStatus("Saving…");
    timer = setTimeout(flush, 700);
  }
  function flush() {
    clearTimeout(timer);
    if (!pending || conflict) return saving;
    const data = JSON.parse(JSON.stringify(pending)); pending = null;
    saving = saving.then(async () => {
      const { data: rows, error } = await sb.from("workspaces").update({ data, version: version + 1 }).eq("org_id", backend.org.id).eq("version", version).select("version, updated_at");
      if (error) { setStatus("Not saved: " + error.message, "bad"); return; }
      if (!rows.length) {
        conflict = true;
        setStatus("Not saved", "bad");
        banner(`Someone else saved changes to this workspace. Your latest change wasn't saved. <button class="btn small" data-a="reload">Reload the latest version</button>`);
        return;
      }
      version = rows[0].version;
      setStatus("Saved " + new Date(rows[0].updated_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), "ok");
    });
    return saving;
  }
  window.addEventListener("beforeunload", (e) => { if (pending) { e.preventDefault(); e.returnValue = ""; } });
  function banner(html) {
    let b = $("#authbanner");
    if (!b) { b = document.createElement("div"); b.id = "authbanner"; b.className = "authbanner"; document.body.prepend(b); }
    b.innerHTML = html; b.hidden = !html;
  }

  function launch(org, role, ws, multi) {
    version = ws.version;
    backend = {
      org, role, user: { id: user.id, email: user.email }, data: ws.data,
      queueSave, log: (a, d) => log(a, org.id, d),
      afterRender(viewName) { if (viewName === "settings") renderSettings(); }
    };
    document.body.classList.remove("is-auth");
    document.body.classList.toggle("readonly", role === "viewer");
    const demo = $(".demo");
    if (demo) demo.textContent = "Don't enter patient information (PHI) unless your Supabase plan includes a signed BAA.";
    const initials = esc(user.email.slice(0, 1).toUpperCase());
    $(".meta").innerHTML = `<span id="savestate" class="savestate">${ws.updated_by_email ? "Last saved by " + esc(ws.updated_by_email) : ""}</span>
      <div class="acct"><button class="textlink acctbtn" data-a="acct" aria-haspopup="true"><span class="avatar">${initials}</span>Account<span class="chev" aria-hidden="true">⌄</span></button>
        <div class="ddpanel right"><div class="acctinfo"><b>${esc(user.email)}</b><small>${ROLES[role]} · ${esc(org.name)}</small></div>
          <a href="#settings"><span>Settings</span></a>${multi ? `<button class="ddlink" data-a="switchorg">Switch organization</button>` : ""}<button class="ddlink" data-a="signout">Sign out</button></div></div>
      <a class="btn pill" href="#audit">Audit report</a>`;
    cleanUrl();
    started = true;
    window.startGreenlink(backend);
    idleWatch();
  }

  /* ---------- Settings: account, two-step sign-in, users ---------- */
  async function renderSettings() {
    const acct = $("#cloud-account"); if (!acct) return;
    const { data: f } = await sb.auth.mfa.listFactors();
    const totp = f?.totp || [];
    acct.innerHTML = `<section class="card"><h2>Your account</h2>
      <div class="statrow"><div><strong>${esc(user.email)}</strong><span>${ROLES[backend.role]} at ${esc(backend.org.name)}</span></div></div>
      <h3>Two-step sign-in</h3>${totp.length ? `<p>${'<span class="badge ok">On</span>'} You'll be asked for a code from your authenticator app at each sign-in.</p><button class="btn ghost small" data-a="unenroll" data-factor="${esc(totp[0].id)}">Turn off</button>`
        : `<p>${'<span class="badge warn">Off</span>'} Protect your account with a code from an authenticator app.</p><div id="enroll-settings"><button class="btn small" data-a="enrollstart">Set up two-step sign-in</button></div>`}
      <h3>Change password</h3><form data-auth="changepw" class="form inline">${pwField("password", `New password (at least ${MIN_PW} characters)`, "new-password")}<button class="btn ghost">Change password</button></form><p class="authmsg" id="acctmsg"></p>
</section>`;
    if (backend.role === "admin") renderUsers();
  }

  async function renderUsers() {
    const box = $("#cloud-users"); if (!box) return;
    const org = backend.org;
    const [{ data: members }, { data: invites }, { data: logRows }] = await Promise.all([
      sb.from("members").select("user_id, email, role, created_at").eq("org_id", org.id).order("email"),
      sb.from("invites").select("email, role, created_at").eq("org_id", org.id).order("created_at", { ascending: false }),
      sb.from("access_log").select("email, action, detail, at").eq("org_id", org.id).order("at", { ascending: false }).limit(25)
    ]);
    const sel = (m) => `<select data-a="role" data-user="${esc(m.user_id)}">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${m.role === k ? "selected" : ""}>${v}</option>`).join("")}</select>`;
    box.innerHTML = `<section class="card"><h2>Users &amp; roles <small class="muted">${(members || []).length} people</small></h2>
      <p class="authmsg" id="usermsg"></p>
      <table class="t"><thead><tr><th>Email</th><th>Role</th><th>Added</th><th></th></tr></thead><tbody>
      ${(members || []).map((m) => `<tr><td>${esc(m.email)}${m.user_id === user.id ? " (you)" : ""}</td><td>${sel(m)}</td><td>${new Date(m.created_at).toLocaleDateString()}</td><td><button class="link red" data-a="remove" data-user="${esc(m.user_id)}" data-email="${esc(m.email)}">Remove</button></td></tr>`).join("")}</tbody></table>
      <h3>Invite someone</h3>
      <form data-auth="invite" class="form inline"><label>Work email<input type="email" name="email" required></label><label>Role<select name="role">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${k === "viewer" ? "selected" : ""}>${v} · ${ROLE_HELP[k]}</option>`).join("")}</select></label><button class="btn">Invite</button></form>
      <p class="muted">Greenlink doesn't send the email: tell them to create an account at <a href="${esc(SITE)}">${esc(SITE)}</a> with this address. They join automatically after confirming it.</p>
      ${(invites || []).length ? `<h3>Waiting to join</h3><ul class="rows">${invites.map((i) => `<li><div><b>${esc(i.email)}</b><small>${ROLES[i.role]} · invited ${new Date(i.created_at).toLocaleDateString()}</small></div><button class="link red" data-a="uninvite" data-email="${esc(i.email)}">Cancel</button></li>`).join("")}</ul>` : ""}
      <h3>Sign-in rules</h3>
      <label class="chk"><input type="checkbox" data-a="requiremfa" ${org.require_mfa ? "checked" : ""}> Require two-step sign-in for everyone</label>
      <p class="muted">Recommended for medium and large organizations. Each person is asked to set it up at their next sign-in. Everyone is signed out after ${Math.round(IDLE / 60e3)} minutes without activity.</p>
      <h3>Recent account activity</h3>
      <table class="t"><thead><tr><th>When</th><th>Who</th><th>What</th></tr></thead><tbody>${(logRows || []).map((r) => `<tr><td>${new Date(r.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td><td>${esc(r.email || "—")}</td><td>${esc(r.action.replace(/_/g, " "))}${r.detail ? ": " + esc(r.detail) : ""}</td></tr>`).join("") || `<tr><td colspan="3">No activity yet.</td></tr>`}</tbody></table>
    </section>`;
  }
  const userMsg = (t, k = "bad") => { const m = $("#usermsg"); if (m) { m.className = "authmsg " + k; m.textContent = t; } };

  /* ---------- automatic sign-out after inactivity ---------- */
  function idleWatch() {
    let last = Date.now(), warned = false;
    const bump = () => { last = Date.now(); if (warned) { warned = false; banner(""); } };
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach((ev) => document.addEventListener(ev, bump, { passive: true }));
    // Browsers send "mouse moved" events when the page shifts under a still pointer; count only real movement.
    document.addEventListener("mousemove", (e) => { if (e.movementX || e.movementY) bump(); }, { passive: true });
    setInterval(async () => {
      const idle = Date.now() - last;
      if (idle >= IDLE) { sessionStorage.setItem("greenlink-note", `You were signed out after ${Math.round(IDLE / 60e3)} minutes without activity.`); await signOut("timed_out"); }
      else if (idle >= IDLE - 60e3 && !warned) { warned = true; banner(`You'll be signed out in about a minute because of inactivity. <button class="btn small" data-a="stay">Stay signed in</button>`); }
    }, 10e3);
  }

  async function signOut(reason = "signed_out") {
    try { await flush(); } catch { /* keep going */ }
    if (backend) await Promise.race([log(reason), new Promise((r) => setTimeout(r, 2000))]);
    await sb.auth.signOut({ scope: "local" });
    location.replace(SITE);
  }

  /* ---------- events ---------- */
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest("form[data-auth]"); if (!f) return;
    e.preventDefault(); e.stopPropagation();
    const fd = new FormData(f), kind = f.dataset.auth;
    const email = String(fd.get("email") || "").trim().toLowerCase();
    busy(f, true);
    try {
      if (kind === "signin") {
        const { error } = await sb.auth.signInWithPassword({ email, password: fd.get("password") });
        if (error) return msg(/confirm/i.test(error.message) ? "Confirm your email address first: open the link we sent you." : "Email or password is incorrect.");
        return start(true);
      }
      if (kind === "signup" || kind === "recovery" || kind === "changepw") {
        const pw = String(fd.get("password"));
        const out = kind === "changepw" ? (t) => { const m = $("#acctmsg"); m.className = "authmsg bad"; m.textContent = t; } : msg;
        if (pw.length < MIN_PW) return out(`Use at least ${MIN_PW} characters.`);
        if (fd.has("password2") && pw !== fd.get("password2")) return out("The passwords don't match.");
        if (kind === "signup") {
          const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: SITE } });
          if (error) return msg(error.message);
          return data.session ? start(true) : show.checkEmail(email, "signup");
        }
        const { error } = await sb.auth.updateUser({ password: pw });
        if (error) return out(error.message);
        if (kind === "changepw") { log("password_changed"); f.reset(); const m = $("#acctmsg"); m.className = "authmsg ok"; m.textContent = "Password changed."; return; }
        recovering = false; cleanUrl();
        return start(true);
      }
      if (kind === "forgot") {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: SITE });
        if (error) return msg(error.message);
        return show.checkEmail(email, "reset");
      }
      if (kind === "mfa") {
        const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fd.get("factor"), code: String(fd.get("code")).trim() });
        if (error) return msg("That code didn't work. Check the time on your phone and try the newest code.");
        return start(true);
      }
      if (kind === "enroll") {
        const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fd.get("factor"), code: String(fd.get("code")).trim() });
        if (error) { const m = $("#enrollmsg"); m.className = "authmsg bad"; m.textContent = "That code didn't work. Try the newest code."; return; }
        if (backend) log("mfa_enabled");
        const done = enrollDone; enrollDone = null;
        return done && done();
      }
      if (kind === "createorg") {
        const { data, error } = await sb.rpc("create_organization", { p_name: String(fd.get("name")).trim() });
        if (error) return msg(error.message);
        localStorage.setItem("greenlink-org", data);
        return start(false);
      }
      if (kind === "invite") {
        const { error } = await sb.from("invites").upsert({ org_id: backend.org.id, email, role: fd.get("role") });
        if (error) return userMsg(error.message);
        await renderUsers(); userMsg(`Invited ${email}. Ask them to create an account with that address.`, "ok");
      }
    } catch (err) {
      msg("Something went wrong: " + (err.message || err));
    } finally { busy(f, false); }
  }, true);

  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-a]"); if (!b || b.tagName === "SELECT" || b.type === "checkbox") return;
    const a = b.dataset.a;
    if (a === "demo") { sessionStorage.setItem("greenlink-demo", "1"); location.replace(SITE + "#dashboard"); location.reload(); return; }
    if (a === "signin") show.signin();
    else if (a === "signup") show.signup();
    else if (a === "forgot") show.forgot();
    else if (a === "signout") signOut();
    else if (a === "acct") { e.stopPropagation(); b.parentElement.classList.toggle("open"); }
    else if (a === "stay") banner("");
    else if (a === "reload") location.reload();
    else if (a === "recheck") start(false);
    else if (a === "pick") { localStorage.setItem("greenlink-org", b.dataset.org); start(true); }
    else if (a === "switchorg") { await flush(); localStorage.removeItem("greenlink-org"); location.reload(); }
    else if (a === "resend") { const { error } = await sb.auth.resend({ type: "signup", email: b.dataset.email, options: { emailRedirectTo: SITE } }); msg(error ? error.message : "Sent again.", error ? "bad" : "ok"); }
    else if (a === "enrollstart") enrollInto($("#enroll-settings"), renderSettings);
    else if (a === "unenroll") {
      if (!confirm("Turn off two-step sign-in for your account?")) return;
      const { error } = await sb.auth.mfa.unenroll({ factorId: b.dataset.factor });
      if (error) { const m = $("#acctmsg"); m.className = "authmsg bad"; m.textContent = error.message; return; }
      log("mfa_removed"); await sb.auth.refreshSession(); renderSettings();
    } else if (a === "remove") {
      if (!confirm(`Remove ${b.dataset.email} from ${backend.org.name}?`)) return;
      const { error } = await sb.from("members").delete().eq("org_id", backend.org.id).eq("user_id", b.dataset.user);
      if (error) return userMsg(error.message);
      if (b.dataset.user === user.id) return location.reload();
      renderUsers();
    } else if (a === "uninvite") {
      await sb.from("invites").delete().eq("org_id", backend.org.id).eq("email", b.dataset.email); renderUsers();
    }
  });

  document.addEventListener("change", async (e) => {
    const t = e.target; if (!t.dataset || !t.dataset.a) return;
    e.stopPropagation();
    if (t.dataset.a === "role") {
      const { error } = await sb.from("members").update({ role: t.value }).eq("org_id", backend.org.id).eq("user_id", t.dataset.user);
      if (error) { userMsg(/admin/.test(error.message) ? "An organization must keep at least one admin." : error.message); return renderUsers(); }
      if (t.dataset.user === user.id) return location.reload();
      userMsg("Role updated.", "ok");
    } else if (t.dataset.a === "requiremfa") {
      if (t.checked) {
        const { data } = await sb.auth.mfa.listFactors();
        if (!data?.totp?.length) { t.checked = false; return userMsg("Turn on two-step sign-in for your own account first (above), so you don't lock yourself out."); }
      }
      const { error } = await sb.from("organizations").update({ require_mfa: t.checked }).eq("id", backend.org.id);
      if (error) { t.checked = !t.checked; return userMsg(error.message); }
      backend.org.require_mfa = t.checked; userMsg(t.checked ? "Two-step sign-in is now required for everyone." : "Two-step sign-in is now optional.", "ok");
    }
  }, true);

  sb.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") { recovering = true; setTimeout(show.recovery, 0); }
    else if (event === "SIGNED_OUT" && started) location.replace(SITE);
  });

  (async () => {
    const { data: { session } } = await sb.auth.getSession();
    if (recovering || (recoveryLink && session)) { recovering = true; return show.recovery(); }
    cleanUrl();
    if (urlError) return show.signin(urlError.replace(/\+/g, " ") + ". Request a new link.");
    if (!session) return show.signin(note || "", note ? "warn" : "");
    start(fromLink);
  })();
})();
