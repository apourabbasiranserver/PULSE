export const text = value => String(value || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
export function parseVms(html) {
  const racks = [...html.matchAll(/<td\s+class="lv(\d+|undef)"[^>]*>([\s\S]*?)<\/td>/g)].map(m => {
    const label = m[2].match(/([A-Z][A-Z0-9-]*)\s*<br\s*\/?>([A-Z0-9-]+)/i);
    return { level: m[1] === 'undef' ? null : Number(m[1]), name: label ? `${label[1]} ${label[2]}` : '', detail: text(m[2].match(/data-content="([\s\S]*?)"/)?.[1]) };
  }).filter(r => r.name);
  if (!racks.length) throw new Error('VMS layout changed: no rack data found');
  return { racks, flagged: racks.filter(r => r.level === null || r.level > 0).length, total: racks.length };
}
export function parseAtom(xml) {
  if (!xml.includes('<feed')) throw new Error('Invalid Atom feed');
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => {
    const entry = m[1];
    const content = text(entry.match(/<content[^>]*>([\s\S]*?)<\/content>/)?.[1]);
    return { title: text(entry.match(/<title>([\s\S]*?)<\/title>/)?.[1]), url: entry.match(/<link[^>]*href="([^"]+)"/)?.[1], updated: text(entry.match(/<updated>(.*?)<\/updated>/)?.[1]), category: text(entry.match(/<category[^>]*term="([^"]*)"/)?.[1]), content, kind: /maintenance|function tests/i.test(entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '') ? 'Maintenance' : 'Notice' };
  }).sort((a, b) => b.updated.localeCompare(a.updated));
}
export function normalizeCve(cve) {
  const metrics = cve.metrics || {};
  const metric = (metrics.cvssMetricV31 || metrics.cvssMetricV30 || metrics.cvssMetricV40 || metrics.cvssMetricV2 || [])[0];
  const description = cve.descriptions?.find(d => d.lang === 'en')?.value || 'Description pending';
  return { id: cve.id, title: description, score: metric?.cvssData?.baseScore ?? null, severity: metric?.cvssData?.baseSeverity || metric?.baseSeverity || 'UNKNOWN', product: 'NVD', os: /windows/i.test(description) ? 'Windows' : /linux|ubuntu|debian|kernel/i.test(description) ? 'Linux' : 'Unknown', patch: cve.references?.some(r => r.tags?.includes('Patch')) ? 'Patch reference' : 'Not verified', mitigation: 'Not verified', published: cve.published, refs: cve.references || [], url: `https://nvd.nist.gov/vuln/detail/${cve.id}`, status: 'Needs review' };
}
