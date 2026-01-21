---
name: x-list-summarizer
description: "使用 opencode 生成中英双语要点，输出 summary.json"
license: MIT
compatibility: "macOS; opencode CLI; jq"
---

# Summarizer

## 输入
- `data/selected.json`
- `data/context.json`

## 输出
- `data/summary.json`
- `data/summary.txt`

## 生成 prompt
```
COUNT=$(jq -r '.selectN' data/context.json)
{
  echo "你是摘要助手。仅根据以下推文生成${COUNT}条要点，不要提问或解释。"
  echo "输出格式必须严格如下："
  echo "中文："
  echo "1. ..."
  echo "英文："
  echo "1. ..."
  echo ""
  echo "推文列表："
  jq -r '.[] | "- " + (.author // "") + "(@" + (.handle // "") + "): " + (.content // "")' data/selected.json
} > data/prompt.txt
```

## 调用 opencode
```
opencode run "$(cat data/prompt.txt)" > data/summary.txt
```

## 解析输出
```
ZH=$(awk '/^中文：/{f=1;next}/^英文：/{f=0}f{print}' data/summary.txt | sed '/^\s*$/d')
EN=$(awk '/^英文：/{f=1;next}f{print}' data/summary.txt | sed '/^\s*$/d')

jq -n --arg zh "$ZH" --arg en "$EN" '{zh:$zh,en:$en}' > data/summary.json
```

## 一键执行示例
```
COUNT=$(jq -r '.selectN' data/context.json)
{
  echo "你是摘要助手。仅根据以下推文生成${COUNT}条要点，不要提问或解释。"
  echo "输出格式必须严格如下："
  echo "中文："
  echo "1. ..."
  echo "英文："
  echo "1. ..."
  echo ""
  echo "推文列表："
  jq -r '.[] | "- " + (.author // "") + "(@" + (.handle // "") + "): " + (.content // "")' data/selected.json
} > data/prompt.txt

opencode run "$(cat data/prompt.txt)" > data/summary.txt

ZH=$(awk '/^中文：/{f=1;next}/^英文：/{f=0}f{print}' data/summary.txt | sed '/^\s*$/d')
EN=$(awk '/^英文：/{f=1;next}f{print}' data/summary.txt | sed '/^\s*$/d')

jq -n --arg zh "$ZH" --arg en "$EN" '{zh:$zh,en:$en}' > data/summary.json
```
