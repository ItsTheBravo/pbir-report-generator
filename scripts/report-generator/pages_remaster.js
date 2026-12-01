'use strict';
// Example Client (FIELD) - Remastered: the six pages of the Example Client (FIELD) dashboard in the AGENCY house layout, coloured
// with the ExampleClient brand kit (brands/example_client.js), on the same model. Every chart, table, card measure, filter, sort and
// slicer of pages_dashboard.js is on the same page here except the Date range slicer, left out on purpose (dates are
// filtered by week and month); integrity.js checks this on every build. The additions are tooltips, card reference
// labels, the data-up-to stamp, the photo count and a week filter on the Rep Dashboard, all from existing fields.
const L = require('./lib');
const F = require('./frame');
const kit = require('./brands/example_client');
const Hs = require('./house')(kit);
const { col, mea, hex, filterMeasureGt } = L;
const { region, slots } = Hs;
const K = kit.colours;
const R = 'example_client-remaster';
const STD = F.STD;
const ASSETS = { client: kit.logos.client, agency: 'AgencyLogo-transparent.png' };
const PAGE_NAMES = ['Coverage', 'Availability - Most Recent Visit', 'Availability - All Visits', 'Merchandising', 'POS Photo Bank', 'Rep Dashboard'];

function page(key, displayName) {
  const id = hex(`${R}/page/${key}`);
  const visuals = [];
  let z = 0;
  const nid = k => hex(`${R}/${key}/${k}`);
  const add = (k, fn) => { z += 1000; visuals.push(fn(nid(k), z)); };
  return { id, key, displayName, visuals, add, filters: [], interactions: [] };
}

// Title band: page name and what the page answers on the left; data-up-to stamp and logos on the right; navigator below
function header(p, title, subtitle) {
  p.add('title', (n, z) => Hs.textBox(n, { x: 32, y: 24, width: 1288, height: 40 }, z, [Hs.run(title, 20, K.text, true, Hs.DISPLAY)], `${title} page title`));
  p.add('subtitle', (n, z) => Hs.textBox(n, { x: 32, y: 64, width: 1288, height: 24 }, z, [Hs.run(subtitle, 12, K.textSoft)], subtitle));
  p.add('stamp', (n, z) => Hs.card({
    name: n, pos: { x: 1352, y: 24, width: 200, height: 64 }, z, key: `${R}/${p.key}/stamp`, chrome: false, align: 'right',
    items: [{ t: 'Visit', m: 'Data Up To', label: 'Data up to' }], valueSize: 13, labelSize: 10,
    alt: 'Date of the latest completed visit in the data',
  }));
  p.add('logo-example_client', (n, z) => Hs.image(n, { x: 1576, y: 24, width: 144, height: 64 }, z, ASSETS.client, 'ExampleClient logo'));
  p.add('logo-agency', (n, z) => Hs.image(n, { x: 1744, y: 24, width: 144, height: 64 }, z, ASSETS.agency, 'AGENCY logo'));
  p.add('nav', (n, z) => Hs.pageNavigator(n, { x: 32, y: 104, width: 1856, height: 40 }, z, PAGE_NAMES));
}

// Filter rail: the original sidebar's slicers, top to bottom, and a reset button at the foot. Period slicers (weeks,
// months) list only periods with completed visits, newest first. Every page also has a Field Agent (rep) filter, in the
// same sync group as the Rep Dashboard's, so a rep picked on one page carries to the others.
function rail(p, slicers) {
  const top = Hs.G.top;
  p.add('rail-label', (n, z) => Hs.textBox(n, { x: 32, y: top, width: 288, height: 24 }, z, [Hs.run('FILTERS', 10, K.textSoft, true)], 'Filters'));
  let y = top + 32;
  for (const s of slicers) {
    const h = s.height || (s.mode === 'Between' ? 104 : 80);
    const yy = y;
    const extra = s.period
      ? { newestFirst: true, filters: [filterMeasureGt(`${R}/${p.key}/${s.key}/has-visits`, 'Visit', 'Completed Visits', 0)] }
      : {};
    p.add(`slicer-${s.key}`, (n, z) => Hs.slicer(Object.assign({ name: n, pos: { x: 32, y: yy, width: 288, height: h }, z }, s, extra)));
    y += h + 16;
  }
  if (y > 1008) throw new Error(`Filter rail overflows on ${p.displayName}`);
  p.add('reset', (n, z) => Hs.resetButton(n, { x: 32, y: 1008, width: 288, height: 40 }, z));
}
// Dates are filtered by week and month only: no date picker. The dashboard's Date
// range slicer is left out on purpose, the one difference integrity.js allows.
const WEEK = Object.assign({}, STD.week, { header: 'Week commencing', period: true });
const MONTH = Object.assign({}, STD.month, { header: 'Month', period: true });
const STD5 = [STD.fascia, STD.channel, STD.agent, MONTH, WEEK, STD.source];
const ALLOWED_REMOVALS = [{ field: 'Calendar.Date', reason: 'no date picker: dates are filtered by week and month' }];
const tip = (t, m, label) => ({ f: mea(t, m), label });

