'use strict';
// Page frame shared by both ExampleClient reports: ExampleClient logo, page title, AGENCY logo and the black textured filter sidebar
const L = require('./lib');
const V = require('./visuals');
const { C, FONT_B, box, hex } = L;

const ASSETS = { example_client: 'ExampleClientLogo.png', agency: 'AgencyLogo.png', sidebar: 'ExampleClientSidebar.png' };

function page(reportKey, key, displayName) {
  const id = hex(`${reportKey}/page/${key}`);
  const visuals = [];
  let z = 0;
  const nid = k => hex(`${reportKey}/${key}/${k}`);
  const add = (k, fn) => { z += 1000; visuals.push(fn(nid(k), z)); };
  return { id, displayName, visuals, add, filters: [], interactions: [] };
}

function header(p, title) {
  p.add('logo-example_client', (n, z) => V.image(n, box(34, 22, 206, 74), z, ASSETS.example_client, 'ExampleClient logo'));
  p.add('title', (n, z) => V.textBox(n, box(300, 12, 1340, 96), z,
    [{ textRuns: [V.run(title, 40, C.black, FONT_B)], horizontalTextAlignment: 'center' }], `${title} page title`));
  p.add('logo-agency', (n, z) => V.image(n, box(1692, 41, 183, 47), z, ASSETS.agency, 'AGENCY logo'));
}

// Black textured sidebar; slicers = [{ key, t, c, header, mode, sync, search, height }]
function sidebar(p, slicers, { x = 10, width = 251, top = 150 } = {}) {
  p.add('sidebar', (n, z) => V.image(n, box(x, 118, width, 952), z, ASSETS.sidebar, 'Filter panel', 'Fill'));
  let y = top;
  for (const s of slicers) {
    const h = s.height || (s.mode === 'Between' ? 100 : 80);
    p.add(`slicer-${s.key}`, (n, z) => V.slicer(Object.assign({ name: n, pos: box(x + 14, y, width - 28, h), z }, s)));
    y += h + (s.gap || 18);
  }
  return y;
}

// The date and store filters every page shares; sync groups carry selections from page to page
const STD = {
  fascia: { key: 'fascia', t: 'Store', c: 'Fascia', header: 'Fascia', sync: 'fascia' },
  channel: { key: 'channel', t: 'Store', c: 'Channel', header: 'Channel', sync: 'channel' },
  month: { key: 'month', t: 'Calendar', c: 'Month Year', header: 'Month Year', sync: 'month' },
  week: { key: 'week', t: 'Calendar', c: 'Week Commencing', header: 'WC Date', sync: 'week' },
  date: { key: 'date', t: 'Calendar', c: 'Date', header: 'Date', mode: 'Between', sync: 'date' },
  store: { key: 'store', t: 'Store', c: 'Store', header: 'Store Name', sync: 'store', search: true },
  agent: { key: 'agent', t: 'Visit', c: 'Field Agent', header: 'Field Agent', sync: 'agent' },
  source: { key: 'source', t: 'Visit', c: 'Source', header: 'System', sync: 'source' },
};

module.exports = { ASSETS, page, header, sidebar, STD };
