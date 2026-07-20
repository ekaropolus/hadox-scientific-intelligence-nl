# Netherlands Data Enrichment Inventory

Prepared: 2026-05-02
Platform: NL Scientific Intelligence (`nl.hadox.org`)  
Current build status: CBS/PDOK official baseline active; OpenAlex/NWO/ROR science first layer active; official institution/commercialization signal first layer active; KVK public-safe candidate queue active; Workflow 5 product-line scoring active; Workflow 6 grounded package/execution scoring active; Workflow 7 narrative/audit suite active; editorial PDF client-package workflow active; named-company and investment-depth enrichment pending.

## What We Have Now

### Official Baseline Data

| Layer | Source | Current Status | Public Export Use |
| --- | --- | --- | --- |
| Province establishment totals | CBS OData `81575NED` | Active | Investment dashboard KPIs, market scale, regional comparison |
| Sector establishment totals | CBS OData `81575NED` | Active | Market Intelligence, Product Lines, Priority Execution |
| Municipality establishment totals | CBS OData `81575NED` | Active | Market concentration, opportunity graph, municipal ranking |
| Municipality-to-province mapping | CBS OData `86247NED` | Active | Region package generation and map/local-unit grouping |
| Municipality population | CBS OData `86247NED` | Active | Context for market concentration |
| Municipality address density | CBS OData `86247NED` | Active | Density proxy for market clustering |
| Dutch SBI sector labels | CBS OData `81575NED` dimensions | Active | Sector taxonomy |
| Company-size priors | CBS OData `81588NED` | Active | Market segment controls and downloads |
| Municipality label points | PDOK/CBS OGC APIs | Active | Demand concentration map placement |
| Dutch institution identifiers | OpenAlex and ROR APIs | Active first layer | Science Capacity and Grounded Packages |
| Public project evidence | NWO Projects API | Active first layer | Science Capacity and public capability refs |
| Publication/topic evidence | OpenAlex API | Active first layer | Science Capacity and product-line evidence |
| KVK public-safe candidate queue | KVK HVDS/open workflow plus CBS target profiles | Active, 144 target profiles | Pilot Clients and Priority Execution without named-company publication |
| Official institution/commercialization signals | Official universities, TTOs, UAS, ROMs, incubators, science parks, field labs, cluster pages | Active first layer, 48 signals from 44 official URLs | Product Lines, Grounded Packages, official signal assessment |
| Product-line scores | CBS/KVK public-safe, OpenAlex/NWO/ROR, institution signals, PDOK/CBS geodata | Active first layer, 72 scored province/product lines | Product Lines, Roadmap, refined line matching |
| Grounded package and pilot feasibility scores | Workflow 5 product-line scores, public capability refs, official institution signals, public-safe KVK target profiles | Active first layer, 72 package scores and 72 pilot feasibility scores | Grounded Packages, Priority Execution, 90-Day Board |
| Narrative reports and public-safe audit | Current report CSV evidence from Workflows 1-6 | Active first layer, 12 briefs, 108 module notes, 12 print-ready HTML reports, 12 audit bundles | Final report review, investor discovery packets, public-safe release gate |
| Editorial PDF client packages | Current report CSV evidence from Workflows 1-7 | Active client package layer, 108 editorial PDFs, 12 client guide PDFs, 12 merged bundles, 12 zipped packages | Client-facing scientific-intelligence packages and investor discovery packets |

### Generated Public Report Tables

Each province currently has the same report table family under:

```text
public/reports/{province-slug}/
```

