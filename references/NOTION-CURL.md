# Notion curl 模板

## 查询最近一条 summary
```
curl -s -X POST "https://api.notion.com/v1/databases/${NOTION_SUMMARIES_DB}/query" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d '{"sorts":[{"property":"时间窗结束","direction":"descending"}],"page_size":1}'
```

## 创建 Tweet page
```
curl -s -X POST "https://api.notion.com/v1/pages" \
  -H "Authorization: Bearer ${NOTION_TOKEN}" \
  -H "Notion-Version: 2022-06-28" \
  -H "Content-Type: application/json" \
  -d @payload.json
```
