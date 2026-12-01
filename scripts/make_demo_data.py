"""A demo copy of the project on synthetic data, so the generated reports can be opened and refreshed anywhere.

    py scripts/make_demo_data.py            # writes demo/: the project, its generated reports, synthetic CSVs
    py scripts/make_demo_data.py <folder>

It copies the project, runs the generator, writes consistent made-up data (24 stores, 8 products, 6 field agents,
three months of visits, checks and photo recognitions) and points every table of the copy's model at those CSVs. Open
demo/Example Client (FIELD).pbip in Power BI Desktop and select Refresh. The screenshots in docs/img were made this way.
"""
import csv
import random
import re
import shutil
import subprocess
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

project = Path(__file__).resolve().parents[1]
work = Path(sys.argv[1]) if len(sys.argv) > 1 else project / "demo"
if work.exists():
    shutil.rmtree(work)
shutil.copytree(project, work, ignore=shutil.ignore_patterns(".git", "demo", "node_modules"))
node = shutil.which("node") or "node"
run = subprocess.run([node, str(work / "scripts" / "report-generator" / "main.js")], cwd=work, capture_output=True,
                     text=True)
print("generator:", run.returncode, (run.stdout + run.stderr).strip()[-400:])
data = work / "synthetic"
data.mkdir()
rng = random.Random(5)

stores = []
for n in range(1, 25):
    stores.append({"Store ID": f"S{n:03d}", "Store": f"Store {n:03d}", "Fascia": rng.choice(["Fascia A", "Fascia B", "Fascia C"]),
                   "Channel": rng.choice(["Convenience", "Grocery"]), "Town": f"Town {rng.randint(1, 6)}",
                   "County": f"County {rng.randint(1, 3)}", "On Call File": rng.choice(["Yes", "Yes", "No"])})
products = [{"Product Key": f"P{n:02d}", "Product": f"Product {chr(64 + n)}", "Sort Order": n} for n in range(1, 9)]
start, end = date(2026, 9, 1), date(2026, 11, 30)
calendar, day = [], start
while day <= end:
    monday = day - timedelta(days=day.weekday())
    calendar.append({"Date": day.isoformat(), "Year": day.year, "Month Number": day.month, "Month": day.strftime("%B"),
                     "Month Year": day.strftime("%b %Y"), "Month Year Sort": day.year * 100 + day.month,
                     "Week Commencing": monday.isoformat()})
    day += timedelta(days=1)
visits, checks, photos, recognition = [], [], [], []
agents = [f"Agent {letter}" for letter in "ABCDEF"]
latest: dict[str, str] = {}
for n in range(1, 421):
    store = rng.choice(stores)
    visit_day = start + timedelta(days=rng.randint(0, (end - start).days))
    if visit_day.weekday() >= 5:
        visit_day -= timedelta(days=2)
    begin = datetime.combine(visit_day, datetime.min.time()) + timedelta(hours=rng.randint(8, 16), minutes=rng.randint(0, 59))
    completed = int(rng.random() < 0.88)
    outcome = "Completed" if completed else rng.choice(["Store closed", "No access", "Manager unavailable"])
    visit = {"Visit ID": f"V{n:04d}", "Visit Ref": f"R{n:04d}", "Source": "App", "Campaign": rng.choice(["Campaign 1", "Campaign 2"]),
             "Store ID": store["Store ID"], "Field Agent": rng.choice(agents), "Visit Start": begin.isoformat(sep=" "),
             "Visit Date": visit_day.isoformat(), "Completed": completed, "Attempted": 1, "Outcome": outcome,
             "In Call Minutes": rng.randint(12, 55) if completed else rng.randint(1, 5),
             "Reason Not Completed": "" if completed else outcome, "Latest Visit": "No"}
    visits.append(visit)
    if store["Store ID"] not in latest or visits[int(latest[store["Store ID"]][1:]) - 1]["Visit Start"] < visit["Visit Start"]:
        latest[store["Store ID"]] = visit["Visit ID"]
    if completed:
        for product in products:
            if rng.random() < 0.8:
                on_sale = int(rng.random() < 0.82)
                checks.append({"Visit ID": visit["Visit ID"], "Product Key": product["Product Key"], "On Sale": on_sale,
                               "Facings": rng.randint(1, 6) if on_sale else 0, "Cases": rng.randint(0, 4)})
        for _ in range(rng.randint(0, 2)):
            pid = f"PH{len(photos) + 1:04d}"
            found = {p["Product Key"]: rng.randint(0, 5) for p in products if rng.random() < 0.6}
            photos.append({"Photo ID": pid, "Visit ID": visit["Visit ID"], "Question": "Shelf photo",
                           "Photo Type": rng.choice(["Shelf", "Display"]), "Source": "App", "Thumbnail": "", "Image Link": "",
                           "All Facings": sum(found.values()) + rng.randint(0, 6), "Recognised": "Yes" if found else "No"})
            recognition += [{"Photo ID": pid, "Product Key": key, "Facings Found": value} for key, value in found.items()]
