import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { parseVms, parseAtom, normalizeCve } from './sources.mjs';

const root = new URL('./public/', import.meta.url);
const cache = new Map();
const pending = new Map();
const port = Number(process.env.PORT || 8888);
const host = process.env.HOST || '0.0.0.0';
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535');
const sources = {
  nvd: async () => {
    const end = new Date(), start = new Date(end.getTime() - 30 * 86400000);
    const query = new URLSearchParams({ keywordSearch: 'Linux', resultsPerPage: '30', pubStartDate: start.toISOString(), pubEndDate: end.toISOString() });
    const data = await remote(`https://services.nvd.nist.gov/rest/json/cves/2.0?${query}`, true);
    if (!Array.isArray(data.vulnerabilities)) throw new Error('Unexpected NVD response');
    return { items: data.vulnerabilities.map(v => normalizeCve(v.cve)), url: 'https://nvd.nist.gov/', note: 'Linux keyword watch · last 30 days · up to 30 results. Not a complete vulnerability scan.' };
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
  const response = await fetch(url, { signal: AbortSignal.timeout(18000), headers: { 'User-Agent': 'Sentinel/1.0.0', ...(process.env.NVD_API_KEY && url.includes('nist.gov') ? { apiKey: process.env.NVD_API_KEY } : {}) } });
  if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
  return json ? response.json() : response.text();
}
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end('Method not allowed'); }
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/healthz') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ status: 'ok', version: '1.0.0' }));
  }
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
  const files = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'] };
  const file = files[url.pathname];
  if (!file) { res.writeHead(404); return res.end('Not found'); }
  try { res.setHeader('Content-Type', `${file[1]}; charset=utf-8`); res.end(await readFile(new URL(file[0], root))); }
  catch { res.writeHead(500); res.end('Unable to read application file'); }
});
server.listen(port, host, () => console.log(`Sentinel v1.0.0 listening on http://${host}:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
});
