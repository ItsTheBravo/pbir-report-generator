'use strict';
// ExampleClient report theme: ExampleClient blue, pink, yellow and teal on white, Segoe UI throughout
const { C, FONT, FONT_SB } = require('./lib');

const solid = c => ({ solid: { color: c } });
const chartDefaults = legendShow => ({
  '*': {
    labels: [{ show: true, fontSize: 11, color: solid(C.ink) }],
    valueAxis: [{ show: false, gridlineShow: false, showAxisTitle: false }],
    categoryAxis: [{ show: true, fontSize: 11, labelColor: solid(C.ink), showAxisTitle: false, gridlineShow: false }],
    dataPoint: [{ borderShow: false }],
    legend: [{ show: legendShow, fontSize: 11, labelColor: solid(C.ink) }],
  },
});
const tableDefaults = {
  '*': {
    columnHeaders: [{ autoSizeColumnWidth: true, columnAdjustment: 'growToFit', backColor: solid(C.blue), fontColor: solid(C.ink), bold: false, fontFamily: FONT }],
    values: [{ backColorPrimary: solid(C.white), backColorSecondary: solid(C.white), fontColorPrimary: solid(C.ink), fontColorSecondary: solid(C.ink) }],
    grid: [{ gridHorizontalColor: solid(C.border), gridVertical: false }],
  },
};

const theme = {
  $schema: 'https://raw.githubusercontent.com/microsoft/powerbi-desktop-samples/main/Report%20Theme%20JSON%20Schema/reportThemeSchema-2.153.json',
  name: 'ExampleClient',
  dataColors: [C.blue, C.hotPink, C.teal, C.yellow, C.grey3, C.pink, C.teal2, C.grey2],
  foreground: C.ink,
  foregroundNeutralSecondary: C.grey,
  foregroundNeutralTertiary: C.grey2,
  background: C.white,
  backgroundLight: C.panel,
  backgroundNeutral: C.border,
  tableAccent: C.blue,
  hyperlink: C.teal,
  visitedHyperlink: C.teal2,
  good: C.teal,
  neutral: C.blue,
  bad: C.hotPink,
  maximum: C.teal,
  center: C.blue,
  minimum: C.white,
  null: C.white,
  textClasses: {
    callout: { fontSize: 40, fontFace: FONT, color: C.ink },
    title: { fontSize: 16, fontFace: FONT, color: C.black },
    header: { fontSize: 12, fontFace: FONT_SB, color: C.ink },
    label: { fontSize: 11, fontFace: FONT, color: C.ink },
  },
  visualStyles: {
    '*': {
      '*': {
        border: [{ show: false }],
        background: [{ show: true, color: solid(C.panel), transparency: 0 }],
        dropShadow: [{ show: false }],
        padding: [{ top: 8, bottom: 8, left: 8, right: 8 }],
        title: [{ fontColor: solid(C.black), fontSize: 16, fontFamily: FONT, alignment: 'center' }],
        subTitle: [{ fontColor: solid(C.grey), fontSize: 10, fontFamily: FONT }],
      },
    },
    page: {
      '*': {
        background: [{ color: solid(C.white), transparency: 0 }],
        outspace: [{ color: solid(C.white), transparency: 0 }],
      },
    },
    tableEx: tableDefaults,
    pivotTable: tableDefaults,
    cardVisual: {
      '*': {
        value: [{ bold: false, $id: 'default' }],
        label: [{ show: true, $id: 'default' }],
        title: [{ show: false }],
      },
    },
    textbox: {
      '*': {
        padding: [{ top: 0, bottom: 0, left: 0, right: 0 }],
        background: [{ show: false }],
        border: [{ show: false }],
      },
    },
    clusteredBarChart: chartDefaults(true),
    clusteredColumnChart: chartDefaults(true),
    lineClusteredColumnComboChart: chartDefaults(true),
    lineChart: {
      '*': {
        lineStyles: [{ strokeWidth: 3, lineChartType: 'linear', areaShow: false }],
        labels: [{ show: true, fontSize: 10, color: solid(C.ink) }],
        categoryAxis: [{ show: true, fontSize: 11, labelColor: solid(C.ink), showAxisTitle: false, gridlineShow: false }],
        valueAxis: [{ show: true, fontSize: 10, labelColor: solid(C.grey), showAxisTitle: false, gridlineStyle: 'dotted', gridlineColor: solid(C.border) }],
        legend: [{ show: true, fontSize: 11, labelColor: solid(C.ink) }],
      },
    },
    slicer: {
      '*': {
        header: [{ fontFamily: FONT, textSize: 12, outlineStyle: 0 }],
        items: [{ fontFamily: FONT, textSize: 11, outlineStyle: 0, padding: 4 }],
        date: [{ fontFamily: FONT, textSize: 11 }],
      },
    },
  },
};

module.exports = { theme };
