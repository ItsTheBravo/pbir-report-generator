'use strict';
// Integrity check for the remastered dashboard. For every page of the original Example Client (FIELD) dashboard, the
// same page of the remaster must have: every slicer (field and sync group), every card measure, every chart and table
// (same visual type, fields, sort and visual filters) and the same page filters. Additions are allowed (tooltips,
// reference labels, extra cards and filters). A slicer may be left out only if its field is in allowedRemovals, each
// with a recorded reason. Every field the remaster binds must exist in the model's TMDL.
const fs = require('fs');
const path = require('path');

const refs = (qs, roleName) => ((qs[roleName] || {}).projections || []).map(p => p.queryRef);
const filterSig = f => JSON.stringify({ field: f.field, type: f.type, where: f.filter && f.filter.Where });
const sortSig = v => JSON.stringify(((v.query || {}).sortDefinition || {}).sort || []);
const CHROME = new Set(['textbox', 'image', 'shape', 'actionButton', 'pageNavigator']);

function describe(page) {
  const d = { slicers: new Set(), slicerFields: new Map(), cards: new Set(), charts: [], tables: [], filters: page.filters.map(filterSig).sort() };
  for (const c of page.visuals) {
    const v = c.visual;
    if (CHROME.has(v.visualType)) continue;
    const qs = (v.query || {}).queryState || {};
    const vf = ((c.filterConfig || {}).filters || []).map(filterSig).sort();
    if (v.visualType === 'slicer' || v.visualType === 'advancedSlicerVisual') {
      const sig = `${refs(qs, 'Values').join(',')} (sync: ${(v.syncGroup || {}).groupName || 'none'})`;
      d.slicers.add(sig);
      d.slicerFields.set(sig, refs(qs, 'Values').join(','));
    } else if (v.visualType === 'cardVisual') {
      refs(qs, 'Data').forEach(r => d.cards.add(r));
    } else if (v.visualType === 'tableEx' || v.visualType === 'pivotTable') {
      d.tables.push(JSON.stringify({ type: v.visualType, values: refs(qs, 'Values'), rows: refs(qs, 'Rows'), columns: refs(qs, 'Columns'), sort: sortSig(v), filters: vf }));
    } else {
      d.charts.push(JSON.stringify({ type: v.visualType, category: refs(qs, 'Category'), y: refs(qs, 'Y'), y2: refs(qs, 'Y2'), series: refs(qs, 'Series'), sort: sortSig(v), filters: vf }));
    }
  }
  return d;
}

// Table.Field names declared in the model's TMDL (columns and measures)
function modelFields(modelDir) {
  const fields = new Set();
  const dir = path.join(modelDir, 'definition', 'tables');
  const unq = s => s.replace(/^'(.*)'$/, '$1').replace(/''/g, "'");
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.tmdl'))) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const t = text.match(/^table\s+('(?:[^']|'')+'|[^\s]+)/m);
    if (!t) continue;
    const table = unq(t[1]);
    for (const m of text.matchAll(/^\t(?:measure|column)\s+('(?:[^']|'')+'|[^\s=]+)/gm)) fields.add(`${table}.${unq(m[1])}`);
  }
  return fields;
}

// Every Entity-qualified Column/Measure reference anywhere in a visual (projections, sorts, filters, card references)
function boundFields(node, out = new Set()) {
  if (Array.isArray(node)) { node.forEach(n => boundFields(n, out)); return out; }
  if (node && typeof node === 'object') {
    for (const k of ['Column', 'Measure']) {
      const r = node[k];
      if (r && r.Expression && r.Expression.SourceRef && r.Expression.SourceRef.Entity) out.add(`${r.Expression.SourceRef.Entity}.${r.Property}`);
    }
    Object.values(node).forEach(n => boundFields(n, out));
  }
  return out;
}

function check(original, remaster, modelDir, allowedRemovals = []) {
  const problems = [];
  const removed = [];
  const allowed = new Map(allowedRemovals.map(a => [a.field, a.reason]));
  const names = ps => ps.map(p => p.displayName).join(' | ');
  if (names(original) !== names(remaster)) problems.push(`Page list differs: original [${names(original)}] vs remaster [${names(remaster)}]`);
  for (const op of original) {
    const rp = remaster.find(p => p.displayName === op.displayName);
    if (!rp) { problems.push(`${op.displayName}: page missing from the remaster`); continue; }
    const o = describe(op), r = describe(rp);
    for (const s of o.slicers) {
      if (r.slicers.has(s)) continue;
      const field = o.slicerFields.get(s);
      if (allowed.has(field)) removed.push(`${op.displayName}: ${field} slicer left out by design (${allowed.get(field)})`);
      else problems.push(`${op.displayName}: slicer missing: ${s}`);
    }
    for (const c of o.cards) if (!r.cards.has(c)) problems.push(`${op.displayName}: card measure missing: ${c}`);
    const left = r.charts.slice();
    for (const c of o.charts) { const i = left.indexOf(c); if (i < 0) problems.push(`${op.displayName}: chart missing or changed: ${c}`); else left.splice(i, 1); }
    const leftT = r.tables.slice();
    for (const t of o.tables) { const i = leftT.indexOf(t); if (i < 0) problems.push(`${op.displayName}: table missing or changed: ${t}`); else leftT.splice(i, 1); }
    if (JSON.stringify(o.filters) !== JSON.stringify(r.filters)) problems.push(`${op.displayName}: page filters differ`);
  }
  const model = modelFields(modelDir);
  for (const p of remaster) {
    for (const f of boundFields(p.visuals)) if (!model.has(f)) problems.push(`${p.displayName}: ${f} is not in the model`);
  }
  const counts = original.map(op => {
    const o = describe(op);
    return `${op.displayName}: ${o.slicers.size} slicers, ${o.cards.size} card measures, ${o.charts.length} charts, ${o.tables.length} tables`;
  });
  return { problems, counts, removed };
}

module.exports = { check };
