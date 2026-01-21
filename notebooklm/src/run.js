import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from './config.js';
import { ensureDir, writeJson, nowIso } from './utils.js';
import { runExport } from './exporter.js';
import { runChunk } from './chunker.js';
import { runUpload, runDraft, runUploadAndDraft } from './notebooklm.js';
import { ensureDraftsDatabase, writeDraft } from './notion.js';

function ensureOutputDirs(config) {
  ensureDir(config._paths.exportsDir);
  ensureDir(config._paths.chunksDir);
  ensureDir(config._paths.draftsDir);
  ensureDir(config._paths.dataDir);
}

function listChunkNames(config) {
  if (!fs.existsSync(config._paths.chunksDir)) return [];
  return fs
    .readdirSync(config._paths.chunksDir)
    .filter(name => name.endsWith('.md'))
    .sort();
}

async function writeDrafts(config, draftResult, status = 'success', error = '') {
  const token = config.notion?.token;
  const parentPageId = config.notion?.parentPageId;

  const generatedAt = nowIso();
  const runId = `draft-${generatedAt.replace(/[:.]/g, '')}`;
  const chunkNames = listChunkNames(config).join(', ');

  const payload = {
    runId,
    generatedAt,
    notebook: draftResult.notebook || config.notebooklm.mainNotebook,
    chunks: chunkNames,
    zhThread: draftResult.zh || '',
    enThread: draftResult.en || ''
  };

  writeJson(path.join(config._paths.dataDir, 'draft.json'), payload);

  const dateKey = generatedAt.slice(0, 10);
  writeJson(path.join(config._paths.draftsDir, `${dateKey}.json`), payload);

  if (!token) {
    return { runId, status: 'local-only', error: 'Missing notion.token' };
  }

  if (!config.notion.draftsDatabaseId) {
    if (!parentPageId) {
      return { runId, status: 'local-only', error: 'Missing notion.parentPageId' };
    }
    const created = await ensureDraftsDatabase(token, parentPageId, config.notion.draftsDatabaseId);
    config.notion.draftsDatabaseId = created;
    try {
      const rawConfig = JSON.parse(fs.readFileSync(config._paths.configPath, 'utf8'));
      rawConfig.notion = rawConfig.notion || {};
      rawConfig.notion.draftsDatabaseId = created;
      writeJson(config._paths.configPath, rawConfig);
    } catch (error) {
      // ignore config write failures
    }
  }

  await writeDraft(token, config.notion.draftsDatabaseId, {
    title: `${dateKey}-zh-thread`,
    language: 'zh',
    thread: payload.zhThread,
    generatedAt,
    runId,
    notebook: payload.notebook,
    chunks: payload.chunks,
    status,
    error
  });

  await writeDraft(token, config.notion.draftsDatabaseId, {
    title: `${dateKey}-en-thread`,
    language: 'en',
    thread: payload.enThread,
    generatedAt,
    runId,
    notebook: payload.notebook,
    chunks: payload.chunks,
    status,
    error
  });

  return { runId, status };
}

async function main() {
  const command = process.argv[2] || 'all';
  const config = loadConfig();
  ensureOutputDirs(config);

  if (command === 'export') {
    const result = await runExport(config);
    console.log('Export done:', result);
    return;
  }

  if (command === 'chunk') {
    const result = runChunk(config);
    console.log('Chunk done:', result);
    return;
  }

  if (command === 'upload') {
    const result = await runUpload(config);
    console.log('Upload done:', result);
    return;
  }

  if (command === 'draft') {
    const result = await runDraft(config);
    await writeDrafts(config, result, result.zh && result.en ? 'success' : 'partial');
    console.log('Draft done');
    return;
  }

  if (command === 'write') {
    const draftPath = path.join(config._paths.dataDir, 'draft.json');
    if (!fs.existsSync(draftPath)) throw new Error('Missing data/draft.json, run draft first');
    const payload = JSON.parse(fs.readFileSync(draftPath, 'utf8'));
    await writeDrafts(config, { zh: payload.zhThread, en: payload.enThread, notebook: payload.notebook }, 'success');
    console.log('Write done');
    return;
  }

  if (command === 'all') {
    await runExport(config);
    runChunk(config);
    const draftResult = await runUploadAndDraft(config);
    await writeDrafts(config, draftResult, draftResult.zh && draftResult.en ? 'success' : 'partial');
    console.log('All done');
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
