import path from 'node:path';
import { exportNotionData, toMarkdown } from './notion.js';
import { writeJson, writeText } from './utils.js';

export async function runExport(config) {
  const token = config.notion?.token;
  if (!token) throw new Error('Missing notion.token in config');

  const tweetsDb = config.notion.tweetsDatabaseId;
  const summariesDb = config.notion.summariesDatabaseId;

  const data = await exportNotionData(token, tweetsDb, summariesDb);

  const jsonl = [];
  for (const item of data.tweets) {
    jsonl.push(JSON.stringify(item));
  }
  for (const item of data.summaries) {
    jsonl.push(JSON.stringify(item));
  }

  const markdown = toMarkdown(
    [...data.tweets, ...data.summaries],
    'AI-List Knowledge Base'
  );

  writeJson(path.join(config._paths.exportsDir, 'all.json'), data);
  writeText(path.join(config._paths.exportsDir, 'all.jsonl'), jsonl.join('\n'));
  writeText(path.join(config._paths.exportsDir, 'all.md'), markdown);

  return {
    counts: {
      tweets: data.tweets.length,
      summaries: data.summaries.length
    },
    exportPath: config._paths.exportsDir
  };
}
