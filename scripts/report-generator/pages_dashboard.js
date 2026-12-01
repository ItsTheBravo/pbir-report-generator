'use strict';
// Example Client (FIELD): the six pages of the Example Client 2025 report, rebuilt on the Salesforce + FIELD model
const L = require('./lib');
const V = require('./visuals');
const F = require('./frame');
const { C, col, mea, box, filterMeasureGt } = L;
const R = 'example_client-dashboard';
const STD = F.STD;

const tiles = (p, x, w, items, { top = 125, h = 145, gap = 9 } = {}) => {
  items.forEach((it, i) => p.add(`kpi-${i}`, (n, z) => V.kpiTile(n, box(x, top + i * (h + gap), w, h), z, it)));
};

function coverage() {
  const p = F.page(R, 'coverage', 'Coverage');
  F.header(p, 'Coverage');
  F.sidebar(p, [STD.fascia, STD.channel, STD.month, STD.week, STD.date, STD.source]);
  p.add('visits-by-month', (n, z) => V.combo({
    name: n, pos: box(281, 125, 1395, 470), z, title: 'Completed Visits by Month',
    cat: { f: col('Calendar', 'Month Year') },
    column: { f: mea('Visit', 'Completed Visits'), label: '# Completed Visits', color: C.blue },
    line: { f: mea('Visit', 'Completed Visits per Agent Day'), label: 'Avg Completed Visits / Day', color: C.grey3 },
    alt: 'Completed visits by month with the average completed visits per agent day',
  }));
  p.add('ict-by-month', (n, z) => V.chart({
    name: n, pos: box(281, 607, 1395, 463), z, type: 'clusteredColumnChart', title: 'Avg In Call Time by Month (mins)',
    cat: { f: col('Calendar', 'Month Year') }, series: [{ f: mea('Visit', 'Average In Call Minutes'), label: 'Avg In Call Time (mins)', color: C.pink }],
    axisType: 'Categorical', alt: 'Average minutes in store per completed visit by month',
  }));
  tiles(p, 1690, 220, [
    { t: 'Visit', m: 'Completed Visits', label: '# Completed Visits', bg: C.blue },
    { t: 'Visit', m: 'Completed Visits per Agent Day', label: 'Avg Completed Visits / Day' },
    { t: 'Visit', m: 'Completion Rate', label: '% Completion Rate' },
    { t: 'Visit', m: 'Average In Call Minutes', label: 'Avg In Call Time (mins)', bg: C.pink },
    { t: 'Visit', m: 'Stores Attempted', label: '# Unique Stores Attempted' },
    { t: 'Visit', m: 'Call File Coverage', label: '% Call File Attempted' },
  ]);
  return p;
}

function availabilityLatest() {
  const p = F.page(R, 'availability-mrv', 'Availability - Most Recent Visit');
  F.header(p, 'Availability - Most Recent Visit');
  F.sidebar(p, [STD.fascia, STD.channel, STD.month, STD.week, STD.date, STD.source]);
  p.add('kpi-mrv', (n, z) => V.kpiTile(n, box(300, 125, 360, 150), z, { t: 'Product Check', m: 'Availability (Latest Visit)', label: '% Available - MRV', bg: C.blue }));
  p.add('kpi-stores', (n, z) => V.kpiTile(n, box(680, 125, 360, 150), z, { t: 'Visit', m: 'Stores Visited', label: '# Stores Visited' }));
  p.add('by-product', (n, z) => V.chart({
    name: n, pos: box(281, 290, 780, 780), z, type: 'clusteredBarChart', title: 'Availability by SKU - Most Recent Visit',
    cat: { f: col('Product', 'Product') }, series: [{ f: mea('Product Check', 'Availability (Latest Visit)'), label: '% Available - MRV', color: C.teal }],
    sort: [{ f: mea('Product Check', 'Availability (Latest Visit)'), dir: 'Descending' }],
    alt: 'Share of each ExampleClient product on sale at each store\'s most recent visit',
  }));
  p.add('by-store', (n, z) => V.table({
    name: n, pos: box(1075, 125, 835, 945), z, title: 'Availability by Store - Most Recent Visit',
    fields: [
      { f: col('Store', 'Store'), label: 'Name' }, { f: col('Store', 'Fascia') },
      { f: mea('Visit', 'Latest Visit Date'), label: 'Visit Date' }, { f: mea('Product Check', 'Availability (Latest Visit)'), label: '% Available' },
    ],
    sort: [{ f: mea('Product Check', 'Availability (Latest Visit)'), dir: 'Descending' }],
    filters: [filterMeasureGt(`${R}/mrv-store-has-checks`, 'Product Check', 'Products Checked (Latest Visit)', 0)],
    alt: 'Availability at each store\'s most recent completed visit',
  }));
  return p;
}

