'use strict';
// AGENCY house layout for client dashboards: the structure every client dashboard shares (title band with a data-up-to
// stamp, page navigator, filter rail with a reset button, KPI cards with context lines, house tables with a rule under
// the header band, shaded % columns, labelled charts with fuller tooltips). It has no colours or fonts of its own:
// house(kit) takes them from the client's brand kit (brands/<client>.js), so dashboards wear the client's colours.
// The warm charcoal-and-terracotta house palette is for Excel, Word and PowerPoint only.
// Card reference labels, house tables and the page navigator follow the AGENCY Field Growth report's generator.
const crypto = require('crypto');
const L = require('./lib');
const { S, D, Lg, B, fill, col, mea, proj, role, container } = L;

// ---------- layout: 1920 x 1080, 12 columns (margin 32, gutter 24) ----------
// The title band and page navigator sit above the grid; content rows 3-12 share y 168-1048.
const G = { w: 1920, h: 1080, m: 32, g: 24, cols: 12, top: 168, bottom: 1048, rows: 10 };
const colW = (G.w - 2 * G.m - (G.cols - 1) * G.g) / G.cols;
const rowH = (G.bottom - G.top - (G.rows - 1) * G.g) / G.rows;
const snap = v => Math.round(v / 8) * 8;
// [col start, row start, col end, row end), end-exclusive, rows numbered 3-12
function region([c1, r1, c2, r2]) {
  const x0 = G.m + (c1 - 1) * (colW + G.g);
  const x1 = G.m + (c2 - 1) * (colW + G.g) - G.g;
  const y0 = G.top + (r1 - 3) * (rowH + G.g);
  const y1 = G.top + (r2 - 3) * (rowH + G.g) - G.g;
  const x = snap(x0), y = snap(y0);
  return { x, y, width: snap(x1) - x, height: snap(y1) - y };
}
// n equal slots across (or down) a rect, gap px apart
function slots(rect, n, { gap = 16, vertical = false } = {}) {
  const len = vertical ? rect.height : rect.width;
  const size = (len - (n - 1) * gap) / n;
  return Array.from({ length: n }, (_, i) => {
    const a = snap((vertical ? rect.y : rect.x) + i * (size + gap));
    const b = snap((vertical ? rect.y : rect.x) + i * (size + gap) + size);
    return vertical ? { x: rect.x, y: a, width: rect.width, height: b - a } : { x: a, y: rect.y, width: b - a, height: rect.height };
  });
}

