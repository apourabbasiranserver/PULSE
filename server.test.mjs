import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

test('release serves two sections, health and safe routes on configured port', async () => {
  const child = spawn(process.execPath, ['server.mjs'], { cwd: new URL('.', import.meta.url), env: { ...process.env, HOST: '127.0.0.1', PORT: '18888' }, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Server startup timed out')), 8000);
      child.once('error', error => { clearTimeout(timeout); reject(error); });
      child.once('exit', code => { clearTimeout(timeout); reject(new Error(`Server exited: ${code}`)); });
      child.stdout.once('data', () => { clearTimeout(timeout); resolve(); });
    });
    const base = 'http://127.0.0.1:18888';
    assert.deepEqual(await (await fetch(`${base}/healthz`)).json(), { status: 'ok', version: '1.0.0' });
    const home = await fetch(base);
    assert.equal(home.status, 200);
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
    assert.match(await home.text(), /CVE \/ Status/);
    const script = await (await fetch(`${base}/app.js`)).text();
    assert.match(script, /const nav = \[\['CVE','shield'\],\['Status','activity'\]\]/);
    assert.equal((await fetch(`${base}/api/toString`)).status, 404);
    assert.equal((await fetch(`${base}/.env`)).status, 404);
    assert.equal((await fetch(`${base}/`, { method: 'POST' })).status, 405);
  } finally {
    child.kill();
  }
});
