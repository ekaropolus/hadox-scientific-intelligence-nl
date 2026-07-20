# Concept Note: Netherlands Scientific Intelligence

**Open research prototype**  
**Prepared by Hadox Research Labs**  
**Version 1.0 - July 2026**

## Purpose

Netherlands Scientific Intelligence is an evidence infrastructure concept for regional capability, market-entry, and science-investment analysis across the twelve Dutch provinces. It tests whether a reusable analytical framework can be replicated across countries while forcing every Dutch claim to be rebuilt from Dutch evidence.

This note is grounded in the open pipeline source, country contracts, and governance documents in this repository. It is not a claim of complete commercial diligence.

## The problem

Regional market and innovation intelligence typically combines official statistics, institutional signals, research evidence, and commercial judgment. Without explicit source boundaries, derived scores can appear more certain than their inputs. Without repeatable pipelines, a report becomes obsolete as soon as its source data changes.

## The proposed system

The Netherlands implementation organizes evidence into province packages and nine decision modules:

1. Investment Dashboard
2. Market Intelligence
3. Science Capacity
4. Product Lines
5. Roadmap
6. Priority Execution
7. Grounded Packages
8. 90-Day Board
9. Pilot Clients

The system distinguishes official measurements, open enrichment, derived calculations, and pending evidence. Public outputs stay anonymized where named-company or personal publication has not been approved.

## What exists in the open core

- CBS OData ingestion references for establishments, sectors, municipalities, population, density, and company-size priors
- PDOK/CBS geodata ingestion for official municipality and province geography
- OpenAlex, ROR, and NWO science-capacity enrichment
- Public-safe KVK candidate workflow that separates target profiles from named-company release
- Institution and commercialization signal collection
- Product-line scoring and grounded-package generation
- Province narrative, editorial package, manifest, and public-safe audit workflows
- Source-ledger, derived-KPI, data-quality, and country-replication contracts

## Architecture

The evidence flow is staged:

`Dutch official/open sources -> normalized province packages -> source/privacy/quality gates -> product and package scoring -> narratives, reports, audits, and execution boards`

Reusable framework references handle modules, a role and permission vocabulary, report registration, audit events, and storage. Authentication is deliberately outside this release: deployments should integrate a maintained identity provider or a separately reviewed implementation. Dutch evidence lives in country-specific plans and pipelines. The design explicitly prohibits treating copied Mexican tables, labels, or researcher identifiers as Dutch evidence.

## Evidence and governance

The current design records whether a field is official, enriched, derived, inferred, or missing. Personal researcher identities are withheld unless approval and a lawful basis exist. Named company and contact publication remains gated; public pilot-client outputs use anonymized target profiles.

The open export excludes generated client packages and private enrichment workspaces. External source data remains subject to CBS, PDOK, KVK, NWO, OpenAlex, ROR, and other applicable terms.

## Product opportunity

The system can support regional market-entry screens, science-capacity briefs, partnership discovery, investment narratives, product-line hypotheses, pilot design, and governed research packages. A maintained service would add source monitoring, human validation, client-specific evidence, and clear service levels around updates and review.

## Current maturity

The repository documents an active first-layer workflow rather than finished due diligence. Official CBS/PDOK baselines and initial science and institution enrichment are represented in the source. Important gaps remain: approved named companies, patents and IP, procurement, EU project context, researcher-profile validation, owner interviews, and investment ticket review.

The former interface used a separately licensed administrative template and is intentionally not part of this clean open export. Its custom authentication and administration code is also excluded because it is not an endorsed security reference.

## Open contribution roadmap

- Add synthetic, testable fixtures for each pipeline stage
- Improve API failure handling, checksums, caching, and provenance
- Extend patents, procurement, CORDIS, and profile validation
- Formalize uncertainty and human approval in derived scores
- Build a template-independent accessible web interface
- Add interoperability APIs for external compute and analytical agents
- Create benchmark tasks for province comparisons and opportunity claims

## Repository evidence index

- `docs/netherlands/data-source-plan.md`
- `docs/netherlands/data-enrichment-inventory.md`
- `docs/netherlands/derived-kpi-methodology.yaml`
- `pipelines/ingest-nl-cbs.mjs`
- `pipelines/ingest-nl-pdok-geodata.mjs`
- `pipelines/ingest-nl-science-capacity.mjs`
- `pipelines/build-nl-product-line-matches.mjs`
- `pipelines/build-nl-grounded-packages.mjs`
- `pipelines/reports/`
- `reference/modules/nl-regions/reportConfig.js`
- `tools/build_concept_note.py`

## Open-source terms

The clean Hadox-authored export is available under Apache-2.0. Contributions are welcome through GitHub issues and pull requests. External data and third-party materials retain their own terms.

Repository: https://github.com/ekaropolus/hadox-scientific-intelligence-nl

Project page: https://hadox.org/work/netherlands-scientific-intelligence
