'use strict';
// Shared PBIR helpers for the ExampleClient reports (adapted from another report generator)
const crypto = require('crypto');

const VC_SCHEMA = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.9.0/schema.json';

// ExampleClient palette, sampled from the Example Client 2025 report and its brand page
const C = {
  ink: '#333333', black: '#000000', white: '#FFFFFF', panel: '#F2F2F2', border: '#E3E3E3',
  blue: '#98C4D3', pink: '#F7C7D8', hotPink: '#E37599', yellow: '#FDCF85',
  teal: '#205060', teal2: '#52818F', grey: '#666666', grey2: '#B3B3B3', grey3: '#767675', grey4: '#CCCCCC',
  band: '#F7F7F7', sidebar: '#1A1A1A',
};
const FONT = 'Segoe UI';
const FONT_SB = 'Segoe UI Semibold';
const FONT_B = 'Segoe UI Bold';

const lit = v => ({ expr: { Literal: { Value: v } } });
const q = s => `'${String(s).replace(/'/g, "''")}'`;
const S = s => lit(q(s));
const D = n => lit(`${n}D`);
const Lg = n => lit(`${n}L`);
const B = b => lit(b ? 'true' : 'false');
const fill = hex => ({ solid: { color: S(hex) } });
const col = (t, c) => ({ Column: { Expression: { SourceRef: { Entity: t } }, Property: c } });
const mea = (t, m) => ({ Measure: { Expression: { SourceRef: { Entity: t } }, Property: m } });
const refOf = f => { const k = Object.keys(f)[0]; return `${f[k].Expression.SourceRef.Entity}.${f[k].Property}`; };
const nameOf = f => { const k = Object.keys(f)[0]; return f[k].Property; };
const proj = (f, displayName) => {
  const p = { field: f, queryRef: refOf(f), nativeQueryRef: nameOf(f) };
  if (displayName) p.displayName = displayName;
  return p;
};
const role = (...ps) => ({ projections: ps });

const hex = (key, n = 20) => crypto.createHash('md5').update(key).digest('hex').slice(0, n);
const guid = key => {
  const h = crypto.createHash('md5').update(key).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
};
const box = (x, y, width, height) => ({ x, y, width, height });

// Grey panel with a centred title, as on the original ExampleClient pages
function vcoPanel({ title, subtitle, alt, bg = C.panel, titleSize = 16, align = 'center', pad = [8, 8, 10, 10] }) {
  const v = {
    title: [{ properties: title
      ? { show: B(true), text: S(title), fontFamily: S(FONT), fontSize: D(titleSize), fontColor: fill(C.black), alignment: S(align), titleWrap: B(true) }
      : { show: B(false) } }],
    subTitle: [{ properties: subtitle
      ? { show: B(true), text: S(subtitle), fontFamily: S(FONT), fontSize: D(10), fontColor: fill(C.grey), alignment: S(align), titleWrap: B(true) }
      : { show: B(false) } }],
    background: [{ properties: { show: B(true), color: fill(bg), transparency: D(0) } }],
    border: [{ properties: { show: B(false) } }],
    dropShadow: [{ properties: { show: B(false) } }],
    padding: [{ properties: { top: D(pad[0]), bottom: D(pad[1]), left: D(pad[2]), right: D(pad[3]) } }],
  };
  if (alt) v.general = [{ properties: { altText: S(alt) } }];
  return v;
}

function vcoBare(alt) {
  const v = {
    title: [{ properties: { show: B(false) } }],
    background: [{ properties: { show: B(false) } }],
    border: [{ properties: { show: B(false) } }],
    dropShadow: [{ properties: { show: B(false) } }],
    padding: [{ properties: { top: D(0), bottom: D(0), left: D(0), right: D(0) } }],
    visualHeader: [{ properties: { show: B(false) } }],
  };
  if (alt) v.general = [{ properties: { altText: S(alt) } }];
  return v;
}

function container(name, pos, z, visual, filters) {
  const o = {
    $schema: VC_SCHEMA,
    name,
    position: { x: pos.x, y: pos.y, z, height: pos.height, width: pos.width, tabOrder: z },
    visual,
  };
  if (filters && filters.length) o.filterConfig = { filters };
  return o;
}

// ---------- filters ----------
const srcCol = (a, c) => ({ Column: { Expression: { SourceRef: { Source: a } }, Property: c } });
const srcMea = (a, m) => ({ Measure: { Expression: { SourceRef: { Source: a } }, Property: m } });

function filterIn(key, t, c, values, { not = false, hidden = false, locked = false } = {}) {
  const inExpr = { In: { Expressions: [srcCol('f', c)], Values: values.map(v => [{ Literal: { Value: v } }]) } };
  const f = {
    name: 'Filter' + hex('filter/' + key, 24),
    field: col(t, c),
    type: 'Categorical',
    filter: { Version: 2, From: [{ Name: 'f', Entity: t, Type: 0 }], Where: [{ Condition: not ? { Not: { Expression: inExpr } } : inExpr }] },
    howCreated: 'User',
  };
  if (hidden) f.isHiddenInViewMode = true;
  if (locked) f.isLockedInViewMode = true;
  return f;
}

// Measure > value; keeps column-only tables that span several tables from cross-joining
function filterMeasureGt(key, t, m, val, { hidden = true } = {}) {
  const f = {
    name: 'Filter' + hex('filter/' + key, 24),
    field: mea(t, m),
    type: 'Advanced',
    filter: {
      Version: 2, From: [{ Name: 'f', Entity: t, Type: 0 }],
      Where: [{ Condition: { Comparison: { ComparisonKind: 1, Left: srcMea('f', m), Right: { Literal: { Value: `${val}L` } } } } }],
    },
    howCreated: 'User',
  };
  if (hidden) f.isHiddenInViewMode = true;
  return f;
}

module.exports = {
  C, FONT, FONT_SB, FONT_B, lit, q, S, D, Lg, B, fill, col, mea, refOf, proj, role, hex, guid, box,
  vcoPanel, vcoBare, container, filterIn, filterMeasureGt,
};
