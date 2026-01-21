import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { ensureDir, readJson, writeJson } from './utils.js';

function promptEnter(message) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(`${message}\nPress Enter to continue...`, () => {
      rl.close();
      resolve();
    });
  });
}

async function waitForManualLogin(page) {
  await page.waitForTimeout(2000);
  const url = page.url();
  const emailInput = page.locator('input[type="email"], input[name="identifier"]').first();
  const signInButton = page.getByRole('button', { name: /sign in|log in/i }).first();

  const needsLogin =
    url.includes('accounts.google.com') ||
    (await emailInput.count()) > 0 ||
    (await signInButton.count()) > 0;

  if (needsLogin) {
    await promptEnter('Please login to NotebookLM, then return to this terminal.');
  }
}

async function clickFirst(page, selectors) {
  for (const selector of selectors) {
    const locator = page.locator(selector);
    if ((await locator.count()) > 0) {
      await locator.first().click();
      return true;
    }
  }
  return false;
}

async function openNotebook(page, name) {
  await page.goto('https://notebooklm.google.com/', { waitUntil: 'load' });
  await waitForManualLogin(page);

  const notebookLink = page.getByRole('link', { name });
  if ((await notebookLink.count()) > 0) {
    await notebookLink.first().click();
    return;
  }

  const created = await clickFirst(page, [
    'text=New notebook',
    'text=Create notebook',
    'button:has-text("New notebook")'
  ]);

  if (!created) {
    await promptEnter(`Please create a notebook named "${name}" manually, then return here.`);
    return;
  }

  const input = page.locator('input[type="text"], textarea').first();
  if ((await input.count()) > 0) {
    await input.fill(name);
    await page.keyboard.press('Enter');
  } else {
    await promptEnter(`Please name the notebook "${name}" manually, then press Enter.`);
  }
}

async function uploadFile(page, filePath) {
  const exists = fs.existsSync(filePath);
  if (!exists) throw new Error(`File not found: ${filePath}`);

  const opened = await clickFirst(page, [
    'text=Add source',
    'text=Add sources',
    'button:has-text("Add source")',
    'button:has-text("Add sources")'
  ]);

  if (!opened) {
    await promptEnter('Please open the Add source dialog, then press Enter.');
  }

  let uploaded = false;
  try {
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 5000 }),
      clickFirst(page, [
        'text=Upload files',
        'text=Upload file',
        'button:has-text("Upload")'
      ])
    ]);
    await chooser.setFiles(filePath);
    uploaded = true;
  } catch (error) {
    const input = page.locator('input[type="file"]').first();
    if ((await input.count()) > 0) {
      await input.setInputFiles(filePath);
      uploaded = true;
    }
  }

  if (!uploaded) {
    await promptEnter(`Please upload file manually: ${filePath}`);
  }

  await page.waitForTimeout(2000);
}

