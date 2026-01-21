---
name: notion-exporter
description: "Export Notion Tweets/Summaries to Markdown + JSONL for NotebookLM"
license: MIT
compatibility: "macOS; Node.js >=22; Notion API"
---

# Notion Exporter

## Purpose
Export all data from Tweets + Summaries databases into `notebooklm/exports/`.

## Prereqs
- Fill `notebooklm/config/config.json`
- Notion token + DB IDs

## Command
```
cd notebooklm
npm install
node src/run.js export
```

## Output
- `notebooklm/exports/all.md`
- `notebooklm/exports/all.jsonl`
