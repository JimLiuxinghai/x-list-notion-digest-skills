---
name: notebooklm-drafter
description: "Generate ZH/EN thread drafts from NotebookLM"
license: MIT
compatibility: "macOS; Node.js >=22; Playwright"
---

# NotebookLM Drafter

## Purpose
Generate two threads (ZH + EN) of length 5 each, then write drafts.

## Command
```
cd notebooklm
node src/run.js draft
```

## Output
- `notebooklm/data/draft.json`
- `notebooklm/drafts/YYYY-MM-DD.json`