function nextArchiveName(prefix, date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${prefix}-${year}-${month}`;
}

function expandHome(input) {
  if (!input) return input;
  if (input.startsWith('~')) return path.join(os.homedir(), input.slice(1));
  return input;
}

function defaultChromeUserDataDir() {
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library/Application Support/Google/Chrome');
  }
  if (process.platform === 'win32') {
    return path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/User Data');
  }
  return path.join(os.homedir(), '.config/google-chrome');
}

function resolveBrowserConfig(config) {
  const browser = config.browser || {};
  const mode = browser.mode || (browser.cdpUrl ? 'cdp' : 'persistent');
  const useDefaultProfile = browser.useDefaultProfile !== false;
  const channel = browser.channel || 'chrome';
  const headless = browser.headless ?? false;
  const profileDir = browser.profileDir || 'Default';
  const userDataDir = expandHome(browser.userDataDir || defaultChromeUserDataDir());
  const cdpUrl = browser.cdpUrl || 'http://127.0.0.1:9222';
  const args = Array.isArray(browser.args) ? [...browser.args] : [];

  if (mode !== 'cdp' && useDefaultProfile) {
    if (!userDataDir) {
      throw new Error('browser.userDataDir is required when useDefaultProfile is true.');
    }
    args.push(`--profile-directory=${profileDir}`);
  }

  return { mode, useDefaultProfile, channel, headless, userDataDir, profileDir, cdpUrl, args };
}

async function launchSession(config) {
  const browserConfig = resolveBrowserConfig(config);
  if (browserConfig.mode === 'cdp') {
    const browser = await chromium.connectOverCDP(browserConfig.cdpUrl);
    const existingContext = browser.contexts()[0] || null;
    const context = existingContext || (await browser.newContext());
    const page = await context.newPage();
    return {
      page,
      close: async () => {
        if (typeof browser.disconnect === 'function') {
          await browser.disconnect();
        } else {
          await browser.close();
        }
      }
    };
  }

  if (browserConfig.useDefaultProfile) {
    const context = await chromium.launchPersistentContext(browserConfig.userDataDir, {
      channel: browserConfig.channel,
      headless: browserConfig.headless,
      args: browserConfig.args
    });
    const page = await context.newPage();
    return { page, close: () => context.close() };
  }

  const browser = await chromium.launch({
    channel: browserConfig.channel,
    headless: browserConfig.headless
  });
  const page = await browser.newPage();
  return { page, close: () => browser.close() };
}

export async function runUpload(config) {
  const statePath = path.join(config._paths.dataDir, 'notebooklm_state.json');
  const state = readJson(statePath, { currentNotebook: config.notebooklm.mainNotebook, sourcesCount: 0 });

  ensureDir(config._paths.dataDir);

  const session = await launchSession(config);
  const page = session.page;

  const chunksDir = config._paths.chunksDir;
  const files = fs
    .readdirSync(chunksDir)
    .filter(name => name.endsWith('.md'))
    .map(name => path.join(chunksDir, name));

  if (files.length === 0) {
    await session.close();
    throw new Error('No chunk files found. Run chunk first.');
  }

  let currentNotebook = state.currentNotebook || config.notebooklm.mainNotebook;
  let sourcesCount = state.sourcesCount || 0;

  try {
    for (const filePath of files) {
      if (sourcesCount >= config.notebooklm.maxSources) {
        currentNotebook = nextArchiveName(config.notebooklm.archivePrefix);
        sourcesCount = 0;
      }

      await openNotebook(page, currentNotebook);
      await uploadFile(page, filePath);

      sourcesCount += 1;
      writeJson(statePath, { currentNotebook, sourcesCount, lastUpload: filePath });
    }

    return { notebook: currentNotebook, sourcesCount };
  } finally {
    await session.close();
  }
}

function buildPrompt(threadLength) {
  return `请根据已上传资料生成今天的推文草稿。\n` +
    `要求输出两条线程：中文线程和英文线程，每条线程 ${threadLength} 条。\n` +
    `输出格式必须严格如下：\n` +
    `[ZH_THREAD]\n1. ...\n2. ...\n3. ...\n4. ...\n5. ...\n[/ZH_THREAD]\n` +
    `[EN_THREAD]\n1. ...\n2. ...\n3. ...\n4. ...\n5. ...\n[/EN_THREAD]`;
}

function parseDrafts(text) {
  const zhMatch = text.match(/\[ZH_THREAD\]([\s\S]*?)\[\/ZH_THREAD\]/);
  const enMatch = text.match(/\[EN_THREAD\]([\s\S]*?)\[\/EN_THREAD\]/);
  return {
    zh: zhMatch ? zhMatch[1].trim() : '',
    en: enMatch ? enMatch[1].trim() : ''
  };
}

export async function runDraft(config) {
  const session = await launchSession(config);
  const page = session.page;

  const notebookName = config.notebooklm.mainNotebook;
  try {
    await openNotebook(page, notebookName);

    const prompt = buildPrompt(config.thread?.length || 5);

    const input = page.locator('textarea, [contenteditable="true"]').first();
    if ((await input.count()) > 0) {
      await input.fill(prompt);
      await page.keyboard.press('Enter');
    } else {
      await promptEnter('Unable to find input box. Paste the prompt manually and submit, then press Enter.');
    }

    await page.waitForTimeout(8000);
    const bodyText = await page.evaluate(() => document.body.innerText || '');
    const { zh, en } = parseDrafts(bodyText);

    return {
      prompt,
      zh,
      en,
      notebook: notebookName
    };
  } finally {
    await session.close();
  }
}

export async function runUploadAndDraft(config) {
  const session = await launchSession(config);
  const page = session.page;

  const chunksDir = config._paths.chunksDir;
  const files = fs
    .readdirSync(chunksDir)
    .filter(name => name.endsWith('.md'))
    .map(name => path.join(chunksDir, name));

  if (files.length === 0) {
    await session.close();
    throw new Error('No chunk files found. Run chunk first.');
  }

  const statePath = path.join(config._paths.dataDir, 'notebooklm_state.json');
  const state = readJson(statePath, { currentNotebook: config.notebooklm.mainNotebook, sourcesCount: 0 });

  let currentNotebook = state.currentNotebook || config.notebooklm.mainNotebook;
  let sourcesCount = state.sourcesCount || 0;

  try {
    for (const filePath of files) {
      if (sourcesCount >= config.notebooklm.maxSources) {
        currentNotebook = nextArchiveName(config.notebooklm.archivePrefix);
        sourcesCount = 0;
      }

      await openNotebook(page, currentNotebook);
      await uploadFile(page, filePath);

      sourcesCount += 1;
      writeJson(statePath, { currentNotebook, sourcesCount, lastUpload: filePath });
    }

    const prompt = buildPrompt(config.thread?.length || 5);
    const input = page.locator('textarea, [contenteditable="true"]').first();
    if ((await input.count()) > 0) {
      await input.fill(prompt);
      await page.keyboard.press('Enter');
    } else {
      await promptEnter('Unable to find input box. Paste the prompt manually and submit, then press Enter.');
    }

    await page.waitForTimeout(8000);
    const bodyText = await page.evaluate(() => document.body.innerText || '');
    const { zh, en } = parseDrafts(bodyText);

    return {
      prompt,
      zh,
      en,
      notebook: currentNotebook
    };
  } finally {
    await session.close();
  }
}
