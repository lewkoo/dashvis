import importlib
import re
from contextlib import contextmanager
from pathlib import Path
from threading import Thread

import dash
import pytest
from dash import Input, Output, dcc, html
from playwright.sync_api import sync_playwright, expect
from werkzeug.serving import make_server

from dashvis import DashNetwork


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        yield browser
        browser.close()


@contextmanager
def app_page(browser, app):
    server = make_server("127.0.0.1", 0, app.server, threaded=True)
    thread = Thread(target=lambda: server.serve_forever(poll_interval=0.05))
    thread.start()
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
    try:
        page.goto(f"http://127.0.0.1:{server.server_port}")
        expect(page.locator("canvas").first).to_be_visible()
        yield page
        assert not errors, errors
    finally:
        page.close()
        server.shutdown()
        thread.join()
        server.server_close()


examples = ["usage"] + [f"usage_examples.{p.stem}" for p in sorted(Path("usage_examples").glob("[0-9]*.py"))]


@pytest.mark.parametrize("module", examples)
def test_examples(browser, module):
    with app_page(browser, importlib.import_module(module).app) as page:
        canvas = page.locator("canvas").first
        assert canvas.evaluate("el => el.width > 0 && el.height > 0")
        canvas.click()
        if module in ("usage", "usage_examples.01_network_data"):
            page.fill("#network-data-input", '{"nodes":[{"id":17,"label":"Updated"}],"edges":[]}')
            expect(page.locator("#network-data-output")).to_have_value(re.compile("Updated"))


@pytest.mark.parametrize("number,button,output,pattern", [
    ("07", "canvasToDom_button", "x_output", r"^-?\d"),
    ("07", "domToCanvas_button", "y_output", r"^-?\d"),
    ("08", "findNode_button", "search_results", "1"),
    ("10", "getPosition_button", "results", '"x"'),
    ("12", "getSelection_button", "data-output", '"nodes"'),
    ("13", "getViewPosition_button", "data-output", '"x"'),
])
def test_controls(browser, number, button, output, pattern):
    module = next(name for name in examples if f".{number}_" in name)
    with app_page(browser, importlib.import_module(module).app) as page:
        if number == "10":
            page.fill("#node_ids_input", "1")
        page.click("#" + button)
        result = expect(page.locator("#" + output))
        if number == "07":
            result.to_have_text(re.compile(pattern))
        else:
            result.to_have_value(re.compile(pattern))


def test_named_callback_in_browser(browser):
    app = dash.Dash(__name__)
    app.index_string = app.index_string.replace(
        "{%renderer%}",
        "<script>window.dashvisCallbacks = {count: () => document.title = 'Clicked'}</script>{%renderer%}",
    )
    app.layout = DashNetwork(id="network", style={"height": "300px"},
                             on={"event_name": "click", "callback": "count"})
    with app_page(browser, app) as page:
        page.locator("canvas").click()
        expect(page).to_have_title("Clicked")


def test_pages(browser):
    app = dash.Dash(__name__, use_pages=True, pages_folder="")
    dash.register_page("graphs", path="/", layout=html.Div([
        DashNetwork(id=name, style={"height": "200px"}, enableHciEvents=["click"])
        for name in ("left", "right")
    ]))
    dash.register_page("other", path="/other", layout=html.P("Other page"))
    app.layout = html.Div([dcc.Link("Home", href="/"), dcc.Link("Other", href="/other"),
                           html.Div(id="clicked"), dash.page_container])

    @app.callback(Output("clicked", "children"), Input("left", "click"), prevent_initial_call=True)
    def clicked(event):
        return "Left clicked"

    with app_page(browser, app) as page:
        for _ in range(3):
            expect(page.locator("canvas")).to_have_count(2)
            page.locator("#left canvas").click()
            expect(page.locator("#clicked")).to_have_text("Left clicked")
            page.get_by_role("link", name="Other").click()
            expect(page.locator("canvas")).to_have_count(0)
            page.get_by_role("link", name="Home").click()
            expect(page.locator("canvas")).to_have_count(2)
