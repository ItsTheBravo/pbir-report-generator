'use strict';
// Example brand kit. The house layout (house.js) takes every colour, font and logo from a kit like this one, so each
// client's dashboards wear the client's colours on the same layout. Copy this file to brands/<client>.js, change the
// palette, fonts and logos, and point pages_remaster.js at it. The colours below are invented.

const P = {
  black: '#111111', white: '#FFFFFF',
  blue: '#7FB3D5', pink: '#F5B7B1', yellow: '#F9E79F', purple: '#BB8FCE', gray: '#C8C8C8', brown: '#A9744F',
  darkBlue: '#1F3A5F', darkGray: '#444444', mediumGray: '#888888', lightGray: '#F0F0F0', green: '#58B368', red: '#D9534F',
  blueTint: '#E3EEF6',
};

module.exports = {
  name: 'ExampleClient',
  themeName: 'ExampleClientBrand',
  palette: P,
  fonts: {
    text: 'Segoe UI, sans-serif',
    display: 'Arial Black, sans-serif',
  },
  logos: { client: 'ExampleClientLogo-transparent.png' },
  // Colour roles the house layout uses
  colours: {
    page: P.lightGray,           // page canvas behind the panels
    panel: P.white,              // visual panels, slicer boxes, inactive tabs
    text: P.black,               // titles, values, data labels
    textSoft: P.darkGray,        // labels, subtitles, axis text, context lines
    line: P.gray,                // panel hairlines, slicer outlines, table row lines
    band: P.black,               // table header rows and the active page tab
    onBand: P.white,             // text on the band
    accent: P.blue,              // rule under the band, active-tab bar
    hover: P.blueTint,           // page tab under the pointer
    headlineText: P.darkBlue,    // each page's headline figure
    headlineFill: P.blue,        // bars and columns of each page's headline measure
    secondaryFill: P.pink,       // a second measure's columns
    rateLine: P.black,           // dotted rate lines
    markOutline: P.black,        // thin outline on pastel bars, which also keeps them visible on white
    heat: [P.white, P.blueTint, P.blue], // table shading, lowest to highest
  },
  dataColors: [P.blue, P.pink, P.yellow, P.purple, P.darkBlue, P.brown, P.green, P.mediumGray],
  // Theme sentiment colours
  semantic: { good: P.green, neutral: P.yellow, bad: P.red },
};
