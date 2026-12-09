import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { parseVms, parseAtom, normalizeCve } from './sources.mjs';
import { authenticate, login, logout, cookie } from './auth.mjs';
import { readInventory, saveInventory } from './storage.mjs';

const root = new URL('./public/', import.meta.url);
const cache = new Map();
const pending = new Map();
const port = Number(process.env.PORT || 8888);
const host = process.env.HOST || '0.0.0.0';
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535');
if (!process.env.AUTH_USERNAME || !/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(process.env.AUTH_PASSWORD_HASH || '')) throw new Error('Authentication is not configured. Run npm run setup-auth first.');
const sources = {
  nvd: async () => {
    const end = new Date(), start = new Date(end.getTime() - 30 * 86400000);
    const query = new URLSearchParams({ resultsPerPage: '100', pubStartDate: start.toISOString(), pubEndDate: end.toISOString() });
    const data = await remote(`https://services.nvd.nist.gov/rest/json/cves/2.0?${query}`, true);
    if (!Array.isArray(data.vulnerabilities)) throw new Error('Unexpected NVD response');
    return { items: data.vulnerabilities.map(v => normalizeCve(v.cve)), totalResults: data.totalResults, url: 'https://nvd.nist.gov/', note: 'NVD · last 30 days · first 100 records, not exhaustive. Keyword suggestions are not confirmed exposure.' };
  },
  hetzner: async () => ({ items: parseAtom(await remote('https://status.hetzner.com/en.atom')), url: 'https://status.hetzner.com/', note: 'Official Atom feed. Notices are not proof that your servers are affected.' }),
  ovh: async () => {
    const items = await Promise.all(['gra1', 'rbx', 'sbg3'].map(async slug => {
      const url = `https://vms.status-ovhcloud.com/index_${slug}.html`;
      try { return { ...parseVms(await remote(url)), dc: { gra1: 'GRA-1', rbx: 'RBX-1', sbg3: 'SBG-3' }[slug], url }; }
      catch (error) { return { dc: { gra1: 'GRA-1', rbx: 'RBX-1', sbg3: 'SBG-3' }[slug], url, error: error.message, racks: [] }; }
    }));
    if (items.every(x => x.error)) throw new Error('OVH VMS unavailable');
    return { items, url: 'https://vms.status-ovhcloud.com/', note: 'Rack-level VMS observations, not a datacenter outage declaration. Rack ownership is unknown.' };
  }
};
async function remote(url, json = false) {
  const response = await fetch(url, { signal: AbortSignal.timeout(18000), headers: { 'User-Agent': 'PULSE/1.2.0', ...(process.env.NVD_API_KEY && url.includes('nist.gov') ? { apiKey: process.env.NVD_API_KEY } : {}) } });
  if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
  return json ? response.json() : response.text();
}
async function body(req) {
  let content = '';
  for await (const chunk of req) { content += chunk; if (Buffer.byteLength(content) > 1024 * 1024) throw new Error('Request too large'); }
  return JSON.parse(content);
}
const server = http.createServer(async (req, res) => {
 try {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Cache-Control', 'no-store');
  const json = (data, status = 200) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
  if (url.pathname === '/healthz') {
    return json({ status: 'ok', version: '1.2.0' });
  }
  const session = authenticate(req);
  if (!['GET','HEAD'].includes(req.method)) {
    if (req.headers.origin && req.headers.origin !== `${req.socket.encrypted ? 'https' : 'http'}://${req.headers.host}` && req.headers.origin !== process.env.PUBLIC_ORIGIN) return json({ error: 'Origin rejected' }, 403);
    if (!String(req.headers['content-type']).startsWith('application/json')) return json({ error: 'JSON required' }, 415);
    if (url.pathname !== '/api/login' && (!session || req.headers['x-csrf-token'] !== session.csrf)) return json({ error: 'Session or CSRF token invalid' }, 403);
  }
  if (url.pathname === '/api/login' && req.method === 'POST') {
    const data = await body(req);
    if (typeof data.username !== 'string' || typeof data.password !== 'string' || data.password.length > 256) return json({ error: 'Invalid credentials' }, 400);
    const result = login(req, data.username, data.password);
    if (result?.limited) return json({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
    if (!result) return json({ error: 'Invalid username or password' }, 401);
    res.setHeader('Set-Cookie', cookie(result.token));
    return json({ username: result.username, csrf: result.csrf });
  }
  if (url.pathname.startsWith('/api/')) {
    if (!session) return json({ error: 'Login required' }, 401);
    if (url.pathname === '/api/session' && req.method === 'GET') return json({ username: session.username, csrf: session.csrf });
    if (url.pathname === '/api/logout' && req.method === 'POST') { logout(session.token); res.setHeader('Set-Cookie', cookie('', true)); return json({ ok: true }); }
    if (url.pathname === '/api/inventory') {
      if (req.method === 'GET') return json({ items: await readInventory() });
      if (req.method === 'PUT') return json({ items: await saveInventory((await body(req)).items) });
      return json({ error: 'Method not allowed' }, 405);
    }
  }
  if (!['GET','HEAD'].includes(req.method)) return json({ error: 'Method not allowed' }, 405);
  if (url.pathname.startsWith('/api/')) {
    const key = url.pathname.slice(5);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    if (!Object.hasOwn(sources, key)) { res.writeHead(404); return res.end(JSON.stringify({ error: 'Unknown source' })); }
    const old = cache.get(key);
    if (old && Date.now() - old.time < 300000) return res.end(JSON.stringify({ ...old.data, mode: 'live', cached: true, fetchedAt: new Date(old.time).toISOString() }));
    try {
      if (!pending.has(key)) pending.set(key, sources[key]().finally(() => pending.delete(key)));
      const data = await pending.get(key);
      cache.set(key, { time: Date.now(), data });
      res.end(JSON.stringify({ ...data, mode: 'live', fetchedAt: new Date().toISOString() }));
    } catch (error) {
      if (old) res.end(JSON.stringify({ ...old.data, mode: 'stale', fetchedAt: new Date(old.time).toISOString(), error: error.message }));
      else { res.writeHead(502); res.end(JSON.stringify({ mode: 'unavailable', error: error.message })); }
    }
    return;
  }
  const files = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'], '/theme.css': ['theme.css', 'text/css'], '/brand.svg': ['brand.svg', 'image/svg+xml'] };
  const file = files[url.pathname];
  if (!file) { res.writeHead(404); return res.end('Not found'); }
  try { res.setHeader('Content-Type', `${file[1]}; charset=utf-8`); res.end(await readFile(new URL(file[0], root))); }
  catch { res.writeHead(500); res.end('Unable to read application file'); }
 } catch (error) {
   console.error('Request failed:', error.message);
   if (!res.headersSent) res.writeHead(400, { 'Content-Type': 'application/json' });
   res.end(JSON.stringify({ error: 'Request could not be processed. Check input or server logs.' }));
 }
});
server.listen(port, host, () => console.log(`PULSE v1.2.0 listening on http://${host}:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
});
