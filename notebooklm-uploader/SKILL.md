---
name: notebooklm-uploader
description: "Upload chunks to NotebookLM (manual login each run)"
license: MIT
compatibility: "macOS; Node.js >=22; Playwright"
---

# NotebookLM Uploader

## Purpose
Upload chunk files into NotebookLM. Create archive notebooks if source limit is reached.

## Command
```
cd notebooklm
node src/run.js upload
```

## Notes
- You must manually log in each run.
- Uses `notebooklm/config/config.json` for notebook names.