| Table Family | Current Evidence Basis | Status |
| --- | --- | --- |
| `sector_summary` | Official CBS establishment counts by province and SBI sector | Real baseline |
| `municipality_summary` | Official CBS municipality establishment counts, population, density | Real baseline |
| `offer_line_summary` | CBS market plus Workflow 5 product-line scores | Active first scoring layer |
| `strategic_vehicle_summary` | CBS market plus Workflow 5 product-line scores and vehicle role | Active first scoring layer |
| `line_operating_prospective` | CBS/KVK public-safe market, science, institution, and geodata scoring | Active first scoring layer; needs named buyers, patents/procurement, and owner review |
| `line_financial_roadmap` | Workflow 5 product-line scoring applied to roadmap phases | Active first scoring layer; ticket-size review still pending |
| `priority_line_execution_portfolio` | Workflow 6 package/execution scores plus public-safe buyer route and institution basis | Active first scoring layer; approved named buyers and real owners still pending |
| `priority_line_execution_fichas` | Workflow 6 execution cards with quarter goals and go/no-go gates | Active first scoring layer |
| `grounded_capability_packages` | OpenAlex/NWO/ROR capability anchors, official institution/commercialization signals, and Workflow 6 package scores | Active first scoring layer; named companies, patents, procurement, and owner validation still pending |
| `grounded_package_90d_plans` | Workflow 6 package scores, pilot feasibility scores, 90-day gates, and role-based execution logic | Active first scoring layer |
| `grounded_package_pilot_clients_concrete` | Public-safe KVK target profiles, not named legal entities | Active as candidate queue; incomplete until approved named-company enrichment |
| `opportunity_graph` | CBS aggregate clusters and official CBS municipality label points | Real aggregate counts and official aggregate geography |
| `researcher_product_intelligence_clean` | Public capability refs backed by OpenAlex/NWO/ROR where evidence exists | Partial; ORCID/profile validation pending |
| `researcher_external_outputs_clean` | OpenAlex works and NWO project refs | Partial; patents/datasets/software pending |
| `researcher_resolution_status` | Public anonymization and source-boundary status | Active first layer |
| `official_signal_assessment` | OpenAlex/NWO/ROR science signals plus official institution/commercialization signals | Active first layer; patents/procurement and owner validation pending |
| `grounded_capability_matrix` | Public capability refs with source URLs and evidence boundaries | Partial |
| `01_final_report/*_scientific_intelligence_final_report.md` | Workflow 7 narrative report from current province tables | Active first-layer narrative; not full diligence |
| `02_reports_pdf/*_scientific_intelligence_report.html` | Workflow 7 print-ready HTML generated from final markdown | Active browser-review report; editorial PDFs are generated by the client-package workflow |
| `05_docs_markdown/*_executive_brief.md` | Workflow 7 executive thesis, KPI snapshot, product lines, evidence boundary | Active first-layer narrative |
| `05_docs_markdown/modules/*_{module}.md` | Workflow 7 per-module narrative notes for all nine modules | Active, 108 module notes across 12 provinces |
| `05_docs_markdown/editorial/*_{report}.md` | Editorial source notes for client PDF reports | Active, 108 editorial report notes plus 12 guide notes |
| `01_final_report/*_client_guide.pdf` and `*_scientific_intelligence_bundle.pdf` | `xelatex` and `pdfunite` output from editorial notes | Active client package layer |
| `02_reports_pdf/*_{report}.pdf` | Editorial module PDFs generated from public report evidence | Active client package layer |
| `06_audit/*_public_safe_audit.md` and `*_audit_findings.csv` | Workflow 7 source/privacy/release checks | Active; 0 public-safe blockers, named-company gate remains active |

## What We Need Next

### Market And Company Enrichment

| Needed Dataset | Preferred Source | Why Needed | Output Tables |
| --- | --- | --- | --- |
| Public-safe company target profiles | KVK HVDS/open workflow plus CBS sector filters | Keep pilot-client views honest before named approval | `grounded_package_pilot_clients_concrete`, `priority_line_execution_portfolio` |
| Named company/legal entity candidates | Approved KVK numbers, licensed KVK Zoeken/Basisprofiel output, or another lawful source | Turn aggregate demand into named pilot accounts | private crosswalk, scored candidate tables, public tables only after review |
| Company size bands | KVK if available; otherwise CBS size-class table | Distinguish SME proof clients from anchor companies | Market Intelligence controls, Pilot Clients |
| Company activity text and SBI code | KVK/open lawful source | Match sectors to product-line use cases | `sector_summary`, `opportunity_graph` |
| Company websites | KVK/public company websites if terms allow | Contactability and validation | Pilot Clients |
| Company contact data | Only if legally approved | Outreach workflows | Private enrichment only unless approved |

### Science And Institution Enrichment

| Needed Dataset | Preferred Source | Why Needed | Output Tables |
| --- | --- | --- | --- |
| NWO funded projects | NWO project database / NWOpen API | Public grant and topic evidence | Active first layer; refine sector taxonomy |
| Research institutions | OpenAlex institutions, ROR, university pages | Anchor institutions per province/product line | OpenAlex/ROR active; official institution signal pages active; profile validation pending |
| Publications and topics | OpenAlex works/authors/topics | Evidence for science capacity and product fit | OpenAlex works/topics active; author/profile validation pending |
| ORCID/profile links | ORCID/public university pages | Identity validation | Private crosswalk plus anonymized public refs |
| Labs, centers, tech-transfer offices | University/applied-university pages | Commercialization readiness | Active first layer in `official_signal_assessment`; owner interviews still pending |
| Patents/IP | Netherlands Patent Office, Espacenet, university TTO pages | Defensibility and investment fit | Product Lines, Grounded Packages |

