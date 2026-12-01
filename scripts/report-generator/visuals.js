'use strict';
// Visual builders for the ExampleClient reports (adapted from another report generator)
const L = require('./lib');
const { C, FONT, FONT_SB, FONT_B, S, D, Lg, B, fill, col, mea, proj, role, container, vcoBare, vcoPanel } = L;

// Slicer. dark = on the black sidebar (white text on dark grey boxes, as on the original report)
function slicer({ name, pos, z, t, c, header, mode = 'Dropdown', sync, search, filters, dark = true, alt, tileColor }) {
  const text = dark ? C.white : C.ink;
  const box = dark ? (tileColor || C.grey) : C.white;
  const objects = {
    data: [{ properties: { mode: S(mode) } }],
    header: [{ properties: { show: B(true), text: S(header), fontFamily: S(FONT), textSize: D(12), fontColor: fill(text) } }],
    // Grey boxes only on dropdowns; list slicers sit straight on the sidebar
    items: [{ properties: Object.assign({ fontFamily: S(FONT), textSize: D(11), fontColor: fill(text) }, mode === 'Dropdown' || !dark ? { background: fill(box) } : {}) }],
    date: [{ properties: { fontFamily: S(FONT), textSize: D(11), fontColor: fill(text), background: fill(box) } }],
    slider: [{ properties: { show: B(false) } }],
  };
  if (search) objects.general = [{ properties: { selfFilterEnabled: B(true) } }];
  const visual = {
    visualType: 'slicer',
    query: { queryState: { Values: role(proj(col(t, c))) } },
    objects,
    visualContainerObjects: {
      title: [{ properties: { show: B(false) } }],
      background: [{ properties: { show: B(false) } }],
      border: [{ properties: { show: B(false) } }],
      dropShadow: [{ properties: { show: B(false) } }],
      padding: [{ properties: { top: D(0), bottom: D(0), left: D(0), right: D(0) } }],
      general: [{ properties: { altText: S(alt || `${header} filter`) } }],
    },
    drillFilterOtherVisuals: true,
  };
  if (sync) visual.syncGroup = { groupName: sync, fieldChanges: true, filterChanges: true };
  return container(name, pos, z, visual, filters);
}

function image(name, pos, z, item, alt, scaling = 'Fit') {
  return container(name, pos, z, {
    visualType: 'image',
    objects: {
      general: [{ properties: { imageUrl: { expr: { ResourcePackageItem: { PackageName: 'RegisteredResources', PackageType: 1, ItemName: item } } } } }],
      imageScaling: [{ properties: { imageScalingType: S(scaling) } }],
    },
    visualContainerObjects: vcoBare(alt),
    drillFilterOtherVisuals: true,
  });
}

function rect(name, pos, z, hexFill, alt) {
  return container(name, pos, z, {
    visualType: 'shape',
    objects: {
      shape: [{ properties: { tileShape: S('rectangle') } }],
      fill: [{ properties: { fillColor: fill(hexFill), transparency: D(0) }, selector: { id: 'default' } }],
      outline: [{ properties: { show: B(false) }, selector: { id: 'default' } }],
    },
    visualContainerObjects: vcoBare(alt),
    drillFilterOtherVisuals: true,
  });
}

const run = (value, size, color = C.black, family = FONT) => ({ value, textStyle: { fontFamily: family, fontSize: `${size}pt`, color } });
function textBox(name, pos, z, paragraphs, alt) {
  return container(name, pos, z, {
    visualType: 'textbox',
    objects: { general: [{ properties: { paragraphs } }] },
    visualContainerObjects: vcoBare(alt),
    drillFilterOtherVisuals: true,
  });
}