function coverage() {
  const p = page('coverage', 'Coverage');
  header(p, 'Coverage', 'Visits completed, completion and time in store, month by month');
  rail(p, STD5);
  const k = region([3, 3, 13, 5]);
  const [k1, k2, , k4] = slots(k, 4);
  p.add('kpi-headline', (n, z) => Hs.card({
    name: n, pos: k1, z, key: `${R}/coverage/headline`, valueSize: 30, valueColor: K.headlineText,
    items: [{ t: 'Visit', m: 'Completed Visits', label: 'Completed visits', refs: [{ t: 'Visit', m: 'Stores Visited', title: 'Stores visited' }] }],
    alt: 'Completed visits in the selection, with the number of stores visited',
  }));
  p.add('kpi-band', (n, z) => Hs.card({
    name: n, pos: { x: k2.x, y: k.y, width: k4.x + k4.width - k2.x, height: k.height }, z, key: `${R}/coverage/band`, valueSize: 26,
    items: [
      { t: 'Visit', m: 'Completed Visits per Agent Day', label: 'Visits per agent day', refs: [{ t: 'Visit', m: 'Agent Days', title: 'Agent days' }] },
      { t: 'Visit', m: 'Completion Rate', label: 'Completion rate', refs: [{ t: 'Visit', m: 'Attempted Visits', title: 'Attempted visits' }] },
      { t: 'Visit', m: 'Average In Call Minutes', label: 'Avg in-call time (mins)', refs: [{ t: 'Visit', m: 'In Call Hours', title: 'Hours in store' }] },
      { t: 'Visit', m: 'Stores Attempted', label: 'Stores attempted', refs: [{ t: 'Visit', m: 'Call File Stores Attempted', title: 'On the call file' }] },
      { t: 'Visit', m: 'Call File Coverage', label: 'Call file attempted', precision: 1, refs: [{ t: 'Store', m: 'Stores on Call File', title: 'Call file stores' }] },
    ],
    alt: 'Visits per agent day, completion rate, average in-call time, stores attempted and share of the call file attempted, each with its context',
  }));
  p.add('visits-by-month', (n, z) => Hs.combo({
    name: n, pos: region([3, 5, 13, 9]), z, title: 'Completed visits by month', subtitle: 'Columns: completed visits. Line: completed visits per agent day.',
    cat: { f: col('Calendar', 'Month Year') },
    column: { f: mea('Visit', 'Completed Visits'), label: 'Completed visits', color: K.headlineFill },
    line: { f: mea('Visit', 'Completed Visits per Agent Day'), label: 'Visits per agent day', color: K.rateLine },
    tooltips: [tip('Visit', 'Attempted Visits', 'Attempted visits'), tip('Visit', 'Completion Rate', 'Completion rate'), tip('Visit', 'Stores Visited', 'Stores visited'), tip('Visit', 'Agent Days', 'Agent days')],
    alt: 'Completed visits by month with the average completed visits per agent day',
  }));
  p.add('ict-by-month', (n, z) => Hs.chart({
    name: n, pos: region([3, 9, 13, 13]), z, type: 'clusteredColumnChart', title: 'Average in-call time by month (mins)',
    subtitle: 'Time in to Time out on completed visits; entries under 1 or over 720 minutes are left out',
    cat: { f: col('Calendar', 'Month Year') }, y: { f: mea('Visit', 'Average In Call Minutes'), label: 'Avg in-call time (mins)' }, color: K.secondaryFill, axisType: 'Categorical',
    tooltips: [tip('Visit', 'In Call Hours', 'Hours in store'), tip('Visit', 'Completed Visits', 'Completed visits')],
    alt: 'Average minutes in store per completed visit by month',
  }));
  return p;
}

