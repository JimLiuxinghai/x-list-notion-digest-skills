# NotebookLM Drafts Pipeline (Personal)

## Setup
1) Install dependencies
```
cd notebooklm
npm install
```
2) Configure
```
cp config/config.example.json config/config.json
```
Fill Notion token + DB IDs + parentPageId.
Optional: set `browser.useDefaultProfile` and `browser.userDataDir` if you need a specific Chrome profile. Leave `userDataDir` empty to use the OS default.

## Run
- Export: `node src/run.js export`
- Chunk: `node src/run.js chunk`
- Upload: `node src/run.js upload`
- Draft: `node src/run.js draft`
- Write: `node src/run.js write`
- All: `node src/run.js all`

## Notes
- Default profile mode: close Chrome first to avoid profile lock, then the run will reuse your logged-in session.
- CDP mode (connect to existing Chrome):
  1) Start Chrome with remote debugging (keep it open):
     `./start-chrome.sh`
  2) Set `browser.mode = "cdp"` and `browser.cdpUrl = "http://127.0.0.1:9222"` in config.
  3) Run the script; it will connect to the existing Chrome.
  4) Optional: use `references/launchd/chrome-remote-debug.plist` to keep Chrome running after login.
- If login expires, the script will pause for you to log in and press Enter.
- NotebookLM limits: 50 sources per notebook; 500k words per source.
- When limit is reached, archives are created automatically.
