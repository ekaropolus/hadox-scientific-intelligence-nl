# Netherlands Scientific Intelligence Data Plan

This project starts from the Scientific Intelligence app pattern used for MX, but it must not reuse Mexican report evidence. The NL build will be reconstructed from Dutch official and enrichment sources.

## Regional Scope

The platform now has official CBS baseline report packages for all 12 Dutch provinces:

- Groningen
- Friesland
- Drenthe
- Overijssel
- Flevoland
- Gelderland
- Utrecht
- Noord-Holland
- Zuid-Holland
- Zeeland
- Noord-Brabant
- Limburg

The first generated packages have now been replaced by an official CBS/PDOK baseline for establishments, company-size priors, municipality-to-province classification, population, address density, and official municipality label points. The first OpenAlex/NWO/ROR science-capacity layer is active. Official institution and commercialization signals are active as a first layer from university, TTO, incubator, ROM, science-park, field-lab, and cluster pages. Workflow 5 product-line scoring is active and combines market, science, institution, public-safe company, and geodata evidence. Workflow 6 grounded package/execution scoring is active and generates package scores, pilot feasibility scores, 90-day plans, and 13-week boards. Workflow 7 narrative/audit generation is active and produces province briefs, module notes, final markdown reports, print-ready HTML reports, workflow manifests, and public-safe audit outputs. The editorial package workflow is active and produces MX-style client deliverables: nine province narrative PDFs, client guide PDFs, merged scientific-intelligence bundle PDFs, manifests, and zipped package folders. A KVK public-safe candidate workflow is active for pilot target profiles, but named-company publication still needs approved KVK seed numbers, a licensed KVK route, or another lawful source. Patent, procurement, ORCID/profile, and EU-project ingestion still need to add investment diligence depth.

## Source System

| Layer | Primary source | Use in platform | Precision note |
| --- | --- | --- | --- |
| Regional statistics | CBS StatLine and CBS OData | province and municipality KPIs, sector baselines, labor and firm counts | Strong official baseline; table-specific metadata must be locked per build. |
| Geography | CBS cartography through PDOK | province and municipality maps, choropleths, spatial controls | Official boundaries are available as GeoJSON through PDOK/CBS services. |
| Business register | KVK HVDS/open dataset plus optional KVK Zoeken/Basisprofiel subscription | establishment/sector evidence and pilot-client enrichment | Current workflow publishes only anonymized target profiles. The open/HVDS route does not expose public names, KVK numbers, full addresses, or contact channels; named-account precision requires approved KVK numbers, paid APIs, or additional lawful enrichment. |
| Public research funding | NWO project database and NWOpen API | funded project portfolio, institutions, disciplines, project topics | Active first layer uses recent NWO project metadata; not a full national researcher registry. |
| Publication and institutional science | OpenAlex, ROR, CWTS Leiden Ranking Open Edition, university repositories | institution visibility, topic clusters, collaboration signals | OpenAlex/ROR first layer active; official institution signal pages active; still needs author/profile validation. |
| Institution commercialization | Official universities, TTOs, incubators, ROMs, science parks, field labs, cluster organizations | commercialization readiness, service readiness, pilot routes | First layer active from official URLs; still needs owner interviews, patents, procurement, and contracts. |
| Patents and applied IP | Netherlands Patent Office / Espacenet | technology-transfer and applied invention signals | Good for invention evidence, weaker for confidential commercialization pipelines. |
| Public procurement and EU projects | data.overheid.nl, EU CORDIS, TED/OpenTender sources | market demand, public-sector pilots, procurement adjacency | Requires entity matching and sector normalization. |

## Required Build Outputs

- `public/reports/<region>/00_overview/manifest.csv`
- `public/reports/<region>/03_csv_core/*_sector_summary.csv`
- `public/reports/<region>/03_csv_core/*_municipality_summary.csv`
- `public/reports/<region>/03_csv_core/*_offer_line_summary.csv`
- `public/reports/<region>/03_csv_core/*_strategic_vehicle_summary.csv`
- `public/reports/<region>/03_csv_core/*_line_operating_prospective.csv`
- `public/reports/<region>/03_csv_core/*_line_financial_roadmap.csv`
- `public/reports/<region>/03_csv_core/*_grounded_capability_packages.csv`
- `public/reports/<region>/03_csv_core/*_grounded_package_90d_plans.csv`
- `public/reports/<region>/04_csv_detail/*_researcher_product_intelligence_clean.csv`
- `public/reports/<region>/04_csv_detail/*_researcher_external_outputs_clean.csv`
- `public/reports/<region>/04_csv_detail/*_grounded_capability_matrix.csv`
- `public/reports/<region>/04_csv_detail/*_grounded_package_portfolio.csv`
- `public/reports/<region>/01_final_report/*_scientific_intelligence_final_report.md`
- `public/reports/<region>/02_reports_pdf/*_scientific_intelligence_report.html`
- `public/reports/<region>/05_docs_markdown/*_executive_brief.md`
- `public/reports/<region>/05_docs_markdown/modules/*_{module}.md`
- `public/reports/<region>/06_workflows/*_workflow7_manifest.json`
- `public/reports/<region>/06_audit/*_public_safe_audit.md`
- `public/reports/<region>/06_audit/*_audit_findings.csv`

## Governance Rule

No MX report bundle, state label, SCIAN-only classification, or Mexican researcher identifier should be treated as Dutch evidence. If a comparable Dutch source is missing, the platform should show the gap explicitly and derive a provisional KPI only when the methodology is documented.

## Active CBS Baseline

The repeatable ingestion command is:

```bash
npm run ingest:nl:cbs
```

It uses:

- `81575NED`: CBS establishment counts by SBI sector, region, and period.
- `86247NED`: CBS 2026 municipality classification, including province, population, and address density.

Default period: `2026JJ00`. Override with `NL_CBS_PERIOD=2025JJ00` or another
valid CBS period when a build must use a different data vintage.

The platform must label derived fields honestly:

- official measurement: establishment counts, municipality classification, population, address density
- official/open enrichment: company-size priors, municipality label points, OpenAlex works/institutions, ROR institutions, recent NWO project metadata, official institution/commercialization signal pages
- derived calculation: readiness, Workflow 5 product-line scoring, Workflow 6 package scoring, execution roadmap, pilot package, Workflow 7 narrative/audit artifacts, and editorial PDF client-package artifacts
- pending enrichment: approved named companies, approved researcher/profile crosswalks, patents, procurement, EU projects, and investment contacts