function availabilityLatest() {
  const p = page('availability-mrv', 'Availability - Most Recent Visit');
  header(p, 'Availability - Most Recent Visit', 'What was on sale at each store\'s most recent completed visit');
  rail(p, STD5);
  // One multi-value card (it lays out a value, its label and a context line cleanly in 160px); the headline takes the kit's headline colour
  p.add('kpi-band', (n, z) => Hs.card({
    name: n, pos: region([3, 3, 8, 5]), z, key: `${R}/mrv/band`, valueSize: 26,
    items: [
      { t: 'Product Check', m: 'Availability (Latest Visit)', label: 'Available, most recent visit', color: K.headlineText, refs: [{ t: 'Product Check', m: 'Products Checked (Latest Visit)', title: 'SKU checks' }] },
      { t: 'Visit', m: 'Stores Visited', label: 'Stores visited', refs: [{ t: 'Visit', m: 'Stores Attempted', title: 'Stores attempted' }] },
    ],
    alt: 'Share of products on sale at each store\'s most recent visit, with the product checks behind it, and stores visited out of stores attempted',
  }));
  p.add('by-product', (n, z) => Hs.chart({
    name: n, pos: region([3, 5, 8, 13]), z, type: 'clusteredBarChart', title: 'Availability by SKU, most recent visit',
    subtitle: 'Products on sale at each store\'s latest completed visit in the selection',
    cat: { f: col('Product', 'Product') }, y: { f: mea('Product Check', 'Availability (Latest Visit)'), label: 'Available, most recent visit' }, color: K.headlineFill,
    sort: [{ f: mea('Product Check', 'Availability (Latest Visit)'), dir: 'Descending' }],
    tooltips: [tip('Product Check', 'Products On Sale (Latest Visit)', 'SKUs on sale'), tip('Product Check', 'Products Checked (Latest Visit)', 'SKU checks')],
    alt: 'Share of each ExampleClient product on sale at each store\'s most recent visit',
  }));
  p.add('by-store', (n, z) => Hs.table({
    name: n, pos: region([8, 3, 13, 13]), z, title: 'Availability by store, most recent visit', subtitle: 'Shaded darker for higher availability',
    fields: [
      { f: col('Store', 'Store'), label: 'Store' }, { f: col('Store', 'Fascia'), label: 'Fascia' },
      { f: mea('Visit', 'Latest Visit Date'), label: 'Visit date' }, { f: mea('Product Check', 'Availability (Latest Visit)'), label: '% available' },
    ],
    heat: [mea('Product Check', 'Availability (Latest Visit)')],
    sort: [{ f: mea('Product Check', 'Availability (Latest Visit)'), dir: 'Descending' }],
    filters: [filterMeasureGt(`${R}/mrv-store-has-checks`, 'Product Check', 'Products Checked (Latest Visit)', 0)],
    alt: 'Availability at each store\'s most recent completed visit',
  }));
  return p;
}

function availabilityAll() {
  const p = page('availability-all', 'Availability - All Visits');
  header(p, 'Availability - All Visits', 'What was on sale across every completed visit');
  rail(p, STD5);
  p.add('kpi-band', (n, z) => Hs.card({
    name: n, pos: region([3, 3, 8, 5]), z, key: `${R}/all/band`, valueSize: 26,
    items: [
      { t: 'Product Check', m: 'Availability', label: 'Available, all visits', color: K.headlineText, refs: [{ t: 'Product Check', m: 'Products On Sale', title: 'SKUs on sale' }] },
      { t: 'Product Check', m: 'Products Checked', label: 'SKU checks' },
      { t: 'Visit', m: 'Completed Visits', label: 'Completed visits' },
    ],
    alt: 'Share of product checks where the product was on sale, all completed visits, with the checks and visits behind it',
  }));
  p.add('by-product', (n, z) => Hs.chart({
    name: n, pos: region([3, 5, 8, 13]), z, type: 'clusteredBarChart', title: 'Availability by SKU, all visits',
    subtitle: 'Products on sale ÷ products checked, all completed visits',
    cat: { f: col('Product', 'Product') }, y: { f: mea('Product Check', 'Availability'), label: 'Available, all visits' }, color: K.headlineFill,
    sort: [{ f: mea('Product Check', 'Availability'), dir: 'Descending' }],
    tooltips: [tip('Product Check', 'Products On Sale', 'SKUs on sale'), tip('Product Check', 'Products Checked', 'SKU checks')],
    alt: 'Share of product checks where each ExampleClient product was on sale, all completed visits',
  }));
  p.add('by-visit', (n, z) => Hs.table({
    name: n, pos: region([8, 3, 13, 13]), z, title: 'Availability by store, all visits', subtitle: 'One row per completed visit with product checks, newest first',
    fields: [
      { f: col('Store', 'Store'), label: 'Store' }, { f: col('Store', 'Fascia'), label: 'Fascia' }, { f: col('Visit', 'Visit Date'), label: 'Visit date' },
      { f: col('Visit', 'Visit Ref'), label: 'Visit ref' }, { f: mea('Product Check', 'Availability'), label: '% available' },
    ],
    heat: [mea('Product Check', 'Availability')],
    sort: [{ f: col('Visit', 'Visit Date'), dir: 'Descending' }],
    filters: [filterMeasureGt(`${R}/all-visit-has-checks`, 'Product Check', 'Products Checked', 0)],
    alt: 'Availability on every completed visit',
  }));
  return p;
}