for visit in visits:
    if latest.get(visit["Store ID"]) == visit["Visit ID"]:
        visit["Latest Visit"] = "Yes"
tables = {"Store": stores, "Product": products, "Calendar": calendar, "Visit": visits, "Product Check": checks,
          "Photo": photos, "Shelf Recognition": recognition}
tables_dir = work / "Example Client (FIELD).SemanticModel" / "definition" / "tables"


def model_columns(path: Path) -> list[list[str]]:
    """[display name, data type, source column] for each imported column of a table's TMDL."""
    columns, current = [], None
    for line in path.read_text(encoding="utf-8").splitlines():
        found = re.match(r"^\tcolumn\s+(.+?)\s*$", line)
        if found:
            name = found.group(1).strip().strip("'")
            current = [name, "string", name]
            columns.append(current)
        elif current and re.match(r"^\t\tdataType:\s*(\w+)", line):
            current[1] = re.match(r"^\t\tdataType:\s*(\w+)", line).group(1)
        elif current and re.match(r"^\t\tsourceColumn:\s*(.+?)\s*$", line):
            current[2] = re.match(r"^\t\tsourceColumn:\s*(.+?)\s*$", line).group(1).strip().strip("'")
        elif re.match(r"^\t\S", line):
            current = None
    return columns


for name, rows in tables.items():
    source_of = {display: source for display, _, source in model_columns(tables_dir / f"{name}.tmdl")}
    with (data / f"{name}.csv").open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, [source_of.get(key, key) for key in rows[0]])
        writer.writeheader()
        writer.writerows({source_of.get(key, key): value for key, value in row.items()} for row in rows)

M_TYPE = {"string": "type text", "int64": "Int64.Type", "dateTime": "type datetime", "double": "type number",
          "boolean": "type logical", "decimal": "Currency.Type"}
for path in tables_dir.glob("*.tmdl"):
    lines = path.read_text(encoding="utf-8").splitlines()
    columns = model_columns(path)
    start_at = next(i for i, line in enumerate(lines) if line.startswith("\tpartition "))
    stop_at = next((i for i in range(start_at + 1, len(lines)) if re.match(r"^\t\S", lines[i])), len(lines))
    typed = ", ".join(f'{{"{source}", {M_TYPE.get(kind, "type text")}}}' for _, kind, source in columns)
    csv_path = str(data / f"{path.stem}.csv").replace('"', '""')
    partition = [lines[start_at].split("=")[0].rstrip() + " = m", "\t\tmode: import", "\t\tsource =", "\t\t\t\tlet",
                 f'\t\t\t\t    Source = Csv.Document(File.Contents("{csv_path}"), [Delimiter = ",", Encoding = 65001, QuoteStyle = QuoteStyle.Csv]),',
                 "\t\t\t\t    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),",
                 f'\t\t\t\t    Typed = Table.TransformColumnTypes(Headers, {{{typed}}}, "en-US")', "\t\t\t\tin", "\t\t\t\t    Typed", ""]
    path.write_text("\n".join(lines[:start_at] + partition + lines[stop_at:]) + "\n", encoding="utf-8")
print("synthetic rows:", {name: len(rows) for name, rows in tables.items()})
print("reports:", [p.name for p in work.glob("*.Report")])
