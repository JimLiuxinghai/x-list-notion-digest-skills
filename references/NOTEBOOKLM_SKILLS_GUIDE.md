# NotebookLM Skills 使用指南

本指南覆盖今天新增的 6 个技能：
- notion-exporter
- chunker
- notebooklm-uploader
- notebooklm-drafter
- draft-writer
- notebooklm-orchestrator

## 适用场景
- 你已经把 Tweets/Summaries 存在 Notion
- 需要把所有数据作为知识库输入 NotebookLM
- 每天生成中英文推特线程草稿，并写回 Notion Drafts

## 前置条件
1) 安装依赖
```
cd notebooklm
npm install
```

2) 配置文件
```
cp config/config.example.json config/config.json
```
填写：
- notion.token
- notion.tweetsDatabaseId
- notion.summariesDatabaseId
- notion.parentPageId（首次写 Drafts DB 用）
- notebooklm.mainNotebook / archivePrefix
- browser.mode（persistent 或 cdp）

3) Chrome / 登录
- persistent：关闭所有 Chrome，再运行（避免 profile lock）
- cdp：先运行 `./start-chrome.sh` 保持 Chrome 常驻

## 技能说明与用法

### 1) notion-exporter
用途：从 Notion 导出 Tweets + Summaries 到 `notebooklm/exports/`
```
cd notebooklm
node src/run.js export
```
产出：
- `notebooklm/exports/all.md`
- `notebooklm/exports/all.jsonl`

### 2) chunker
用途：把 `exports/all.md` 拆分为 NotebookLM 可上传的分片
```
cd notebooklm
node src/run.js chunk
```
产出：
- `notebooklm/chunks/part-001.md` ...

### 3) notebooklm-uploader
用途：上传分片到 NotebookLM；达到 50 sources 时自动切换 archive
```
cd notebooklm
node src/run.js upload
```
备注：若登录过期会提示你手动登录

### 4) notebooklm-drafter
用途：让 NotebookLM 生成中英文线程草稿
```
cd notebooklm
node src/run.js draft
```
产出：
- `notebooklm/data/draft.json`
- `notebooklm/drafts/YYYY-MM-DD.json`

### 5) draft-writer
用途：将草稿写回 Notion Drafts DB，同时保存本地 JSON
```
cd notebooklm
node src/run.js write
```
备注：首次会自动创建 Drafts DB 并回写 draftsDatabaseId

### 6) notebooklm-orchestrator
用途：一键串联全部流程（export -> chunk -> upload -> draft -> write）
```
cd notebooklm
node src/run.js all
```
建议：用 launchd 每天 08:30 Asia/Shanghai 定时执行

## 推荐日常流程
1) `./start-chrome.sh`（若使用 cdp）
2) `node src/run.js all`
3) 在 Notion Drafts DB 中查看中英文草稿

## 常见问题
- 为什么每次弹登录？
  - 用 persistent 模式时必须先关 Chrome；或切换到 cdp 模式。
- NotebookLM 上传失败？
  - 检查 `notebooklm/chunks/` 是否为空，或某个 chunk 太大。
- 草稿为空？
  - NotebookLM 可能未按格式输出；可手动补充提示语重试。
