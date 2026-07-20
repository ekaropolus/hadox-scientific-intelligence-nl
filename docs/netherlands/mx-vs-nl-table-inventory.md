# MX vs NL Table Inventory

Prepared: 2026-05-02
Purpose: compare the current MX report evidence against the current NL report evidence, table by table, and identify where NL must be completed.

## Summary

| Dimension | MX | NL | Assessment |
| --- | ---: | ---: | --- |
| Report regions | 3 states | 12 provinces | NL has broader region coverage. |
| Report files | 175 files | 540 files plus editorial PDF deliverables | NL has more generated packages because it covers all provinces and now includes Workflow 7 narrative/audit artifacts plus editorial client packages. |
| Final PDFs / narrative report bundles | Present | Real editorial PDFs, client guide PDFs, and merged bundle PDFs active | Mixed. NL now matches the MX package mechanics, but MX still has deeper validated evidence. |
| Markdown narrative notes | Present | Present: 108 module notes plus 12 executive briefs | Mixed. NL has complete first-layer notes, but MX remains deeper in validated evidence. |
| Workflow YAML/JSON files | Present | Present: 12 Workflow 7 manifests | Mixed. NL has manifests for narrative/audit outputs. |
| Official market baseline | DENUE/CBS-style aggregate in report files | CBS official OData active | NL is cleaner as an official statistical baseline. |
| Named companies / pilot accounts | Present in MX tables | Public-safe KVK target profiles; 0 approved named companies | MX is better. NL needs approved KVK/legal company enrichment for named publication. |
| Researcher/person evidence | Thousands of rows | Public anonymized capability refs backed by OpenAlex/NWO/ROR first-layer evidence | MX is still deeper. NL needs author/profile validation and richer sector taxonomies. |
| Official institutional signals | Many rows | Science plus first official commercialization signal layer active from 48 signals and 44 official URLs | MX remains deeper. NL still needs patents, procurement, owner validation, and approved named-company links. |
| Maps/geodata | Dense establishment points | CBS aggregate clusters with official CBS municipality label points | MX is better for point density; NL now has official placement but still needs lawful company geocoding for point-level maps. |
| Narrative/audit gate | Report packages | Workflow 7 public-safe audit plus editorial PDF package summary active; 0 public-safe blockers and 0 approved named companies | Mixed. NL is clearer on public-safe gates; MX still has deeper validated entities. |

## Table-By-Table Comparison

