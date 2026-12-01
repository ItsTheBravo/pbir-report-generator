# Power BI reports as code

A Node.js generator that writes complete Power BI reports (PBIR format) from code, a sample semantic model in TMDL, and a PowerShell script that publishes both to a Microsoft Fabric workspace through the REST API. This is an anonymised copy of a real work project: the client, retailers, workspace and products are placeholders, there are no IDs, real logos or data, and the brand kit is invented.

![A generated dashboard page: visits, completion and time in call, on synthetic data](docs/img/generated-coverage.png)

![A generated availability page: by product and by store at each store's latest visit](docs/img/generated-availability.png)

*Two pages of the generated dashboard, rendered in Power BI Desktop from synthetic data: 24 made-up stores, 8 products,
6 field agents and three months of visits. Make the same demo with `py scripts/make_demo_data.py`, open
`demo/Example Client (FIELD).pbip` and refresh. No figure comes from a client.*

## Approach

- **Generator** (`scripts/report-generator/`): `main.js` writes three reports beside the semantic model: a dashboard, an image-recognition report bound to the published model, and a "remastered" version of the dashboard in a house layout. Pages and visuals are described in code (`pages_*.js`, `visuals.js`, `lib.js`), so a model change means rerunning the generator rather than redrawing visuals by hand.
- **Brand kits** (`brands/example_client.js`, `house.js`, `theme_brand.js`): the house layout takes every colour, font and logo from a small brand kit, so each client's dashboards wear their own colours on the same layout. Copy the example kit to add a client.
- **Integrity check** (`integrity.js`): after generating, it checks that the remastered report shows everything the original dashboard shows (slicers, card measures, charts, tables) and that every bound field exists in the model. A failed check exits with code 1.
- **Semantic model** (`Example Client (FIELD).SemanticModel/`): TMDL for seven tables (Calendar, Store, Visit, Product, Product Check, Photo, Shelf Recognition), with documented measures, relationships and Power Query parameters and functions. The source connections are placeholders.
- **Publishing** (`scripts/publish.ps1`): creates a folder in a workspace, publishes the model and reports, moves strays in, and sets the refresh, using the Fabric and Power BI REST APIs with an Azure CLI sign-in.

## How to run

```powershell
node scripts\report-generator\main.js
```

The generator needs only Node. Logos and the filter-panel image come from `scripts/report-generator/assets` (generic placeholder PNGs; replace them with your own, named as in `frame.js`). To validate the output, use Microsoft's Power BI report authoring CLI (`powerbi-report-author validate "<report folder>"`). Publishing needs your own workspace, an Azure CLI login (`az login`) and your own model IDs.

## Guardrails

- Generated reports (`*.Report`) are excluded by `.gitignore`; they are rebuilt from code.
- No credentials in code: publishing uses the signed-in Azure CLI account.
- No client data, IDs, real logos or product names are included.

## What it proves

Treating BI deliverables as code: generated, consistent reports, a brand-kit abstraction, an automated integrity check, and scripted deployment to Fabric.

## Third-party

`scripts/report-generator/assets/Fluent2-CY26SU10.json` is Microsoft's base report theme from the powerbi-desktop-samples repository (MIT licence).
