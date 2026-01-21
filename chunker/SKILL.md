---
name: chunker
description: "Split NotebookLM Markdown export into <=500k-word chunks"
license: MIT
compatibility: "macOS; Node.js >=22"
---

# Chunker

## Purpose
Split `exports/all.md` into `chunks/part-XXX.md`.

## Command
```
cd notebooklm
node src/run.js chunk
```

## Output
- `notebooklm/chunks/part-001.md` ...
