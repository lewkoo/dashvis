"""Dash bindings for vis-network."""

from importlib.resources import files
import json

from ._imports_ import DashNetwork

__all__ = ["DashNetwork"]
__version__ = json.loads(files(__name__).joinpath("package-info.json").read_text(encoding="utf8"))["version"]

_js_dist = [
    {
        "relative_package_path": name,
        "external_url": f"https://unpkg.com/dashvis@{__version__}/dashvis/{name}",
        "namespace": "dashvis",
        "dynamic": name.endswith(".map"),
    }
    for name in ("dashvis.min.js", "dashvis.min.js.map")
]
_css_dist = []
DashNetwork._js_dist = _js_dist
DashNetwork._css_dist = _css_dist
