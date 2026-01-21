---
name: notebooklm-orchestrator
description: "Run full NotebookLM drafts pipeline (export -> chunk -> upload -> draft -> write)"
license: MIT
compatibility: "macOS; Node.js >=22; Playwright; Notion API"
---

# NotebookLM Orchestrator

## Command
```
cd notebooklm
npm install
node src/run.js all
```

## Schedule
Suggested via launchd at 08:30 Asia/Shanghai.
