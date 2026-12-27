"""Generate the README badge from the last component test run."""
import json
from pathlib import Path

total = json.loads(Path("coverage/coverage-summary.json").read_text())["total"]
badge = {
    "schemaVersion": 1,
    "label": "JS coverage",
    "message": f"{total['lines']['pct']}% lines / {total['branches']['pct']}% branches",
    "color": "brightgreen",
}
Path(".github/coverage.json").write_text(json.dumps(badge) + "\n")

python = json.loads(Path("coverage.json").read_text())["totals"]
if python["percent_statements_covered"] < 90 or python["percent_branches_covered"] < 85:
    raise SystemExit("Python coverage below the required 90% lines / 85% branches")
