/* Sample practice data and the reference libraries the app uses.
 * Dates in SEED are day offsets from today (-5 = five days ago) so the demo always looks current;
 * they are turned into real dates the first time the app loads, and from then on everything is editable.
 */

/* ---------- Risk analysis question library ----------
 * Each question applies to some asset types. A "No" or "Unsure" answer creates a risk with the
 * given likelihood and impact (1-5). "why" explains the question in plain words.
 */
window.ASSET_TYPES = {
  ehr: "EHR / practice management", email: "Email & office suite", cloud: "Cloud app or file storage",
  laptop: "Laptops", desktop: "Desktops / workstations", mobile: "Phones & tablets", server: "Server / NAS",
  backup: "Backup system", network: "Firewall / network", remote: "Remote access / VPN",
  website: "Website, booking or patient portal", medical: "Networked medical device", paper: "Paper records"
};

window.QUESTIONS = [
  { id: "q_mfa", types: ["ehr", "email", "cloud", "remote"], q: "Is multi-factor authentication (MFA) required for every user, including admins?",
    why: "Stolen passwords are the most common way attackers get in. MFA stops most of these attacks.", risk: "Account takeover with a stolen password", l: 4, i: 5, cfr: "164.312(d)" },
  { id: "q_encrypt", types: ["laptop", "desktop", "mobile", "server", "backup"], q: "Is the storage encrypted (BitLocker, FileVault or device encryption) on every device?",
    why: "A lost or stolen encrypted device is usually not a reportable breach. An unencrypted one is.", risk: "Lost or stolen device exposes ePHI", l: 3, i: 5, cfr: "164.312(a)(2)(iv)" },
  { id: "q_patch", types: ["laptop", "desktop", "server", "backup", "network", "remote", "medical"], q: "Are security updates installed within 14 days (critical ones within 72 hours)?",
    why: "Ransomware groups exploit known, already-patched flaws. See the Updates tab for ones being used right now.", risk: "Exploitation of a known vulnerability", l: 4, i: 4, cfr: "164.308(a)(5)(ii)(B)" },
  { id: "q_edr", types: ["laptop", "desktop", "server"], q: "Is anti-malware / endpoint detection installed, up to date and monitored?",
    why: "Detects ransomware and malware before it spreads.", risk: "Malware or ransomware infection", l: 4, i: 5, cfr: "164.308(a)(5)(ii)(B)" },
  { id: "q_mdm", types: ["mobile"], q: "Is every phone or tablet that touches PHI enrolled in device management with remote wipe?",
    why: "Lets you lock and wipe a lost phone the same day.", risk: "Lost phone cannot be wiped", l: 3, i: 4, cfr: "164.310(d)(1)" },
  { id: "q_backup", types: ["ehr", "server", "cloud", "backup"], q: "Is data backed up daily with an offline or immutable copy, and was a restore tested in the last 90 days?",
    why: "Untested backups often fail when ransomware hits. OCR asks for your contingency plan and test records.", risk: "Ransomware or failure causes data loss and downtime", l: 3, i: 5, cfr: "164.308(a)(7)" },
  { id: "q_access", types: ["ehr", "email", "cloud"], q: "Are user accounts reviewed at least quarterly, and removed on a person's last day?",
    why: "Former staff and unused accounts are an easy way in.", risk: "Former staff or unused accounts keep access", l: 3, i: 4, cfr: "164.308(a)(4)" },
  { id: "q_logs", types: ["ehr", "email", "cloud", "server"], q: "Are audit logs turned on and reviewed at least monthly?",
    why: "Without reviews, snooping in records and break-ins go unnoticed.", risk: "Inappropriate access goes undetected", l: 3, i: 3, cfr: "164.312(b)" },
  { id: "q_baa", types: ["ehr", "email", "cloud", "website", "backup"], q: "If a vendor hosts or supports this system, is there a signed BAA?",
    why: "Every vendor that handles PHI must sign a Business Associate Agreement.", risk: "Vendor handles PHI without a BAA", l: 2, i: 4, cfr: "164.308(b)" },
  { id: "q_tracking", types: ["website"], q: "Are third-party tracking pixels (Meta, Google, TikTok, etc.) kept off pages where patients log in, book or fill in forms?",
    why: "Pixels on booking and portal pages can send health information to advertisers, a growing source of fines and class actions.", risk: "Tracking technology discloses PHI to third parties", l: 3, i: 4, cfr: "164.502(a)" },
  { id: "q_fw", types: ["network", "remote"], q: "Is admin access to the firewall or VPN limited, MFA-protected and not exposed to the internet?",
    why: "Firewalls and VPNs are among the most attacked devices in healthcare.", risk: "Firewall or VPN compromise", l: 4, i: 5, cfr: "164.312(e)(1)" },
  { id: "q_phys", types: ["server", "network", "paper", "medical"], q: "Is it in a locked area, with access limited to authorised staff?",
    why: "Physical safeguards are required and often overlooked.", risk: "Unauthorised physical access", l: 2, i: 3, cfr: "164.310(a)" }
];

