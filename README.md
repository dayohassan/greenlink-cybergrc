# Greenlink CyberGRC

HIPAA compliance and security dashboard for small healthcare practices. Static site (HTML, CSS, vanilla JS), hosted on GitHub Pages.

**Demo with sample data.** It has no login and saves changes only in the visitor's browser. Do not enter patient information. A production version needs real authentication and a backend before any practice data goes in.

## Tabs
- **Dashboard**: compliance score, tasks, risk, training, BAAs, updates. Every number is calculated from the lists in `js/data.js`, so the totals always agree.
- **Controls**: 24 HIPAA Security Rule controls with citations.
- **Risks & tasks**: risk register (likelihood × impact) and remediation tasks; tick tasks off and overdue counts update.
- **Vendors & BAAs**, **Training**.
- **Templates**: 20 healthcare compliance templates (Notice of Privacy Practices, BAA, risk analysis, breach notification, incident response, access control, MFA, sanctions, training attestation, contingency plan, media disposal, encryption, audit log review, acceptable use/BYOD, right of access form, authorization form, minimum necessary, confidentiality agreement, vendor security questionnaire). Fill in practice details once; download as Word or Markdown, or print.
- **Updates**: HIPAA regulatory changes and actively exploited vulnerabilities.

## Update feeds
`scripts/update-feeds.mjs` pulls:
- **Federal Register API**: documents affecting 45 CFR Parts 160 and 164 (the HIPAA rules).
- **CISA Known Exploited Vulnerabilities catalog**: last 120 days, filtered to products common in medical practices.

It writes `data/updates.json`. The GitHub Action `.github/workflows/update-feeds.yml` runs it daily (or on demand from the Actions tab) and commits changes. When a new **final rule** is published for the HIPAA rule a template implements, that template is flagged "Review recommended". Security alerts can be turned into patch tasks.

Run locally: `node scripts/update-feeds.mjs` (Node 20+, no dependencies), then serve the folder with any static server.

## Disclaimer
Templates are starting points, not legal advice. Review with qualified counsel and check state law.
