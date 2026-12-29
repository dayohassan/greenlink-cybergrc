# Greenlink CyberGRC

HIPAA compliance and security program for small clinics, community hospitals and large health systems. Static site (HTML, CSS, vanilla JS), hosted on GitHub Pages.

**Demo with sample data** until sign-in is connected (see below). Do not enter patient information.

## Built for any size
A three-step setup picks the organization's size, names the Privacy and Security Officers, and starts with sample data or an empty workspace. Size sets the schedules and depth:

| | Small (clinics, critical access) | Medium (community hospitals) | Large (health systems) |
|---|---|---|---|
| Third-party access review | 180 days | 90 days | 30 days |
| Phishing simulation | yearly | quarterly | monthly |
| Incident response exercise | yearly | every 6 months | quarterly |
| Critical vendor reassessment | yearly | yearly | every 6 months |
| HHS Cybersecurity Performance Goals | 10 essential | essential + 10 enhanced | essential + 10 enhanced |
| Department views | no | yes | yes |

## The HIPAA program, area by area
The dashboard scores 11 program areas, each with one line saying what to fix next, plus a "next steps" list in OCR enforcement order. The sidebar groups them and shows each area's status as a coloured dot.

1. **Security Rule**: 36 administrative, physical and technical safeguards (45 CFR 164.308–316), most calculated from other pages, mapped to the HHS CPGs.
2. **Privacy Rule**: 12-item checklist (notice, minimum necessary, authorizations, training, sanctions, tracking pixels, accounting of disclosures, complaints, amendments), plus the right-of-access log with 30-day deadlines.
3. **BAA management**: vendor inventory with PHI handled, risk tier, signed and renewal dates, 60-day renewal warnings.
4. **Vendor security assessments**: 9-question assessment (SOC 2/HITRUST, MFA, encryption, incident notice, vulnerability disclosure, subcontractors, AI use, exit, insurance); result and reassessment date set by risk tier and organization size.
5. **Third-party ePHI access**: register of every vendor connection (system, method, accounts, MFA, named logins, review date, end date), with overdue reviews, shared logins and missing BAAs flagged.
6. **Ransomware & phishing exposure**: 12 defenses calculated from the rest of the program (MFA on email and remote access, offline backups, EDR, patching, ransomware-linked vulnerabilities, segmentation, phishing click rate, ransomware playbook, vendor access).
7. **Vulnerability management**: scan, pen test and advisory findings plus CISA exploited-vulnerability alerts that match your software, with fix deadlines (7 days for ransomware-linked, 15 for exploited, 15/30/90/180 by severity) and time-limited risk acceptance.
8. **Employee security awareness**: training and policy acknowledgments per person and per department, and phishing simulation results (click, password-entry and report rates).
9. **Incident response planning**: readiness checklist, response team roster, tabletop exercise log on the size-based schedule, and the incident log with the four-factor breach assessment and notification deadlines.
10. **AI tools & patient data**: inventory of AI scribes, chatbots and AI features, with PHI use, BAA, organization accounts, no-training terms and approval; unapproved tools and PHI without a BAA become high risks.
11. **Audit preparation & evidence**: the 18 documents OCR typically asks for, each Ready only when records meet the requirement and dated evidence from the last 12 months is on file; evidence register with locations and owners; signed, printable summary.

Also: **risk analysis** by system (answers set controls and match vulnerability alerts), one **risk register** with one-click remediation tasks, **25 templates** (including AI acceptable use, third-party remote access and a tabletop exercise kit) that fill in your details and are flagged when a new final rule is published, and **backup export/import**.

See [docs/competitive-gaps.md](docs/competitive-gaps.md) for the competitor research behind these features and the roadmap.

## Sign-in (optional)
With `js/config.js` empty, the site is a browser-only demo. Connect a free Supabase project ([setup guide](docs/login-setup.md), about 15 minutes) to get:
- accounts with email confirmation, password reset and optional or required **two-step sign-in** (authenticator app)
- organizations with **roles**: Admin, Privacy Officer, Security Officer, Viewer (read only)
- one shared workspace per organization, protected by database rules (`docs/supabase-setup.sql`), with save-conflict detection
- invitations, an activity log, and automatic sign-out after 15 minutes without activity

## Update feeds
`scripts/update-feeds.mjs` pulls:
- **Federal Register API**: documents affecting 45 CFR Parts 160 and 164 (the HIPAA rules).
- **CISA Known Exploited Vulnerabilities catalog**: last 120 days, filtered to products common in medical practices.

It writes `data/updates.json`. The GitHub Action `.github/workflows/update-feeds.yml` runs it daily (or on demand from the Actions tab) and commits changes. When a new **final rule** is published for the HIPAA rule a template implements, that template is flagged "Review recommended". Security alerts can be turned into patch tasks.

Run locally: `node scripts/update-feeds.mjs` (Node 20+, no dependencies), then serve the folder with any static server.

## Disclaimer
Templates are starting points, not legal advice. Review with qualified counsel and check state law.
