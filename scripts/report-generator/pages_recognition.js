'use strict';
// Example Client - Image Recognition: share of shelf from the Salesforce image recognition, plus photo activity across Salesforce and FIELD
const L = require('./lib');
const V = require('./visuals');
const F = require('./frame');
const { C, col, mea, box, filterIn, filterMeasureGt } = L;
const R = 'example_client-recognition';
const STD = F.STD;

const NOTE = 'Image recognition read the Salesforce shelf photos taken 9 Jun to 15 Sep 2026. It names each ExampleClient product it finds and counts every other product as SKU, so share of shelf = ExampleClient facings ÷ (ExampleClient facings + other facings). On arrival = photo before merchandising; on exit = photo of the section on exit. FIELD does not run image recognition for ExampleClient yet, so later visits have photos but no shelf counts.';

const recognisedOnly = key => filterIn(`${R}/${key}/recognised`, 'Photo', 'Recognised', ["'Yes'"], { hidden: true });

const tilesRow = (p, items, { x = 281, width = 1629, top = 125, h = 140, gap = 12 } = {}) => {
  const w = Math.floor((width - gap * (items.length - 1)) / items.length);
  items.forEach((it, i) => p.add(`kpi-${i}`, (n, z) => V.kpiTile(n, box(x + i * (w + gap), top, w, h), z, Object.assign({ valueSize: 36 }, it))));
};

const note = (p, pos, text) => p.add('note', (n, z) => V.textBox(n, pos, z, [{ textRuns: [V.run(text, 11, C.grey)] }], 'How the image recognition figures are worked out'));

const filterBar = extra => [STD.fascia, STD.channel, STD.month, STD.week, STD.store, STD.agent].concat(extra || []);

function shareOfShelf() {
  const p = F.page(R, 'share-of-shelf', 'Share of Shelf');
  p.filters.push(recognisedOnly('share-of-shelf'));
  F.header(p, 'Share of Shelf');
  F.sidebar(p, filterBar([{ key: 'product', t: 'Product', c: 'Product', header: 'SKU', sync: 'product' }]));
  tilesRow(p, [
    { t: 'Photo', m: 'Recognised Photos', label: 'Photos Recognised' },
    { t: 'Photo', m: 'Visits with Recognition', label: 'Visits' },
    { t: 'Photo', m: 'Stores with Recognition', label: 'Stores' },
    { t: 'Shelf Recognition', m: 'Share of Shelf on Arrival', label: 'ExampleClient Share of Shelf on Arrival', bg: C.blue },
    { t: 'Shelf Recognition', m: 'Share of Shelf on Exit', label: 'ExampleClient Share of Shelf on Exit', bg: C.pink },
    { t: 'Shelf Recognition', m: 'Share of Shelf Uplift', label: 'Uplift from Merchandising (pts)', bg: C.yellow },
  ]);
  p.add('by-fascia', (n, z) => V.chart({
    name: n, pos: box(281, 280, 800, 390), z, type: 'clusteredBarChart', title: 'ExampleClient Share of Shelf by Fascia: On Arrival and On Exit',
    cat: { f: col('Store', 'Fascia') },
    series: [
      { f: mea('Shelf Recognition', 'Share of Shelf on Arrival'), label: 'On arrival', color: C.blue },
      { f: mea('Shelf Recognition', 'Share of Shelf on Exit'), label: 'On exit', color: C.hotPink },
    ],
    legend: 'TopCenter', sort: [{ f: mea('Shelf Recognition', 'Share of Shelf on Exit'), dir: 'Descending' }],
    alt: 'ExampleClient share of shelf by fascia before merchandising and on exit',
  }));
  p.add('facings-by-product', (n, z) => V.chart({
    name: n, pos: box(1093, 280, 817, 390), z, type: 'clusteredBarChart', title: 'ExampleClient Facings Found by SKU',
    cat: { f: col('Product', 'Product') }, series: [{ f: mea('Shelf Recognition', 'ExampleClient Facings'), label: 'ExampleClient facings', color: C.teal }],
    sort: [{ f: mea('Shelf Recognition', 'ExampleClient Facings'), dir: 'Descending' }],
    alt: 'Facings of each ExampleClient product found by image recognition',
  }));
  p.add('by-photo-type', (n, z) => V.chart({
    name: n, pos: box(281, 682, 800, 300), z, type: 'clusteredColumnChart', title: 'ExampleClient Share of Shelf by Photo Type',
    cat: { f: col('Photo', 'Photo Type') }, series: [{ f: mea('Shelf Recognition', 'ExampleClient Share of Shelf'), label: 'ExampleClient share of shelf', color: C.blue }],
    sort: [{ f: mea('Shelf Recognition', 'ExampleClient Share of Shelf'), dir: 'Descending' }], axisType: 'Categorical',
    alt: 'ExampleClient share of shelf by the type of photo taken',
  }));
  p.add('found-rate', (n, z) => V.chart({
    name: n, pos: box(1093, 682, 817, 300), z, type: 'clusteredBarChart', title: 'Share of Photos Each SKU Was Found In',
    cat: { f: col('Product', 'Product') }, series: [{ f: mea('Shelf Recognition', 'Product Found Rate'), label: 'Found in % of photos', color: C.teal2 }],
    sort: [{ f: mea('Shelf Recognition', 'Product Found Rate'), dir: 'Descending' }],
    alt: 'Share of recognised photos in which each ExampleClient product was found',
  }));
  note(p, box(281, 992, 1629, 78), NOTE);
  return p;
}

