# launchd 模板（自动定时运行）

## 文件
- `references/launchd/x-list-notion-digest-hourly.plist`
- `references/launchd/x-list-notion-digest-daily.plist`
- `references/launchd/notebooklm-drafts-daily.plist`
- `references/launchd/chrome-remote-debug.plist`

## 使用步骤
1) 替换模板中的 `REPO_DIR` 为仓库绝对路径
   - 例如 `/Users/you/github/x-list-notion-digest-skills`
2) 复制到 `~/Library/LaunchAgents/`
3) 加载任务

```
launchctl load ~/Library/LaunchAgents/x-list-notion-digest-hourly.plist
launchctl load ~/Library/LaunchAgents/x-list-notion-digest-daily.plist
launchctl load ~/Library/LaunchAgents/notebooklm-drafts-daily.plist
launchctl load ~/Library/LaunchAgents/chrome-remote-debug.plist
```

## 说明
- hourly：每小时 00 分执行
- daily：每天 23:55 执行（Asia/Shanghai）
- notebooklm-drafts-daily：每天 08:30 执行（Asia/Shanghai）
- PATH 已包含 Homebrew 常见路径，如有 opencode/jq 不在这些路径中请自行调整
- 若使用 NotebookLM 的 CDP 模式，需提前运行 `start-chrome.sh` 并保持 Chrome 常驻
- chrome-remote-debug：开机自动启动 Chrome 远程调试（需替换 REPO_DIR）
