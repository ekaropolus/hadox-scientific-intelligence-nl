# Hadox Scientific Intelligence - Netherlands

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/status-open%20research%20prototype-21468B.svg)](docs/concept-note.pdf)

An open research and engineering reference for evidence-backed Dutch regional capability intelligence. It combines explicit source boundaries, repeatable enrichment workflows, and public-safe analytical contracts for the twelve provinces of the Netherlands.

## Start here

- [Concept note (PDF)](docs/concept-note.pdf)
- [Concept note source](docs/concept-note.md)
- [Concept-note editorial guide](docs/CONCEPT_NOTE_EDITORIAL_GUIDE.md)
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

The PDF is generated from the tracked Markdown source with the canonical Hadox concept-note style. The build produces a compact three-page US Letter document and runs `pdfinfo` and `pdftotext` preflight checks.

Required tools are Pandoc, XeLaTeX, Poppler, and TeX Gyre Heros. On Ubuntu/Debian:

```bash
sudo apt-get install pandoc texlive-xetex texlive-latex-extra \
  texlive-fonts-recommended poppler-utils fonts-texgyre
make concept-note
```

Use `make concept-note-check` to render into `build/` without replacing the tracked PDF, or `make concept-note-lint` to preflight the tracked source and PDF. The source-to-PDF tooling lives in [`tools/concept-note/`](tools/concept-note/), and the reusable editorial contract is documented in [`docs/CONCEPT_NOTE_EDITORIAL_GUIDE.md`](docs/CONCEPT_NOTE_EDITORIAL_GUIDE.md).

Commit both `docs/concept-note.md` and the regenerated `docs/concept-note.pdf` when the note changes.

## License

Hadox-authored code and documentation in this clean export are licensed under the [Apache License 2.0](LICENSE). The Hadox names, logos, lockups, and other brand identifiers are not granted under Apache-2.0. No dataset is relicensed by this repository. External APIs and datasets retain their own terms. See [NOTICE](NOTICE), [DATA_LICENSES.md](DATA_LICENSES.md), and the [open-core manifest](OPEN_CORE_MANIFEST.md).
