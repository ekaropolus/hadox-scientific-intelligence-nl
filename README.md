# Hadox Scientific Intelligence - Netherlands

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/status-open%20research%20prototype-21468B.svg)](docs/concept-note.pdf)

An open research and engineering reference for evidence-backed Dutch regional capability intelligence. It combines explicit source boundaries, repeatable enrichment workflows, and public-safe analytical contracts for the twelve provinces of the Netherlands.

## Start here

- [Concept note (PDF)](docs/concept-note.pdf)
- [Concept note source](docs/concept-note.md)
- [Open-core manifest](OPEN_CORE_MANIFEST.md)
- [Contribution guide](CONTRIBUTING.md)
- [Data and third-party terms](DATA_LICENSES.md)
- [Security and responsible disclosure](SECURITY.md)

## What is open

- Dutch source and enrichment plans
- CBS, PDOK, OpenAlex, ROR, NWO, and public-safe KVK workflow references
- Product-line, grounded-package, narrative, editorial, and audit pipeline source
- Country and module contracts inherited from the reusable Scientific Intelligence framework
- Province registry and public-safe evidence governance documentation

## What is not in this repository

This clean export excludes credentials, operational databases, private enrichment workspaces, generated client packages, named prospect data, the former custom authentication/admin implementation, and the inherited third-party administrative UI shell. It publishes the Hadox-authored method and pipeline surface without redistributing personal data, insecure reference deployments, or separately licensed interface code.

The repository is a contribution-ready research baseline, not a finished diligence product or turnkey hosted application.

## Where contributions help

- Reproducible Dutch official-data adapters and fixtures
- Source licensing, provenance, and checksum validation
- Patent, procurement, CORDIS, and researcher-profile enrichment
- Human review, confidence, and evidence-boundary controls
- A template-independent accessible interface
- Tests and synthetic province packages

## Rebuild the concept note

The PDF is generated from the tracked Markdown source, so changes are reviewable in Git:

```bash
python -m pip install -r requirements-docs.txt
python tools/build_concept_note.py
```

Commit both `docs/concept-note.md` and the regenerated `docs/concept-note.pdf` when the note changes.

## License

Hadox-authored material in this clean export is licensed under the [Apache License 2.0](LICENSE). No dataset is relicensed by this repository. External APIs and datasets retain their own terms. See [NOTICE](NOTICE), [DATA_LICENSES.md](DATA_LICENSES.md), and the [open-core manifest](OPEN_CORE_MANIFEST.md).
