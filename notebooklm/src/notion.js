import { nowIso } from './utils.js';

const API_BASE = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';

async function notionRequest(token, path, options = {}, attempt = 0) {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Notion-Version': NOTION_VERSION,
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });

  if (response.ok) {
    if (response.status === 204) return null;
    return response.json();
  }

  const errorText = await response.text();
  if ((response.status === 429 || response.status >= 500) && attempt < 2) {
    await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
    return notionRequest(token, path, options, attempt + 1);
  }

  throw new Error(`Notion API ${response.status}: ${errorText}`);
}

export async function queryAllPages(token, databaseId) {
  let hasMore = true;
  let cursor = null;
  const results = [];

  while (hasMore) {
    const payload = {
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {})
    };
    const data = await notionRequest(token, `/databases/${databaseId}/query`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    results.push(...(data.results || []));
    hasMore = data.has_more;
    cursor = data.next_cursor;
  }

  return results;
}

function getPlainText(richText = []) {
  return richText.map(item => item.plain_text || '').join('');
}

function getTitleText(title = []) {
  return title.map(item => item.plain_text || '').join('');
}

function propertyToValue(property) {
  if (!property) return null;
  switch (property.type) {
    case 'title':
      return getTitleText(property.title);
    case 'rich_text':
      return getPlainText(property.rich_text);
    case 'number':
      return property.number;
    case 'url':
      return property.url;
    case 'checkbox':
      return property.checkbox;
    case 'select':
      return property.select?.name || null;
    case 'multi_select':
      return property.multi_select?.map(item => item.name).join(', ') || '';
    case 'date':
      return property.date?.start || null;
    default:
      return null;
  }
}

export function normalizePage(page, typeLabel) {
  const props = page.properties || {};
  const normalized = {
    id: page.id,
    type: typeLabel,
    createdTime: page.created_time,
    lastEditedTime: page.last_edited_time,
    properties: {}
  };

  for (const [key, prop] of Object.entries(props)) {
    const value = propertyToValue(prop);
    if (value === null || value === undefined || value === '') continue;
    normalized.properties[key] = value;
  }

  return normalized;
}

export function toMarkdown(pages, title) {
  const lines = [];
  lines.push(`# ${title}`);
  lines.push('');
  for (const page of pages) {
    const props = page.properties || {};
    lines.push(`## ${page.type} ${props['推文ID'] || props['标题'] || page.id}`);
    lines.push('');
    for (const [key, value] of Object.entries(props)) {
      lines.push(`- ${key}: ${value}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

export async function ensureDraftsDatabase(token, parentPageId, draftsDatabaseId) {
  if (draftsDatabaseId) return draftsDatabaseId;

  const payload = {
    parent: { page_id: parentPageId },
    title: [{ type: 'text', text: { content: 'Drafts' } }],
    properties: {
      标题: { title: {} },
      语言: { select: { options: [{ name: 'zh' }, { name: 'en' }] } },
      线程内容: { rich_text: {} },
      生成时间: { date: {} },
      运行ID: { rich_text: {} },
      来源Notebook: { rich_text: {} },
      来源Chunks: { rich_text: {} },
      状态: { select: { options: [{ name: 'success' }, { name: 'partial' }, { name: 'fail' }] } },
      错误信息: { rich_text: {} }
    }
  };

  const data = await notionRequest(token, '/databases', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  return data.id;
}

export async function writeDraft(token, draftsDatabaseId, draft) {
  const payload = {
    parent: { database_id: draftsDatabaseId },
    properties: {
      标题: {
        title: [{ type: 'text', text: { content: draft.title || 'Draft' } }]
      },
      语言: { select: { name: draft.language } },
      线程内容: {
        rich_text: [{ type: 'text', text: { content: draft.thread } }]
      },
      生成时间: { date: { start: draft.generatedAt || nowIso() } },
      运行ID: { rich_text: [{ type: 'text', text: { content: draft.runId || '' } }] },
      来源Notebook: { rich_text: [{ type: 'text', text: { content: draft.notebook || '' } }] },
      来源Chunks: { rich_text: [{ type: 'text', text: { content: draft.chunks || '' } }] },
      状态: { select: { name: draft.status || 'success' } },
      错误信息: { rich_text: [{ type: 'text', text: { content: draft.error || '' } }] }
    }
  };

  await notionRequest(token, '/pages', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function exportNotionData(token, tweetsDb, summariesDb) {
  const tweets = tweetsDb ? await queryAllPages(token, tweetsDb) : [];
  const summaries = summariesDb ? await queryAllPages(token, summariesDb) : [];

  const normalizedTweets = tweets.map(page => normalizePage(page, 'Tweet'));
  const normalizedSummaries = summaries.map(page => normalizePage(page, 'Summary'));

  return {
    tweets: normalizedTweets,
    summaries: normalizedSummaries,
    exportedAt: nowIso()
  };
}
