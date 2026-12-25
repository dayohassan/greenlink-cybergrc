# Greenlink CyberGRC

HIPAA compliance and security dashboard for small healthcare practices. Static site (HTML, CSS, vanilla JS), hosted on GitHub Pages.

**Demo with sample data.** It has no login and saves changes only in the visitor's browser. Do not enter patient information. A production version needs real authentication and a backend before any practice data goes in.

## What it does
- **Dashboard**: compliance score, audit readiness, risk level, tasks, records requests, a "next steps" checklist ordered by OCR enforcement priority, alerts that match your systems, and every upcoming deadline.
- **Risk analysis**: list each system that holds ePHI and answer plain-language questions. "No" and "Unsure" answers become risks, set the matching controls, and the software you list is checked against live vulnerability alerts. Dated sign-off; changes after sign-off are flagged.
- **Controls**: 26 HIPAA controls, mostly calculated from your data, mapped to the 10 essential HHS Cybersecurity Performance Goals.
- **Risks & tasks**: one register combining risk analysis, vendors, workforce, records requests and security alerts; one click turns a risk into a task.
- **Vendors & BAAs**, **Workforce**: editable inventories with renewal and training dates.
- **Access requests**: patient records requests with the 30-day deadline and written extensions.
- **Incidents**: four-factor breach assessment and notification deadlines.
- **Templates**: 22 healthcare compliance templates; download as Word or Markdown.
- **Updates**: HIPAA rule changes and actively exploited vulnerabilities.
- **Audit report**: the documents OCR asks for, evidence on file and gaps; print to PDF.
- **Settings**: practice details, export/import backup, sample or empty workspace.

See [docs/competitive-gaps.md](docs/competitive-gaps.md) for the competitor research behind these features and the roadmap.

## Update feeds
`scripts/update-feeds.mjs` pulls:
- **Federal Register API**: documents affecting 45 CFR Parts 160 and 164 (the HIPAA rules).
- **CISA Known Exploited Vulnerabilities catalog**: last 120 days, filtered to products common in medical practices.

It writes `data/updates.json`. The GitHub Action `.github/workflows/update-feeds.yml` runs it daily (or on demand from the Actions tab) and commits changes. When a new **final rule** is published for the HIPAA rule a template implements, that template is flagged "Review recommended". Security alerts can be turned into patch tasks.

Run locally: `node scripts/update-feeds.mjs` (Node 20+, no dependencies), then serve the folder with any static server.

## Disclaimer
Templates are starting points, not legal advice. Review with qualified counsel and check state law.
