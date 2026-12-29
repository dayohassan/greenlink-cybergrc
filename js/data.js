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

/* HHS CPGs: the 10 "enhanced" goals, recommended for medium and large organizations. */
window.CPGS_ENHANCED = [
  { id: "e1", name: "Asset inventory" }, { id: "e2", name: "Third-party vulnerability disclosure" },
  { id: "e3", name: "Third-party incident reporting" }, { id: "e4", name: "Cybersecurity testing" },
  { id: "e5", name: "Cybersecurity mitigation" }, { id: "e6", name: "Detect and respond to relevant threats" },
  { id: "e7", name: "Network segmentation" }, { id: "e8", name: "Centralized log collection" },
  { id: "e9", name: "Centralized incident planning and preparedness" }, { id: "e10", name: "Configuration management" }
];

/* Organization size drives review schedules and how much of the program is shown.
 * Numbers are days between required reviews. */
window.SIZES = {
  small: { label: "Small", who: "Clinics, group practices, rural and critical access hospitals (under about 100 beds or 250 staff)",
    enhanced: false, depts: false, tpReview: 180, phish: 365, tabletop: 365, vendor: { critical: 365, high: 730, medium: 1095, low: 1825 } },
  medium: { label: "Medium", who: "Community and regional hospitals (about 100 to 400 beds)",
    enhanced: true, depts: true, tpReview: 90, phish: 90, tabletop: 180, vendor: { critical: 365, high: 365, medium: 730, low: 1095 } },
  large: { label: "Large", who: "Health systems, academic medical centers and multi-facility organizations (400+ beds)",
    enhanced: true, depts: true, tpReview: 30, phish: 30, tabletop: 90, vendor: { critical: 180, high: 365, medium: 730, low: 1095 } }
};

/* Days to fix a vulnerability. CISA-listed exploited flaws get the shortest deadline. */
window.VULN_SLA = { "KEV-ransomware": 7, KEV: 15, Critical: 15, High: 30, Medium: 90, Low: 180 };

window.VENDOR_QUESTIONS = [
  { id: "va_report", q: "A current SOC 2 Type II, HITRUST or ISO 27001 report has been reviewed" },
  { id: "va_mfa", q: "Vendor staff who can reach your data must use MFA" },
  { id: "va_encrypt", q: "Your data is encrypted in transit and at rest" },
  { id: "va_notify", q: "The contract or BAA requires them to tell you about incidents within a set time (for example 72 hours)" },
  { id: "va_vuln", q: "They patch their product and publish a vulnerability disclosure policy" },
  { id: "va_sub", q: "Subcontractors that touch PHI are disclosed and bound by a BAA" },
  { id: "va_ai", q: "They disclose any AI use of your data and do not train AI models on your PHI" },
  { id: "va_exit", q: "Return or destruction of your data at contract end is defined" },
  { id: "va_ins", q: "They carry cyber liability insurance" }
];

/* Privacy Rule checklist. auto items are calculated; the rest are answered on the Privacy Rule page. */
window.PRIVACY_CHECKS = [
  { id: "p_npp", q: "Notice of Privacy Practices adopted, posted and on your website", cfr: "164.520", auto: "npp" },
  { id: "p_access", q: "Records requests answered within 30 days, with a written procedure", cfr: "164.524", auto: "access" },
  { id: "p_min", q: "Minimum necessary policy adopted and role-based access set in the EHR", cfr: "164.502(b), 164.514(d)", auto: "minimum" },
  { id: "p_auth", q: "Valid authorization form used for disclosures that need one", cfr: "164.508", auto: "authorization" },
  { id: "p_training", q: "All workforce members trained on privacy in the last 12 months", cfr: "164.530(b)", auto: "training" },
  { id: "p_sanctions", q: "Sanctions policy adopted and applied consistently", cfr: "164.530(e)", auto: "sanctions" },
  { id: "p_tracking", q: "No tracking pixels on patient login, booking or form pages", cfr: "164.502(a)", auto: "tracking" },
  { id: "p_rule", q: "Privacy policies reviewed against the latest final Privacy Rule changes", cfr: "Part 164 Subpart E", auto: "rule" },
  { id: "p_accounting", q: "Accounting of disclosures log kept for 6 years", cfr: "164.528" },
  { id: "p_complaints", q: "Privacy complaints are logged, investigated and answered", cfr: "164.530(d)" },
  { id: "p_marketing", q: "PHI is never used for marketing or sold without authorization", cfr: "164.508(a)(3)-(4)" },
  { id: "p_amend", q: "Requests to amend records are handled within 60 days", cfr: "164.526" }
];

