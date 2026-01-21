---
name: notion-writer
description: "使用 Notion API 写入推文与摘要（curl + jq）"
license: MIT
compatibility: "macOS; curl; jq"
---

# Notion Writer

## 输入
- `config/config.json`
- `data/selected.json`
- `data/summary.json`
- `data/context.json`

## 输出
- Notion 数据库写入
- `data/failures.json`（可选）

## 写入推文（循环示例）
```
NOTION_TOKEN=$(jq -r '.notion.token' config/config.json)
TWEETS_DB=$(jq -r '.notion.tweetsDatabaseId' config/config.json)

jq -c '.[]' data/selected.json | while read -r item; do
  ID=$(echo "$item" | jq -r '.id')
  EXISTS=$(curl -s -X POST "https://api.notion.com/v1/databases/${TWEETS_DB}/query" \
    -H "Authorization: Bearer ${NOTION_TOKEN}" \
    -H "Notion-Version: 2022-06-28" \
    -H "Content-Type: application/json" \
    -d "{\"filter\":{\"property\":\"推文ID\",\"rich_text\":{\"equals\":\"$ID\"}},\"page_size\":1}" \
    | jq -r '.results[0].id // empty')

  PAYLOAD=$(echo "$item" | jq -n --argjson t "$item" '{
    parent: { database_id: env.TWEETS_DB },
    properties: {
      "标题": { title: [{ type: "text", text: { content: ($t.content | tostring | .[0:80]) } }] },
      "推文ID": { rich_text: [{ type: "text", text: { content: $t.id } }] },
      "作者名": { rich_text: [{ type: "text", text: { content: ($t.author // "") } }] },
      "作者@": { rich_text: [{ type: "text", text: { content: ($t.handle // "") } }] },
      "发布时间": { date: { start: $t.publishTime } },
      "原文": { rich_text: [{ type: "text", text: { content: ($t.content // "") } }] },
      "链接": { url: $t.url },
      "赞数": { number: ($t.stats.likes // 0) },
      "转发数": { number: ($t.stats.reposts // 0) },
      "回复数": { number: ($t.stats.replies // 0) },
      "引用数": { number: ($t.stats.quotes // 0) },
      "互动分数": { number: ($t.stats.score // 0) },
      "媒体类型": { select: { name: ($t.mediaType // "none") } },
      "是否引用": { checkbox: ($t.isQuote // false) },
      "引用来源ID": { rich_text: [{ type: "text", text: { content: ($t.quoteId // "") } }] },
      "列表名": { rich_text: [{ type: "text", text: { content: ($t.listName // "") } }] },
      "采集时间": { date: { start: $t.collectedAt } }
    }
  }')

  if [ -n "$EXISTS" ]; then
    curl -s -X PATCH "https://api.notion.com/v1/pages/${EXISTS}" \
      -H "Authorization: Bearer ${NOTION_TOKEN}" \
      -H "Notion-Version: 2022-06-28" \
      -H "Content-Type: application/json" \
      -d "$PAYLOAD" >/dev/null
  else
    curl -s -X POST "https://api.notion.com/v1/pages" \
      -H "Authorization: Bearer ${NOTION_TOKEN}" \
      -H "Notion-Version: 2022-06-28" \
      -H "Content-Type: application/json" \
      -d "$PAYLOAD" >/dev/null
  fi

done
```

## 写入 Summary
```
SUM_DB=$(jq -r '.notion.summariesDatabaseId' config/config.json)
MODE=$(jq -r '.mode' data/context.json)
WINDOW_END=$(jq -r '.now' data/context.json)
ZH=$(jq -r '.zh' data/summary.json)
EN=$(jq -r '.en' data/summary.json)

cat > /tmp/summary.json <<JSON
{
  "parent": { "database_id": "${SUM_DB}" },
  "properties": {
    "标题": {"title": [{"type": "text", "text": {"content": "${MODE}-${WINDOW_END}"}}]},
    "类型": {"select": {"name": "${MODE}"}},
    "时间窗结束": {"date": {"start": "${WINDOW_END}"}},
    "要点中文": {"rich_text": [{"type": "text", "text": {"content": "${ZH}"}}]},
    "要点英文": {"rich_text": [{"type": "text", "text": {"content": "${EN}"}}]}
  }
}
JSON

curl -s -X POST "https://api.notion.com/v1/pages" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d @/tmp/summary.json >/dev/null
```

