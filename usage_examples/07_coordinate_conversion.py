from pathlib import Path
import dash
from dash import State
from dash import dcc
from dash import html
from dash.dependencies import Input
from dash.dependencies import Output
from dashvis import DashNetwork

from usage_examples._common import default_options_

app = dash.Dash(__name__, assets_folder=str(Path(__file__).resolve().parents[1] / "assets"),
                suppress_callback_exceptions=True)

network = DashNetwork(
    id='network',
    style={'height': '400px'},
    options=default_options_,
    enableHciEvents=False,
    enablePhysicsEvents=False,
    enableOtherEvents=False
)

app.layout = html.Div([
    html.Header(
        "This demo shows how one can resize the network and "
        "convert coordinates between its internal coordinate system and the DOM."),
    network,
    html.Br(),
    html.Div([
        html.H4("Resize network:"),
        html.Div([
            html.A("Width: "),
            dcc.Input(id='width-input', value=500, type='number', placeholder="Width"),
        ]),
        html.Div([
            html.A("Height: "),
            dcc.Input(id='height-input', value=500, type='number', placeholder="Height"),
        ]),
        html.Button("Resize", id="resize-button"),
        html.H4("Coordinate conversion:"),
        html.H5("Inputs:"),
        html.Div([
            html.A("X: "),
            dcc.Input(id='x_input', value=100, type='number', placeholder="X"),
        ]),
        html.Div([
            html.A("Y: "),
            dcc.Input(id='y_input', value=100, type='number', placeholder="Y"),
        ]),
        html.Button("Canvas to DOM", id="canvasToDom_button"),
        html.Button("DOM to Canvas", id="domToCanvas_button"),
        html.H5("Latest results:"),
        html.Div([
            html.A("X: "),
            html.A(id='x_output')
        ]),
        html.Div([
            html.A("Y: "),
            html.A(id='y_output')
        ]),
    ]),
])


# noinspection PyUnusedLocal
@app.callback(
    [Output('network', 'canvasToDOM'),
     Output('network', 'DOMtoCanvas')],
    [Input('canvasToDom_button', 'n_clicks'),
     Input('domToCanvas_button', 'n_clicks')],
    [State('x_input', 'value'),
     State('y_input', 'value')],
    prevent_initial_call=True
)
def initiate_coordinate_conversion(ctd_n_clicks, dtc_n_clicks, x_input, y_input):
    if x_input is None or y_input is None:
        raise dash.exceptions.PreventUpdate
    point = {"x": x_input, "y": y_input}
    return (point, None) if dash.ctx.triggered_id == "canvasToDom_button" else (None, point)


@app.callback(Output('x_output', 'children'),
              Output('y_output', 'children'),
              Input('network', 'canvasToDOM'),
              Input('network', 'DOMtoCanvas'),
              prevent_initial_call=True)
def process_coordinate_conversion(canvasToDOM, DOMtoCanvas):
    result = canvasToDOM or DOMtoCanvas
    if not result:
        raise dash.exceptions.PreventUpdate
    return result["x"], result["y"]


@app.callback(Output('network', 'setSize'), [
    Input('resize-button', 'n_clicks'),
    State('width-input', 'value'),
    State('height-input', 'value')
])
def resize_graph(n_clicks, cur_width, cur_height):
    if n_clicks is None:
        # PreventUpdate prevents ALL outputs updating
        raise dash.exceptions.PreventUpdate
    else:
        return {'width': str(cur_width), 'height': str(cur_height)}


server = app.server

if __name__ == '__main__':
    app.run(debug=True)
