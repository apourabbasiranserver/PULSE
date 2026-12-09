import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { hashPassword } from './auth.mjs';

test('release serves two sections, health and safe routes on configured port', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'pulse-test-'));
  const child = spawn(process.execPath, ['server.mjs'], { cwd: new URL('.', import.meta.url), env: { ...process.env, HOST: '127.0.0.1', PORT: '18888', AUTH_USERNAME:'test-admin', AUTH_PASSWORD_HASH:hashPassword('test-password-only'), DATA_DIR:directory }, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Server startup timed out')), 8000);
      child.once('error', error => { clearTimeout(timeout); reject(error); });
      child.once('exit', code => { clearTimeout(timeout); reject(new Error(`Server exited: ${code}`)); });
      child.stdout.once('data', () => { clearTimeout(timeout); resolve(); });
    });
    const base = 'http://127.0.0.1:18888';
    assert.deepEqual(await (await fetch(`${base}/healthz`)).json(), { status: 'ok', version: '1.2.0' });
    assert.match((await fetch(`${base}/brand.svg`)).headers.get('content-type'), /^image\/svg\+xml(?:;|$)/);
    assert.equal((await fetch(`${base}/theme.css`)).status,200);
    const home = await fetch(base);
    assert.equal(home.status, 200);
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
    assert.match(await home.text(), /CVE \/ Status/);
    const script = await (await fetch(`${base}/app.js`)).text();
    assert.match(script, /\['CVE','Status'\]/);
    assert.doesNotMatch(script, /atlas-web|CVE-2024-6387/);
    assert.equal((await fetch(`${base}/api/inventory`)).status, 401);
    assert.equal((await fetch(`${base}/.env`)).status, 404);
    assert.equal((await fetch(`${base}/api/login`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'test-admin',password:'wrong'})})).status,401);
    const login = await fetch(`${base}/api/login`, {method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'test-admin',password:'test-password-only'})});
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    assert.match(login.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
    const session = await login.json();
    const headers = {Cookie:cookie,'Content-Type':'application/json','X-CSRF-Token':session.csrf};
    assert.deepEqual(await (await fetch(`${base}/api/inventory`, {headers})).json(), {items:[]});
    assert.equal((await fetch(`${base}/api/toString`,{headers})).status, 404);
    assert.equal((await fetch(`${base}/api/inventory`,{method:'PUT',headers:{...headers,'X-CSRF-Token':''},body:'{"items":[]}'})).status, 403);
    assert.equal((await fetch(`${base}/api/inventory`,{method:'PUT',headers:{...headers,Origin:'https://evil.example'},body:'{"items":[]}'})).status, 403);
    assert.equal((await fetch(`${base}/api/inventory`,{method:'PUT',headers,body:'{"items":[{}]}'})).status, 400);
    const items = [{hostname:'my-server',provider:'OVHcloud',datacenter:'GRA-1',os:'Ubuntu 24.04',services:'OpenSSH',versions:'9.6',kind:'dedicated',rack:'G101 A01'}];
    assert.equal((await fetch(`${base}/api/inventory`,{method:'PUT',headers,body:JSON.stringify({items})})).status, 200);
    assert.deepEqual((await (await fetch(`${base}/api/inventory`,{headers})).json()).items,items);
    const { readFile } = await import('node:fs/promises');
    assert.deepEqual(JSON.parse(await readFile(path.join(directory,'inventory.json'),'utf8')),items);
    assert.equal((await fetch(`${base}/api/logout`,{method:'POST',headers,body:'{}'})).status,200);
    assert.equal((await fetch(`${base}/api/session`,{headers})).status,401);
  } finally {
    child.kill();
    await new Promise(resolve=>child.exitCode!==null?resolve():child.once('exit',resolve));
    await rm(directory, {recursive:true,force:true});
  }
});