window.IR_ROLES = [
  { id: "lead", label: "Incident lead (makes the calls)", key: true }, { id: "security", label: "Security Officer", key: true },
  { id: "privacy", label: "Privacy Officer (breach decisions)", key: true }, { id: "it", label: "IT / forensics contact", key: true },
  { id: "legal", label: "Legal counsel", key: true }, { id: "comms", label: "Communications / media", key: false },
  { id: "exec", label: "Executive sponsor", key: true }, { id: "insurer", label: "Cyber insurer hotline", key: false },
  { id: "fbi", label: "Law enforcement contact (FBI field office / IC3)", key: false }
];
window.IR_CHECKS = [
  { id: "ir_downtime", q: "EHR downtime procedures and paper forms are current and were used in a drill" },
  { id: "ir_contacts", q: "An offline (printed) contact list exists in case email and phones are down" },
  { id: "ir_ransom", q: "A ransomware playbook says who can disconnect systems and who decides about restoring" },
  { id: "ir_backup", q: "Backups needed for recovery are offline or immutable and were restored in a test" }
];

window.DEPT_BY_ROLE = { Physician: "Clinical", "Nurse practitioner": "Clinical", Nurse: "Clinical", "Medical assistant": "Clinical",
  "Front desk": "Registration", Billing: "Revenue cycle", "Practice manager": "Administration", "Lab technician": "Laboratory",
  "Radiology tech": "Radiology", "IT / Security officer": "IT" };

