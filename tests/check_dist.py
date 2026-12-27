"""Install both Python artifacts outside the source directory."""
import subprocess
import sys
import tempfile
import venv
from pathlib import Path

smoke = """
from importlib.metadata import version
from importlib.resources import files
from dash import Dash
import dashvis

assert version('dashvis') == dashvis.__version__
app = Dash(__name__)
app.layout = dashvis.DashNetwork(id='graph')
client = app.server.test_client()
assert client.get('/_dash-layout').status_code == 200
for asset in dashvis.DashNetwork._js_dist:
    path = asset['relative_package_path']
    assert files('dashvis').joinpath(path).read_bytes()
    assert client.get('/_dash-component-suites/dashvis/' + path).status_code == 200
"""
for pattern in ("*.whl", "*.tar.gz"):
    artifact, = Path("dist").resolve().glob(pattern)
    with tempfile.TemporaryDirectory() as directory:
        venv.create(directory, with_pip=True, symlinks=sys.platform != "win32")
        python = Path(directory) / ("Scripts/python.exe" if sys.platform == "win32" else "bin/python")
        subprocess.run([python, "-m", "pip", "install", "-q", str(artifact)], cwd=directory, check=True)
        subprocess.run([python, "-I", "-c", smoke], cwd=directory, check=True)
