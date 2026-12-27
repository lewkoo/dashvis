# Dashvis

[![CI](https://github.com/lewkoo/dashvis/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/lewkoo/dashvis/actions/workflows/ci.yml)
[![Component coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Flewkoo%2Fdashvis%2Fmain%2F.github%2Fcoverage.json)](https://github.com/lewkoo/dashvis/blob/0.2.0/.github/coverage.json)
[![PyPI](https://img.shields.io/pypi/v/dashvis)](https://pypi.org/project/dashvis/)
[![npm](https://img.shields.io/npm/v/dashvis)](https://www.npmjs.com/package/dashvis)
[![License](https://img.shields.io/npm/l/dashvis)](https://github.com/lewkoo/dashvis/blob/0.2.0/LICENSE)

Dashvis brings [vis-network](https://visjs.github.io/vis-network/docs/network/) to Plotly Dash. Draw graphs from Python, listen to browser events, and control a live network from Dash callbacks.

**Dashvis 0.2.0** targets Python 3.11–3.14 and Dash 4.5.2 or later in the 4.x series. The registry badges show published versions. Read the [migration guide](https://github.com/lewkoo/dashvis/blob/0.2.0/MIGRATION.md) before upgrading an existing app.

## Install

```sh
python -m pip install dashvis==0.2.0
```

Dash serves the bundled JavaScript locally by default. Node.js is only needed to build from source.

## Install from this checkout

Use Node.js 24 and an activated Python virtual environment. On Windows activate with `.venv\Scripts\Activate.ps1`.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
npm ci --ignore-scripts
npm run build
python -m pip install .
python usage.py
```

Open http://127.0.0.1:8050 and edit the network data. The Python distribution contains the browser bundle. Installed apps only need Python and Dash.

## Quick start

```python
from dash import Dash, Input, Output, html
from dashvis import DashNetwork

app = Dash(__name__)
app.layout = html.Div([
    DashNetwork(
        id="graph",
        style={"height": "400px"},
        data={
            "nodes": [{"id": 1, "label": "Kyiv"}, {"id": 2, "label": "Lviv"}],
            "edges": [{"id": "route", "from": 1, "to": 2}],
        },
        enableHciEvents=["select"],
    ),
    html.Pre(id="selection"),
])

@app.callback(Output("selection", "children"), Input("graph", "select"))
def selection(event):
    return str((event or {}).get("nodes", []))

if __name__ == "__main__":
    app.run()
```

Use stable node and edge IDs to preserve identity across updates. For navigation and manipulation controls, serve the matching vis-network CSS from your app's assets folder or pass `external_stylesheets=[VIS_NETWORK_STYLESHEET]` to Dash after importing the constant from `dashvis.stylesheets`. Keep local script serving enabled for unpublished builds.

## API and examples

Run examples as modules from the repository root, for example `python -m usage_examples.08_clustering`. Use `help(DashNetwork)` for the full generated property reference.

| Examples in [usage_examples](https://github.com/lewkoo/dashvis/tree/0.2.0/usage_examples) | What to try |
| --- | --- |
| 01–02 | Replace data, configure layout and inspect options |
| 03–05 | Subscribe to browser, physics and drawing events |
| 06 | Register, remove or run a named listener once |
| 07 | Resize the graph and convert DOM and canvas coordinates |
| 08–09 | Cluster nodes and edit the network |
| 10–11 | Query positions and connections, move nodes and control simulation |
| 12–13 | Select nodes and edges, focus, move and fit the viewport |

Set an event group to `True` for all its events or pass a list of event names. Use command properties as Dash outputs. Boolean actions reset after execution. Read query results from the same property under `result`. Coordinate conversions return an x/y pair directly.

[Contributing](https://github.com/lewkoo/dashvis/blob/0.2.0/CONTRIBUTING.md) · [Security](https://github.com/lewkoo/dashvis/blob/0.2.0/SECURITY.md) · [Changes](https://github.com/lewkoo/dashvis/blob/0.2.0/CHANGELOG.md) · [MIT](https://github.com/lewkoo/dashvis/blob/0.2.0/LICENSE) or [Apache 2.0](https://github.com/lewkoo/dashvis/blob/0.2.0/LICENSE-APACHE-2.0)