function merchandising() {
  const p = page('merchandising', 'Merchandising');
  header(p, 'Merchandising', 'Cases of ExampleClient merchandised, by month and by product');
  rail(p, STD5);
  const [k1, k2] = slots(region([3, 3, 5, 9]), 2, { vertical: true });
  p.add('kpi-cases', (n, z) => Hs.card({
    name: n, pos: k1, z, key: `${R}/merch/cases`, valueSize: 32, valueColor: K.headlineText,
    items: [{ t: 'Product Check', m: 'Cases Merchandised', label: 'Cases merchandised' }],
    alt: 'Cases of ExampleClient product merchandised on completed visits',
  }));
  p.add('kpi-per-visit', (n, z) => Hs.card({
    name: n, pos: k2, z, key: `${R}/merch/per-visit`, valueSize: 32,
    items: [{ t: 'Product Check', m: 'Cases Merchandised per Visit', label: 'Cases per visit', refs: [{ t: 'Visit', m: 'Completed Visits', title: 'Completed visits' }] }],
    alt: 'Cases merchandised per completed visit, with the number of completed visits',
  }));
  p.add('by-month', (n, z) => Hs.combo({
    name: n, pos: region([5, 3, 13, 9]), z, title: 'Cases merchandised by month', subtitle: 'Columns: cases merchandised. Line: cases per completed visit.',
    cat: { f: col('Calendar', 'Month Year') },
    column: { f: mea('Product Check', 'Cases Merchandised'), label: 'Cases merchandised', color: K.headlineFill },
    line: { f: mea('Product Check', 'Cases Merchandised per Visit'), label: 'Cases per visit', color: K.rateLine },
    tooltips: [tip('Visit', 'Completed Visits', 'Completed visits')],
    alt: 'Cases merchandised by month with cases per completed visit',
  }));
  p.add('by-product', (n, z) => Hs.chart({
    name: n, pos: region([3, 9, 13, 13]), z, type: 'clusteredColumnChart', title: 'Cases merchandised by SKU', subtitle: 'Completed visits only',
    cat: { f: col('Product', 'Product') }, y: { f: mea('Product Check', 'Cases Merchandised'), label: 'Cases merchandised' }, color: K.headlineFill,
    sort: [{ f: mea('Product Check', 'Cases Merchandised'), dir: 'Descending' }],
    tooltips: [tip('Product Check', 'Cases Merchandised per Visit', 'Cases per visit')],
    alt: 'Cases merchandised by ExampleClient product',
  }));
  return p;
}

function photoBank() {
  const p = page('photo-bank', 'POS Photo Bank');
  header(p, 'POS Photo Bank', 'Every photo taken on ExampleClient visits, newest first');
  rail(p, [
    { key: 'latest', t: 'Visit', c: 'Latest Visit', header: 'Latest Visit Flag', sync: 'latest' },
    STD.store, STD.fascia, STD.channel, STD.agent, MONTH, WEEK,
  ]);
  const q = region([3, 3, 9, 4]);
  const c = region([9, 3, 13, 4]);
  p.add('question', (n, z) => Hs.slicer({ name: n, pos: { x: q.x, y: q.y, width: q.width, height: 80 }, z, t: 'Photo', c: 'Question', header: 'Question', sync: 'question' }));
  p.add('photo-count', (n, z) => Hs.card({
    name: n, pos: { x: c.x, y: c.y, width: c.width, height: 80 }, z, key: `${R}/photos/count`, valueSize: 22,
    items: [{ t: 'Photo', m: 'Photos', label: 'Photos shown' }],
    alt: 'Number of photos the current filters show',
  }));
  const top = q.y + 80 + 16;
  p.add('photos', (n, z) => Hs.table({
    name: n, pos: { x: q.x, y: top, width: c.x + c.width - q.x, height: Hs.G.bottom - top }, z, image: [100, 130],
    title: 'Photo bank', subtitle: 'Newest first; select the link to open a photo full size',
    fields: [
      { f: col('Store', 'Store'), label: 'Store' }, { f: col('Store', 'Fascia'), label: 'Fascia' },
      { f: col('Visit', 'Visit Date'), label: 'Visit date' }, { f: col('Visit', 'Visit Ref'), label: 'Visit ref' },
      { f: col('Photo', 'Question'), label: 'Question' }, { f: col('Photo', 'Thumbnail'), label: 'Photo' },
      { f: col('Photo', 'Image Link'), label: 'Full size' },
    ],
    sort: [{ f: col('Visit', 'Visit Date'), dir: 'Descending' }],
    filters: [filterMeasureGt(`${R}/photo-bank-rows`, 'Photo', 'Photos', 0)],
    alt: 'Photos by store, visit and photo question; select Full size to open the full image',
  }));
  return p;
}

