# Skills-Only Pipeline Design (X List -> Notion)

Date: 2026-01-21

## Summary
Build a skills-only pipeline that replaces the `scripts/src/*` code path with a chain of Agent Skills + short shell commands (curl/jq), no custom program code. The pipeline scrapes X List posts, ranks and summarizes them bilingually, and writes data to Notion via API. Scheduling is handled by `launchd` invoking `opencode run` with an orchestrator skill.

## Goals
- Replace all `scripts/src/*` logic with skills.
- Allow short command execution (curl/jq/date), no JS/Python scripts.
- Support hourly + daily automation via launchd.
- Persist state locally and fallback to Notion for last_run.

## Non-Goals
- X API usage
- Third-party automation platforms (Zapier/Make)
- Manual-only runs

## Assumptions
- macOS
- Chrome logged in to X with remote debugging
- opencode CLI installed
- jq installed
- Notion Integration token available

## Skill Set
1) x-list-orchestrator
2) x-list-collector
3) x-list-state-manager
4) x-list-ranker
5) x-list-summarizer
6) notion-db-bootstrap
7) notion-writer

## Data Files
- config/config.json (user-provided)
- data/state.json
- data/raw.json
- data/selected.json
- data/summary.json
- data/failures.json

## Flow
launchd -> opencode run (orchestrator) -> state-manager(read) -> collector -> ranker -> summarizer -> notion-writer -> state-manager(write)

## Error Handling
- No state update on failure
- Notion failures stored in data/failures.json
- Summary format validated; partial status allowed

## Next Steps
- Create skill repo and SKILL.md files
- Add references with curl/jq templates
- Publish as Agent Skills repo
