# Power BI reports as code

[![CI](https://github.com/ItsTheBravo/pbir-report-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/ItsTheBravo/pbir-report-generator/actions/workflows/ci.yml) [![Runs from a clean clone](https://github.com/ItsTheBravo/pbir-report-generator/actions/workflows/run-from-clone.yml/badge.svg)](https://github.com/ItsTheBravo/pbir-report-generator/actions/workflows/run-from-clone.yml)

**The problem.** Building each client's Power BI dashboard by hand, page by page, is slow and drifts: every copy needs the same layout in a different client's colours, and a change to the model means redrawing visuals. Here the reports are written by code, checked for anything lost, and published by a script.

A Node.js generator that writes complete Power BI reports (PBIR format) from code, a sample semantic model in TMDL, and a PowerShell script that publishes both to a Microsoft Fabric workspace through the REST API. This is an anonymised copy of a real work project: the client, retailers, workspace and products are placeholders, there are no IDs, real logos or data, and the brand kit is invented.

![From brand kit and model to generated, checked and published reports](docs/architecture.svg)

![A generated dashboard page: visits, completion and time in call, on synthetic data](docs/img/generated-coverage.png)

*The generated Coverage page: completed visits and completion rate by month, and average time in call, beside the page's slicers.*

![A generated availability page: by product and by store at each store's latest visit](docs/img/generated-availability.png)

*The generated Availability page: each product's availability at each store's most recent visit, with the store list behind it.*

Both pages were rendered in Power BI Desktop from synthetic data: 24 made-up stores, 8 products, 6 field agents and
three months of visits. Make the same demo with `scripts/make_demo_data.py` (see How to run it), open
`demo/Example Client (FIELD).pbip` and refresh. No figure comes from a client.

## Approach

- **Generator** (`scripts/report-generator/`): `main.js` writes three reports beside the semantic model: a dashboard, an image-recognition report bound to the published model, and a "remastered" version of the dashboard in a house layout. Pages and visuals are described in code (`pages_*.js`, `visuals.js`, `lib.js`), so a model change means rerunning the generator rather than redrawing visuals by hand.
- **Brand kits** (`brands/example_client.js`, `house.js`, `theme_brand.js`): the house layout takes every colour, font and logo from a small brand kit, so each client's dashboards wear their own colours on the same layout. Copy the example kit to add a client.
- **Integrity check** (`integrity.js`): after generating, it checks that the remastered report shows everything the original dashboard shows (slicers, card measures, charts, tables) and that every bound field exists in the model. A failed check exits with code 1.
- **Semantic model** (`Example Client (FIELD).SemanticModel/`): TMDL for seven tables (Calendar, Store, Visit, Product, Product Check, Photo, Shelf Recognition), with documented measures, relationships and Power Query parameters and functions. The source connections are placeholders.
- **Publishing** (`scripts/publish.ps1`): creates a folder in a workspace, publishes the model and reports, moves strays in, and sets the refresh, using the Fabric and Power BI REST APIs with an Azure CLI sign-in.

## How it was tested

- **On every push and pull request (CI):** the generator writes all three reports and runs the integrity check, which exits 1 if the remastered report has lost a slicer, card, chart or table, or binds a field the model doesn't have. Every generated JSON file must then parse, and Microsoft's PBIR validator (`@microsoft/powerbi-report-authoring-cli` 0.5.0) must report no errors for each report.
- **By hand, 4 Dec 2026:** the same validator on this machine gave 0 errors for all three reports.
- **In Power BI Desktop:** the synthetic demo copy opens and refreshes; the screenshots above come from it.

## How to run it

You need Git and Node.js 22 (Python 3.12 only for the optional demo data; Power BI Desktop, on Windows, only to open the reports).

**Windows (PowerShell)**
```powershell
git clone https://github.com/ItsTheBravo/pbir-report-generator.git
cd pbir-report-generator
node scripts/report-generator/main.js
py -3.12 scripts/make_demo_data.py        # optional: demo/ with synthetic data, ready to open and refresh
```

**macOS**
```bash
git clone https://github.com/ItsTheBravo/pbir-report-generator.git
cd pbir-report-generator
node scripts/report-generator/main.js
python3.12 scripts/make_demo_data.py      # optional: the same demo folder
```

The generator writes the three `.Report` folders beside the model and prints the integrity check's result. Logos and the filter-panel image come from `scripts/report-generator/assets` (generic placeholder PNGs; replace them with your own, named as in `frame.js`). Publishing (`scripts/publish.ps1`) needs your own workspace, an Azure CLI login (`az login`) and your own model IDs. The `run-from-clone` workflow runs the generator from a fresh checkout on Windows and macOS.

## Guardrails

- Generated reports (`*.Report`) are excluded by `.gitignore`; they are rebuilt from code.
- No credentials in code: publishing uses the signed-in Azure CLI account.
- No client data, IDs, real logos or product names are included.

## What I would do next

- Generate the semantic model from one schema as well, as the KPI hub does, so the model and the reports can't drift apart.
- Publish every version to a development workspace from CI with a service principal, and keep production for signed-off releases.
- Screenshot each generated page in CI and compare it with the last approved image, to catch layout changes the JSON checks can't see.

## What this proves

- BI deliverables as code: three complete Power BI reports from one definition, so a model change is a rerun rather than a redraw.
- A brand-kit abstraction: one house layout that takes each client's colours, fonts and logos from a small kit.
- Automated quality gates before anything is published: an integrity check against the model and Microsoft's PBIR validator, both in CI.

## Third-party

`scripts/report-generator/assets/Fluent2-CY26SU10.json` is Microsoft's base report theme from the powerbi-desktop-samples repository (MIT licence).

Built with GitHub Copilot and Claude Code.
