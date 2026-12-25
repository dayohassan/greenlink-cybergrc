# Competitive gap analysis: HIPAA compliance software for clinics

Research date: December 2026. Sources are listed at the end. Vendor pricing and features change often; verify before quoting.

## Products reviewed
| Product | Focus | Typical price |
|---|---|---|
| Compliancy Group | Full HIPAA program (policies, training, audits, coaching) | Quote only since mid-2026 (previously from $99/mo, add-ons extra) |
| Accountable HQ | Self-serve documentation for very small practices | $199 to $799/mo |
| Live Compliance | Compliance plus security operations | $399 to $1,450/mo plus per employee |
| Total HIPAA Compliance | Policies and training | $199 to $485/mo plus onboarding |
| Medcurity | Guided risk assessment with expert review | Quote |
| Clearwater | Enterprise risk consulting | about $25k to $100k+ a year |
| Vanta, Drata, Secureframe, Sprinto | SOC 2 automation, HIPAA as a side framework | about $7.5k to $15k+ a year |
| HHS SRA Tool | Free government risk assessment questionnaire | Free |
| Paubox, HIPAA Vault | Single safeguard (encrypted email, hosting) | Per user / per server |

## Gaps that come up repeatedly
| # | Gap reported | Evidence | Greenlink response |
|---|---|---|---|
| 1 | **Risk analysis is a static questionnaire, not tied to the practice's actual systems**, and goes stale. Missing or stale risk analysis is the #1 cause of OCR settlements (13+ Risk Analysis Initiative actions by 2026). | OCR enforcement summaries; Reddit users describe the process as "checking boxes" | **Asset-based risk analysis**: list each system holding ePHI, answer plain-language questions (with why each matters), "No/Unsure" become risks automatically, controls update from answers, sign-off is dated, and editing assets after sign-off flags it as changed. |
| 2 | **Risk findings don't turn into a tracked plan** | OCR requires a risk management plan with owners and dates | One-click **"Add task"** on every risk; dashboard step flags high risks with no plan. |
| 3 | **No link between threat intelligence and the practice's own systems** | Compliance-only tools have no security feed; security tools are separate products | **Live CISA exploited-vulnerability feed matched to the software in the risk analysis**, shown as risks with patch tasks. Ransomware-linked flaws rank highest. |
| 4 | **Right of access requests get lost** (OCR's most frequent action: 54+ settlements) | Few platforms track the 30-day clock | **Access request log** with 30-day deadline, written-extension handling, on-time rate and overdue alerts. |
| 5 | **BAA inventories are stale**: no renewal dates, no record of what PHI each vendor handles | OCR BAA settlements; "most BAAs unmanaged" | Vendor inventory with signed and renewal dates, PHI handled, security-report status, renewal warnings 60 days ahead; missing/expired BAAs become risks. |
| 6 | **Breach decisions and deadlines handled on paper** | Incident management sold as an add-on by some vendors | **Incident log with the four-factor breach assessment** and calculated deadlines for individuals, HHS (60 days or annual log) and media. |
| 7 | **Website tracking pixels** are a new enforcement and class-action risk most tools ignore | OCR tracking-technology bulletin; $18.7M Aspen Dental settlement | Tracking question in the risk analysis for websites and portals, a dedicated control, and a **tracking technology policy and inventory template**. |
| 8 | **"Am I audit-ready?" is unclear** | Reviews say software produces dashboards, while OCR asks for specific signed documents | **Audit-ready report** listing the documents OCR asks for, evidence on file, ready/gap status, sign-off and print-to-PDF. |
| 9 | **Overwhelming, no clear starting point** for small practices | Reddit: "regulations look daunting", "a checklist for dummies" | **Next steps** checklist ordered by enforcement priority. |
| 10 | **Opaque or high pricing, sales calls, add-ons** | Pricing moved to quote-only; Reddit complaints about pushy sales and cost | Positioning opportunity: transparent pricing and a free tier. (Business decision, not built.) |
| 11 | **Templates need heavy customization; not "turnkey"** | Reddit: "Don't expect any of them to be truly turnkey" | Practice details fill every template; 22 templates; templates flagged when a new final rule is published. |
| 12 | **No mapping to HHS's own security goals** | HHS 405(d) Cybersecurity Performance Goals are increasingly referenced | Controls mapped to the **10 essential HHS CPGs** with met/partly/not met. |
| 13 | **Data lock-in** | Common SaaS concern | Export and import a full backup file. |

## Still missing (roadmap)
Competitors include these, and Greenlink does not yet:
- **Real accounts, roles and a secure backend.** Required before any practice uses it. The demo stores data in the browser only.
- **Integrations** that pull MFA, device and encryption status automatically (Microsoft 365, Google Workspace, device management).
- **Staff training delivery** (videos, quizzes, certificates) and policy acknowledgments by each employee.
- **OIG / state exclusion screening** of staff and vendors (LEIE).
- **Phishing simulation, dark web credential monitoring, vulnerability scanning.**
- **Expert review / virtual compliance officer** service (Medcurity, Compliancy Group and Live Compliance sell this).
- **OSHA and other frameworks** (SOC 2, NIST CSF, HITRUST).

## Sources
- Live Compliance, "Best HIPAA Compliance Software 2026" (vendor-published; lists each product's limitations): livecompliance.com/blog/best-hipaa-compliance-software-2026/
- North Privacy Advisors, "Top 5 Reasons OCR Fines Small Healthcare Practices in 2026": northprivacyadvisors.com
- Reddit: r/msp "Anyone using The Compliancy Group…", r/healthIT "HIPAA Compliance vendors", r/PrivatePracticeDocs "How did you get started on HIPAA compliance?"
- HHS: Guidance on Risk Analysis; 405(d) Health Industry Cybersecurity Practices; Healthcare and Public Health Cybersecurity Performance Goals
- CISA Known Exploited Vulnerabilities catalog; Federal Register API