const fieldId = seed => {
  const h = crypto.createHash('sha1').update(`field/${seed}`).digest('hex');
  return `field-${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
};
const qref = f => proj(f).queryRef;
const wildcard = metadata => ({ data: [{ dataViewWildcard: { matchingOption: 1 } }], metadata });

function house(kit) {
  const K = kit.colours;
  const FONT = kit.fonts.text;
  const DISPLAY = kit.fonts.display;
  // Optional thin outline on bars and columns (the kit decides)
  const outline = K.markOutline ? { borderShow: B(true), borderSize: D(1), borderColorMatchFill: B(false), borderColor: fill(K.markOutline) } : {};

  // ---------- visual container objects ----------
  // Panel with a hairline. Data visuals keep Power BI's hover header (focus mode, export), as on the original; chrome hides it.
  function vco({ title, subtitle, alt, background = true, border = true, padding = 12, header = true }) {
    const o = {};
    if (title) {
      o.title = [{ properties: {
        show: B(true), text: S(title), fontFamily: S(FONT), fontSize: D(13), bold: B(true), fontColor: fill(K.text),
        alignment: S('left'), titleWrap: B(true),
      } }];
      o.subTitle = [{ properties: subtitle
        ? { show: B(true), text: S(subtitle), fontFamily: S(FONT), fontSize: D(11), fontColor: fill(K.textSoft), alignment: S('left'), titleWrap: B(true) }
        : { show: B(false) } }];
      o.spacing = [{ properties: { customizeSpacing: B(true), spaceBelowTitle: D(2), spaceBelowSubTitle: D(4), spaceBelowTitleArea: D(8) } }];
    } else {
      o.title = [{ properties: { show: B(false) } }];
      o.subTitle = [{ properties: { show: B(false) } }];
    }
    if (alt) o.general = [{ properties: { altText: S(alt) } }];
    o.background = [{ properties: { show: B(background), color: fill(K.panel), transparency: D(0) } }];
    o.border = [{ properties: { show: B(border), color: fill(K.line), radius: D(4), width: D(1) } }];
    const pad = typeof padding === 'number' ? { top: padding, bottom: padding, left: padding, right: padding } : padding;
    o.padding = [{ properties: { top: D(pad.top), bottom: D(pad.bottom), left: D(pad.left), right: D(pad.right) } }];
    o.dropShadow = [{ properties: { show: B(false) } }];
    if (!header) o.visualHeader = [{ properties: { show: B(false) } }];
    return o;
  }
  const chromeVco = alt => vco({ alt, background: false, border: false, padding: 0, header: false });

  // ---------- chrome ----------
  const run = (value, size, color, bold = false, family = FONT) => ({ value, textStyle: Object.assign({ fontFamily: family, fontSize: `${size}pt`, color }, bold ? { fontWeight: 'bold' } : {}) });
  function textBox(name, pos, z, runs, alt, align = 'left') {
    return container(name, pos, z, {
      visualType: 'textbox',
      objects: { general: [{ properties: { paragraphs: [{ textRuns: runs, horizontalTextAlignment: align }] } }] },
      visualContainerObjects: chromeVco(alt),
      drillFilterOtherVisuals: true,
    });
  }

  function image(name, pos, z, item, alt) {
    return container(name, pos, z, {
      visualType: 'image',
      objects: {
        general: [{ properties: { imageUrl: { expr: { ResourcePackageItem: { PackageName: 'RegisteredResources', PackageType: 1, ItemName: item } } } } }],
        imageScaling: [{ properties: { imageScalingType: S('Fit') } }],
      },
      visualContainerObjects: chromeVco(alt),
      drillFilterOtherVisuals: true,
    });
  }

  // Page navigator: panel-coloured tabs with hairlines; the active tab is the band colour with an accent rule under it
  function pageNavigator(name, pos, z, pageNames) {
    const states = (base, extra = {}) => [
      { properties: base },
      ...Object.entries(Object.assign({ default: base }, extra)).map(([id, p]) => ({ properties: p, selector: { id } })),
    ];
    return container(name, pos, z, {
      visualType: 'pageNavigator',
      objects: {
        layout: [{ properties: { orientation: D(2), rowCount: Lg(1), columnCount: Lg(pageNames.length), cellPadding: Lg(8) } }],
        pages: [{ properties: { showHiddenPages: B(false), showTooltipPages: B(false) } }],
        shape: [{ properties: { tileShape: S('rectangleRoundedByPixel'), rectangleRoundedCurve: Lg(4) } }],
        text: states({ show: B(true), fontFamily: S(FONT), fontSize: D(11), bold: B(true), fontColor: fill(K.textSoft) },
          { hover: { fontColor: fill(K.text) }, selected: { fontColor: fill(K.onBand) } }),
        fill: states({ show: B(true), fillColor: fill(K.panel), transparency: D(0) },
          { hover: { show: B(true), fillColor: fill(K.hover), transparency: D(0) }, selected: { show: B(true), fillColor: fill(K.band), transparency: D(0) } }),
        outline: states({ show: B(true), lineColor: fill(K.line), weight: D(1), transparency: D(0) },
          { selected: { show: B(true), lineColor: fill(K.band), weight: D(1), transparency: D(0) } }),
        accentBar: [{ properties: { show: B(true), position: S('Bottom'), color: fill(K.accent), width: D(4) }, selector: { id: 'selected' } }],
      },
      visualContainerObjects: chromeVco(`Page navigator: ${pageNames.join(', ')}`),
      drillFilterOtherVisuals: true,
    });
  }

  // Clears every slicer on the page (synced slicers on other pages follow)
  function resetButton(name, pos, z) {
    const both = p => [{ properties: p }, { properties: p, selector: { id: 'default' } }];
    return container(name, pos, z, {
      visualType: 'actionButton',
      objects: {
        icon: both({ show: B(false) }),
        text: both({ show: B(true), text: S('Reset filters'), fontSize: D(11), fontFamily: S(FONT), bold: B(true), fontColor: fill(K.text), horizontalAlignment: S('center'), verticalAlignment: S('middle') }),
        outline: both({ show: B(true), lineColor: fill(K.text), weight: D(1) }),
        fill: both({ show: B(true), fillColor: fill(K.panel), transparency: D(0) }),
      },
      visualContainerObjects: {
        visualLink: [{ properties: { show: B(true), type: S('ClearAllSlicers'), tooltip: S('Clear every filter on this page') } }],
        title: [{ properties: { show: B(false) } }],
        visualHeader: [{ properties: { show: B(false) } }],
        padding: [{ properties: { top: D(0), bottom: D(0), left: D(0), right: D(0) } }],
        general: [{ properties: { altText: S('Reset filters: clears every filter on this page') } }],
      },
      drillFilterOtherVisuals: true,
    });
  }

  // ---------- slicers ----------
  // newestFirst lists periods newest first; filters are hidden visual filters, e.g. to list only periods with data
  function slicer({ name, pos, z, t, c, header, mode = 'Dropdown', sync, search, alt, newestFirst = false, filters }) {
    const objects = {
      data: [{ properties: { mode: S(mode) } }],
      header: [{ properties: { show: B(true), text: S(header), fontFamily: S(FONT), textSize: D(10), bold: B(true), fontColor: fill(K.textSoft) } }],
      items: [{ properties: { fontFamily: S(FONT), textSize: D(11), fontColor: fill(K.text), background: fill(K.panel) } }],
      date: [{ properties: { fontFamily: S(FONT), textSize: D(11), fontColor: fill(K.text), background: fill(K.panel) } }],
      slider: [{ properties: { show: B(false) } }],
    };
    if (search) objects.general = [{ properties: { selfFilterEnabled: B(true) } }];
    const visual = {
      visualType: 'slicer',
      query: { queryState: { Values: role(proj(col(t, c))) } },
      objects,
      visualContainerObjects: {
        title: [{ properties: { show: B(false) } }],
        background: [{ properties: { show: B(true), color: fill(K.panel), transparency: D(0) } }],
        border: [{ properties: { show: B(true), color: fill(K.line), radius: D(6), width: D(1) } }],
        dropShadow: [{ properties: { show: B(false) } }],
        padding: [{ properties: { top: D(4), bottom: D(4), left: D(8), right: D(8) } }],
        visualHeader: [{ properties: { show: B(false) } }],
        general: [{ properties: { altText: S(alt || `${header} filter`) } }],
      },
      drillFilterOtherVisuals: true,
    };
    if (sync) visual.syncGroup = { groupName: sync, fieldChanges: true, filterChanges: true };
    if (newestFirst) visual.query.sortDefinition = { sort: [{ field: col(t, c), direction: 'Descending' }], isDefaultSort: false };
    return container(name, pos, z, visual, filters);
  }

  // ---------- cards ----------
  // items = [{ t, m, label, refs: [{ t, m, title }], precision, color }]; one item = single KPI, several = one
  // multi-value card. precision and color style one callout (e.g. 0.0% where the model shows 0%, or the headline).
  function card({ name, pos, z, items, key, valueSize = 26, labelSize = 11, refSize = 11, valueColor = K.text, align = 'left', alt, chrome = true, valueBold = true }) {
    const data = items.map(i => proj(mea(i.t, i.m), i.label));
    const objects = {
      value: [{ properties: {
        fontSize: D(valueSize), fontFamily: S(FONT), bold: B(valueBold), fontColor: fill(valueColor),
        horizontalAlignment: S(align), textWrap: B(true), labelDisplayUnits: D(1),
      }, selector: { id: 'default' } }],
      label: [{ properties: {
        show: B(true), fontSize: D(labelSize), fontFamily: S(FONT), fontColor: fill(K.textSoft), position: S('aboveValue'), horizontalAlignment: S(align), textWrap: B(true),
      }, selector: { id: 'default' } }],
      outline: [{ properties: { show: B(false) }, selector: { id: 'default' } }],
      padding: [{ properties: { paddingUniform: Lg(4) }, selector: { id: 'default' } }],
    };
    for (const i of items.filter(x => x.precision !== undefined || x.color)) {
      const props = {};
      if (i.precision !== undefined) props.labelPrecision = Lg(i.precision);
      if (i.color) props.fontColor = fill(i.color);
      objects.value.push({ properties: props, selector: { metadata: qref(mea(i.t, i.m)) } });
    }
    // Single cards get a tighter inset so a value, its label and a context line fit a 160px KPI strip. With context lines,
    // Power BI splits each callout in half (label and value above the divider, context line below), so multi-value cards
    // keep their insets small too.
    const layout = { paddingUniform: Lg(chrome ? 4 : 0), cellPadding: Lg(8), backgroundShow: B(chrome) };
    if (chrome) layout.backgroundFillColor = fill(K.panel);
    if (items.length > 1) {
      Object.assign(layout, { style: S('Table'), customizeLines: B(true), gridlineWidth: D(1), gridlineColor: fill(K.line), gridlineTransparency: D(0), gridlineStyle: S('solid') });
      objects.cardCalloutArea = [{ properties: { paddingUniform: Lg(2) } }];
    }
    objects.layout = [{ properties: layout, selector: { id: 'default' } }];
    if (chrome) {
      objects.fillCustom = [{ properties: { show: B(true), fillColor: fill(K.panel), transparency: D(0) }, selector: { id: 'default' } }];
    } else {
      Object.assign(layout, { backgroundTransparency: D(100) });
      objects.fillCustom = [{ properties: { show: B(false), transparency: D(100) }, selector: { id: 'default' } }];
      objects.cardCalloutArea = [{ properties: { paddingUniform: Lg(0), backgroundTransparency: D(100) } }];
    }
    const refs = items.flatMap(i => (i.refs || []).map((r, n) => ({ i, r, n })));
    if (refs.length) {
      objects.referenceLabel = [{ properties: { backgroundShow: B(false), paddingUniform: Lg(0) }, selector: { id: 'default' } }];
      objects.referenceLabelTitle = [];
      objects.referenceLabelValue = [];
      objects.referenceLabelDetail = [];
      for (const { i, r, n } of refs) {
        const id = fieldId(`${key}/${i.m}/${n}`);
        const metadata = qref(mea(i.t, i.m));
        objects.referenceLabel.push({
          properties: { value: { expr: mea(r.t, r.m) }, backgroundShow: B(false), paddingUniform: Lg(0) },
          selector: { data: [{ dataViewWildcard: { matchingOption: 0 } }], metadata, id, order: n },
        });
        objects.referenceLabelTitle.push({
          properties: { show: B(true), titleContentType: S('custom'), titleText: S(r.title), titleFontSize: D(refSize), titleFontFamily: S(FONT), titleFontColor: fill(K.textSoft) },
          selector: { metadata, id },
        });
        objects.referenceLabelValue.push({
          properties: { valueFontSize: D(refSize), valueFontFamily: S(FONT), valueBold: B(true), valueFontColor: fill(K.text), valueDisplayUnits: D(1) },
          selector: { metadata, id },
        });
        objects.referenceLabelDetail.push({ properties: { show: B(false) }, selector: { metadata, id } });
      }
    }
    return container(name, pos, z, {
      visualType: 'cardVisual',
      query: { queryState: { Data: { projections: data } } },
      objects,
      visualContainerObjects: chrome ? vco({ alt, padding: 4, header: false }) : chromeVco(alt),
      drillFilterOtherVisuals: true,
    });
  }

  // ---------- charts ----------
  const axisLabels = { fontFamily: S(FONT), fontSize: D(11), labelColor: fill(K.textSoft) };
  const dataLabels = { show: B(true), fontFamily: S(FONT), fontSize: D(11), color: fill(K.text), labelDisplayUnits: D(1) };

  // Column / bar chart, one series. Values are labelled, so the value axis and gridlines stay off.
  function chart({ name, pos, z, type, cat, y, color, tooltips = [], sort, title, subtitle, alt, filters, axisType }) {
    const qs = { Category: role(proj(cat.f, cat.label)), Y: role(proj(y.f, y.label)) };
    if (tooltips.length) qs.Tooltips = role(...tooltips.map(t => proj(t.f, t.label)));
    const objects = {
      categoryAxis: [{ properties: Object.assign({ show: B(true), showAxisTitle: B(false), gridlineShow: B(false) }, axisLabels, axisType ? { axisType: S(axisType) } : {}) }],
      valueAxis: [{ properties: { show: B(false), showAxisTitle: B(false), gridlineShow: B(false) } }],
      labels: [{ properties: dataLabels }],
      legend: [{ properties: { show: B(false) } }],
      dataPoint: [{ properties: Object.assign({ defaultColor: fill(color) }, outline) }],
    };
    const visual = { visualType: type, query: { queryState: qs }, objects, visualContainerObjects: vco({ title, subtitle, alt }), drillFilterOtherVisuals: true };
    if (sort) visual.query.sortDefinition = { sort: sort.map(s => ({ field: s.f, direction: s.dir })), isDefaultSort: false };
    return container(name, pos, z, visual, filters);
  }

  // Columns with a dotted rate line, as on the original. Both series are labelled; the secondary axis stays on with
  // its labels painted out so the line keeps its own scale above the columns.
  function combo({ name, pos, z, cat, column, line, tooltips = [], title, subtitle, alt, filters }) {
    const qs = { Category: role(proj(cat.f, cat.label)), Y: role(proj(column.f, column.label)), Y2: role(proj(line.f, line.label)) };
    if (tooltips.length) qs.Tooltips = role(...tooltips.map(t => proj(t.f, t.label)));
    const objects = {
      categoryAxis: [{ properties: Object.assign({ show: B(true), showAxisTitle: B(false), gridlineShow: B(false), axisType: S('Categorical') }, axisLabels) }],
      valueAxis: [{ properties: { show: B(false), gridlineShow: B(false), secShow: B(true), secShowAxisTitle: B(false), secLabelColor: fill(K.panel), secFontSize: D(8) } }],
      labels: [{ properties: dataLabels }],
      legend: [{ properties: { show: B(true), position: S('TopRight'), showTitle: B(false), fontFamily: S(FONT), fontSize: D(11), labelColor: fill(K.textSoft) } }],
      dataPoint: [
        // Series-independent entry carries the outline; Power BI ignores border settings on a series selector
        ...(K.markOutline ? [{ properties: outline }] : []),
        { properties: { fill: fill(column.color) }, selector: { metadata: qref(column.f) } },
        { properties: { fill: fill(line.color) }, selector: { metadata: qref(line.f) } },
      ],
      lineStyles: [{ properties: { strokeWidth: D(2), lineStyle: S('dotted'), showMarker: B(true), markerShape: S('circle'), markerSize: D(5) } }],
    };
    return container(name, pos, z, {
      visualType: 'lineClusteredColumnComboChart', query: { queryState: qs }, objects,
      visualContainerObjects: vco({ title, subtitle, alt }), drillFilterOtherVisuals: true,
    }, filters);
  }

  // ---------- tables ----------
  // House table: bold header row on the band colour, centred and wrapped, with an accent rule under it; panel body rows
  // with hairlines between them and no vertical lines. heat = measures shaded with the kit's 3-colour scale.
  function table({ name, pos, z, fields, sort, title, subtitle, alt, filters, heat = [], image, wrap = true }) {
    const heatStop = c => ({ color: { Literal: { Value: `'${c}'` } } });
    const values = [{ properties: {
      fontFamily: S(FONT), fontSize: D(11), fontColorPrimary: fill(K.text), fontColorSecondary: fill(K.text),
      backColorPrimary: fill(K.panel), backColorSecondary: fill(K.panel), wordWrap: B(wrap), urlIcon: B(true),
    } }];
    for (const f of heat) {
      const q = qref(f);
      values.push({
        properties: { backColor: { solid: { color: { expr: { FillRule: {
          Input: { SelectRef: { ExpressionName: q } },
          FillRule: { linearGradient3: {
            min: heatStop(K.heat[0]), mid: heatStop(K.heat[1]), max: heatStop(K.heat[2]),
            nullColoringStrategy: { strategy: { Literal: { Value: "'noColor'" } } },
          } },
        } } } } } },
        selector: wildcard(q),
      });
    }
    const objects = {
      columnHeaders: [{ properties: {
        columnAdjustment: S('growToFit'), autoSizeColumnWidth: B(true), fontFamily: S(FONT), fontSize: D(11), bold: B(true),
        fontColor: fill(K.onBand), backColor: fill(K.band), alignment: S('Center'), wordWrap: B(true),
        outlineStyle: D(1), outlineColor: fill(K.accent), outlineWeight: D(3),
      } }],
      values,
      grid: [{ properties: Object.assign({
        gridHorizontal: B(true), gridHorizontalColor: fill(K.line), gridHorizontalWeight: D(1), gridVertical: B(false), rowPadding: D(4),
      }, image ? { imageWidth: D(image[0]), imageHeight: D(image[1]) } : {}) }],
      total: [{ properties: { totals: B(false) } }],
    };
    const widths = fields.filter(x => x.width).map(x => ({ properties: { value: D(x.width) }, selector: { metadata: qref(x.f) } }));
    if (widths.length) objects.columnWidth = widths;
    const v = vco({ title, subtitle, alt });
    v.stylePreset = [{ properties: { name: S('None') } }];
    const visual = {
      visualType: 'tableEx',
      query: { queryState: { Values: role(...fields.map(x => proj(x.f, x.label))) } },
      objects, visualContainerObjects: v, drillFilterOtherVisuals: true,
    };
    if (sort) visual.query.sortDefinition = { sort: sort.map(s => ({ field: s.f, direction: s.dir })), isDefaultSort: false };
    return container(name, pos, z, visual, filters);
  }

  return { kit, K, FONT, DISPLAY, G, region, slots, snap, vco, run, textBox, image, pageNavigator, resetButton, slicer, card, chart, combo, table };
}

module.exports = house;
module.exports.G = G;
