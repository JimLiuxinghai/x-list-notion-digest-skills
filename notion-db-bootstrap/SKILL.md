---
name: notion-db-bootstrap
description: "用 Notion API 创建 Tweets/Summaries 数据库，并写回 config"
license: MIT
compatibility: "macOS; curl; jq"
---

# Notion DB Bootstrap

## 输入
- `config/config.json`

## 输出
- 更新 `config/config.json` 中的 databaseId

## 创建 Tweets 数据库
```
NOTION_TOKEN=$(jq -r '.notion.token' config/config.json)
PARENT=$(jq -r '.notion.parentPageId' config/config.json)
LIST_NAME=$(jq -r '.listName' config/config.json)

cat > /tmp/tweets-db.json <<'JSON'
{
  "parent": { "page_id": "PARENT_ID" },
  "title": [{"type":"text","text":{"content":"LIST_NAME-Tweets"}}],
  "properties": {
    "标题": {"title": {}},
    "推文ID": {"rich_text": {}},
    "作者名": {"rich_text": {}},
    "作者@": {"rich_text": {}},
    "发布时间": {"date": {}},
    "原文": {"rich_text": {}},
    "链接": {"url": {}},
    "赞数": {"number": {}},
    "转发数": {"number": {}},
    "回复数": {"number": {}},
    "引用数": {"number": {}},
    "互动分数": {"number": {}},
    "媒体类型": {"select": {"options": [{"name":"none"},{"name":"image"},{"name":"video"},{"name":"quote"}]}},
    "是否引用": {"checkbox": {}},
    "引用来源ID": {"rich_text": {}},
    "列表名": {"rich_text": {}},
    "采集时间": {"date": {}}
  }
}
JSON

sed -i '' "s/PARENT_ID/$PARENT/" /tmp/tweets-db.json
sed -i '' "s/LIST_NAME/$LIST_NAME/" /tmp/tweets-db.json

TWEETS_DB=$(curl -s -X POST "https://api.notion.com/v1/databases" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d @/tmp/tweets-db.json | jq -r '.id')
```

## 创建 Summaries 数据库
```
cat > /tmp/summaries-db.json <<'JSON'
{
  "parent": { "page_id": "PARENT_ID" },
  "title": [{"type":"text","text":{"content":"LIST_NAME-Summaries"}}],
  "properties": {
    "标题": {"title": {}},
    "类型": {"select": {"options": [{"name":"hourly"},{"name":"daily"}]}},
    "时间窗开始": {"date": {}},
    "时间窗结束": {"date": {}},
    "要点中文": {"rich_text": {}},
    "要点英文": {"rich_text": {}},
    "生成时间": {"date": {}},
    "运行ID": {"rich_text": {}},
    "列表URL": {"url": {}},
    "过滤规则": {"rich_text": {}},
    "关联推文": {"relation": {"database_id": "TWEETS_DB"}},
    "运行状态": {"select": {"options": [{"name":"success"},{"name":"partial"},{"name":"fail"}]}},
    "错误信息": {"rich_text": {}}
  }
}
JSON

sed -i '' "s/PARENT_ID/$PARENT/" /tmp/summaries-db.json
sed -i '' "s/LIST_NAME/$LIST_NAME/" /tmp/summaries-db.json
sed -i '' "s/TWEETS_DB/$TWEETS_DB/" /tmp/summaries-db.json

SUM_DB=$(curl -s -X POST "https://api.notion.com/v1/databases" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d @/tmp/summaries-db.json | jq -r '.id')
```

## 回写 config
```
cat > /tmp/config.json <<JSON
$(jq --arg t "$TWEETS_DB" --arg s "$SUM_DB" '.notion.tweetsDatabaseId=$t | .notion.summariesDatabaseId=$s' config/config.json)
JSON
mv /tmp/config.json config/config.json
```

## 一键执行示例
```
set -e
NOTION_TOKEN=$(jq -r '.notion.token' config/config.json)
PARENT=$(jq -r '.notion.parentPageId' config/config.json)
LIST_NAME=$(jq -r '.listName' config/config.json)

cat > /tmp/tweets-db.json <<'JSON'
{
  "parent": { "page_id": "PARENT_ID" },
  "title": [{"type":"text","text":{"content":"LIST_NAME-Tweets"}}],
  "properties": {
    "标题": {"title": {}},
    "推文ID": {"rich_text": {}},
    "作者名": {"rich_text": {}},
    "作者@": {"rich_text": {}},
    "发布时间": {"date": {}},
    "原文": {"rich_text": {}},
    "链接": {"url": {}},
    "赞数": {"number": {}},
    "转发数": {"number": {}},
    "回复数": {"number": {}},
    "引用数": {"number": {}},
    "互动分数": {"number": {}},
    "媒体类型": {"select": {"options": [{"name":"none"},{"name":"image"},{"name":"video"},{"name":"quote"}]}},
    "是否引用": {"checkbox": {}},
    "引用来源ID": {"rich_text": {}},
    "列表名": {"rich_text": {}},
    "采集时间": {"date": {}}
  }
}
JSON

sed -i '' "s/PARENT_ID/$PARENT/" /tmp/tweets-db.json
sed -i '' "s/LIST_NAME/$LIST_NAME/" /tmp/tweets-db.json

TWEETS_DB=$(curl -s -X POST "https://api.notion.com/v1/databases" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d @/tmp/tweets-db.json | jq -r '.id')

cat > /tmp/summaries-db.json <<'JSON'
{
  "parent": { "page_id": "PARENT_ID" },
  "title": [{"type":"text","text":{"content":"LIST_NAME-Summaries"}}],
  "properties": {
    "标题": {"title": {}},
    "类型": {"select": {"options": [{"name":"hourly"},{"name":"daily"}]}},
    "时间窗开始": {"date": {}},
    "时间窗结束": {"date": {}},
    "要点中文": {"rich_text": {}},
    "要点英文": {"rich_text": {}},
    "生成时间": {"date": {}},
    "运行ID": {"rich_text": {}},
    "列表URL": {"url": {}},
    "过滤规则": {"rich_text": {}},
    "关联推文": {"relation": {"database_id": "TWEETS_DB"}},
    "运行状态": {"select": {"options": [{"name":"success"},{"name":"partial"},{"name":"fail"}]}},
    "错误信息": {"rich_text": {}}
  }
}
JSON

sed -i '' "s/PARENT_ID/$PARENT/" /tmp/summaries-db.json
sed -i '' "s/LIST_NAME/$LIST_NAME/" /tmp/summaries-db.json
sed -i '' "s/TWEETS_DB/$TWEETS_DB/" /tmp/summaries-db.json

SUM_DB=$(curl -s -X POST "https://api.notion.com/v1/databases" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d @/tmp/summaries-db.json | jq -r '.id')

cat > /tmp/config.json <<JSON
$(jq --arg t "$TWEETS_DB" --arg s "$SUM_DB" '.notion.tweetsDatabaseId=$t | .notion.summariesDatabaseId=$s' config/config.json)
JSON
mv /tmp/config.json config/config.json
```
