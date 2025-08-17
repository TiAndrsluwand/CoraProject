#!/usr/bin/env node
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '..', 'src');
const IGNORES = ['node_modules', '.git', 'dist'];
const EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx'];

async function walk(dir) {
  let results = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORES.includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(await walk(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function normalizeKey(filePath) {
  // Use directory + basename (without extension) normalized to lowercase
  const dir = path.dirname(filePath).toLowerCase();
  const base = path.basename(filePath, path.extname(filePath)).toLowerCase();
  return path.join(dir, base);
}

(async function main(){
  try {
    const files = await walk(ROOT);
    const map = new Map();
    for (const f of files) {
      const ext = path.extname(f).toLowerCase();
      if (!EXTENSIONS.includes(ext)) continue; // ignore other assets
      const key = normalizeKey(f);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(f);
    }

    const collisions = [];
    for (const [key, list] of map.entries()) {
      if (list.length > 1) collisions.push({ key, files: list });
    }

    if (collisions.length === 0) {
      console.log('No duplicate component filenames found (case/extension collisions).');
      process.exit(0);
    }

    console.error(`Found ${collisions.length} filename collisions:`);
    for (const c of collisions) {
      console.error('\n---');
      console.error('Group:', c.key);
      for (const f of c.files) console.error('  ', f);
      console.error('Suggested action: pick one file to keep, delete or rename others, then update imports to the kept path.');
    }

    process.exit(2);
  } catch (err) {
    console.error('Error scanning files:', err);
    process.exit(3);
  }
})();