| Table | MX Evidence | NL Evidence | Which Is Better | NL Completion Need |
| --- | --- | --- | --- | --- |
| `manifest.csv` | 158 rows across 3 states, richer package inventory. | 48 rows across 12 provinces, source basis is clearer but slimmer. | Mixed | Expand NL manifest with each source, transformation, row count, quality status, and enrichment layer. |
| `sector_summary` | 69 rows across 3 states; richer sector detail. | 72 rows across 12 provinces; official CBS counts for 6 selected SBI sections. | Mixed | Keep CBS baseline, add deeper SBI subsectors, size classes, and source notes. |
| `municipality_summary` | 114 rows across 3 states; local market summaries from MX reports. | 342 rows across 12 provinces; official CBS municipality totals, population, density. | NL for official coverage; MX for report maturity | Add local geometry IDs, centroid quality, company-size mix, and deeper sector/local-unit splits. |
| `offer_line_summary` | 45 rows; more varied offer lines. | 72 rows with Workflow 5 market/science/institution/company/geodata scores and investment thesis. | Mixed | Add procurement/patent and named-buyer validation before final product publication. |
| `strategic_vehicle_summary` | 30 rows; tighter commercial vehicle set. | 72 rows with Workflow 5 vehicle roles and readiness scores. | Mixed | Validate vehicle owners, public funds, and legal/commercial route per line. |
| `line_operating_prospective` | 21 rows; report-backed operating theses. | 72 rows recomputed with CBS/KVK public-safe market, OpenAlex/NWO/ROR science, institution signals, and geodata. | Mixed | Add named buyers, patents/procurement, and owner validation. |
| `line_financial_roadmap` | 63 rows; roadmap phases tied to report lines. | 216 rows with Workflow 5 score-aware phase objectives. | MX for maturity; NL for coverage | Validate budget bands, cost drivers, investor ticket assumptions, and phase gates with real owners. |
| `priority_line_execution_portfolio` | 14 rows, available for 2 MX states in current file set. | 72 rows across all NL provinces with Workflow 6 package/execution scores and KVK source-boundary gates. | Mixed | NL has coverage and scoring, but it needs named institution owners, approved pilot buyers, patents/procurement, and interviews. |
| `priority_line_execution_fichas` | 14 rows, available for 2 MX states. | 72 rows across all NL provinces with quarter goals and go/no-go criteria. | Mixed | Validate cards with named source citations, buyer evidence, institution owners, and package economics. |
| `grounded_capability_packages` | 44 rows with anchored researchers/institutions. | 72 rows with OpenAlex/NWO/ROR institution anchors, official institution/commercialization signals, and Workflow 6 package scores. | MX for depth; NL for coverage | Add patents, procurement, owner validation, and approved named buyers before final ranking. |
| `grounded_package_priority_top4` | 12 rows; mature top-package selection. | 48 rows; complete coverage with Workflow 6 package scores. | Mixed | Re-rank after named-company, patent/procurement, and owner enrichment. |
| `grounded_package_90d_plans` | 37 rows; report-backed execution plans. | 72 rows; Workflow 6 90-day plans with package scores, pilot feasibility, and gates. | Mixed | Add validated owners, approved pilot candidates, evidence gates, and budget review. |
| `grounded_package_weekly_board_summary` | 35 rows; stronger operational board detail. | 72 rows; role-based board summaries with package and pilot feasibility scores. | Mixed | Link boards to real package owners, source QA status, and enrichment milestones. |
| `grounded_package_weekly_board` | 455 rows; detailed weekly execution cadence. | 936 rows; full 13-week role-based cadence for all province packages. | NL for coverage; MX for validated ownership | Add real owner validation and named buyer gates before public diligence claims. |
| `grounded_package_named_summary` | 35 rows; named assignment structure. | 72 rows; anonymized role placeholders. | MX, but privacy risk must be reviewed | Keep NL anonymized publicly; create private crosswalk only if approved. |
| `grounded_package_named_weekly_board` | 455 rows; detailed named weekly assignments. | 936 rows; anonymized role placeholders across 13 weeks. | NL for cadence; MX for validated ownership | Personal names only after privacy approval. |
| `grounded_package_pilot_clients_concrete` | 96 rows with concrete accounts. | 144 public-safe KVK target profiles, not legal entities. | MX | Add approved KVK seed/API evidence; publish only legally approved company fields. |
| `opportunity_graph` | 290,617 rows; dense establishment-level graph. | 816 rows; aggregate clusters from CBS and official CBS label-point coordinates. | MX | Add KVK/company points if allowed; current NL geography is official but still aggregate. |
| `market_company_segments` | Not applicable in the MX inventory. | 360 rows; CBS 81575 regional establishments combined with CBS 81588 national size priors. | NL for transparent aggregate size modelling | Replace with region-specific KVK/company evidence when lawful. |
| `market_entry_segment_evidence` | Not applicable in the MX inventory. | Province-specific modelled size-segment rows for market controls and downloadable evidence. | NL for explicit aggregate modelling | Treat as modelled evidence, not named company discovery. |
| `sector_candidates` | 1,380 rows; researcher candidates by sector. | Public capability refs now generated per province-sector where evidence exists. | MX | Improve NL with ORCID/profile validation and refined sector taxonomy. |
| `researcher_product_intelligence` | 3,130 rows; researcher/product evidence. | Public anonymized capability refs backed by OpenAlex/NWO/ROR. | MX | Add ORCID/university profile validation; keep public anonymization. |
| `researcher_external_outputs` | 4,173 rows; publications/outputs. | OpenAlex work refs and NWO project refs active. | MX | Add patents, datasets, software, and profile-level validation. |
| `researcher_resolution_status` | 1,472 rows for 2 MX states. | Present for all 12 provinces as anonymized status refs. | MX for maturity | Add private crosswalk only if approved; avoid public personal names. |
| `refined_line_match_enriched` | 21 rows; enriched line/research/institution matches. | 72 rows now include Workflow 5 scores, source boundaries, and line tiers. | Mixed | Add named buyer/patent/procurement evidence and owner validation. |
| `official_signal_assessment` | 168 rows; institutional signal detail. | 72 rows with OpenAlex/NWO/ROR science counts plus official university, TTO, lab, incubator, ROM, science-park, field-lab, and cluster signals. | MX for maturity; NL now has a real first layer | Add patents, procurement, owner validation, and named company links. |
| `grounded_capability_matrix` | 1,130 rows; detailed researcher-package matrix. | Public capability matrix now uses anonymized refs, institutions, works/projects, URLs, and evidence boundaries. | MX | Add richer profile validation and commercialization signals. |
| `grounded_capability_package_members` | 1,126 rows; detailed package membership. | 168 public capability member rows generated from OpenAlex/NWO/ROR evidence where available and linked to package IDs. | MX | Improve member depth after ORCID/profile/lab workflows. |
| `grounded_package_portfolio` | 35 rows; package portfolio with anchors. | 72 rows with grounded institution anchors, official institution/commercialization signal boundaries, public capability refs, and package scores. | Mixed | Add buyer evidence, owner validation, patents, procurement, and package validation. |
| `01_final_report/*_scientific_intelligence_final_report.md` | Present as final report-style artifacts. | 12 final markdown reports generated by Workflow 7 from current public CSV evidence. | Mixed | Add named-company, patent/procurement, ORCID/profile, owner, and ticket validation before treating as full diligence. |
| `01_final_report/*_client_guide.pdf` and `*_scientific_intelligence_bundle.pdf` | Present as client package guide and merged bundles. | 12 client guide PDFs and 12 merged bundle PDFs generated with `xelatex` and `pdfunite`. | Mixed | NL now has the package mechanics; evidence depth still needs named-company, patent/procurement, owner, and ticket validation. |
| `02_reports_pdf/*_scientific_intelligence_report.html` | PDF/report artifacts present. | 12 print-ready HTML reports generated by Workflow 7 for browser review. | Mixed | Keep as platform review output; use editorial PDFs for client packages. |
| `02_reports_pdf/*_{report}.pdf` | Present as finished report PDFs. | 108 editorial module PDFs generated from current public CSV evidence. | Mixed | Improve the content after deeper diligence branches. |
| `05_docs_markdown/*_executive_brief.md` | Present. | 12 executive briefs generated by Workflow 7. | Mixed | Keep briefs synchronized after every upstream workflow rerun. |
| `05_docs_markdown/modules/*_{module}.md` | Present. | 108 module narrative notes generated by Workflow 7. | Mixed | Improve narrative after next diligence branches. |
| `06_audit/*_audit_findings.csv` | Present audit/report checks. | 180 Workflow 7 audit findings across all provinces; 0 public-safe blockers, named-company gate active. | NL for explicit public-safe gate | Extend audit when patents/procurement, named companies, and owner validation are added. |

