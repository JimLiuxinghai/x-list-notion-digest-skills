---
name: x-list-state-manager
description: "读取/更新 state.json，并用 Notion 最近 summary 兜底 last_run"
license: MIT
compatibility: "macOS; jq; curl"
---

# State Manager

## 输入
- `config/config.json`
- `data/state.json`（可选）
- 环境变量 `MODE=hourly|daily`

## 输出
- `data/context.json`
- `data/state.json`

## 读取 last_run（示例命令）
```
NOTION_TOKEN=$(jq -r '.notion.token' config/config.json)
NOTION_SUMMARIES_DB=$(jq -r '.notion.summariesDatabaseId' config/config.json)
LOCAL_LAST=$(jq -r '.last_run // empty' data/state.json 2>/dev/null)
NOTION_LAST=$(curl -s -X POST "https://api.notion.com/v1/databases/${NOTION_SUMMARIES_DB}/query" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d '{"sorts":[{"property":"时间窗结束","direction":"descending"}],"page_size":1}' \
  | jq -r '.results[0].properties["时间窗结束"].date.start // empty')
LAST_RUN=$(printf "%s\n%s\n" "$LOCAL_LAST" "$NOTION_LAST" | sort | tail -n 1)
```

## 生成 context.json
```
TOPK=$(jq -r '.summary.topK' config/config.json)
HOUR_N=$(jq -r '.summary.hourlyBullets' config/config.json)
DAY_N=$(jq -r '.summary.dailyBullets' config/config.json)
SELECT_N=$([ "$MODE" = "daily" ] && echo "$DAY_N" || echo "$HOUR_N")
NOW=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

jq -n --arg mode "$MODE" --arg last_run "$LAST_RUN" --arg now "$NOW" \
  --argjson topK "$TOPK" --argjson selectN "$SELECT_N" \
  '{mode:$mode,last_run:$last_run,now:$now,topK:$topK,selectN:$selectN}' \
  > data/context.json
```

## 更新 state.json（成功后）
```
LAST_RUN=$(jq -r '.now' data/context.json)
jq -n --arg last_run "$LAST_RUN" '{last_run:$last_run}' > data/state.json
```

## 一键执行示例（生成 context）
```
export MODE=hourly
mkdir -p config data

NOTION_TOKEN=$(jq -r '.notion.token' config/config.json)
NOTION_SUMMARIES_DB=$(jq -r '.notion.summariesDatabaseId' config/config.json)
LOCAL_LAST=$(jq -r '.last_run // empty' data/state.json 2>/dev/null)
NOTION_LAST=$(curl -s -X POST "https://api.notion.com/v1/databases/${NOTION_SUMMARIES_DB}/query" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d '{"sorts":[{"property":"时间窗结束","direction":"descending"}],"page_size":1}' \
  | jq -r '.results[0].properties["时间窗结束"].date.start // empty')
LAST_RUN=$(printf "%s\n%s\n" "$LOCAL_LAST" "$NOTION_LAST" | sort | tail -n 1)

TOPK=$(jq -r '.summary.topK' config/config.json)
HOUR_N=$(jq -r '.summary.hourlyBullets' config/config.json)
DAY_N=$(jq -r '.summary.dailyBullets' config/config.json)
SELECT_N=$([ "$MODE" = "daily" ] && echo "$DAY_N" || echo "$HOUR_N")
NOW=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

jq -n --arg mode "$MODE" --arg last_run "$LAST_RUN" --arg now "$NOW" \
  --argjson topK "$TOPK" --argjson selectN "$SELECT_N" \
  '{mode:$mode,last_run:$last_run,now:$now,topK:$topK,selectN:$selectN}' \
  > data/context.json
```