function repDashboard() {
  const p = page('rep-dashboard', 'Rep Dashboard');
  header(p, 'Rep Dashboard', 'A field agent\'s stores at their most recent completed visit');
  rail(p, [
    Object.assign({}, STD.agent, { mode: 'VerticalList', height: 248 }),
    Object.assign({}, STD.fascia, { mode: 'VerticalList', height: 216 }),
    STD.store, MONTH, WEEK,
  ]);
  // The headline card carries a context line, so it gets the extra height; the column fills rows 3-12 exactly
  const column = region([3, 3, 5, 13]);
  const heights = [120, 200, 120, 120, 120, 120];
  let cy = column.y;
  const cards = heights.map(h => { const r = { x: column.x, y: cy, width: column.width, height: h }; cy += h + 16; return r; });
  if (cy - 16 !== column.y + column.height) throw new Error('Rep KPI column does not fill its region');
  const kpis = [
    { key: 'latest', t: 'Visit', m: 'Latest Visit Date', label: 'Latest visit', size: 24 },
    { key: 'mrv', t: 'Product Check', m: 'Availability (Latest Visit)', label: 'Available, most recent visit', headline: true, refs: [{ t: 'Product Check', m: 'Products Checked (Latest Visit)', title: 'SKU checks' }] },
    { key: 'on-sale', t: 'Product Check', m: 'Products On Sale (Latest Visit)', label: 'SKUs available' },
    { key: 'not-on-sale', t: 'Product Check', m: 'Products Not On Sale (Latest Visit)', label: 'SKUs not available' },
    { key: 'cases', t: 'Product Check', m: 'Cases Merchandised (Latest Visit)', label: 'Cases on last visit' },
    { key: 'stores', t: 'Visit', m: 'Stores Visited', label: 'Stores' },
  ];
  kpis.forEach((k, i) => p.add(`kpi-${k.key}`, (n, z) => Hs.card({
    name: n, pos: cards[i], z, key: `${R}/rep/${k.key}`, valueSize: k.size || (k.headline ? 30 : 28), valueColor: k.headline ? K.headlineText : K.text,
    items: [{ t: k.t, m: k.m, label: k.label, refs: k.refs }], alt: k.label,
  })));
  p.add('by-product', (n, z) => Hs.chart({
    name: n, pos: region([5, 3, 13, 13]), z, type: 'clusteredBarChart', title: 'Availability by SKU, most recent visit',
    subtitle: 'For the field agent, fascia and store chosen on the left',
    cat: { f: col('Product', 'Product') }, y: { f: mea('Product Check', 'Availability (Latest Visit)'), label: 'Available, most recent visit' }, color: K.headlineFill,
    sort: [{ f: mea('Product Check', 'Availability (Latest Visit)'), dir: 'Descending' }],
    tooltips: [tip('Product Check', 'Products On Sale (Latest Visit)', 'SKUs on sale'), tip('Product Check', 'Products Checked (Latest Visit)', 'SKU checks')],
    alt: 'Availability by ExampleClient product at the most recent visit to each store, for the selected rep',
  }));
  return p;
}

const pages = () => {
  const list = [coverage(), availabilityLatest(), availabilityAll(), merchandising(), photoBank(), repDashboard()];
  // The navigator's column count and alt text come from PAGE_NAMES, so it must match the pages written
  if (list.map(p => p.displayName).join('|') !== PAGE_NAMES.join('|')) throw new Error('PAGE_NAMES does not match the remaster pages');
  return list;
};
module.exports = { pages, ASSETS, kit, ALLOWED_REMOVALS };