function availabilityAll() {
  const p = F.page(R, 'availability-all', 'Availability - All Visits');
  F.header(p, 'Availability - All Visits');
  F.sidebar(p, [STD.fascia, STD.channel, STD.month, STD.week, STD.date, STD.source]);
  p.add('kpi-all', (n, z) => V.kpiTile(n, box(300, 125, 240, 150), z, { t: 'Product Check', m: 'Availability', label: '% Available - All Visits', bg: C.blue }));
  p.add('kpi-checks', (n, z) => V.kpiTile(n, box(560, 125, 240, 150), z, { t: 'Product Check', m: 'Products Checked', label: '# SKU Checks' }));
  p.add('kpi-visits', (n, z) => V.kpiTile(n, box(820, 125, 240, 150), z, { t: 'Visit', m: 'Completed Visits', label: '# Completed Visits' }));
  p.add('by-product', (n, z) => V.chart({
    name: n, pos: box(281, 290, 780, 780), z, type: 'clusteredBarChart', title: 'Availability by SKU - All Visits',
    cat: { f: col('Product', 'Product') }, series: [{ f: mea('Product Check', 'Availability'), label: '% Available', color: C.teal }],
    sort: [{ f: mea('Product Check', 'Availability'), dir: 'Descending' }],
    alt: 'Share of product checks where each ExampleClient product was on sale, all completed visits',
  }));
  p.add('by-visit', (n, z) => V.table({
    name: n, pos: box(1075, 125, 835, 945), z, title: 'Availability by Store - All Visits',
    fields: [
      { f: col('Store', 'Store'), label: 'Name' }, { f: col('Store', 'Fascia') }, { f: col('Visit', 'Visit Date') },
      { f: col('Visit', 'Visit Ref') }, { f: mea('Product Check', 'Availability'), label: '% Available' },
    ],
    sort: [{ f: col('Visit', 'Visit Date'), dir: 'Descending' }],
    filters: [filterMeasureGt(`${R}/all-visit-has-checks`, 'Product Check', 'Products Checked', 0)],
    alt: 'Availability on every completed visit',
  }));
  return p;
}

function merchandising() {
  const p = F.page(R, 'merchandising', 'Merchandising');
  F.header(p, 'Merchandising');
  F.sidebar(p, [STD.fascia, STD.channel, STD.month, STD.week, STD.date, STD.source]);
  p.add('kpi-cases', (n, z) => V.kpiTile(n, box(300, 175, 280, 150), z, { t: 'Product Check', m: 'Cases Merchandised', label: 'Cases Merchandised', bg: C.blue }));
  p.add('kpi-per-visit', (n, z) => V.kpiTile(n, box(300, 345, 280, 150), z, { t: 'Product Check', m: 'Cases Merchandised per Visit', label: 'Cases Merchandised Per Visit' }));
  p.add('by-month', (n, z) => V.combo({
    name: n, pos: box(600, 125, 1310, 500), z, title: 'Cases Merchandised by Month',
    cat: { f: col('Calendar', 'Month Year') },
    column: { f: mea('Product Check', 'Cases Merchandised'), label: 'Cases Merchandised', color: C.blue },
    line: { f: mea('Product Check', 'Cases Merchandised per Visit'), label: 'Cases Merchandised Per Visit', color: C.grey3 },
    alt: 'Cases merchandised by month with cases per completed visit',
  }));
  p.add('by-product', (n, z) => V.chart({
    name: n, pos: box(281, 640, 1629, 430), z, type: 'clusteredColumnChart', title: 'Cases Merchandised by SKU',
    cat: { f: col('Product', 'Product') }, series: [{ f: mea('Product Check', 'Cases Merchandised'), label: 'Cases Merchandised', color: C.hotPink }],
    sort: [{ f: mea('Product Check', 'Cases Merchandised'), dir: 'Descending' }],
    alt: 'Cases merchandised by ExampleClient product',
  }));
  return p;
}

