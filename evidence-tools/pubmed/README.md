# PubMed Evidence Connector

This folder contains a read-only PubMed evidence connector that queries NCBI E-utilities
and returns structured candidate evidence records. It does not modify repository
knowledge bases or clinical rules.

Usage:

1. Create a `.env.local` file in the repository root with `NCBI_API_KEY=your_key` (optional).
2. Run:

```
npm run evidence:pubmed -- "ESR1 endocrine resistance breast cancer" --limit 5
```

Notes:
- The connector marks results as `researchCandidate: true` and must be reviewed before
  turning into approved evidence.
- The API key is read from `.env.local` and is never printed or committed by this tool.
