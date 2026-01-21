---
name: x-list-ranker
description: "按 last_run 过滤并按互动排序，输出 selected.json"
license: MIT
compatibility: "macOS; jq"
---

# Ranker

## 输入
- `data/raw.json`
- `data/context.json`

## 输出
- `data/selected.json`

## 过滤与排序命令
```
LAST_RUN=$(jq -r '.last_run' data/context.json)
TOPK=$(jq -r '.topK' data/context.json)
SELECT_N=$(jq -r '.selectN' data/context.json)

jq -c --arg last_run "$LAST_RUN" --argjson topK "$TOPK" --argjson selectN "$SELECT_N" '
  def toepoch: (fromdateiso8601? // 0);
  [ .[]
    | select(.publishTime)
    | select((.publishTime|toepoch) > ($last_run|toepoch))
    | .stats.score = (.stats.likes + .stats.reposts + .stats.replies + .stats.quotes)
  ]
  | sort_by(.stats.score) | reverse | .[:$topK]
  | sort_by(.publishTime|toepoch) | reverse | .[:$selectN]
' data/raw.json > data/selected.json
```

## 一键执行示例
```
LAST_RUN=$(jq -r '.last_run' data/context.json)
TOPK=$(jq -r '.topK' data/context.json)
SELECT_N=$(jq -r '.selectN' data/context.json)

jq -c --arg last_run "$LAST_RUN" --argjson topK "$TOPK" --argjson selectN "$SELECT_N" '
  def toepoch: (fromdateiso8601? // 0);
  [ .[]
    | select(.publishTime)
    | select((.publishTime|toepoch) > ($last_run|toepoch))
    | .stats.score = (.stats.likes + .stats.reposts + .stats.replies + .stats.quotes)
  ]
  | sort_by(.stats.score) | reverse | .[:$topK]
  | sort_by(.publishTime|toepoch) | reverse | .[:$selectN]
' data/raw.json > data/selected.json
```

## 说明
- 原帖 + 引用转推已由 collector 过滤
- last_run 为空时视为不过滤
