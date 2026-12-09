import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
export const dataDir = path.resolve(process.env.DATA_DIR || './data');
let queue = Promise.resolve();
export function validateInventory(value) {
  if (!Array.isArray(value) || value.length > 2000) throw new Error('Expected an array of up to 2000 servers');
  const seen = new Set();
  return value.map(row => {
    if (!row || typeof row !== 'object') throw new Error('Invalid server');
    const result = {};
    for (const key of ['hostname','provider','datacenter','rack','kind','os','services','versions']) {
      if (row[key] != null && typeof row[key] !== 'string') throw new Error(`${key} must be a string`);
      result[key] = (row[key] || '').trim();
      if (result[key].length > 1000) throw new Error(`${key} is too long`);
    }
    if (!result.hostname || seen.has(result.hostname.toLowerCase())) throw new Error('Hostname is required and must be unique');
    if (!['OVHcloud','Hetzner','Other'].includes(result.provider)) throw new Error('Provider must be OVHcloud, Hetzner or Other');
    seen.add(result.hostname.toLowerCase());
    return result;
  });
}
export async function readInventory() {
  try { return validateInventory(JSON.parse(await readFile(path.join(dataDir, 'inventory.json'), 'utf8'))); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}
export function saveInventory(value) {
  const rows = validateInventory(value);
  const task = queue.then(async () => {
    await mkdir(dataDir, { recursive: true, mode: 0o700 });
    const target = path.join(dataDir, 'inventory.json');
    await writeFile(`${target}.tmp`, JSON.stringify(rows, null, 2), { mode: 0o600 });
    await rename(`${target}.tmp`, target);
    return rows;
  });
  queue = task.catch(() => {});
  return task;
}