## NL Completion Priorities

1. **Companies/pilot clients:** fill the KVK seed/API branch for approved named companies while keeping contact/privacy review strict.
2. **Science refinement:** improve sector taxonomies, add ORCID/profile validation, and keep public capability refs anonymized.
3. **Patent/procurement/EU evidence:** add IP, buyer demand, and international collaboration signals.
4. **Owner validation:** validate package owners, institution owners, and sponsor routes before full investor diligence.
5. **Report packaging:** rerun Workflow 7 and `reports:nl:editorial` after every enrichment branch so the Markdown, HTML, PDFs, bundles, manifests, and zipped client packages stay synchronized.

## Practical Verdict

MX is currently the stronger scientific intelligence evidence package. It has deeper researcher, publication, official-signal, package, execution, and pilot-client data.

NL is now a stronger official statistical baseline and has credible first layers for science capacity, institution commercialization, product-line scoring, grounded package scoring, 13-week execution boards, narrative/audit outputs, and real PDF client packages across all 12 provinces. It also has a KVK public-safe candidate queue, but not approved named companies. MX remains stronger as a finished scientific intelligence package because it has deeper person/package/client evidence. NL still needs approved named-company enrichment, patent/procurement, ORCID/profile validation, owner validation, and investment-ticket review before it matches MX depth.
