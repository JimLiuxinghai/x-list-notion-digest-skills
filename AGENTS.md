# Agent Memory

## Project Goal
- Simulate browsing an X (Twitter) List every hour and summarize into a Notion knowledge base.
- Generate a daily summary at 23:55 (Asia/Shanghai).
- Output bilingual (ZH + EN) bullet summaries.

## X List
- URL: https://x.com/i/lists/2013541376945013033 (AI-List)

## Scope & Ranking
- Scope: original posts + quote tweets only (exclude pure replies).
- Ranking: first take Top 20 by engagement, then pick newest N.
  - Hourly: N = 5
  - Daily: N = 10

## Schedule
- Runs 24/7
- Timezone: Asia/Shanghai
- Hourly at minute 00
- Daily at 23:55

## Summarization
- Use local `opencode` CLI for summarization.
- No auto-posting to X.

## Notion
- Must use Notion API (no manual web UI).
- Two databases: Tweets + Summaries (Chinese property names).
- Notion integration token required.

## Chrome
- Use default Chrome profile (not a separate profile).
- Start Chrome with remote debugging via `start-chrome.sh`.

## Constraints
- Prefer skills + curl/jq + launchd.
- No custom program code.
- OK to use short commands and config files.
- Can create new Skills.

## Repos & Paths
1) Code-based implementation:
- /Users/liuxinghai/github/x-list-notion-digest

2) Skills-only implementation:
- /Users/liuxinghai/github/x-list-notion-digest-skills
- Includes SKILLs:
  - x-list-orchestrator
  - x-list-collector
  - x-list-state-manager
  - x-list-ranker
  - x-list-summarizer
  - notion-db-bootstrap
  - notion-writer
- Pipeline doc: references/PIPELINE.md
- Launchd templates: references/launchd/

## NotebookLM Drafts Agent (Personal)
- Goal: Use all Notion data as RAG source to generate daily draft threads (ZH + EN, 5 tweets each) and store in Notion Drafts DB + local files.
- Tech: Node/Playwright in `notebooklm/` with scripts in `notebooklm/src`.
- Login: reuse Chrome session when possible; only prompts login if needed.
- Browser modes:
  - `persistent` (default profile via `browser.useDefaultProfile=true`)
  - `cdp` connect to existing Chrome (`browser.mode="cdp"`, `browser.cdpUrl`)
- Helper script: `start-chrome.sh` (remote debugging, default profile).
- Docs: `references/NOTEBOOKLM.md`
- Launchd templates:
  - `references/launchd/notebooklm-drafts-daily.plist` (08:30 Asia/Shanghai)
  - `references/launchd/chrome-remote-debug.plist`
- Note: launchd jobs were loaded then unloaded; user will remove plist files locally (not running on this machine).
