# Contributing

Thank you for improving Netherlands Scientific Intelligence.

## Good first contributions

- Clarify a Dutch source or evidence boundary.
- Add pipeline tests and synthetic fixtures.
- Improve provenance, licensing, checksum, or quality validation.
- Implement an approved public source adapter.
- Build accessible UI components independent of the excluded legacy template.
- Improve privacy-safe entity resolution and human review.

## Workflow

1. Open an issue describing the evidence layer, risk, and proposed change.
2. Fork the repository and create a focused branch.
3. Add a test, fixture, or reproducible verification note where practical.
4. Use synthetic data unless redistribution rights are explicit.
5. If the concept note changes, run `make concept-note` and commit both the Markdown and regenerated PDF. The build requires Pandoc, XeLaTeX, Poppler, and TeX Gyre Heros and enforces the three-page US Letter format.
6. Submit a pull request explaining the change and its evidence implications.

## Data safety

Do not commit credentials, private datasets, personal contact data, named prospect lists, client records, private addresses, or unlicensed source extracts. Public analytical outputs must preserve source and confidence boundaries.

Do not reintroduce the excluded legacy authentication/admin code. Identity changes must use a maintained provider or include a focused security review, server-side authorization tests, rate limits, and documented trust boundaries.

By contributing, you agree that your contribution is licensed under Apache-2.0.
