'use strict';
// Power BI theme for a house-layout dashboard, built from the client's brand kit (brands/<client>.js): the kit's
// palette, fonts and page colour, with the assets/base.json safeguards (textbox and card padding, table grow-to-fit).
// Visual headers stay on so charts and tables keep focus mode and export.

function buildTheme(kit) {
  const K = kit.colours;
  const FONT = kit.fonts.text;
  const solid = c => ({ solid: { color: c } });
  const table = {
    '*': {
      columnHeaders: [{ autoSizeColumnWidth: true, columnAdjustment: 'growToFit', backColor: solid(K.band), fontColor: solid(K.onBand), bold: true, fontFamily: FONT }],
      values: [{ backColorPrimary: solid(K.panel), backColorSecondary: solid(K.panel), fontColorPrimary: solid(K.text), fontColorSecondary: solid(K.text), fontFamily: FONT }],
    },
  };
  return {
    $schema: 'https://raw.githubusercontent.com/microsoft/powerbi-desktop-samples/main/Report%20Theme%20JSON%20Schema/reportThemeSchema-2.153.json',
    name: kit.themeName,
    dataColors: kit.dataColors,
    good: kit.semantic.good, neutral: kit.semantic.neutral, bad: kit.semantic.bad,
    maximum: K.heat[2], center: K.heat[1], minimum: K.heat[0], null: K.line,
    foreground: K.text, foregroundNeutralSecondary: K.textSoft, foregroundNeutralTertiary: K.line,
    background: K.panel, backgroundLight: K.page, backgroundNeutral: K.line, tableAccent: K.accent,
    hyperlink: K.headlineText, visitedHyperlink: K.textSoft,
    textClasses: {
      callout: { fontSize: 26, fontFace: FONT, color: K.text },
      largeTitle: { fontSize: 20, fontFace: kit.fonts.display, color: K.text },
      title: { fontSize: 13, fontFace: FONT, color: K.text },
      header: { fontSize: 11, fontFace: FONT, color: K.text },
      label: { fontSize: 11, fontFace: FONT, color: K.textSoft },
    },
    visualStyles: {
      '*': {
        '*': {
          border: [{ show: true, color: solid(K.line), radius: 4 }],
          dropShadow: [{ show: false }],
          padding: [{ top: 8, bottom: 8, left: 8, right: 8 }],
          title: [{ fontFamily: FONT, fontSize: 13, bold: true, fontColor: solid(K.text) }],
          subTitle: [{ fontFamily: FONT, fontSize: 11, fontColor: solid(K.textSoft) }],
          categoryAxis: [{ gridlineStyle: 'dotted', gridlineColor: solid(K.line) }],
          valueAxis: [{ gridlineStyle: 'dotted', gridlineColor: solid(K.line) }],
        },
      },
      page: { '*': { background: [{ color: solid(K.page), transparency: 0 }], outspace: [{ color: solid(K.page), transparency: 0 }] } },
      tableEx: table,
      pivotTable: table,
      cardVisual: {
        '*': {
          value: [{ bold: true, $id: 'default' }],
          label: [{ show: true, $id: 'default' }],
          cardCalloutArea: [{ paddingUniform: 0 }],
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
      slicer: {
        '*': {
          header: [{ fontFamily: FONT, textSize: 10, bold: true, fontColor: solid(K.textSoft), outlineStyle: 0 }],
          items: [{ fontFamily: FONT, textSize: 11, fontColor: solid(K.text), outlineStyle: 0, padding: 2 }],
          date: [{ fontFamily: FONT, textSize: 11, fontColor: solid(K.text) }],
        },
      },
      lineChart: {
        '*': {
          lineStyles: [{ strokeWidth: 2, lineChartType: 'linear', areaShow: false }],
          labels: [{ show: false }],
        },
      },
    },
  };
}

module.exports = { buildTheme };
