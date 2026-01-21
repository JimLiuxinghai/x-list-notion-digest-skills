---
name: x-list-orchestrator
description: "编排 X List 抓取 → 排序 → 摘要 → Notion 写入的技能链（无代码，curl/jq）"
license: MIT
compatibility: "macOS; opencode CLI; jq; curl; Chrome(远程调试)"
---

# Orchestrator

## 触发
- 用户提供 X List URL，并要求每小时/每日总结 + Notion 入库

## 输入
- `config/config.json`
- 环境变量 `MODE=hourly|daily`

## 输出
- `data/raw.json`、`data/selected.json`、`data/summary.json`、`data/state.json`

## 步骤
1) 确保目录存在：`mkdir -p config data logs`
2) 读取配置：`config/config.json`
3) 按顺序执行子技能：
   - `x-list-state-manager`（读取 last_run）
   - `x-list-collector`（生成 data/raw.json）
   - `x-list-ranker`（生成 data/selected.json）
   - `x-list-summarizer`（生成 data/summary.json）
   - `notion-writer`（写入 Notion）
   - `x-list-state-manager`（更新 state）

## 约束
- 不写自定义程序代码，仅允许短命令/配置
- 失败时不更新 state

## 一键执行示例（hourly）
```
export MODE=hourly
mkdir -p config data logs

opencode run "使用 x-list-state-manager 读取 last_run 并生成 data/context.json"
opencode run "使用 x-list-collector 根据 config/config.json 抓取推文并输出 data/raw.json"
opencode run "使用 x-list-ranker 生成 data/selected.json"
opencode run "使用 x-list-summarizer 生成 data/summary.json"
opencode run "使用 notion-writer 写入 Notion"
opencode run "使用 x-list-state-manager 根据 data/context.json 更新 data/state.json"
```

## 一键执行示例（daily）
```
export MODE=daily
mkdir -p config data logs

opencode run "使用 x-list-state-manager 读取 last_run 并生成 data/context.json"
opencode run "使用 x-list-collector 根据 config/config.json 抓取推文并输出 data/raw.json"
opencode run "使用 x-list-ranker 生成 data/selected.json"
opencode run "使用 x-list-summarizer 生成 data/summary.json"
opencode run "使用 notion-writer 写入 Notion"
opencode run "使用 x-list-state-manager 根据 data/context.json 更新 data/state.json"
```
