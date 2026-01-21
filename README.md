# x-list-notion-digest-skills

Skills-only pipeline (no custom code) to scrape X List, summarize bilingually, and write to Notion using curl/jq.

- Design: docs/plans/2026-01-21-skills-only-pipeline-design.md
- Skills:
  - x-list-orchestrator
  - x-list-collector
  - x-list-state-manager
  - x-list-ranker
  - x-list-summarizer
  - notion-db-bootstrap
  - notion-writer

See each SKILL.md for instructions.

一键执行示例见：`references/PIPELINE.md`
定时执行模板见：`references/LAUNCHD.md`

NotebookLM 草稿流水线说明：`references/NOTEBOOKLM.md`
Chrome 远程调试启动：`start-chrome.sh`
NotebookLM Skills 使用指南：`references/NOTEBOOKLM_SKILLS_GUIDE.md`
