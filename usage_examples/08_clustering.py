from pathlib import Path
import dash
from dash import State
from dash import dcc
from dash import html
from dash.dependencies import Input
from dash.dependencies import Output
from dashvis import DashNetwork

from usage_examples._common import default_options_, str_to_dict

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
        "This demo shows how one can control network clustering using Dash callbacks."),
    network,
    html.Br(),
    html.Div([
        html.H4("Clustering"),
        html.Label("Registered join-condition callback"),
        dcc.Dropdown(id="join-condition-input", options=["joinFirst"], value="joinFirst", clearable=False),
        html.Label("Registered process-properties callback"),
        dcc.Dropdown(id="process-properties-input", options=["keepProperties"], value="keepProperties", clearable=False),
        html.H4("Write your custom clusterNodeProperties(...) dictionary:"),
        dcc.Textarea(
            id='cluster-node-properties-input',
            value='''{
# Python dictionary with node properties
} 
''',
            placeholder='Python code ...'
        ),
        html.H4("Write your custom clusterEdgeProperties(...) dictionary:"),
        dcc.Textarea(
            id='cluster-edge-properties-input',
            value='''{
# Python dictionary with edge properties
} 
''',
            placeholder='Python code ...'
        ),
        html.Div([
            html.A("Node ID for cluster by connection: "),
            dcc.Input(id='cluster_node_id', value=1, type='number', placeholder="Node ID"),
        ]),
        html.Div([
            html.A("Hubsize for cluster by hubsize: "),
            dcc.Input(id='hubsize', value=1, type='number', placeholder="Hubsize"),
        ]),
        html.Div(
            [
                html.Button("Cluster", id="cluster_button"),
                html.Button("Cluster by connection", id="clusterByConnection_button"),
                html.Button("Cluster by hubsize", id="clusterByHubsize_button"),
                html.Button("Cluster outliers", id="clusterOutliers_button"),
            ]
        ),
        dcc.Textarea(
            id='search_results',
            value="",
            placeholder='Python code ...'
        ),
        html.Button("Find node", id="findNode_button"),
    ])
])

@app.callback(
    Output('network', 'cluster'),
    Input('cluster_button', 'n_clicks'),
    State('join-condition-input', 'value'),
    State('process-properties-input', 'value'),
    State('cluster-node-properties-input', 'value'),
    State('cluster-edge-properties-input', 'value'),
    prevent_initial_call=False
)
def cluster(n_clicks, joinCondition, processProperties, clusterNodeProperties, clusterEdgeProperties):
    clusterNodeProperties = str_to_dict(clusterNodeProperties)
    clusterEdgeProperties = str_to_dict(clusterEdgeProperties)

    if not n_clicks:
        raise dash.exceptions.PreventUpdate
    else:
        return {
            'options': {
                'joinCondition': joinCondition,
                'processProperties': processProperties,
                'clusterNodeProperties': clusterNodeProperties,
                'clusterEdgeProperties': clusterEdgeProperties
            }
        }


@app.callback(
    Output('network', 'clusterByConnection'),
    Input('clusterByConnection_button', 'n_clicks'),
    State('cluster_node_id', 'value'),
    State('join-condition-input', 'value'),
    State('process-properties-input', 'value'),
    State('cluster-node-properties-input', 'value'),
    State('cluster-edge-properties-input', 'value'),
    prevent_initial_call=False
)
def clusterByConnection(n_clicks, cluster_node_id, joinCondition, processProperties, clusterNodeProperties,
                        clusterEdgeProperties):
    clusterNodeProperties = str_to_dict(clusterNodeProperties)
    clusterEdgeProperties = str_to_dict(clusterEdgeProperties)

    if not n_clicks:
        raise dash.exceptions.PreventUpdate
    else:
        return {
            'nodeId': str(cluster_node_id),
            'options': {
                'joinCondition': joinCondition,
                'processProperties': processProperties,
                'clusterNodeProperties': clusterNodeProperties,
                'clusterEdgeProperties': clusterEdgeProperties
            }
        }


@app.callback(
    Output('network', 'clusterByHubsize'),
    Input('clusterByHubsize_button', 'n_clicks'),
    State('hubsize', 'value'),
    State('join-condition-input', 'value'),
    State('process-properties-input', 'value'),
    State('cluster-node-properties-input', 'value'),
    State('cluster-edge-properties-input', 'value'),
    prevent_initial_call=False
)
def clusterByHubsize(n_clicks, hubsize, joinCondition, processProperties, clusterNodeProperties,
                     clusterEdgeProperties):
    clusterNodeProperties = str_to_dict(clusterNodeProperties)
    clusterEdgeProperties = str_to_dict(clusterEdgeProperties)

    if not n_clicks:
        raise dash.exceptions.PreventUpdate
    else:
        return {
            'hubsize': int(hubsize),
            'options': {
                'joinCondition': joinCondition,
                'processProperties': processProperties,
                'clusterNodeProperties': clusterNodeProperties,
                'clusterEdgeProperties': clusterEdgeProperties
            }
        }


@app.callback(
    Output('network', 'clusterOutliers'),
    Input('clusterOutliers_button', 'n_clicks'),
    State('join-condition-input', 'value'),
    State('process-properties-input', 'value'),
    State('cluster-node-properties-input', 'value'),
    State('cluster-edge-properties-input', 'value'),
    prevent_initial_call=False
)
def clusterOutliers(n_clicks, joinCondition, processProperties, clusterNodeProperties,
                    clusterEdgeProperties):
    clusterNodeProperties = str_to_dict(clusterNodeProperties)
    clusterEdgeProperties = str_to_dict(clusterEdgeProperties)

    if not n_clicks:
        raise dash.exceptions.PreventUpdate
    else:
        return {
            'options': {
                'joinCondition': joinCondition,
                'processProperties': processProperties,
                'clusterNodeProperties': clusterNodeProperties,
                'clusterEdgeProperties': clusterEdgeProperties
            }
        }


@app.callback(
    Output('network', 'findNode'),
    Input('findNode_button', 'n_clicks'),
    State('cluster_node_id', 'value'),
    prevent_initial_call=True
)
def findNode(n_clicks, nodeId):
    if not n_clicks:
        raise dash.exceptions.PreventUpdate

    return {
        'nodeId': int(nodeId),
        'result': [''],
    }


@app.callback(
    Output('search_results', 'value'),
    Input('network', 'findNode'),
    prevent_initial_call=True
)
def handleFindNodeOutput(results):
    return str(results['result'])

server = app.server

if __name__ == '__main__':
    app.run(debug=True)
