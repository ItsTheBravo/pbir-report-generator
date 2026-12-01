'use strict';
// Writes the three ExampleClient PBIR reports beside the Example Client (FIELD) semantic model:
//   Example Client (FIELD).Report               - the Example Client 2025 dashboard, rebuilt on Salesforce history + FIELD
//   Example Client - Image Recognition.Report  - share of shelf from the Salesforce image recognition, plus photo activity
//   Example Client (FIELD) - Remastered.Report  - the same dashboard in the AGENCY house layout, coloured by the ExampleClient brand kit
// Then checks that the remaster shows everything the dashboard shows (integrity.js); a failed check exits with code 1.
// Run: node main.js   (then: powerbi-report-author validate "<report folder>")
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { theme } = require('./theme');
const { buildTheme } = require('./theme_brand');
const { C, fill, D, guid } = require('./lib');
const { ASSETS } = require('./frame');

const ROOT = path.resolve(__dirname, '..', '..');
const MODEL = 'Example Client (FIELD)';
// Published model in Example Workspace; the Image Recognition report is a thin report bound to it
const WORKSPACE = 'Example Workspace';
const MODEL_ID = '00000000-0000-0000-0000-000000000000';
const BY_PATH = { byPath: { path: `../${MODEL}.SemanticModel` } };
const BY_CONNECTION = { byConnection: { connectionString: `Data Source="powerbi://api.powerbi.com/v1.0/myorg/${WORKSPACE}";initial catalog="${MODEL}";integrated security=ClaimsToken;semanticmodelid=${MODEL_ID}` } };
const ASSET_DIR = path.join(__dirname, 'assets');
const BASE_THEME = 'Fluent2-CY26SU10';
const VERSION_AT_IMPORT = { visual: '2.11.0', report: '3.4.0', page: '2.3.1' };
const PAGE_SCHEMA = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.1.0/schema.json';
const PAGES_SCHEMA = 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/pagesMetadata/1.1.0/schema.json';

// Files are written in place and stale ones pruned afterwards, rather than deleting whole folders first: VS Code and
// Defender read freshly written files, and a folder holding an open file cannot be removed on Windows.
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function retry(fn, what) {
  for (let i = 0; ; i++) {
    try { return fn(); } catch (e) {
      if (!['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'].includes(e.code) || i >= 20) throw new Error(`${what}: ${e.message}`);
      sleep(250 * (i + 1));
    }
  }
}
const written = new Set();
const write = (p, obj) => {
  retry(() => fs.mkdirSync(path.dirname(p), { recursive: true }), `create ${path.dirname(p)}`);
  const text = (typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2)) + '\n';
  retry(() => fs.writeFileSync(p, text, 'utf8'), `write ${p}`);
  written.add(path.resolve(p));
};
const copy = (from, to) => {
  retry(() => fs.mkdirSync(path.dirname(to), { recursive: true }), `create ${path.dirname(to)}`);
  retry(() => fs.copyFileSync(from, to), `copy ${to}`);
  written.add(path.resolve(to));
};
// Deletes files under dir that this run did not write, then any folders left empty (e.g. a visual that was removed)
function prune(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.resolve(dir, e.name);
    if (e.isDirectory()) {
      prune(p);
      if (fs.readdirSync(p).length === 0) retry(() => fs.rmdirSync(p), `remove ${p}`);
    } else if (!written.has(p)) {
      retry(() => fs.unlinkSync(p), `delete ${p}`);
    }
  }
}