window.SEED = {
  practice: { name: "Greenlink Community Hospital (sample)", location: "Newark, NJ", timezone: "America/New_York" },
  profile: { size: "medium" },
  ackMissing: ["G. Smith", "S. Clark", "L. Martinez", "O. Moore"],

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
    { id: "C08", area: "Devices", name: "Security patching", cfr: "164.308(a)(5)(ii)(B)", fromQ: "q_patch", cpg: "cpg1,e10" },
    { id: "C09", area: "Devices", name: "Anti-malware / EDR", cfr: "164.308(a)(5)(ii)(B)", fromQ: "q_edr", cpg: "cpg1" },
    { id: "C10", area: "Devices", name: "Mobile device management", cfr: "164.310(d)(1)", fromQ: "q_mdm" },
    { id: "C11", area: "Email", name: "Phishing and spam filtering", cfr: "164.308(a)(5)(ii)(B)", status: "pass", detail: "No threats delivered in 30 days", cpg: "cpg2" },
    { id: "C12", area: "Email", name: "SPF, DKIM and DMARC", cfr: "164.312(e)(1)", status: "pass", detail: "DMARC policy: quarantine", cpg: "cpg2" },
    { id: "C13", area: "Email", name: "Secure email for PHI", cfr: "164.312(e)(2)(ii)", status: "pass", detail: "Encrypted send available and used", cpg: "cpg5" },
    { id: "C14", area: "Data", name: "Backups: offline copy, restore tested", cfr: "164.308(a)(7)", fromQ: "q_backup" },
    { id: "C15", area: "Data", name: "Audit logs enabled and reviewed", cfr: "164.312(b)", fromQ: "q_logs", cpg: "e8" },
    { id: "C16", area: "Network", name: "Firewall and VPN hardened", cfr: "164.312(e)(1)", fromQ: "q_fw", cpg: "cpg1" },
    { id: "C17", area: "Network", name: "MFA on remote access", cfr: "164.312(d)", fromQ: "q_mfa", types: ["remote"], cpg: "cpg3" },
    { id: "C18", area: "Network", name: "Guest Wi-Fi separated from clinical network", cfr: "164.312(e)(1)", status: "pass", detail: "Separate VLAN", cpg: "e7" },
    { id: "C19", area: "Administrative", name: "Risk analysis signed in last 12 months", cfr: "164.308(a)(1)(ii)(A)", auto: "sra" },
    { id: "C20", area: "Administrative", name: "Annual HIPAA training", cfr: "164.308(a)(5)", auto: "training", cpg: "cpg4" },
    { id: "C21", area: "Administrative", name: "BAAs current for all PHI vendors", cfr: "164.308(b)", auto: "baa", cpg: "cpg10" },
    { id: "C22", area: "Administrative", name: "Incident response plan adopted", cfr: "164.308(a)(6)", auto: "irp", cpg: "cpg7" },
    { id: "C23", area: "Administrative", name: "Privacy and Security Officers named", cfr: "164.308(a)(2), 164.530(a)", auto: "officers" },
    { id: "C24", area: "Privacy", name: "Right of access requests answered within 30 days", cfr: "164.524", auto: "access" },
    { id: "C25", area: "Privacy", name: "Website tracking technologies reviewed", cfr: "164.502(a)", fromQ: "q_tracking" },
    { id: "C26", area: "Physical", name: "Facility and media access controls", cfr: "164.310(a)", fromQ: "q_phys" },
    { id: "C27", area: "Administrative", name: "Inventory of systems that hold ePHI", cfr: "164.308(a)(1)(ii)(A)", auto: "inventory", cpg: "e1" },
    { id: "C28", area: "Vendors", name: "Vendors must report incidents and vulnerabilities to you", cfr: "164.314(a)", auto: "vendorNotify", cpg: "e2,e3,cpg10" },
    { id: "C29", area: "Vendors", name: "PHI vendors assessed on schedule", cfr: "164.308(b)", auto: "vassess", cpg: "cpg10" },
    { id: "C30", area: "Vendors", name: "Third-party access to ePHI is MFA-protected and reviewed", cfr: "164.308(a)(4), 164.312(d)", auto: "tpaccess", cpg: "cpg3,cpg8" },
    { id: "C31", area: "Devices", name: "Vulnerabilities fixed within deadlines", cfr: "164.308(a)(1)(ii)(B)", auto: "vulns", cpg: "cpg1,e5" },
    { id: "C32", area: "Network", name: "Annual penetration test or security testing", cfr: "164.308(a)(8)", status: "review", detail: "Last external test over 12 months ago", cpg: "e4" },
    { id: "C33", area: "Network", name: "Threat detection and response (SIEM / managed detection)", cfr: "164.308(a)(1)(ii)(D)", status: "review", detail: "Alerts reviewed in business hours only", cpg: "e6" },
    { id: "C34", area: "Administrative", name: "Incident response exercise on schedule", cfr: "164.308(a)(6), 164.308(a)(7)(ii)(D)", auto: "exercise", cpg: "cpg7,e9" },
    { id: "C35", area: "Administrative", name: "Phishing simulations on schedule, click rate under 5%", cfr: "164.308(a)(5)(ii)(A)", auto: "phishing", cpg: "cpg4" },
    { id: "C36", area: "Administrative", name: "AI tools approved and covered by a BAA before use with PHI", cfr: "164.308(b), 164.502(e)", auto: "ai" }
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
    { name: "ChartWell EHR (sample)", service: "Electronic health records", phi: true, baa: "current", signed: -400, expires: 240, soc2: true, data: "Full clinical record", tier: "critical", assessed: -200, va: { va_report: "yes", va_mfa: "yes", va_encrypt: "yes", va_notify: "yes", va_vuln: "yes", va_sub: "yes", va_ai: "unsure", va_exit: "yes", va_ins: "yes" } },
    { name: "ClaimPro Billing (sample)", service: "Medical billing", phi: true, baa: "current", signed: -270, expires: 95, soc2: false, data: "Demographics, insurance, codes", tier: "high", assessed: -500, va: { va_report: "no", va_mfa: "yes", va_encrypt: "yes", va_notify: "unsure", va_vuln: "unsure", va_sub: "no", va_ai: "no", va_exit: "yes", va_ins: "yes" } },
    { name: "Imaging Partners LLC (sample)", service: "Radiology reading", phi: true, baa: "missing", signed: null, expires: null, soc2: true, data: "Images, orders", tier: "high", assessed: null, va: {} },
    { name: "Microsoft 365", service: "Email and file storage", phi: true, baa: "current", signed: -700, expires: null, soc2: true, data: "Email, documents", tier: "critical", assessed: -100, va: { va_report: "yes", va_mfa: "yes", va_encrypt: "yes", va_notify: "yes", va_vuln: "yes", va_sub: "yes", va_ai: "yes", va_exit: "yes", va_ins: "yes" } },
    { name: "SecureShred Co. (sample)", service: "Document destruction", phi: true, baa: "expired", signed: -380, expires: -15, soc2: false, data: "Paper records", tier: "medium", assessed: -800, va: { va_report: "no", va_mfa: "unsure", va_encrypt: "unsure", va_notify: "unsure", va_vuln: "unsure", va_sub: "yes", va_ai: "yes", va_exit: "yes", va_ins: "unsure" } },
    { name: "Coffee Service Inc. (sample)", service: "Break room supplies", phi: false, baa: "n/a", signed: null, expires: null, soc2: false, data: "None", tier: "low", assessed: null, va: {} }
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

  // Outside parties that can reach ePHI. lastReview / expires: day offsets.
  thirdAccess: [
    { vendor: "ChartWell EHR (sample)", system: "EHR", method: "Vendor remote support tool", accounts: 2, mfa: true, named: true, purpose: "EHR support and upgrades", lastReview: -40, expires: null },
    { vendor: "ClaimPro Billing (sample)", system: "EHR billing module", method: "VPN", accounts: 3, mfa: false, named: false, purpose: "Claims processing", lastReview: -200, expires: null },
    { vendor: "Imaging Partners LLC (sample)", system: "Digital X-ray workstation", method: "Remote desktop", accounts: 1, mfa: false, named: true, purpose: "Image reading support", lastReview: null, expires: null },
    { vendor: "IT support contractor (sample)", system: "Servers and firewall", method: "Vendor remote support tool", accounts: 2, mfa: true, named: true, purpose: "Managed IT services", lastReview: -20, expires: 150 }
  ],

  // Phishing simulation campaigns. creds = people who entered a password.
  phishing: [
    { date: -150, name: "Fake invoice attachment", sent: 20, clicked: 5, reported: 4, creds: 2 },
    { date: -45, name: "Password reset lure", sent: 20, clicked: 3, reported: 8, creds: 1 }
  ],

  // Vulnerability findings from scans, pen tests and advisories. Alerts from CISA's catalog that match
  // your software are added automatically on the Vulnerabilities page.
  vulns: [
    { title: "Outdated WordPress plugin on booking site", asset: "Clinic website & online booking", severity: "High", source: "Vulnerability scan", found: -40, status: "open" },
    { title: "X-ray workstation runs Windows 10 (end of support)", asset: "Digital X-ray workstation", severity: "High", source: "Vendor advisory", found: -70, status: "accepted", acceptedBy: "T. Lewis", until: 120, notes: "Vendor certification of Windows 11 pending; device isolated on its own network segment." },
    { title: "Self-signed certificate on backup NAS admin page", asset: "Backup NAS", severity: "Medium", source: "Penetration test", found: -25, status: "open" },
    { title: "SMBv1 enabled on file share", asset: "Backup NAS", severity: "Critical", source: "Vulnerability scan", found: -10, status: "fixed", fixed: -3 }
  ],

  // AI tools used by staff. phi: yes | no | unknown.
  aiTools: [
    { name: "Ambient clinical scribe (sample)", vendor: "ScribeAI (sample)", use: "Drafts visit notes from exam-room audio", dept: "Clinical", phi: "yes", baa: true, enterprise: true, noTraining: true, approved: true, reviewed: -60 },
    { name: "Microsoft 365 Copilot", vendor: "Microsoft", use: "Email and document summaries", dept: "All departments", phi: "yes", baa: true, enterprise: true, noTraining: true, approved: true, reviewed: -30 },
    { name: "Free AI chatbots on personal accounts", vendor: "Various", use: "Staff drafting appeal letters and patient messages", dept: "Revenue cycle, Registration", phi: "unknown", baa: false, enterprise: false, noTraining: false, approved: false, reviewed: null },
    { name: "AI code suggestions in billing software", vendor: "ClaimPro Billing (sample)", use: "Suggests billing codes from visit notes", dept: "Revenue cycle", phi: "yes", baa: true, enterprise: true, noTraining: false, approved: true, reviewed: -120 }
  ],

  irTeam: { lead: "T. Lewis", security: "T. Lewis", privacy: "N. Thomas", it: "IT support contractor (sample)", legal: "", comms: "", exec: "N. Thomas", insurer: "", fbi: "" },
  irChecks: { ir_downtime: "unsure", ir_contacts: "yes", ir_ransom: "no", ir_backup: "unsure" },
  exercises: [
    { date: -300, scenario: "Ransomware locks the EHR for three days", participants: "Administration, IT, clinical leads", lessons: "Paper downtime forms were out of date; nobody knew who calls the cyber insurer." }
  ],

  // Evidence for audits: where each document is kept. item = audit checklist id.
  evidence: [
    { item: "sra", title: "Signed security risk analysis", location: "SharePoint > Compliance > 2026 Risk Analysis", owner: "T. Lewis", date: -60 },
    { item: "training", title: "Training completion report", location: "Learning system export", owner: "N. Thomas", date: -30 },
    { item: "baa", title: "Signed BAAs", location: "SharePoint > Vendors > BAAs", owner: "N. Thomas", date: -100 },
    { item: "npp", title: "NPP posted in lobby (photo) and website link", location: "SharePoint > Privacy", owner: "N. Thomas", date: -300 },
    { item: "contingency", title: "Backup restore test log", location: "IT file share > DR tests", owner: "T. Lewis", date: -400 }
  ],

  appUsers: [
    { role: "Clinic owner", count: 1, desc: "Full access, billing and settings" },
    { role: "Compliance administrator", count: 2, desc: "Manage compliance, risks, policies and tasks" },
    { role: "Staff user", count: 3, desc: "Training, policy acknowledgments, assigned tasks" },
    { role: "Auditor", count: 0, desc: "Read-only access to reports and evidence" }
  ],

  // Templates the sample practice has already adopted (id: days ago)
  adopted: { npp: -300, irp: -200, breach: -200, sanctions: -200, training: -200, baa: -400, minimum: -300 },
  details: { practice: "", privacy: "N. Thomas", security: "T. Lewis", phone: "", address: "", effective: "" }
};
