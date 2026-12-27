import json
import subprocess
import sys
import tomllib
from pathlib import Path

import pytest

import dashvis
from dashvis.stylesheets import VIS_NETWORK_STYLESHEET


def test_versions():
    version = tomllib.loads(Path("pyproject.toml").read_text())["project"]["version"]
    assert dashvis.__version__ == version == json.loads(Path("package.json").read_text())["version"]
    installed = json.loads(Path("node_modules/vis-network/package.json").read_text())["version"]
    assert f"vis-network@{installed}/" in VIS_NETWORK_STYLESHEET


def test_omitted_coordinates_are_serializable():
    props = dashvis.DashNetwork(id="network").to_plotly_json()["props"]
    assert json.loads(json.dumps(props)) == {"id": "network"}


def test_npm_assets():
    npm = "npm.cmd" if sys.platform == "win32" else "npm"
    result = subprocess.check_output([npm, "pack", "--dry-run", "--json"])
    files = {entry["path"] for entry in json.loads(result)[0]["files"]}
    for resource in dashvis.DashNetwork._js_dist:
        path = "dashvis/" + resource["relative_package_path"]
        assert path in files
        assert resource["external_url"] == f"https://unpkg.com/dashvis@{dashvis.__version__}/{path}"
    assert not any(path.startswith(("tests/", "src/", ".venv/")) for path in files)


@pytest.mark.parametrize("wrapper,folder", [("R/dashNetwork.R", "inst/deps"), ("src/jl/dashnetwork.jl", "deps")])
def test_generated_bindings(wrapper, folder):
    assert Path(wrapper).stat().st_size
    for name in ("dashvis.min.js", "dashvis.min.js.map"):
        assert (Path(folder) / name).read_bytes() == (Path("dashvis") / name).read_bytes()
