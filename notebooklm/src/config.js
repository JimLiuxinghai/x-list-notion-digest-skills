import path from 'node:path';
import { readJson } from './utils.js';

export function loadConfig() {
  const baseDir = path.resolve(process.cwd());
  const configPath = path.join(baseDir, 'config', 'config.json');
  const examplePath = path.join(baseDir, 'config', 'config.example.json');
  const config = readJson(configPath, readJson(examplePath, {})) || {};

  const output = config.output || {};

  return {
    ...config,
    _paths: {
      baseDir,
      configPath,
      exportsDir: path.join(baseDir, output.exportsDir || 'exports'),
      chunksDir: path.join(baseDir, output.chunksDir || 'chunks'),
      draftsDir: path.join(baseDir, output.draftsDir || 'drafts'),
      dataDir: path.join(baseDir, output.dataDir || 'data')
    }
  };
}
