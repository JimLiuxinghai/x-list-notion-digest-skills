# 一键执行命令序列

> 说明：以下命令假设已完成 Notion 初始化（有 token + DB ID）且 Chrome 已用远程调试启动并登录 X。

## Hourly
```
export MODE=hourly
mkdir -p config data logs

opencode run "使用 x-list-state-manager 读取 last_run 并生成 data/context.json"
opencode run "使用 x-list-collector 根据 config/config.json 抓取推文并输出 data/raw.json"

# 过滤 + 排序 + 选取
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

# 摘要
opencode run "使用 x-list-summarizer 生成 data/summary.json"

# Notion 写入
opencode run "使用 notion-writer 写入 Notion"

# 更新 state
opencode run "使用 x-list-state-manager 根据 data/context.json 更新 data/state.json"
```

## Daily
```
export MODE=daily
mkdir -p config data logs

opencode run "使用 x-list-state-manager 读取 last_run 并生成 data/context.json"
opencode run "使用 x-list-collector 根据 config/config.json 抓取推文并输出 data/raw.json"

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

opencode run "使用 x-list-summarizer 生成 data/summary.json"
opencode run "使用 notion-writer 写入 Notion"
opencode run "使用 x-list-state-manager 根据 data/context.json 更新 data/state.json"
```
