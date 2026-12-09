import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseVms, parseAtom, normalizeCve } from './sources.mjs';
test('VMS keeps flagged rack labels separate from HTML popover content', () => {
  const result = parseVms(`<td class="lv0">G101<br/>A01</td><td class="lv1"><a data-content="<ul><li>1 server down</li></ul>">G104<br/>B06</td><td class="lvundef">G105<br/>B02</td>`);
  assert.equal(result.total, 3);
  assert.equal(result.flagged, 2);
  assert.equal(result.racks[1].name, 'G104 B06');
  assert.equal(result.racks[1].detail, '1 server down');
  assert.equal(result.racks[2].level, null);
});
test('VMS fails closed if upstream layout changes', () => assert.throws(() => parseVms('<html>maintenance</html>')));
test('Atom extracts plain text, links and maintenance without claiming an outage', () => {
  const [item] = parseAtom('<feed><entry><title>Maintenance &amp; updates</title><updated>2026-12-09T10:00:00Z</updated><link href="https://status.hetzner.com/incident/123"/><category term="FSN1"/><content><p>Notice text</p></content></entry></feed>');
  assert.equal(item.title, 'Maintenance & updates');
  assert.equal(item.kind, 'Maintenance');
  assert.equal(item.content, 'Notice text');
  assert.equal(item.category, 'FSN1');
});
test('NVD missing metadata remains unknown rather than safe or patched', () => {
  const c = normalizeCve({id:'CVE-2026-1234'});
  assert.equal(c.score, null);
  assert.equal(c.patch, 'Not verified');
  assert.equal(c.severity, 'UNKNOWN');
});
test('NVD Patch reference is not presented as a verified installed fix', () => {
  const c = normalizeCve({id:'CVE-2026-1234',metrics:{cvssMetricV31:[{cvssData:{baseScore:9.8,baseSeverity:'CRITICAL'}}]},references:[{tags:['Patch']}]});
  assert.equal(c.score, 9.8);
  assert.equal(c.patch, 'Patch reference');
  assert.equal(c.mitigation, 'Not verified');
});