function photoBank() {
  const p = F.page(R, 'photo-bank', 'POS Photo Bank');
  F.header(p, 'POS Photo Bank');
  F.sidebar(p, [
    { key: 'latest', t: 'Visit', c: 'Latest Visit', header: 'Latest Visit Flag', sync: 'latest' },
    STD.store, STD.fascia, STD.channel, STD.month, STD.week, STD.date,
  ], { top: 135 });
  p.add('question', (n, z) => V.slicer({ name: n, pos: box(300, 122, 720, 80), z, t: 'Photo', c: 'Question', header: 'Question', dark: false, sync: 'question' }));
  p.add('photos', (n, z) => V.table({
    name: n, pos: box(281, 212, 1629, 858), z, image: [100, 130],
    fields: [
      { f: col('Store', 'Store'), label: 'Name' }, { f: col('Store', 'Fascia') },
      { f: col('Visit', 'Visit Date') }, { f: col('Visit', 'Visit Ref') },
      { f: col('Photo', 'Question') }, { f: col('Photo', 'Thumbnail'), label: 'Photo' },
      { f: col('Photo', 'Image Link'), label: 'Full Size' },
    ],
    sort: [{ f: col('Visit', 'Visit Date'), dir: 'Descending' }],
    filters: [filterMeasureGt(`${R}/photo-bank-rows`, 'Photo', 'Photos', 0)],
    alt: 'Photos by store, visit and photo question; select Full Size to open the full image',
  }));
  return p;
}

function repDashboard() {
  const p = F.page(R, 'rep-dashboard', 'Rep Dashboard');
  F.header(p, 'Availability - Most Recent Visit');
  F.sidebar(p, [
    Object.assign({}, STD.agent, { mode: 'VerticalList', height: 190 }),
    Object.assign({}, STD.fascia, { mode: 'VerticalList', height: 230 }),
    STD.store, STD.month, STD.date,
  ], { top: 135 });
  tiles(p, 290, 330, [
    { t: 'Visit', m: 'Latest Visit Date', label: 'Latest Visit Date', valueSize: 34 },
    { t: 'Product Check', m: 'Availability (Latest Visit)', label: '% Available - MRV', bg: C.blue },
    { t: 'Product Check', m: 'Products On Sale (Latest Visit)', label: '# SKUs Available', bg: C.blue },
    { t: 'Product Check', m: 'Products Not On Sale (Latest Visit)', label: '# SKUs Not Available', bg: C.pink },
    { t: 'Product Check', m: 'Cases Merchandised (Latest Visit)', label: 'Cases Merchandised on Last Visit', bg: C.yellow },
    { t: 'Visit', m: 'Stores Visited', label: '# Unique Stores', bg: C.grey4 },
  ]);
  p.add('by-product', (n, z) => V.chart({
    name: n, pos: box(640, 125, 1270, 945), z, type: 'clusteredBarChart', title: 'Availability by SKU - Most Recent Visit',
    cat: { f: col('Product', 'Product') }, series: [{ f: mea('Product Check', 'Availability (Latest Visit)'), label: '% Available - MRV', color: C.teal }],
    sort: [{ f: mea('Product Check', 'Availability (Latest Visit)'), dir: 'Descending' }],
    alt: 'Availability by ExampleClient product at the most recent visit to each store, for the selected rep',
  }));
  return p;
}

const pages = () => [coverage(), availabilityLatest(), availabilityAll(), merchandising(), photoBank(), repDashboard()];
module.exports = { pages };