/* HHS Healthcare and Public Health Cybersecurity Performance Goals (CPGs): the 10 "essential" goals. */
window.CPGS = [
  { id: "cpg1", name: "Mitigate known vulnerabilities" }, { id: "cpg2", name: "Email security" },
  { id: "cpg3", name: "Multifactor authentication" }, { id: "cpg4", name: "Basic cybersecurity training" },
  { id: "cpg5", name: "Strong encryption" }, { id: "cpg6", name: "Revoke credentials for departing workforce" },
  { id: "cpg7", name: "Basic incident planning and preparedness" }, { id: "cpg8", name: "Unique credentials" },
  { id: "cpg9", name: "Separate user and privileged accounts" }, { id: "cpg10", name: "Vendor / supplier cybersecurity requirements" }
];

window.SEED = {
  practice: { name: "Greenlink Family Clinic (sample)", location: "Newark, NJ", timezone: "America/New_York" },

  // trained: days since last annual training (null = never)
  workforce: [
    { name: "A. Rivera", role: "Physician", trained: 40, mfa: true, device: true },
    { name: "B. Chen", role: "Physician", trained: 120, mfa: true, device: true },
    { name: "C. Okafor", role: "Nurse practitioner", trained: 75, mfa: true, device: true },
    { name: "D. Patel", role: "Nurse", trained: 200, mfa: true, device: true },
    { name: "E. Johnson", role: "Nurse", trained: 33, mfa: true, device: true },
    { name: "F. Garcia", role: "Medical assistant", trained: 18, mfa: true, device: true },
    { name: "G. Smith", role: "Medical assistant", trained: 410, mfa: false, device: false },
    { name: "H. Nguyen", role: "Medical assistant", trained: 90, mfa: true, device: true },
    { name: "I. Brown", role: "Front desk", trained: 60, mfa: true, device: true },
    { name: "J. Davis", role: "Front desk", trained: 150, mfa: true, device: true },
    { name: "K. Wilson", role: "Front desk", trained: 12, mfa: true, device: true },
    { name: "L. Martinez", role: "Billing", trained: 280, mfa: true, device: true },
    { name: "M. Lee", role: "Billing", trained: 95, mfa: true, device: true },
    { name: "N. Thomas", role: "Practice manager", trained: 20, mfa: true, device: true },
    { name: "O. Moore", role: "Lab technician", trained: 300, mfa: true, device: true },
    { name: "P. Jackson", role: "Radiology tech", trained: 45, mfa: true, device: true },
    { name: "Q. White", role: "Nurse", trained: 130, mfa: true, device: true },
    { name: "R. Harris", role: "Physician", trained: 70, mfa: true, device: true },
    { name: "S. Clark", role: "Front desk", trained: null, mfa: false, device: false },
    { name: "T. Lewis", role: "IT / Security officer", trained: 10, mfa: true, device: true }
  ],

  // Assets that create, receive, store or send ePHI. stack: software, for matching vulnerability alerts.
  // answers: yes | no | unsure, per question id.
  assets: [
    { name: "ChartWell EHR (sample)", type: "ehr", stack: "ChartWell EHR", answers: { q_mfa: "yes", q_backup: "yes", q_access: "unsure", q_logs: "no", q_baa: "yes" } },
    { name: "Microsoft 365 email & files", type: "email", stack: "Microsoft 365", answers: { q_mfa: "no", q_access: "yes", q_logs: "yes", q_baa: "yes" } },
    { name: "Staff laptops (12)", type: "laptop", stack: "Microsoft Windows 11, Microsoft Office, Google Chrome", answers: { q_encrypt: "no", q_patch: "yes", q_edr: "yes" } },
    { name: "Exam room desktops (6)", type: "desktop", stack: "Microsoft Windows 11, Google Chrome", answers: { q_encrypt: "yes", q_patch: "yes", q_edr: "yes" } },
    { name: "Clinic phones (5)", type: "mobile", stack: "Apple iOS", answers: { q_encrypt: "yes", q_mdm: "unsure" } },
    { name: "Remote access to EHR", type: "remote", stack: "Fortinet FortiGate SSL VPN", answers: { q_mfa: "no", q_patch: "yes", q_fw: "yes" } },
    { name: "Office firewall", type: "network", stack: "Fortinet FortiGate", answers: { q_patch: "yes", q_fw: "yes", q_phys: "yes" } },
    { name: "Backup NAS", type: "backup", stack: "Synology DiskStation Manager DSM", answers: { q_encrypt: "yes", q_patch: "unsure", q_backup: "unsure", q_baa: "yes" } },
    { name: "Clinic website & online booking", type: "website", stack: "WordPress", answers: { q_tracking: "unsure", q_baa: "no" } },
    { name: "Digital X-ray workstation", type: "medical", stack: "Microsoft Windows 10", answers: { q_patch: "unsure", q_phys: "yes" } },
    { name: "Paper charts and forms", type: "paper", stack: "", answers: { q_phys: "unsure" } }
  ],
  sra: { completed: -60, signedBy: "T. Lewis (Security Officer)" },

  // fromQ: status calculated from the risk analysis answers (any No = fail, any Unsure = review, else pass).
  // auto: status calculated from another list. Other rows are manual and can be changed on the Controls tab.
  controls: [
    { id: "C01", area: "Identity", name: "MFA for all workforce accounts", cfr: "164.312(d)", auto: "mfa", cpg: "cpg3" },
    { id: "C02", area: "Identity", name: "Unique user IDs (no shared logins)", cfr: "164.312(a)(2)(i)", status: "pass", detail: "All users have named accounts", cpg: "cpg8" },
    { id: "C03", area: "Identity", name: "Access reviews and same-day removal", cfr: "164.308(a)(4)", fromQ: "q_access", cpg: "cpg6" },
    { id: "C04", area: "Identity", name: "Automatic logoff / screen lock", cfr: "164.312(a)(2)(iii)", status: "pass", detail: "10-minute lock enforced by policy" },
    { id: "C05", area: "Identity", name: "Separate admin and everyday accounts", cfr: "164.308(a)(3)", status: "review", detail: "2 staff use admin accounts for daily work", cpg: "cpg9" },
    { id: "C06", area: "Devices", name: "Encryption of devices and backups", cfr: "164.312(a)(2)(iv)", fromQ: "q_encrypt", cpg: "cpg5" },
    { id: "C07", area: "Devices", name: "Device compliance", cfr: "164.310(c)", auto: "device" },
    { id: "C08", area: "Devices", name: "Security patching", cfr: "164.308(a)(5)(ii)(B)", fromQ: "q_patch", cpg: "cpg1" },
    { id: "C09", area: "Devices", name: "Anti-malware / EDR", cfr: "164.308(a)(5)(ii)(B)", fromQ: "q_edr", cpg: "cpg1" },
    { id: "C10", area: "Devices", name: "Mobile device management", cfr: "164.310(d)(1)", fromQ: "q_mdm" },
    { id: "C11", area: "Email", name: "Phishing and spam filtering", cfr: "164.308(a)(5)(ii)(B)", status: "pass", detail: "No threats delivered in 30 days", cpg: "cpg2" },
    { id: "C12", area: "Email", name: "SPF, DKIM and DMARC", cfr: "164.312(e)(1)", status: "pass", detail: "DMARC policy: quarantine", cpg: "cpg2" },
    { id: "C13", area: "Email", name: "Secure email for PHI", cfr: "164.312(e)(2)(ii)", status: "pass", detail: "Encrypted send available and used", cpg: "cpg5" },
    { id: "C14", area: "Data", name: "Backups: offline copy, restore tested", cfr: "164.308(a)(7)", fromQ: "q_backup" },
    { id: "C15", area: "Data", name: "Audit logs enabled and reviewed", cfr: "164.312(b)", fromQ: "q_logs" },
    { id: "C16", area: "Network", name: "Firewall and VPN hardened", cfr: "164.312(e)(1)", fromQ: "q_fw", cpg: "cpg1" },
    { id: "C17", area: "Network", name: "MFA on remote access", cfr: "164.312(d)", fromQ: "q_mfa", types: ["remote"], cpg: "cpg3" },
    { id: "C18", area: "Network", name: "Guest Wi-Fi separated from clinical network", cfr: "164.312(e)(1)", status: "pass", detail: "Separate VLAN" },
    { id: "C19", area: "Administrative", name: "Risk analysis signed in last 12 months", cfr: "164.308(a)(1)(ii)(A)", auto: "sra" },
    { id: "C20", area: "Administrative", name: "Annual HIPAA training", cfr: "164.308(a)(5)", auto: "training", cpg: "cpg4" },
    { id: "C21", area: "Administrative", name: "BAAs current for all PHI vendors", cfr: "164.308(b)", auto: "baa", cpg: "cpg10" },
    { id: "C22", area: "Administrative", name: "Incident response plan adopted", cfr: "164.308(a)(6)", auto: "irp", cpg: "cpg7" },
    { id: "C23", area: "Administrative", name: "Privacy and Security Officers named", cfr: "164.308(a)(2), 164.530(a)", auto: "officers" },
    { id: "C24", area: "Privacy", name: "Right of access requests answered within 30 days", cfr: "164.524", auto: "access" },
    { id: "C25", area: "Privacy", name: "Website tracking technologies reviewed", cfr: "164.502(a)", fromQ: "q_tracking" },
    { id: "C26", area: "Physical", name: "Facility and media access controls", cfr: "164.310(a)", fromQ: "q_phys" }
  ],

  tasks: [
    { id: "T1", title: "Enable MFA for the 2 remaining users", type: "Security control", due: -11, priority: "High" },
    { id: "T2", title: "Encrypt the 2 unencrypted laptops", type: "Security control", due: -4, priority: "High" },
    { id: "T3", title: "Sign BAA with Imaging Partners LLC", type: "Vendor management", due: 3, priority: "High" },
    { id: "T4", title: "Request SOC 2 report from billing vendor", type: "Vendor management", due: 10, priority: "Medium" },
    { id: "T5", title: "Run a backup restore test", type: "Contingency", due: 7, priority: "Medium" },
    { id: "T6", title: "Turn on MFA for EHR remote access", type: "Security control", due: 14, priority: "High" },
    { id: "T7", title: "Check website booking page for tracking pixels", type: "Privacy", due: 21, priority: "Medium" },
    { id: "T8", title: "Update device encryption policy", type: "Policy", due: -30, priority: "Medium", done: true }
  ],

  // signed / expires: day offsets. baa: current | expired | missing | n/a
  vendors: [
    { name: "ChartWell EHR (sample)", service: "Electronic health records", phi: true, baa: "current", signed: -400, expires: 240, soc2: true, data: "Full clinical record" },
    { name: "ClaimPro Billing (sample)", service: "Medical billing", phi: true, baa: "current", signed: -270, expires: 95, soc2: false, data: "Demographics, insurance, codes" },
    { name: "Imaging Partners LLC (sample)", service: "Radiology reading", phi: true, baa: "missing", signed: null, expires: null, soc2: true, data: "Images, orders" },
    { name: "Microsoft 365", service: "Email and file storage", phi: true, baa: "current", signed: -700, expires: null, soc2: true, data: "Email, documents" },
    { name: "SecureShred Co. (sample)", service: "Document destruction", phi: true, baa: "expired", signed: -380, expires: -15, soc2: false, data: "Paper records" },
    { name: "Coffee Service Inc. (sample)", service: "Break room supplies", phi: false, baa: "n/a", signed: null, expires: null, soc2: false, data: "None" }
  ],

  // Patient right-of-access requests. Use your EHR's request number, never patient names.
  accessRequests: [
    { ref: "ROA-1041", received: -41, channel: "Patient portal", format: "Electronic", status: "fulfilled", fulfilled: -30 },
    { ref: "ROA-1042", received: -25, channel: "In person", format: "Paper", status: "open" },
    { ref: "ROA-1043", received: -36, channel: "Mail", format: "Electronic", status: "extended" },
    { ref: "ROA-1044", received: -6, channel: "Phone", format: "Electronic", status: "open" }
  ],

  // Security incidents. assessment: four-factor answers, each "low" or "high" risk.
  incidents: [
    { title: "Fax sent to wrong number", discovered: -20, type: "Misdirected communication", phi: true, individuals: 1,
      f1: "low", f2: "low", f3: "low", f4: "low", notifiedIndividuals: null, notes: "Recipient confirmed shredding in writing." },
    { title: "Phishing email clicked, password reset", discovered: -9, type: "Phishing", phi: false, individuals: 0,
      f1: "low", f2: "low", f3: "low", f4: "low", notifiedIndividuals: null, notes: "MFA blocked sign-in. No mailbox access." }
  ],

  appUsers: [
    { role: "Clinic owner", count: 1, desc: "Full access, billing and settings" },
    { role: "Compliance administrator", count: 2, desc: "Manage compliance, risks, policies and tasks" },
    { role: "Staff user", count: 3, desc: "Training, policy acknowledgments, assigned tasks" },
    { role: "Auditor", count: 0, desc: "Read-only access to reports and evidence" }
  ],

  // Templates the sample practice has already adopted (id: days ago)
  adopted: { npp: -300, irp: -200, breach: -200, sanctions: -200, training: -200, baa: -400 },
  details: { practice: "", privacy: "N. Thomas", security: "T. Lewis", phone: "", address: "", effective: "" }
};