## 一键执行示例
```
set -e
NOTION_TOKEN=$(jq -r '.notion.token' config/config.json)
TWEETS_DB=$(jq -r '.notion.tweetsDatabaseId' config/config.json)
SUM_DB=$(jq -r '.notion.summariesDatabaseId' config/config.json)

jq -c '.[]' data/selected.json | while read -r item; do
  ID=$(echo "$item" | jq -r '.id')
  EXISTS=$(curl -s -X POST "https://api.notion.com/v1/databases/${TWEETS_DB}/query" \
    -H "Authorization: Bearer ${NOTION_TOKEN}" \
    -H "Notion-Version: 2022-06-28" \
    -H "Content-Type: application/json" \
    -d "{\"filter\":{\"property\":\"推文ID\",\"rich_text\":{\"equals\":\"$ID\"}},\"page_size\":1}" \
    | jq -r '.results[0].id // empty')

  PAYLOAD=$(echo "$item" | jq -n --argjson t "$item" '{
    parent: { database_id: env.TWEETS_DB },
    properties: {
      "标题": { title: [{ type: "text", text: { content: ($t.content | tostring | .[0:80]) } }] },
      "推文ID": { rich_text: [{ type: "text", text: { content: $t.id } }] },
      "作者名": { rich_text: [{ type: "text", text: { content: ($t.author // "") } }] },
      "作者@": { rich_text: [{ type: "text", text: { content: ($t.handle // "") } }] },
      "发布时间": { date: { start: $t.publishTime } },
      "原文": { rich_text: [{ type: "text", text: { content: ($t.content // "") } }] },
      "链接": { url: $t.url },
      "赞数": { number: ($t.stats.likes // 0) },
      "转发数": { number: ($t.stats.reposts // 0) },
      "回复数": { number: ($t.stats.replies // 0) },
      "引用数": { number: ($t.stats.quotes // 0) },
      "互动分数": { number: ($t.stats.score // 0) },
      "媒体类型": { select: { name: ($t.mediaType // "none") } },
      "是否引用": { checkbox: ($t.isQuote // false) },
      "引用来源ID": { rich_text: [{ type: "text", text: { content: ($t.quoteId // "") } }] },
      "列表名": { rich_text: [{ type: "text", text: { content: ($t.listName // "") } }] },
      "采集时间": { date: { start: $t.collectedAt } }
    }
  }')

  if [ -n "$EXISTS" ]; then
    curl -s -X PATCH "https://api.notion.com/v1/pages/${EXISTS}" \
      -H "Authorization: Bearer ${NOTION_TOKEN}" \
      -H "Notion-Version: 2022-06-28" \
      -H "Content-Type: application/json" \
      -d "$PAYLOAD" >/dev/null
  else
    curl -s -X POST "https://api.notion.com/v1/pages" \
      -H "Authorization: Bearer ${NOTION_TOKEN}" \
      -H "Notion-Version: 2022-06-28" \
      -H "Content-Type: application/json" \
      -d "$PAYLOAD" >/dev/null
  fi
done

MODE=$(jq -r '.mode' data/context.json)
WINDOW_END=$(jq -r '.now' data/context.json)
ZH=$(jq -r '.zh' data/summary.json)
EN=$(jq -r '.en' data/summary.json)

cat > /tmp/summary.json <<JSON
{
  "parent": { "database_id": "${SUM_DB}" },
  "properties": {
    "标题": {"title": [{"type": "text", "text": {"content": "${MODE}-${WINDOW_END}"}}]},
    "类型": {"select": {"name": "${MODE}"}},
    "时间窗结束": {"date": {"start": "${WINDOW_END}"}},
    "要点中文": {"rich_text": [{"type": "text", "text": {"content": "${ZH}"}}]},
    "要点英文": {"rich_text": [{"type": "text", "text": {"content": "${EN}"}}]}
  }
}
JSON

curl -s -X POST "https://api.notion.com/v1/pages" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d @/tmp/summary.json >/dev/null
```
