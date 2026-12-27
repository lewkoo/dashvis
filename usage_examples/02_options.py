from dash import dcc
from pathlib import Path
import json
from datetime import datetime

import dash
from dash import html
from dash.dependencies import Input, Output
from dashvis import DashNetwork
from usage_examples._common import default_options_

app = dash.Dash(__name__, assets_folder=str(Path(__file__).resolve().parents[1] / "assets"))

# Enable vis.js network built-it configurator UI
network_options = {**default_options_, "configure": default_options_["configure"].copy()}
network_options['configure']['enabled'] = True

network = DashNetwork(
    id='network',
    style={'height': '400px'},
    options=network_options,
    enableHciEvents=False,
    enablePhysicsEvents=False,
    enableOtherEvents=['configChange']
)

app.layout = html.Div([
    html.Header("This demo enables vis-network built-in configurator UI and shows how one can subscribe "
                "to configuration changed events to get notified whenever network configuration is altered."),
    network,
    html.Br(),
    html.Table([
        html.Tbody([
            html.Tr([
                html.Td([
                    html.Label("Configuration changed event output:"),
                    dcc.Textarea(
                        id='configuration-changed-event-output',
                        value="",
                        readOnly=True,
                        style={'height': '400px', 'width': '30em'},
                        placeholder='Python code ...'
                    )
                ]),
                html.Td([
                    html.Label("Get options from configurator output:"),
                    dcc.Textarea(
                        id='get-options-from-configurator-output',
                        value="",
                        readOnly=True,
                        style={'height': '400px', 'width': '30em'},
                        placeholder='Python code ...'
                    )
                ])
            ])
        ])
    ]),
])

server = app.server


@app.callback(
    Output('configuration-changed-event-output', 'value'),
    Input('network', 'configChange'),
)
def from_input_to_network(data):
    return json.dumps(data, sort_keys=False, indent=2)


@app.callback(
    Output('get-options-from-configurator-output', 'value'),
    Input('network', 'getOptionsFromConfigurator'),
)
def from_input_to_network(data):
    return json.dumps(data, sort_keys=False, indent=2)


if __name__ == '__main__':
    app.run(debug=True)