function trend() {
  const p = F.page(R, 'trend', 'Share of Shelf Trend');
  p.filters.push(recognisedOnly('trend'));
  F.header(p, 'Share of Shelf Trend');
  F.sidebar(p, filterBar([{ key: 'product', t: 'Product', c: 'Product', header: 'SKU', sync: 'product' }]));
  p.add('share-by-week', (n, z) => V.chart({
    name: n, pos: box(281, 125, 1629, 470), z, type: 'lineChart', title: 'ExampleClient Share of Shelf by Week (WC Date)',
    cat: { f: col('Calendar', 'Week Commencing') },
    series: [
      { f: mea('Shelf Recognition', 'Share of Shelf on Arrival'), label: 'On arrival', color: C.blue },
      { f: mea('Shelf Recognition', 'Share of Shelf on Exit'), label: 'On exit', color: C.hotPink },
    ],
    legend: 'TopCenter', valueAxis: true, axisType: 'Categorical',
    alt: 'Weekly ExampleClient share of shelf before merchandising and on exit',
  }));
  p.add('photos-by-week', (n, z) => V.chart({
    name: n, pos: box(281, 607, 800, 380), z, type: 'clusteredColumnChart', title: 'Photos Recognised by Week',
    cat: { f: col('Calendar', 'Week Commencing') }, series: [{ f: mea('Photo', 'Recognised Photos'), label: 'Photos recognised', color: C.blue }],
    axisType: 'Categorical', alt: 'Number of recognised photos by week',
  }));
  p.add('facings-by-week', (n, z) => V.chart({
    name: n, pos: box(1093, 607, 817, 380), z, type: 'clusteredColumnChart', title: 'ExampleClient Facings per Photo by Week',
    cat: { f: col('Calendar', 'Week Commencing') }, series: [{ f: mea('Shelf Recognition', 'ExampleClient Facings per Photo'), label: 'ExampleClient facings per photo', color: C.teal }],
    axisType: 'Categorical', alt: 'Average ExampleClient facings found per recognised photo by week',
  }));
  note(p, box(281, 995, 1629, 75), NOTE);
  return p;
}

function stores() {
  const p = F.page(R, 'stores', 'Stores');
  p.filters.push(recognisedOnly('stores'));
  F.header(p, 'Share of Shelf by Store');
  F.sidebar(p, filterBar());
  p.add('by-store', (n, z) => V.table({
    name: n, pos: box(281, 125, 1110, 945), z, title: 'Share of Shelf by Store',
    fields: [
      { f: col('Store', 'Store'), label: 'Name' }, { f: col('Store', 'Fascia') },
      { f: mea('Photo', 'Recognised Photos'), label: 'Photos' },
      { f: mea('Shelf Recognition', 'Share of Shelf on Arrival'), label: 'On Arrival' },
      { f: mea('Shelf Recognition', 'Share of Shelf on Exit'), label: 'On Exit' },
      { f: mea('Shelf Recognition', 'Share of Shelf Uplift'), label: 'Uplift (pts)' },
      { f: mea('Photo', 'Latest Recognised Visit Date'), label: 'Last Recognised Visit' },
    ],
    sort: [{ f: mea('Shelf Recognition', 'Share of Shelf on Exit'), dir: 'Descending' }],
    filters: [filterMeasureGt(`${R}/store-rows`, 'Photo', 'Recognised Photos', 0)],
    alt: 'ExampleClient share of shelf for each store on arrival and on exit',
  }));
  p.add('by-agent', (n, z) => V.chart({
    name: n, pos: box(1403, 125, 507, 460), z, type: 'clusteredBarChart', title: 'Share of Shelf on Exit by Field Agent',
    cat: { f: col('Visit', 'Field Agent') }, series: [{ f: mea('Shelf Recognition', 'Share of Shelf on Exit'), label: 'On exit', color: C.hotPink }],
    sort: [{ f: mea('Shelf Recognition', 'Share of Shelf on Exit'), dir: 'Descending' }],
    alt: 'ExampleClient share of shelf on exit by field agent',
  }));
  p.add('uplift-by-fascia', (n, z) => V.chart({
    name: n, pos: box(1403, 597, 507, 473), z, type: 'clusteredBarChart', title: 'Uplift from Merchandising by Fascia (pts)',
    cat: { f: col('Store', 'Fascia') }, series: [{ f: mea('Shelf Recognition', 'Share of Shelf Uplift'), label: 'Uplift', color: C.yellow }],
    sort: [{ f: mea('Shelf Recognition', 'Share of Shelf Uplift'), dir: 'Descending' }],
    alt: 'Change in ExampleClient share of shelf between arrival and exit by fascia',
  }));
  return p;
}