function writeReport(name, pages, datasetReference, { theme: th = theme, themePrefix = 'ExampleClient', assets = Object.values(ASSETS), pageBackground = C.white } = {}) {
  const dir = path.join(ROOT, `${name}.Report`);
  const def = path.join(dir, 'definition');
  const reg = path.join(dir, 'StaticResources', 'RegisteredResources');
  const shared = path.join(dir, 'StaticResources', 'SharedResources', 'BaseThemes');

  // Theme file name carries a content hash so Desktop never serves a stale cached theme
  const themeFile = `${themePrefix}-${crypto.createHash('md5').update(JSON.stringify(th)).digest('hex').slice(0, 8)}.json`;
  write(path.join(reg, themeFile), Object.assign({}, th, { name: themeFile }));
  for (const f of assets) copy(path.join(ASSET_DIR, f), path.join(reg, f));
  copy(path.join(ASSET_DIR, `${BASE_THEME}.json`), path.join(shared, `${BASE_THEME}.json`));

  write(path.join(dir, '.platform'), {
    $schema: 'https://developer.microsoft.com/json-schemas/fabric/gitIntegration/platformProperties/2.0.0/schema.json',
    metadata: { type: 'Report', displayName: name },
    config: { version: '2.0', logicalId: guid(`example_client/report/${name}`) },
  });
  write(path.join(dir, 'definition.pbir'), {
    $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definitionProperties/2.0.0/schema.json',
    version: '4.0',
    datasetReference,
  });
  write(path.join(def, 'version.json'), {
    $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/versionMetadata/1.0.0/schema.json',
    version: '2.0.0',
  });
  write(path.join(def, 'report.json'), {
    $schema: 'https://developer.microsoft.com/json-schemas/fabric/item/report/definition/report/3.3.0/schema.json',
    themeCollection: {
      baseTheme: { name: BASE_THEME, reportVersionAtImport: VERSION_AT_IMPORT, type: 'SharedResources' },
      customTheme: { name: themeFile, reportVersionAtImport: VERSION_AT_IMPORT, type: 'RegisteredResources' },
    },
    resourcePackages: [
      { name: 'SharedResources', type: 'SharedResources', items: [{ name: BASE_THEME, path: `BaseThemes/${BASE_THEME}.json`, type: 'BaseTheme' }] },
      {
        name: 'RegisteredResources', type: 'RegisteredResources',
        items: [{ name: themeFile, path: themeFile, type: 'CustomTheme' }].concat(assets.map(f => ({ name: f, path: f, type: 'Image' }))),
      },
    ],
    // Filter pane starts collapsed: the sidebar slicers do the filtering
    objects: { outspacePane: [{ properties: { expanded: { expr: { Literal: { Value: 'false' } } } } }] },
    settings: {
      useStylableVisualContainerHeader: true,
      exportDataMode: 'AllowSummarized',
      defaultDrillFilterOtherVisuals: true,
      allowChangeFilterTypes: true,
      useEnhancedTooltips: true,
      useDefaultAggregateDisplayName: true,
    },
  });

  for (const p of pages) {
    const names = new Set(p.visuals.map(v => v.name));
    if (names.size !== p.visuals.length) throw new Error(`Duplicate visual names on ${p.displayName}`);
    const page = {
      $schema: PAGE_SCHEMA, name: p.id, displayName: p.displayName, displayOption: 'FitToPage', height: 1080, width: 1920,
      objects: {
        background: [{ properties: { color: fill(pageBackground), transparency: D(0) } }],
        outspace: [{ properties: { color: fill(pageBackground), transparency: D(0) } }],
      },
    };
    if (p.filters.length) page.filterConfig = { filters: p.filters };
    const pdir = path.join(def, 'pages', p.id);
    write(path.join(pdir, 'page.json'), page);
    for (const v of p.visuals) write(path.join(pdir, 'visuals', v.name, 'visual.json'), v);
    console.log(`${name} | ${p.displayName}: ${p.visuals.length} visuals -> ${p.id}`);
  }
  write(path.join(def, 'pages', 'pages.json'), { $schema: PAGES_SCHEMA, pageOrder: pages.map(p => p.id), activePageName: pages[0].id });
  // Remove pages, visuals, themes and images from earlier runs that this run no longer writes
  prune(path.join(def, 'pages'));
  prune(reg);

  write(path.join(ROOT, `${name}.pbip`), {
    $schema: 'https://developer.microsoft.com/json-schemas/fabric/pbip/pbipProperties/1.0.0/schema.json',
    version: '1.0',
    artifacts: [{ report: { path: `${name}.Report` } }],
    settings: { enableAutoRecovery: true },
  });
  return dir;
}

const dashboardPages = require('./pages_dashboard').pages();
writeReport('Example Client (FIELD)', dashboardPages, BY_PATH);
writeReport('Example Client - Image Recognition', require('./pages_recognition').pages(), BY_CONNECTION);
const remaster = require('./pages_remaster');
const remasterPages = remaster.pages();
// House layout, coloured by the client's brand kit: theme, theme file name, logos and page colour all come from the kit
writeReport('Example Client (FIELD) - Remastered', remasterPages, BY_CONNECTION, {
  theme: buildTheme(remaster.kit), themePrefix: remaster.kit.themeName, assets: Object.values(remaster.ASSETS), pageBackground: remaster.kit.colours.page,
});

const integrity = require('./integrity').check(dashboardPages, remasterPages, path.join(ROOT, `${MODEL}.SemanticModel`), remaster.ALLOWED_REMOVALS);
integrity.counts.forEach(c => console.log(`integrity | ${c}`));
integrity.removed.forEach(r => console.log(`integrity | ${r}`));
if (integrity.problems.length) {
  integrity.problems.forEach(p => console.error(`INTEGRITY FAIL | ${p}`));
  process.exitCode = 1;
} else {
  console.log('integrity | remaster matches the dashboard on every page; every bound field is in the model');
}

// Semantic model item metadata (kept beside the TMDL so the PBIP opens and syncs cleanly)
write(path.join(ROOT, `${MODEL}.SemanticModel`, '.platform'), {
  $schema: 'https://developer.microsoft.com/json-schemas/fabric/gitIntegration/platformProperties/2.0.0/schema.json',
  metadata: { type: 'SemanticModel', displayName: MODEL },
  config: { version: '2.0', logicalId: guid(`example_client/model/${MODEL}`) },
});