### Geodata Enrichment

| Needed Dataset | Preferred Source | Why Needed | Output Tables |
| --- | --- | --- | --- |
| Province boundaries | CBS/PDOK geoservices | Proper maps | Map components and region registry |
| Municipality boundaries | CBS/PDOK geoservices | Proper demand concentration maps | `opportunity_graph`, map layers |
| Municipality centroids | Derived from official boundaries | Better aggregate cluster placement | `opportunity_graph` |
| Geometry join keys | CBS/PDOK region codes | Reliable map joins | Region and local-unit registry |

### Investment Context Enrichment

| Needed Dataset | Preferred Source | Why Needed | Output Tables |
| --- | --- | --- | --- |
| Regional development agencies | ROMs, official province/economic agency pages | Investor route and local execution partners | Product Lines, Roadmap |
| Public procurement/tenders | data.overheid.nl, TenderNed, TED | Buyer demand and public-sector pilots | Market Intelligence, Pilot Clients |
| EU projects | CORDIS | International collaboration evidence | Investment Dashboard, Science Capacity |
| Cluster organizations | Official cluster and sector association pages | Commercial pathways | Strategic Vehicles, Roadmap |

## What Agents Should Create

Agents should create structured enrichment products. They must not invent evidence.

| Agent Output | Created From | Public/Private | Notes |
| --- | --- | --- | --- |
| Company candidate table | KVK/open lawful sources + CBS sector filters | Public-safe target profiles now; named rows only after legal/privacy review | No personal contact fields by default |
| Science project table | NWO API/project pages | Public | Projects and institutions are public evidence |
| Publication/capability table | OpenAlex + institution pages | Public with anonymized people unless approved | Use public capability refs by default |
| Institution signal table | Official university, TTO, lab, cluster pages | Public | Active first layer; must include source URLs, URL status, category, readiness, and evidence boundary |
| Product-line match table | CBS demand + science capability + institution signals + public-safe company profiles + geodata | Public | Active first layer, with confidence and source notes |
| Pilot-client shortlist | Company candidates + product-line fit | Public-safe profiles now; private named candidates only if approved | Separate approved named accounts from aggregate target profiles |
| 90-day execution board | Product-line and package scores | Public | Role owners only, not personal names |
| Data quality report | All source ledgers and generated tables | Public/internal | Must state official, derived, inferred, missing |
| Narrative and audit report suite | Reviewed public CSV evidence plus source/privacy rules | Public | Active first layer; reports state evidence boundaries and named-company gate |

## Privacy Decisions

- Researcher personal names stay anonymized unless there is explicit approval and a public-interest/legal basis.
- Personal emails, phones, and private addresses are not published.
- Company contact details are not published until KVK/source terms and privacy review allow it.
- Private entity-resolution crosswalks stay outside `public/reports`.
- Public report tables must include source boundary language when values are derived.

## Execution Order

1. Done: lock geodata from CBS/PDOK and replace approximate opportunity coordinates.
2. Started: ingest NWO projects and OpenAlex/ROR institutions/works for science capacity.
3. Done for Workflow 2 branch: create KVK public-safe candidate queue and seed template.
4. Done first layer: build institution signal assessment from official university, TTO, UAS, incubator, ROM, science-park, field-lab, and cluster pages.
5. Deferred: fill the KVK seed/subscription branch for named pilot-client candidates when approved source data exists. Reminder: `docs/nl/kvk-api-reminder.md`.
6. Done first layer: recompute product-line and roadmap scores with market, science, institution, public-safe company, and geodata layers.
7. Done first layer: rebuild grounded packages, execution priorities, 90-day plans, and weekly boards from the product-line scores.
8. Done first layer: generate final markdown reports, executive briefs, module notes, print-ready HTML, workflow manifests, and public-safe audit outputs.
9. Done client package layer: generate editorial source notes, real PDFs, merged bundles, manifests, and zipped client packages.
10. Next: enrich the blocked diligence branches: approved named companies, patents/procurement, ORCID/profile validation, owner interviews, and investment ticket review.
