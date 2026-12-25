#!/usr/bin/env node
/* Fetches compliance and security updates and writes data/updates.json.
 *
 * Sources (public, no API key):
 *  - Federal Register API: documents that affect the HIPAA rules (45 CFR Parts 160 and 164)
 *  - CISA Known Exploited Vulnerabilities (KEV) catalog, filtered to products common in medical practices
 *
 * Run: node scripts/update-feeds.mjs
 * Offline test: node scripts/update-feeds.mjs --fr-file a.json --fr-file b.json --kev-file kev.json
 * The GitHub Action in .github/workflows/update-feeds.yml runs this daily.
 */
import { readFile, writeFile } from "node:fs/promises";

const FR_BASE = "https://www.federalregister.gov/api/v1/documents.json";
const FR_FIELDS = ["title", "publication_date", "html_url", "type", "abstract", "document_number", "effective_on", "comments_close_on"];
const KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
const KEV_DAYS = 120;
const KEV_MAX = 40;
// Vendors whose products small practices commonly run (email, endpoints, browsers, firewalls, VPN, backup, remote support).
const VENDORS = /microsoft|apple|google|android|cisco|fortinet|citrix|ivanti|vmware|broadcom|sonicwall|palo alto|sophos|watchguard|zyxel|check point|f5|juniper|veeam|connectwise|kaseya|simplehelp|teamviewer|anydesk|synology|qnap|adobe|mozilla|zoho|atlassian|progress|oracle|dell|hp|samsung|linux|apache|trend micro/i;

const args = process.argv.slice(2);
const argList = (name) => args.flatMap((a, i) => (a === name ? [args[i + 1]] : []));

function frUrl(part) {
  const p = new URLSearchParams({ "conditions[cfr][title]": "45", "conditions[cfr][part]": part, order: "newest", per_page: "15" });
  FR_FIELDS.forEach((f) => p.append("fields[]", f));
  return `${FR_BASE}?${p}`;
}

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "compliance-dashboard-feed-updater", Accept: "application/json" } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

export function classify(text) {
  const t = text || "";
  const affects = [];
  if (/privacy rule|privacy of individually identifiable|reproductive health care privacy|individual engagement|coordinated care/i.test(t)) affects.push("privacy");
  if (/security rule|cybersecurity|electronic protected health information|security standards/i.test(t)) affects.push("security");
  if (/breach notification|breach of unsecured/i.test(t)) affects.push("breach");
  return affects;
}

export function shapeRegulatory(frResponses) {
  const seen = new Map();
  for (const r of frResponses) for (const d of r.results || []) {
    if (seen.has(d.document_number)) continue;
    seen.set(d.document_number, {
      id: d.document_number,
      title: d.title,
      type: d.type,
      date: d.publication_date,
      effective: d.effective_on || null,
      commentsClose: d.comments_close_on || null,
      url: d.html_url,
      abstract: (d.abstract || "").slice(0, 420) + ((d.abstract || "").length > 420 ? "…" : ""),
      affects: classify(`${d.title} ${d.abstract || ""}`)
    });
  }
  return [...seen.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
}

export function shapeSecurity(kev, today = new Date()) {
  const cutoff = new Date(today.getTime() - KEV_DAYS * 864e5).toISOString().slice(0, 10);
  return (kev.vulnerabilities || [])
    .filter((v) => v.dateAdded >= cutoff && VENDORS.test(v.vendorProject))
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded) || b.cveID.localeCompare(a.cveID))
    .slice(0, KEV_MAX)
    .map((v) => ({
      cve: v.cveID,
      added: v.dateAdded,
      vendor: v.vendorProject,
      product: v.product,
      name: v.vulnerabilityName,
      description: v.shortDescription,
      ransomware: v.knownRansomwareCampaignUse === "Known",
      link: ((v.notes || "").match(/https?:\/\/[^\s;]+/) || [`https://nvd.nist.gov/vuln/detail/${v.cveID}`])[0]
    }));
}

async function main() {
  const frFiles = argList("--fr-file");
  const kevFile = argList("--kev-file")[0];
  const fr = frFiles.length
    ? await Promise.all(frFiles.map(async (f) => JSON.parse(await readFile(f, "utf8"))))
    : await Promise.all(["160", "164"].map((p) => getJson(frUrl(p))));
  const kev = kevFile ? JSON.parse(await readFile(kevFile, "utf8")) : await getJson(KEV_URL);

  const out = {
    fetchedAt: new Date().toISOString(),
    sources: {
      regulatory: "Federal Register API, documents affecting 45 CFR Parts 160 and 164 (HIPAA)",
      security: "CISA Known Exploited Vulnerabilities catalog, last " + KEV_DAYS + " days, products common in medical practices"
    },
    kevCatalogVersion: kev.catalogVersion || null,
    regulatory: shapeRegulatory(fr),
    security: shapeSecurity(kev)
  };
  const file = new URL("../data/updates.json", import.meta.url);
  await writeFile(file, JSON.stringify(out, null, 2) + "\n");
  console.log(`Wrote ${out.regulatory.length} regulatory and ${out.security.length} security updates.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
