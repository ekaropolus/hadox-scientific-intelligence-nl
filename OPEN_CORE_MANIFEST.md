# Open-core manifest

## Included

- `pipelines/`: Hadox-authored Dutch ingestion, scoring, report-generation, and audit workflows.
- `reference/framework/`: reusable framework configuration, RBAC vocabulary, and region-selection state contracts.
- `reference/modules/`: Netherlands province registry and module definitions.
- `reference/server-services/`: audit, report registry, runtime storage, data adapter, and Postgres service references.
- `docs/platform/` and `docs/netherlands/`: reusable contracts and Dutch evidence-governance plans.
- `docs/concept-note.md` and `docs/concept-note.pdf`: product rationale grounded in this source.
- `docs/CONCEPT_NOTE_EDITORIAL_GUIDE.md`: reusable Hadox/Polisplexity production and QA standard for this document family.
- `tools/concept-note/`: reproducible Pandoc/XeLaTeX build and PDF preflight from the tracked Markdown source.
- `docs/assets/hadox-research-labs-lockup.png`: document identity asset, included for official Hadox rendering but excluded from the Apache-2.0 trademark grant.

## Excluded by design

- The inherited third-party Next/Bootstrap administrative template and its assets.
- The former authentication, invitation, session, navigation, and admin-console implementation. It is not an endorsed security reference.
- `.env` files, secrets, keys, tokens, credentials, and deployment state.
- Operational databases, runtime data, and private enrichment workspaces.
- Generated report/client packages and named prospect data.
- Raw or derived datasets whose redistribution terms have not been approved.
- Any right to use Hadox names, logos, lockups, or other brand identifiers outside unmodified copies of this repository's official documents.

Authentication and authorization are an integration boundary. A deployment must use a maintained identity provider or a separately reviewed implementation; the RBAC file in this repository is only a permission vocabulary.

## Contribution boundary

Use synthetic or clearly redistributable fixtures. Do not submit personal contact details, unapproved named-company lists, credentials, client-confidential material, or source records with uncertain redistribution rights.