// Single KPI tile: big value with its label underneath, on a coloured tile (ExampleClient blue, pink, yellow or grey)
function kpiTile(name, pos, z, { t, m, label, bg = C.panel, valueSize = 40, alt }) {
  return container(name, pos, z, {
    visualType: 'cardVisual',
    query: { queryState: { Data: role(proj(mea(t, m), label)) } },
    objects: {
      layout: [{ properties: { alignment: S('middle') } }],
      value: [{ properties: { fontFamily: S(FONT), fontSize: D(valueSize), bold: B(false), fontColor: fill(C.ink), horizontalAlignment: S('center'), labelDisplayUnits: D(1) }, selector: { id: 'default' } }],
      label: [{ properties: { show: B(true), fontFamily: S(FONT), fontSize: D(14), fontColor: fill(C.ink), position: S('belowValue'), horizontalAlignment: S('center'), textWrap: B(true) }, selector: { id: 'default' } }],
      fillCustom: [{ properties: { show: B(false) }, selector: { id: 'default' } }],
      outline: [{ properties: { show: B(false) }, selector: { id: 'default' } }],
      accentBar: [{ properties: { show: B(false) }, selector: { id: 'default' } }],
    },
    visualContainerObjects: {
      title: [{ properties: { show: B(false) } }],
      background: [{ properties: { show: B(true), color: fill(bg), transparency: D(0) } }],
      border: [{ properties: { show: B(false) } }],
      dropShadow: [{ properties: { show: B(false) } }],
      padding: [{ properties: { top: D(4), bottom: D(4), left: D(6), right: D(6) } }],
      general: [{ properties: { altText: S(alt || label) } }],
    },
    drillFilterOtherVisuals: true,
  });
}

const axisFont = { fontFamily: S(FONT), fontSize: D(11), labelColor: fill(C.ink) };

// Column / bar / line charts. series = [{ f, label, color }]
function chart({ name, pos, z, type, cat, series, legendField, sort, title, subtitle, alt, labels = true, labelSize = 11,
  valueAxis = false, axisType, legend, filters, extra = {}, bg }) {
  const qs = { Category: role(proj(cat.f, cat.label)), Y: role(...series.map(s => proj(s.f, s.label))) };
  if (legendField) qs.Series = role(proj(legendField.f, legendField.label));
  const dataPoint = [];
  if (series.length === 1 && series[0].color && !legendField) dataPoint.push({ properties: { defaultColor: fill(series[0].color) } });
  if (series.length > 1) series.filter(s => s.color).forEach(s => dataPoint.push({ properties: { fill: fill(s.color) }, selector: { metadata: proj(s.f).queryRef } }));
  const objects = {
    categoryAxis: [{ properties: Object.assign({ show: B(true), showAxisTitle: B(false), gridlineShow: B(false) }, axisFont, axisType ? { axisType: S(axisType) } : {}) }],
    valueAxis: [{ properties: valueAxis
      ? Object.assign({ show: B(true), showAxisTitle: B(false), gridlineShow: B(true), gridlineColor: fill(C.border), gridlineStyle: S('dotted') }, axisFont)
      : { show: B(false), gridlineShow: B(false) } }],
    labels: [{ properties: labels
      ? { show: B(true), fontFamily: S(FONT), fontSize: D(labelSize), color: fill(C.ink), labelDisplayUnits: D(1) }
      : { show: B(false) } }],
    legend: [{ properties: legend
      ? { show: B(true), position: S(legend), showTitle: B(false), fontFamily: S(FONT), fontSize: D(11), labelColor: fill(C.ink) }
      : { show: B(false) } }],
  };
  if (dataPoint.length) objects.dataPoint = dataPoint;
  Object.assign(objects, extra);
  const visual = { visualType: type, query: { queryState: qs }, objects, visualContainerObjects: vcoPanel({ title, subtitle, alt, bg }), drillFilterOtherVisuals: true };
  if (sort) visual.query.sortDefinition = { sort: sort.map(s => ({ field: s.f, direction: s.dir })), isDefaultSort: false };
  return container(name, pos, z, visual, filters);
}

