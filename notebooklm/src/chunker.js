import path from 'node:path';
import { readText, writeText, ensureDir } from './utils.js';

function countWords(text) {
  const tokens = text.trim().split(/\s+/);
  return tokens.filter(Boolean).length;
}

export function splitIntoChunks(content, maxWords) {
  const lines = content.split(/\r?\n/);
  const chunks = [];
  let current = [];
  let currentWords = 0;

  for (const line of lines) {
    const words = countWords(line);
    if (currentWords + words > maxWords && current.length > 0) {
      chunks.push(current.join('\n'));
      current = [];
      currentWords = 0;
    }
    current.push(line);
    currentWords += words;
  }

  if (current.length > 0) {
    chunks.push(current.join('\n'));
  }

  return chunks;
}

export function runChunk(config) {
  const maxWords = config.notebooklm?.maxWordsPerChunk || 450000;
  const inputPath = path.join(config._paths.exportsDir, 'all.md');
  const content = readText(inputPath);
  if (!content) throw new Error('Missing exports/all.md, run export first');

  ensureDir(config._paths.chunksDir);
  const chunks = splitIntoChunks(content, maxWords);

  const files = [];
  chunks.forEach((chunk, index) => {
    const name = `part-${String(index + 1).padStart(3, '0')}.md`;
    const filePath = path.join(config._paths.chunksDir, name);
    writeText(filePath, chunk);
    files.push(filePath);
  });

  return { count: files.length, files };
}
