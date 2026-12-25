/* Sample practice data. Dates are stored as day offsets from today ("due: -5" = 5 days ago),
 * so the demo always shows realistic, current dates. Every number on the dashboard is
 * computed from these lists, so the totals always agree with each other.
 */
window.SEED = {
  practice: { name: "Greenlink Family Clinic (sample)", location: "Newark, NJ", timezone: "America/New_York" },

  // 20 workforce members. trained: days since last completed annual training (null = never).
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

  // status: pass | review | fail.  The overall score = passing controls / all controls.
  controls: [
    { id: "C01", area: "Identity", name: "Multi-factor authentication", cfr: "164.312(d)", auto: "mfa" },
    { id: "C02", area: "Identity", name: "Unique user IDs (no shared logins)", cfr: "164.312(a)(2)(i)", status: "pass", detail: "All 20 users have named accounts" },
    { id: "C03", area: "Identity", name: "Inactive account review", cfr: "164.308(a)(4)", status: "review", detail: "3 accounts inactive 30+ days" },
    { id: "C04", area: "Identity", name: "Automatic logoff / screen lock", cfr: "164.312(a)(2)(iii)", status: "pass", detail: "10-minute lock enforced by policy" },
    { id: "C05", area: "Devices", name: "Full-disk encryption", cfr: "164.312(a)(2)(iv)", status: "fail", detail: "2 laptops not encrypted" },
    { id: "C06", area: "Devices", name: "Device compliance", cfr: "164.310(c)", auto: "device" },
    { id: "C07", area: "Devices", name: "Patching (critical updates within 14 days)", cfr: "164.308(a)(5)(ii)(B)", status: "pass", detail: "All managed devices current" },
    { id: "C08", area: "Devices", name: "Anti-malware / EDR installed", cfr: "164.308(a)(5)(ii)(B)", status: "pass", detail: "Protection active on all devices" },
    { id: "C09", area: "Email", name: "Phishing and spam filtering", cfr: "164.308(a)(5)(ii)(B)", status: "pass", detail: "No threats delivered in 30 days" },
    { id: "C10", area: "Email", name: "SPF, DKIM and DMARC", cfr: "164.312(e)(1)", status: "pass", detail: "DMARC policy: quarantine" },
    { id: "C11", area: "Email", name: "Secure email for PHI", cfr: "164.312(e)(2)(ii)", status: "pass", detail: "Encrypted send available and used" },
    { id: "C12", area: "Data", name: "Daily backups with offline copy", cfr: "164.308(a)(7)(ii)(A)", status: "pass", detail: "Last backup: today" },
    { id: "C13", area: "Data", name: "Backup restore test (quarterly)", cfr: "164.308(a)(7)(ii)(D)", status: "review", detail: "Last restore test 4 months ago" },
    { id: "C14", area: "Data", name: "Audit logging enabled", cfr: "164.312(b)", status: "pass", detail: "EHR and M365 audit logs on" },
    { id: "C15", area: "Data", name: "Monthly audit log review", cfr: "164.308(a)(1)(ii)(D)", status: "review", detail: "Review not recorded last month" },
    { id: "C16", area: "Network", name: "Firewall firmware up to date", cfr: "164.312(e)(1)", status: "pass", detail: "Vendor's latest release installed" },
    { id: "C17", area: "Network", name: "Remote access requires MFA", cfr: "164.312(d)", status: "fail", detail: "EHR remote access accepts password only" },
    { id: "C18", area: "Network", name: "Guest Wi-Fi separated from clinical network", cfr: "164.312(e)(1)", status: "pass", detail: "Separate VLAN" },
    { id: "C19", area: "Administrative", name: "Security risk analysis in last 12 months", cfr: "164.308(a)(1)(ii)(A)", auto: "sra" },
    { id: "C20", area: "Administrative", name: "Annual HIPAA training", cfr: "164.308(a)(5)", auto: "training" },
    { id: "C21", area: "Administrative", name: "Business associate agreements current", cfr: "164.308(b)", auto: "baa" },
    { id: "C22", area: "Administrative", name: "Privacy and Security Officers named", cfr: "164.308(a)(2), 164.530(a)", status: "pass", detail: "Both assigned in writing" },
    { id: "C23", area: "Administrative", name: "Notice of Privacy Practices posted", cfr: "164.520", status: "pass", detail: "Posted in lobby and on website" },
    { id: "C24", area: "Physical", name: "Facility access controls", cfr: "164.310(a)", status: "review", detail: "Annual badge and key review due" }
  ],

  // likelihood and impact on a 1-5 scale. Score = L x I (max 25).
  risks: [
    { id: "R1", title: "Laptops without full-disk encryption", likelihood: 4, impact: 5, control: "C05" },
    { id: "R2", title: "No MFA on EHR remote access", likelihood: 3, impact: 5, control: "C17" },
    { id: "R3", title: "Billing vendor missing SOC 2 report", likelihood: 2, impact: 4, control: "C21" },
    { id: "R4", title: "Backup restores not tested recently", likelihood: 2, impact: 4, control: "C13" },
    { id: "R5", title: "Inactive accounts not disabled", likelihood: 3, impact: 3, control: "C03" },
    { id: "R6", title: "Front-desk paper records visible to visitors", likelihood: 2, impact: 2, control: "C24" }
  ],

  // due: days from today (negative = in the past). done: true when completed.
  tasks: [
    { id: "T1", title: "Enable MFA for the 2 remaining users", type: "Security control", due: -11, priority: "High", risk: "R2" },
    { id: "T2", title: "Encrypt the 2 unencrypted laptops", type: "Security control", due: -4, priority: "High", risk: "R1" },
    { id: "T3", title: "Sign BAA with Imaging Partners LLC", type: "Vendor management", due: 3, priority: "High", risk: "R3" },
    { id: "T4", title: "Request SOC 2 report from billing vendor", type: "Vendor management", due: 10, priority: "Medium", risk: "R3" },
    { id: "T5", title: "Run a backup restore test", type: "Contingency", due: 7, priority: "Medium", risk: "R4" },
    { id: "T6", title: "Disable 3 inactive accounts", type: "Access", due: 2, priority: "Medium", risk: "R5" },
    { id: "T7", title: "Complete facility access review", type: "Risk mitigation", due: 21, priority: "Low", risk: "R6" },
    { id: "T8", title: "Update device encryption policy", type: "Policy", due: -30, priority: "Medium", done: true },
    { id: "T9", title: "Complete annual security risk analysis", type: "Risk assessment", due: -60, priority: "High", done: true }
  ],

  // baa: current | expired | missing.  expires: days from today.
  vendors: [
    { name: "ChartWell EHR (sample)", service: "Electronic health records", phi: true, baa: "current", expires: 240, soc2: true },
    { name: "ClaimPro Billing (sample)", service: "Medical billing", phi: true, baa: "current", expires: 95, soc2: false },
    { name: "Imaging Partners LLC (sample)", service: "Radiology reading", phi: true, baa: "missing", expires: null, soc2: true },
    { name: "Microsoft 365", service: "Email and file storage", phi: true, baa: "current", expires: null, soc2: true },
    { name: "SecureShred Co. (sample)", service: "Document destruction", phi: true, baa: "expired", expires: -15, soc2: false },
    { name: "Coffee Service Inc. (sample)", service: "Break room supplies", phi: false, baa: "n/a", expires: null, soc2: false }
  ],

  sraCompletedDaysAgo: 60,

  appUsers: [
    { role: "Clinic owner", count: 1, desc: "Full access, billing and settings" },
    { role: "Compliance administrator", count: 2, desc: "Manage compliance, risks, policies and tasks" },
    { role: "Staff user", count: 3, desc: "Training, policy acknowledgments, assigned tasks" },
    { role: "Auditor", count: 0, desc: "Read-only access to reports and evidence" }
  ],

  calendar: [
    { title: "Quarterly backup restore test", due: 7 },
    { title: "BAA renewal: ClaimPro Billing", due: 95 },
    { title: "Annual policy review", due: 160 },
    { title: "Annual security risk analysis", due: 305 }
  ]
};
