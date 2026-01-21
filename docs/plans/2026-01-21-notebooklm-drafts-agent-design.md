# NotebookLM Drafts Agent (Personal) Design

Date: 2026-01-21

## Summary
Build a JS (Node/Bun) + Playwright pipeline that uses NotebookLM (personal) as the RAG source to generate daily Twitter thread drafts. Data originates from Notion (Tweets + Summaries). The system uploads full data into a single NotebookLM notebook, automatically creates archive notebooks when the source limit is reached, and generates two threads (ZH + EN), each 5 tweets long, every day at 08:30 Asia/Shanghai. Drafts are stored in a Notion Drafts database and as local JSON files. Publishing remains manual.

## Goals
- Use NotebookLM personal as the knowledge base and query engine.
- Generate daily drafts: 1 Chinese thread (5 tweets) + 1 English thread (5 tweets).
- Output at 08:30 Asia/Shanghai, every day.
- Store drafts in Notion and local `drafts/YYYY-MM-DD.json`.
- Upload full historical data into NotebookLM with automatic chunking and archive notebooks.

## Non-Goals
- Automatic posting to X.
- Model fine-tuning.
- Using NotebookLM Enterprise API.

## Assumptions
- NotebookLM personal has no public API; UI automation is required.
- Each run requires manual login (no persisted session).
- NotebookLM limits: 50 sources per notebook; 500k words per source. (Plan uses chunking + archive notebooks.)
- Notion API access is available.

## Architecture
- **Notion Exporter**: Pull full Tweets + Summaries from Notion, normalize to Markdown and JSONL.
- **Chunker**: Split large files to <= 500k words per chunk.
- **NotebookLM Uploader (Playwright)**: Open NotebookLM, wait for manual login, upload chunks to the main notebook. If source limit is hit, create a new archive notebook and continue.
- **NotebookLM Drafter**: Run a fixed prompt to generate two threads (ZH + EN), 5 tweets each, and capture outputs.
- **Draft Writer**: Write drafts into Notion Drafts DB and local JSON files.
- **Orchestrator**: Schedules the chain at 08:30 Asia/Shanghai (launchd -> opencode run).

## Data Flow
1) Export Notion full data -> `exports/all.md` + `exports/all.jsonl`.
2) Chunk `all.md` -> `chunks/part-001.md`...
3) Playwright uploads chunks to NotebookLM (main notebook).
4) If notebook source limit reached -> create `Archive-YYYY-MM` and continue.
5) NotebookLM generates drafts (ZH thread + EN thread).
6) Drafts stored in Notion Drafts DB + `drafts/YYYY-MM-DD.json`.

## Error Handling
- **Login required**: Pause and wait; fail if timeout, no drafts written.
- **Upload failure**: Retry each chunk twice; log failed chunks in `upload_failures.json`.
- **Draft generation failure**: Retry once; mark run partial and log error to Notion Drafts.
- **Notion write failure**: Write local file, record in `write_failures.json` for later retry.
- **State tracking**: Record run_id, notebook name, and chunk list for traceability.

## Testing & Validation
- Dry-run: Export + chunk only.
- Upload-only: Upload chunks to a test notebook.
- Draft-only: Query NotebookLM with a small fixture file.
- End-to-end: Full run at a non-production time.

## Deliverables
- New skills in `x-list-notion-digest-skills/`:
  - notion-exporter
  - chunker
  - notebooklm-uploader
  - notebooklm-drafter
  - draft-writer
  - notebooklm-orchestrator
- Scripted pipeline in JS (Node/Bun) for NotebookLM automation.
- Drafts database schema in Notion.

## Next Steps
- Create skill directories and SKILL.md files.
- Implement Node/Bun Playwright scripts.
- Add launchd templates for 08:30 Asia/Shanghai schedule.