// Columns with a dotted line on a second axis (e.g. completed visits and visits per agent day)
function combo({ name, pos, z, cat, column, line, title, alt, filters }) {
  const qs = {
    Category: role(proj(cat.f, cat.label)),
    Y: role(proj(column.f, column.label)),
    Y2: role(proj(line.f, line.label)),
  };
  const objects = {
    categoryAxis: [{ properties: Object.assign({ show: B(true), showAxisTitle: B(false), gridlineShow: B(false), axisType: S('Categorical') }, axisFont) }],
    // The secondary axis stays on (labels hidden) so the line keeps its own scale above the columns
    valueAxis: [{ properties: { show: B(false), gridlineShow: B(false), secShow: B(true), secShowAxisTitle: B(false), secLabelColor: fill(C.panel), secFontSize: D(8) } }],
    labels: [{ properties: { show: B(true), fontFamily: S(FONT), fontSize: D(11), color: fill(C.ink), labelDisplayUnits: D(1) } }],
    legend: [{ properties: { show: B(true), position: S('BottomCenter'), showTitle: B(false), fontFamily: S(FONT), fontSize: D(11), labelColor: fill(C.ink) } }],
    dataPoint: [
      { properties: { fill: fill(column.color) }, selector: { metadata: proj(column.f).queryRef } },
      { properties: { fill: fill(line.color) }, selector: { metadata: proj(line.f).queryRef } },
    ],
    lineStyles: [{ properties: { strokeWidth: D(3), lineStyle: S('dotted'), showMarker: B(true), markerShape: S('circle'), markerSize: D(4) } }],
  };
  const visual = { visualType: 'lineClusteredColumnComboChart', query: { queryState: qs }, objects, visualContainerObjects: vcoPanel({ title, alt }), drillFilterOtherVisuals: true };
  return container(name, pos, z, visual, filters);
}

// Table. fields = [{ f, label, width }]; image = [width, height] for ImageUrl columns
function table({ name, pos, z, fields, sort, title, alt, filters, image, wrap = true, headerColor = C.blue, fontSize = 11 }) {
  const objects = {
    columnHeaders: [{ properties: { fontFamily: S(FONT), fontSize: D(fontSize + 1), fontColor: fill(C.ink), backColor: fill(headerColor), bold: B(false), autoSizeColumnWidth: B(true), columnAdjustment: S('growToFit'), wordWrap: B(true) } }],
    values: [{ properties: { fontFamily: S(FONT), fontSize: D(fontSize), fontColorPrimary: fill(C.ink), fontColorSecondary: fill(C.ink), backColorPrimary: fill(C.white), backColorSecondary: fill(C.white), wordWrap: B(wrap), urlIcon: B(true) } }],
    grid: [{ properties: Object.assign({ gridHorizontal: B(true), gridHorizontalColor: fill(C.border), gridHorizontalWeight: D(1), gridVertical: B(false), rowPadding: D(3), outlineColor: fill(C.border) }, image ? { imageWidth: D(image[0]), imageHeight: D(image[1]) } : {}) }],
    total: [{ properties: { totals: B(false) } }],
  };
  const widths = fields.filter(x => x.width).map(x => ({ properties: { value: D(x.width) }, selector: { metadata: proj(x.f).queryRef } }));
  if (widths.length) objects.columnWidth = widths;
  const vco = vcoPanel({ title, alt, bg: C.white, align: 'left', titleSize: 16 });
  vco.stylePreset = [{ properties: { name: S('None') } }];
  const visual = {
    visualType: 'tableEx',
    query: { queryState: { Values: role(...fields.map(x => proj(x.f, x.label))) } },
    objects, visualContainerObjects: vco, drillFilterOtherVisuals: true,
  };
  if (sort) visual.query.sortDefinition = { sort: sort.map(s => ({ field: s.f, direction: s.dir })), isDefaultSort: false };
  return container(name, pos, z, visual, filters);
}

module.exports = { slicer, image, rect, run, textBox, kpiTile, chart, combo, table };