function photoActivity() {
  const p = F.page(R, 'photo-activity', 'Photo Activity');
  F.header(p, 'Photo Activity');
  F.sidebar(p, [STD.fascia, STD.channel, STD.month, STD.week, STD.date, STD.source, STD.agent]);
  tilesRow(p, [
    { t: 'Photo', m: 'Photos', label: '# Photos', bg: C.blue },
    { t: 'Visit', m: 'Completed Visits', label: '# Completed Visits' },
    { t: 'Photo', m: 'Photos per Completed Visit', label: 'Photos per Completed Visit' },
    { t: 'Photo', m: 'Recognised Photos', label: 'Photos Recognised', bg: C.pink },
  ]);
  p.add('by-month', (n, z) => V.chart({
    name: n, pos: box(281, 280, 1629, 380), z, type: 'clusteredColumnChart', title: 'Photos by Month: Salesforce and FIELD',
    cat: { f: col('Calendar', 'Month Year') }, series: [{ f: mea('Photo', 'Photos'), label: 'Photos' }],
    legendField: { f: col('Photo', 'Source') }, legend: 'TopCenter', axisType: 'Categorical',
    alt: 'Photos taken each month, Salesforce to 15 Sep 2026 and FIELD from 16 Sep 2026',
  }));
  p.add('by-type', (n, z) => V.chart({
    name: n, pos: box(281, 672, 530, 398), z, type: 'clusteredBarChart', title: 'Photos by Photo Type',
    cat: { f: col('Photo', 'Photo Type') }, series: [{ f: mea('Photo', 'Photos'), label: 'Photos', color: C.teal }],
    sort: [{ f: mea('Photo', 'Photos'), dir: 'Descending' }], alt: 'Photos by type of photo',
  }));
  p.add('by-agent', (n, z) => V.chart({
    name: n, pos: box(830, 672, 530, 398), z, type: 'clusteredBarChart', title: 'Photos per Completed Visit by Field Agent',
    cat: { f: col('Visit', 'Field Agent') }, series: [{ f: mea('Photo', 'Photos per Completed Visit'), label: 'Photos per visit', color: C.hotPink }],
    sort: [{ f: mea('Photo', 'Photos per Completed Visit'), dir: 'Descending' }], alt: 'Photos per completed visit for each field agent',
  }));
  p.add('by-fascia', (n, z) => V.chart({
    name: n, pos: box(1379, 672, 531, 398), z, type: 'clusteredBarChart', title: 'Photos by Fascia',
    cat: { f: col('Store', 'Fascia') }, series: [{ f: mea('Photo', 'Photos'), label: 'Photos', color: C.blue }],
    sort: [{ f: mea('Photo', 'Photos'), dir: 'Descending' }], alt: 'Photos by fascia',
  }));
  return p;
}

function gallery() {
  const p = F.page(R, 'gallery', 'Photo Gallery');
  F.header(p, 'Photo Gallery');
  F.sidebar(p, [
    { key: 'type', t: 'Photo', c: 'Photo Type', header: 'Photo Type', sync: 'type' },
    { key: 'recognised', t: 'Photo', c: 'Recognised', header: 'Image Recognition', sync: 'recognised' },
    STD.source, STD.store, STD.fascia, STD.month, STD.date,
  ], { top: 135 });
  p.add('photos', (n, z) => V.table({
    name: n, pos: box(281, 125, 1629, 945), z, image: [100, 130],
    fields: [
      { f: col('Store', 'Store'), label: 'Name' }, { f: col('Store', 'Fascia') },
      { f: col('Visit', 'Visit Date') }, { f: col('Photo', 'Photo Type') },
      { f: mea('Shelf Recognition', 'ExampleClient Share of Shelf'), label: 'ExampleClient Share' },
      { f: mea('Shelf Recognition', 'ExampleClient Facings'), label: 'ExampleClient Facings' },
      { f: mea('Photo', 'Facings Detected'), label: 'All Facings' },
      { f: col('Photo', 'Thumbnail'), label: 'Photo' }, { f: col('Photo', 'Image Link'), label: 'Full Size' },
    ],
    sort: [{ f: col('Visit', 'Visit Date'), dir: 'Descending' }],
    filters: [filterMeasureGt(`${R}/gallery-rows`, 'Photo', 'Photos', 0)],
    alt: 'Every photo with its image recognition results where available; select Full Size to open the full image',
  }));
  return p;
}

const pages = () => [shareOfShelf(), trend(), stores(), photoActivity(), gallery()];
module.exports = { pages };
