---
name: x-list-collector
description: "使用浏览器自动化采集 X List 推文，输出 raw.json（原帖+引用）"
license: MIT
compatibility: "macOS; Chrome 远程调试; chrome-devtools-mcp"
---

# X List Collector

## 目标
打开 X List，展开内容，采集推文条目并写入 `data/raw.json`。

## 输入
- `config/config.json`：listUrl/listName

## 输出
- `data/raw.json`（数组）

## 采集字段
- id、url、author、handle、publishTime、content
- stats: replies/reposts/likes/quotes/score
- isQuote、mediaType、listName、collectedAt

## 步骤（由 agent 执行）
1) 打开 listUrl（chrome-devtools）
2) 确认已登录，列表内容可见
3) 对每条推文点击 “Show more/显示更多”
4) 向下滚动多屏，直到新增很少
5) 去重（按 status id）
6) 过滤：纯回复不保留，引用转推保留
7) 保存为 `data/raw.json`

## 注意
- 仅抓取，不点赞/转推
- 如遇登录墙，要求用户登录后继续

## 示例命令
```
opencode run "使用 x-list-collector 从 config/config.json 的 listUrl 抓取推文，输出 data/raw.json"
```
