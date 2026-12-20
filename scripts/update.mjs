// Scrapes OpenCode Go limits + Artificial Analysis cost/intelligence and writes data.json
import { readFileSync, writeFileSync } from 'node:fs';
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; opencode-go-vs-aa updater)' };
const get = async u => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.text(); };
const LEVELS = new Set(['Low', 'Medium', 'High', 'Xhigh', 'Max', 'Non-reasoning']);
const norm = s => s.toLowerCase().replace(/[^a-z0-9.]/g, '');

// --- OpenCode Go: monthly $ limits per plan
const oc = await get('https://opencode.ai/console/go');
const ocModels = [];
for (const row of oc.split('data-layer="model-row"').slice(1)) {
  const name = row.match(/data-layer="model-name"(?: title="[^"]*")?>([^<]+)</)?.[1]?.trim();
  const lim = row.match(/Go: \$(\d+(?:\.\d+)?); Go Plus: \$(\d+(?:\.\d+)?)/);
  if (name && lim) ocModels.push({ name: name.replace(/ Contributor$/, ''), limits: [+lim[1], +lim[2]] });
}
if (!ocModels.length) throw new Error('No OpenCode models parsed');

// --- Artificial Analysis: records embedded in page payloads
const records = new Map();
const scan = html => {
  const t = html.replaceAll('\\"', '"');
  for (const p of t.split(/(?=\{"id":"[0-9a-f-]{36}","slug":")/)) {
    const m = p.match(/^\{"id":"[^"]+","slug":"([^"]+)","name":"([^"]+)"/);
    const ii = p.match(/"intelligenceIndex":([0-9.]+)/);
    const c = p.match(/"intelligenceIndexCostPerTask":\{"cost":\{"total":([0-9.eE-]+)/);
    if (m && ii && c) records.set(m[2], { slug: m[1], name: m[2], ii: +ii[1], cost: +c[1] });
  }
};
const parse = name => {
  const m = name.match(/^(.*?)(?: \(([^)]*)\))?$/);
  return { base: m[1], level: m[2] ? m[2].split(',')[0].trim() : 'Default' };
};
const matchAA = ocName => {
  const o = norm(ocName);
  return [...records.values()].filter(r => {
    const a = norm(parse(r.name).base);
    const rest = a.startsWith(o) ? a.slice(o.length) : a.startsWith('tencent' + o) ? a.slice(7 + o.length) : null;
    return rest !== null && (rest === '' || /^(\d{4}|next)$/.test(rest));
  });
};
const aaHtml = await get('https://artificialanalysis.ai/models');
scan(aaHtml);
// model-family index (slug + name), so models absent from the default chart selection are still found
const families = [...aaHtml.replaceAll('\\"', '"').matchAll(/\{"slug":"([^"]+)","name":"([^"]+)","deprecated":(?:true|false),"releaseDate"/g)].map(m => ({ slug: m[1], name: m[2] }));
const matchFamily = ocName => {
  const o = norm(ocName);
  return families.filter(f => { const a = norm(f.name); const rest = a.startsWith(o) ? a.slice(o.length) : a.startsWith('tencent' + o) ? a.slice(7 + o.length) : null; return rest !== null && (rest === '' || /^(\d{4}|next)$/.test(rest)); });
};
// the page no longer ships a family index, so also guess page slugs from OpenCode names / catalog ids
const slugify = x => x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const slugs = new Set(ocModels.flatMap(m => [...matchAA(m.name), ...matchFamily(m.name)].map(r => r.slug)));
for (const m of ocModels) {
  const base = slugify(m.name.replace(/ \d{4}$/, ''));
  [base, 'tencent-' + base, base + '-next'].forEach(x => slugs.add(x));
}
for (const s of slugs) { try { scan(await get(`https://artificialanalysis.ai/models/${s}`)); } catch (e) { console.error(e.message); } }

// --- OpenCode catalog (models.dev): effort levels each Go model actually exposes
const catalog = (await (await fetch('https://models.dev/api.json', { headers: UA })).json())['opencode-go']?.models ?? {};
const offered = new Map();
for (const c of Object.values(catalog)) {
  const eff = (c.reasoning_options ?? []).find(o => o.type === 'effort')?.values;
  if (eff?.length) offered.set(norm(c.name.replace(/ Contributor$/, '')), new Set(eff.map(v => v === 'none' ? 'Non-reasoning' : v[0].toUpperCase() + v.slice(1))));
}
// --- previous run: points Artificial Analysis stopped publishing are carried over, with the date they were last seen as a 4th element
let prev = { models: [] };
try { prev = JSON.parse(readFileSync('data.json', 'utf8')); } catch {}
const prevPoints = new Map(prev.models.map(m => [norm(m.name), m.points]));
const models = [], unmatched = [];
for (const m of ocModels) {
  const pts = new Map();
  for (const r of matchAA(m.name)) { const { level } = parse(r.name); if (!LEVELS.has(level) && level !== 'Default') continue; pts.set(level, [level, +r.ii.toFixed(1), +r.cost.toFixed(4)]); }
  // a model that gained effort levels replaces its single-level point, and the reverse
  const freshDefault = pts.has('Default'), freshLeveled = [...pts.keys()].some(l => l !== 'Default');
  for (const p of prevPoints.get(norm(m.name)) ?? []) {
    if (pts.has(p[0]) || (p[0] === 'Default' ? freshLeveled : freshDefault)) continue;
    pts.set(p[0], p.length > 3 ? p : [...p, prev.updated]);
  }
  const off = offered.get(norm(m.name));
  if (off) for (const [l] of pts) if (l !== 'Default' && !off.has(l)) pts.delete(l);
  if (pts.size) models.push({ ...m, points: [...pts.values()] }); else unmatched.push(m.name);
}
writeFileSync('data.json', JSON.stringify({ updated: new Date().toISOString(), models, unmatched }, null, 1));
console.log(`${models.length} models charted, ${unmatched.length} unmatched: ${unmatched.join(', ')}`);
