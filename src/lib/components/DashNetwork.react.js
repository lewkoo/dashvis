import React, {Component} from 'react';
import {Network} from "vis-network";
import {DataSet} from "vis-data";
import PropTypes from "prop-types";

const isEqual = (...objects) => objects.every(obj => JSON.stringify(obj) === JSON.stringify(objects[0]));

export const ClusteringOptions = PropTypes.shape({
    joinCondition: PropTypes.string,
    processProperties: PropTypes.string,
    clusterNodeProperties: PropTypes.object,
    clusterEdgeProperties: PropTypes.object,
});
export const FocusOptions = PropTypes.shape({
    scale: PropTypes.number,
    offset: PropTypes.shape({
        x: PropTypes.number,
        y: PropTypes.number
    }),
    locked: PropTypes.bool,
    animation: PropTypes.oneOfType([
        PropTypes.bool,
        PropTypes.shape({
            duration: PropTypes.number,
            easingFunction: PropTypes.string
        })
    ])
});
export const MoveToOptions = PropTypes.shape({
    position: PropTypes.shape({
        x: PropTypes.number,
        y: PropTypes.number
    }),
    scale: PropTypes.number,
    offset: PropTypes.shape({
        x: PropTypes.number,
        y: PropTypes.number
    }),
    animation: PropTypes.oneOfType([
        PropTypes.bool,
        PropTypes.shape({
            duration: PropTypes.number,
            easingFunction: PropTypes.string
        })
    ])
});
export const FitOptions = PropTypes.shape({
    nodes: PropTypes.oneOfType([
        PropTypes.arrayOf(PropTypes.string),
        PropTypes.arrayOf(PropTypes.number)
    ]),
    minZoomLevel: PropTypes.number,
    maxZoomLevel: PropTypes.number,
    animation: PropTypes.oneOfType([
        PropTypes.bool,
        PropTypes.shape({
            duration: PropTypes.number,
            easingFunction: PropTypes.string
        })
    ])
});

const events = {
    enableHciEvents: [
        'click', 'doubleClick', 'oncontext', 'hold', 'release', 'select', 'selectNode', 'selectEdge',
        'deselectNode', 'deselectEdge', 'dragStart', 'dragging', 'dragEnd', 'controlNodeDragging',
        'controlNodeDragEnd', 'hoverNode', 'blurNode', 'hoverEdge', 'blurEdge', 'zoom', 'showPopup', 'hidePopup',
    ],
    enablePhysicsEvents: ['startStabilizing', 'stabilizationProgress', 'stabilizationIterationsDone', 'stabilized'],
    enableOtherEvents: ['resize', 'initRedraw', 'beforeDrawing', 'afterDrawing', 'animationFinished', 'configChange'],
};

function callback(name) {
    const registry = window.dashvisCallbacks;
    if (typeof name === 'string' && /^[a-zA-Z_$][\w$]*$/.test(name) &&
        registry && Object.hasOwn(registry, name) && typeof registry[name] === 'function') {
        return registry[name];
    }
    throw new TypeError('Expected a registered dashvisCallbacks name');
}

function resolveFields(obj, fields) {
    for (const key of fields) {
        if (typeof obj?.[key] === 'string') obj[key] = callback(obj[key]);
    }
}

function prepareOptions(input) {
    const options = structuredClone(input ?? {});
    resolveFields(options.manipulation, ['addNode', 'addEdge', 'editNode', 'editEdge', 'deleteNode', 'deleteEdge']);
    for (const node of [options.nodes, ...Object.values(options.groups ?? {})]) {
        resolveFields(node, ['ctxRenderer']);
        resolveFields(node?.chosen, ['node', 'label']);
    }
    return options;
}

function clusterOptions(input) {
    const options = structuredClone(input ?? {});
    resolveFields(options, ['joinCondition', 'processProperties']);
    return options;
}

function updateData(dataset, items) {
    const ids = new Set(items.map(item => item.id));
    dataset.remove(dataset.getIds().filter(id => !ids.has(id)));
    // vis-data assigns missing IDs in place.
    dataset.update(structuredClone(items));
}

const actions = [
    'redraw', 'enableEditMode', 'disableEditMode', 'addNodeMode', 'editNode', 'addEdgeMode',
    'editEdgeMode', 'deleteSelected', 'storePositions', 'startSimulation', 'stopSimulation',
    'unselectAll', 'releaseNode',
];

const commands = {
    setSize: (net, p) => net.setSize(p.width, p.height),
    updateEdge: (net, p) => net.updateEdge(p.startEdgeId, p.options),
    updateClusteredNode: (net, p) => net.updateClusteredNode(p.clusteredNodeId, p.options),
    moveNode: (net, p) => net.moveNode(p.nodeId, p.x, p.y),
    stabilize: (net, iterations) => net.stabilize(iterations),
    selectNodes: (net, p) => net.selectNodes(p.nodeIds, p.highlightEdges),
    selectEdges: (net, p) => net.selectEdges(p.edgeIds),
    setSelection: (net, p) => net.setSelection(p.selection, p.options),
    focus: (net, p) => net.focus(p.nodeId, p.options),
    moveTo: (net, p) => net.moveTo(p.options),
    fit: (net, p) => net.fit(p.options),
};

const queries = {
    findNode: (net, p) => net.findNode(p.nodeId).map(String),
    getClusteredEdges: (net, p) => net.getClusteredEdges(p.baseEdgeId).map(String),
    getBaseEdges: (net, p) => net.getBaseEdges(p.clusteredEdgeId).map(String),
    isCluster: (net, p) => net.isCluster(p.nodeId),
    getNodesInCluster: (net, p) => net.getNodesInCluster(p.clusteredNodeId).map(String),
    getPositions: (net, p) => net.getPositions(p.nodeIds),
    getPosition: (net, p) => net.getPosition(p.nodeId),
    getBoundingBox: (net, p) => net.getBoundingBox(p.nodeId),
    getConnectedNodes: (net, p) => net.getConnectedNodes(p.nodeId, p.direction),
    getConnectedEdges: (net, p) => net.getConnectedEdges(p.nodeId),
    getNodeAt: (net, p) => net.getNodeAt(p.position) ?? null,
    getEdgeAt: (net, p) => net.getEdgeAt(p.position) ?? null,
};

const clusters = {
    cluster: (net, p) => net.cluster(clusterOptions(p.options)),
    clusterByConnection: (net, p) => net.clusterByConnection(p.nodeId, clusterOptions(p.options)),
    clusterNodesByConnection: (net, p) => p.nodeIds.forEach(id => net.clusterByConnection(id, clusterOptions(p.options))),
    clusterByConnections: (net, p) => p.nodeIds.forEach((id, i) => net.clusterByConnection(id, clusterOptions(p.options[i]))),
    clusterByHubsize: (net, p) => net.clusterByHubsize(p.hubsize, clusterOptions(p.options)),
    clusterOutliers: (net, p) => net.clusterOutliers(clusterOptions(p.options)),
    openCluster: (net, p) => net.openCluster(p.nodeId),
};

/**
 * Interactive vis-network graph for Dash.
 */
export default class DashNetwork extends Component {
    constructor(props) {
        super(props);
        this.container = React.createRef();
        this.nodes = new DataSet();
        this.edges = new DataSet();
        this.listeners = new Map();
        this.responses = {};
        this.sequence = 0;
    }

    syncData(data) {
        for (const key of ['nodes', 'edges']) {
            if (!Array.isArray(data?.[key]) || data[key].some(item => !item || typeof item !== 'object' || Array.isArray(item))) {
                throw new TypeError('Expected arrays of node and edge objects');
            }
        }
        updateData(this.nodes, data.nodes);
        updateData(this.edges, data.edges);
    }

    componentDidMount() {
        const {data, options, setProps} = this.props;
        this.syncData(data);
        this.net = new Network(this.container.current, {nodes: this.nodes, edges: this.edges}, prepareOptions(options));
        this.bindEvents();
        this.bindCustomEvents({});
        setProps?.({getSeed: this.net.getSeed()});
    }

    componentWillUnmount() {
        this.destroyNetwork();
    }

    destroyNetwork() {
        const net = this.net;
        this.net = null;
        this.listeners.clear();
        net?.destroy();
    }

    bindEvents() {
        for (const [flag, names] of Object.entries(events)) {
            const enabled = this.props[flag];
            for (const name of names) {
                const listener = this.listeners.get(name);
                if (enabled === true || (Array.isArray(enabled) && enabled.includes(name))) {
                    if (listener) continue;
                    const handler = params => this.reportEvent(name, params);
                    this.listeners.set(name, handler);
                    this.net.on(name, handler);
                } else if (listener) {
                    this.net.off(name, listener);
                    this.listeners.delete(name);
                }
            }
        }
    }

    reportEvent(name, params) {
        if (!this.net) return;
        if (name === 'controlNodeDragEnd' && (params?.controlEdge?.from == null || params.controlEdge.to == null)) return;
        if ((name === 'deselectNode' || name === 'deselectEdge') && params?.previousSelection) {
            const ids = items => items.map(item => ({id: item.id ?? item}));
            const {nodes, edges} = params.previousSelection;
            params = {...params, previousSelection: {nodes: ids(nodes), edges: ids(edges)}};
        }
        // Canvas contexts and empty notifications need a serializable, distinct payload.
        if (params == null || name === 'beforeDrawing' || name === 'afterDrawing' ||
            (typeof params === 'object' && !Object.keys(params).length)) {
            params = {[`${name} ID`]: ++this.sequence};
        }
        this.props.setProps?.({[name]: params});
    }

    bindCustomEvents(previous) {
        const {net, props} = this;
        for (const method of ['on', 'off', 'once']) {
            if (!props[method] || props[method] === previous[method]) continue;
            const {event_name, callback: name} = props[method];
            if (!Object.values(events).some(names => names.includes(event_name))) throw new TypeError('Unknown network event');
            const fn = callback(name);
            if (method === 'on') net.off(event_name, fn);
            net[method](event_name, fn);
        }
    }

    componentDidUpdate(previous) {
        const {net, props} = this;
        if (!net) return;
        if (props.destroy) {
            this.destroyNetwork();
            return;
        }
        const changed = key => props[key] != null && props[key] !== previous[key];
        if (changed('data')) this.syncData(props.data);
        if (changed('options')) net.setOptions(prepareOptions(props.options));
        if (Object.keys(events).some(key => previous[key] !== props[key])) this.bindEvents();

        this.bindCustomEvents(previous);
        const updates = {};
        for (const method of actions) {
            if (changed(method) && props[method] === true) {
                net[method]();
                updates[method] = false;
            }
        }
        for (const [method, run] of Object.entries(commands)) {
            if (changed(method)) run(net, props[method]);
        }
        for (const [method, run] of Object.entries(clusters)) {
            if (!changed(method)) continue;
            run(net, props[method]);
            if (props[method].stabilize) {
                const {fit} = net.physics.options.stabilization;
                net.setOptions({physics: {stabilization: {fit: false}}});
                try {
                    net.stabilize();
                } finally {
                    net.setOptions({physics: {stabilization: {fit}}});
                }
            }
        }
        for (const method of [...Object.keys(queries), 'canvasToDOM', 'DOMtoCanvas']) {
            if (!changed(method) || isEqual(props[method], this.responses[method])) continue;
            const input = props[method];
            const response = queries[method] ? {...input, result: queries[method](net, input)} : net[method](input);
            updates[method] = this.responses[method] = response;
        }
        for (const method of ['getSelection', 'getSelectedNodes', 'getSelectedEdges', 'getScale',
            'getViewPosition', 'getOptionsFromConfigurator']) {
            const value = net[method]();
            if (!isEqual(value, props[method])) updates[method] = value;
        }
        if (Object.keys(updates).length) props.setProps?.(updates);
    }

    render() {
        const {id, style} = this.props;
        return React.createElement('div', {id, style, ref: this.container});
    }
}

DashNetwork.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string.isRequired,

    /**
     * Graph data object describing the graph to be drawn.
     * Pass a dict with two keys - 'nodes' and 'edges', set according to the vis.js documentation.
     * In Dash, this property also replaces vis.js setData function.
     * See https://visjs.github.io/vis-network/docs/network/#data
     */
    data: PropTypes.exact({
        nodes: PropTypes.arrayOf(PropTypes.object),
        edges: PropTypes.arrayOf(PropTypes.object)
    }),

    /**
     * A graph configuration object.
     * Pass a dict set according to your preferences / usecase as per the vis.js documentation.
     * In Dash, this property also replaces vis.js setOptions function.
     * See https://visjs.github.io/vis-network/docs/network/#options
     */
    options: PropTypes.object,

    /**
     * Defines CSS styles which will override styles previously set.
     */
    style: PropTypes.object,

    /**
     * Either a boolean indicating if all event callbacks, triggered by human interaction, selection, dragging etc.,
     * should be enabled, or a list of strings
     * indicating which ones should be used. If it's a list, you will need to specify one of the
     * following events: `click`, `doubleClick`, `oncontext`, `hold`, 'release', 'select',
     * 'selectNode', 'selectEdge', 'deselectNode', 'deselectEdge', 'dragStart', 'dragging', 'dragEnd',
     * 'controlNodeDragging', 'controlNodeDragEnd', 'hoverNode', 'blurNode', 'hoverEdge', 'blurEdge',
     * 'zoom', 'showPopup', 'hidePopup'.
     * See https://visjs.github.io/vis-network/docs/network/#events for more details
     */
    enableHciEvents: PropTypes.oneOfType([
        PropTypes.arrayOf(PropTypes.string), PropTypes.bool
    ]),

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when the user clicks the mouse of taps on a touchscreen device.
     * {
     *   nodes: [Array of selected nodeIds],
     *   edges: [Array of selected edgeIds],
     *   event: [Object] original click event,
     *   pointer: {
     *     DOM: {x:pointer_x, y:pointer_y},
     *     canvas: {x:canvas_x, y:canvas_y}
     *   }
     * }
     *
     * This is the structure common to all events. Specifically for the click event, the following property is added:
     *
     * {
     * ...
     *   items: [Array of click items],
     * }
     *
     * Where the click items can be:
     *   {nodeId:NodeId}            // node with given id clicked on
     *   {nodeId:NodeId labelId:0}  // label of node with given id clicked on
     *   {edgeId:EdgeId}            // edge with given id clicked on
     *   {edge:EdgeId, labelId:0}   // label of edge with given id clicked onThe order of the items array is descending in z-order. Thus, to get the topmost item, get the value at index 0.
     */
    click: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when the user double clicks the mouse or double taps on a touchscreen device.
     * Since a double click is in fact 2 clicks, 2 click events are fired, followed by a double click event.
     * If you do not want to use the click events if a double click event is fired, just check the time
     * between click events before processing them.
     */
    doubleClick: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     *    Fired when the user click on the canvas with the right mouse button.
     *    The right mouse button does not select by default.
     *    You can use the method getNodeAt to select the node if you want.
     */
    oncontext: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     *    Fired when the user clicks and holds the mouse or taps and holds on a touchscreen device.
     *    A click event is also fired in this case.
     */
    hold: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired after drawing on the canvas has been completed. Can be used to draw on top of the network.
     */
    release: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Contains a list of selected nodes and edges.
     * Struct is updated when a click, double click, context click, hold and release is performed on the graph.
     */
    select: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when a node has been selected by the user.
     */
    selectNode: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when an edge has been selected by the user.
     */
    selectEdge: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when a node (or nodes) has (or have) been deselected by the user.
     * The previous selection is the list of nodes and edges that were selected before the last user event.
     * Passes an object with properties structured as:
     * {
     *   nodes: [Array of selected nodeIds],
     *   edges: [Array of selected edgeIds],
     *   event: [Object] original click event,
     *   pointer: {
     *     DOM: {x:pointer_x, y:pointer_y},
     *     canvas: {x:canvas_x, y:canvas_y}
     *     }
     *   },
     *   previousSelection: {
     *     nodes: [Array of previously selected nodeIds],
     *     edges: [Array of previously selected edgeIds]
     *   }
     * }
     */
    deselectNode: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when an edge (or edges) has (or have) been deselected by the user.
     * The previous selection is the list of nodes and edges that were selected before the last user event.
     */
    deselectEdge: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when starting a drag.
     */
    dragStart: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when dragging node(s) or the view.
     */
    dragging: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when the drag has finished.
     */
    dragEnd: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when dragging control node. Control Edge is edge that is being dragged and contains ids of 'from' and 'to' nodes. If control node is not dragged over another node, 'to' field is undefined. Passes an object with properties structured as:
     * {
     *     nodes: [Array of selected nodeIds],
     *     edges: [Array of selected edgeIds],
     *     event: [Object] original click event,
     *     pointer: {
     *         DOM: {x:pointer_x, y:pointer_y},
     *         canvas: {x:canvas_x, y:canvas_y}
     *     },
     *     controlEdge: {from:from_node_id, to:to_node_id}
     * }
     */
    controlNodeDragging: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when the control node drag has finished.
     */
    controlNodeDragEnd: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired if the option interaction:{hover:true} is enabled and the mouse hovers over a node.
     */
    hoverNode: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired if the option interaction:{hover:true} is enabled and the mouse moved away from a node it was hovering over before.
     */
    blurNode: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired if the option interaction:{hover:true} is enabled and the mouse hovers over an edge.
     */
    hoverEdge: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired if the option interaction:{hover:true} is enabled and the mouse moved away from an edge it was hovering over before.
     */
    blurEdge: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when the user zooms in or out. The properties tell you which direction the zoom is in. The scale is a number greater than 0, which is the same that you get with network.getScale(). When fired by clicking the zoom in or zoom out navigation buttons, the pointer property of the object passed will be null. Passes an object with properties structured as:
     * {
     *   direction: '+'/'-',
     *   scale: Number,
     *   pointer: {x:pointer_x, y:pointer_y}
     * }
     */
    zoom: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when the popup (tooltip) is shown.
     * Returns id of item corresponding to popup
     */
    showPopup: PropTypes.number,

    /**
     * Read-only prop. To use this, make sure that `enableHciEvents` is set to `True`, or that `enableHciEvents` is a list that contains this event type.
     * Fired when the popup (tooltip) is hidden.
     * Returns none
     */
    hidePopup: PropTypes.number,

    /**
     * Either a boolean indicating if all event callbacks triggered the physics simulation should be enabled,
     * or a list of strings
     * indicating which ones should be used. If it's a list, you will need to specify one of the
     * following events: `startStabilizing`, `stabilizationProgress`, `stabilizationIterationsDone`, `stabilized`.
     * See https://visjs.github.io/vis-network/docs/network/#events for more details.
     */
    enablePhysicsEvents: PropTypes.oneOfType([
        PropTypes.arrayOf(PropTypes.string), PropTypes.bool
    ]),

    /**
     * Read-only prop. To use this, make sure that `enablePhysicsEvents` is set to `True`, or that `enablePhysicsEvents`
     * is a list that contains this event type.
     * Fired when stabilization starts.
     * This is also the case when you drag a node and the physics simulation restarts to stabilize again.
     * Stabilization does not necessarily imply 'without showing'.
     */
    startStabilizing: PropTypes.any,

    /**
     * Read-only prop. To use this, make sure that `enablePhysicsEvents` is set to `True`, or that `enablePhysicsEvents`
     * is a list that contains this event type.
     * Fired when a multiple of the updateInterval number of iterations is reached. This only occurs in the 'hidden'
     * stabilization. Passes an object with properties structured as:
     * {
     *   iterations: Number // iterations so far,
     *   total: Number      // total iterations in options
     * }
     */
    stabilizationProgress: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enablePhysicsEvents` is set to `True`, or that `enablePhysicsEvents`
     * is a list that contains this event type.
     * Fired when the 'hidden' stabilization finishes.
     * This does not necessarily mean the network is stabilized;
     * it could also mean that the amount of iterations defined in the options has been reached.
     */
    stabilizationIterationsDone: PropTypes.any,

    /**
     * Read-only prop. To use this, make sure that `enablePhysicsEvents` is set to `True`, or that `enablePhysicsEvents`
     * is a list that contains this event type.
     * Fired when the network has stabilized or when the stopSimulation() has been called. The amount of iterations it
     * took could be used to tweak the maximum amount of iterations needed to stabilize the network. Passes an object
     * with properties structured as:
     * {
     *   iterations: Number // iterations it took
     * }
     */
    stabilized: PropTypes.object,

    /**
     * Either a boolean indicating if all event callbacks triggered the canvas, rendering, view and configuration
     * modules should be enabled, or a list of strings
     * indicating which ones should be used. If it's a list, you will need to specify one of the
     * following events: `resize`, `initRedraw`, `beforeDrawing`, `afterDrawing`, `animationFinished`,
     * `configChange`.
     * See https://visjs.github.io/vis-network/docs/network/#events for more details.
     */
    enableOtherEvents: PropTypes.oneOfType([
        PropTypes.arrayOf(PropTypes.string), PropTypes.bool
    ]),

    /**
     * Read-only prop. To use this, make sure that `enableOtherEvents` is set to `True`, or that `enableOtherEvents` is
     * a list that contains this event type.
     * Fired when the size of the canvas has been resized, either by a redraw call when the container div has changed
     * in size, a setSize() call with new values or a setOptions() with new width and/or height values. Passes an object
     * with properties structured as:
     * {
     *   width: Number     // the new width  of the canvas
     *   height: Number    // the new height of the canvas
     *   oldWidth: Number  // the old width  of the canvas
     *   oldHeight: Number // the old height of the canvas
     * }
     */
    resize: PropTypes.object,
    // resize: PropTypes.exact(
    //     {
    //         width: PropTypes.number,
    //         height: PropTypes.number,
    //         oldWidth: PropTypes.number,
    //         oldHeight: PropTypes.number
    //     }
    // ),

    /**
     * Read-only prop. To use this, make sure that `enableOtherEvents` is set to `True`, or that `enableOtherEvents` is
     * a list that contains this event type.
     * Fired before the redrawing begins. The simulation step has completed at this point. Can be used to move custom
     * elements before starting drawing the new frame.
     */
    initRedraw: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableOtherEvents` is set to `True`, or that `enableOtherEvents` is
     * a list that contains this event type.
     *    Fired after the canvas has been cleared, scaled and translated to the viewing position but before all edges
     *    and nodes are drawn. Can be used to draw behind the network.
     */
    beforeDrawing: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableOtherEvents` is set to `True`, or that `enableOtherEvents` is
     * a list that contains this event type.
     * Fired after drawing on the canvas has been completed. Can be used to draw on top of the network.
     */
    afterDrawing: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableOtherEvents` is set to `True`, or that `enableOtherEvents`
     * is a list that contains this event type.
     * Fired when an animation is finished.
     */
    animationFinished: PropTypes.object,

    /**
     * Read-only prop. To use this, make sure that `enableOtherEvents` is set to `True`, or that `enableOtherEvents`
     * is a list that contains this event type.
     * Fired when a user changes any option in the configurator.
     * The options object can be used with the setOptions method or stringified using JSON.stringify().
     * You do not have to manually put the options into the network: this is done automatically. You can use the event
     * to store user options in the database.
     */
    configChange: PropTypes.object,

    /** Global methods for the network */
    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Remove the network from the DOM and remove all Hammer bindings and references.
     * Returns: None
     */
    destroy: PropTypes.bool,

    /** setData and setOptions are available through data and options properties respectively **/

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Set an event listener. Depending on the type of event you get different parameters for
     * the callback function. Look at the event section of the documentation for more information.
     * callback must name a function registered in window.dashvisCallbacks.
     * Returns: None
     */
    on: PropTypes.exact({
        event_name: PropTypes.string,
        callback: PropTypes.string
    }),

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Remove an event listener.
     * The function you supply has to be the exact same as the one you used in the on function.
     * A registered callback name is required.
     * Look at the event section of the documentation for more information.
     * Returns: None
     */
    off: PropTypes.exact({
        event_name: PropTypes.string,
        callback: PropTypes.string
    }),

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Set an event listener only once. After it has taken place, the event listener will be removed.
     * Depending on the type of event you get different parameters for the callback function.
     * Look at the event section of the documentation for more information.
     * Returns: None
     */
    once: PropTypes.exact({
        event_name: PropTypes.string,
        callback: PropTypes.string
    }),


    /** Canvas methods */
    /** Function call. Pass your values into this property and read off the results from the same property.
     * This function converts canvas coordinates to coordinate on the DOM.
     * Input and output are in the form of {x:Number,y:Number}.
     * The DOM values are relative to the network container. */
    canvasToDOM: PropTypes.exact(
        {
            x: PropTypes.number,
            y: PropTypes.number
        }
    ),

    /** Function call. Pass your values into this property and read off the results from the same property.
     * This function converts DOM coordinates to coordinate on the canvas.
     * Input and output are in the form of {x:Number,y:Number}.
     * The DOM values are relative to the network container. */
    DOMtoCanvas: PropTypes.objectOf(PropTypes.number),

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Redraw the network.
     * Returns: None
     */
    redraw: PropTypes.bool,

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Set the size of the canvas. This is automatically done on a window resize.
     * Returns: None
     */
    setSize: PropTypes.exact({
        width: PropTypes.string,
        height: PropTypes.string
    }),

    /** Clustering methods */
    /** Function call. Returns nothing.
     * 	Clusters the network according to the passed in options.
     * 	The options object is explained in full below. The joinCondition function is presented with all nodes. */
    cluster: PropTypes.exact({
        options: ClusteringOptions,
        stabilize: PropTypes.bool
    }),

    /** Function call. Returns nothing.
     * This method looks at the provided node and makes a cluster of it and all it's connected nodes.
     * The behaviour can be customized by proving the options object. All options of this object are explained below.
     * The joinCondition is only presented with the connected nodes. */
    clusterByConnection: PropTypes.exact({
        nodeId: PropTypes.string,
        options: ClusteringOptions,
        stabilize: PropTypes.bool
    }),

    /** Function call. Returns nothing.
     * This method looks at the provided node IDs and makes a cluster of all of them and all their connected nodes.
     * The behaviour can be customized by proving the options object. Same options object is applied to all node IDs.
     * All options of this object are explained below.
     * The joinCondition is only presented with the connected nodes. */
    clusterNodesByConnection: PropTypes.exact({
        nodeIds: PropTypes.arrayOf(PropTypes.string),
        options: ClusteringOptions,
        stabilize: PropTypes.bool,
    }),

    /** Function call. Returns nothing.
     * This method looks at the provided nodes IDs and makes a cluster for all of them.
     * Allows one to supply a bespoke options object for each node ID. Arrays must be parallel and of equal length.
     * The behaviour can be customized by proving the options object. All options of this object are explained below.
     * The joinCondition is only presented with the connected nodes. */
    clusterByConnections: PropTypes.exact({
        nodeIds: PropTypes.arrayOf(PropTypes.string),
        options: PropTypes.arrayOf(ClusteringOptions),
        stabilize: PropTypes.bool
    }),

    /** Function call. Returns nothing.
     * This method checks all nodes in the network and those with a equal or higher amount of edges than
     * specified with the hubsize qualify. If a hubsize is not defined, the hubsize will be determined
     * as the average value plus two standard deviations.
     *
     * For all qualifying nodes, clusterByHubsize is performed on each of them.
     * The options object is described for clusterByHubsize and does the same here. */
    clusterByHubsize: PropTypes.exact({
        hubsize: PropTypes.number,
        options: ClusteringOptions,
        stabilize: PropTypes.bool,
    }),

    /** Function call. Returns nothing.
     *  This method will cluster all nodes with 1 edge with their respective connected node.
     *  The options object is explained in full below. */
    clusterOutliers: PropTypes.exact({
        options: ClusteringOptions,
        stabilize: PropTypes.bool,
    }),

    /** Function call. Returns array of node ids showing in which clusters the desired node id exists in (if any).
     *  Nodes can be in clusters. Clusters can also be in clusters.
     *  This function returns and array of nodeIds showing where the node is.
     * If any nodeId in the chain, especially the first passed in as a parameter,
     * is not present in the current nodes list, an empty array is returned.
     *
     * Example: cluster 'A' contains cluster 'B', cluster 'B' contains cluster 'C', cluster 'C' contains node 'fred'.
     * network.clustering.findNode('fred') will return ['A','B','C','fred'].*/
    findNode: PropTypes.shape({
        nodeId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        result: PropTypes.arrayOf(PropTypes.string),
    }),

    /** Function call.
     * Similar to findNode in that it returns all the edge ids that were
     * created from the provided edge during clustering.
     * Check the result property for results of this function call. */
    getClusteredEdges: PropTypes.shape({
        baseEdgeId: PropTypes.string,
        result: PropTypes.arrayOf(PropTypes.string),
    }),

    /** Function call.
     * For the given clusteredEdgeId, this method will return all the original base edge id's provided in data.edges.
     * For a non-clustered (i.e. 'base') edge, clusteredEdgeId is returned.
     *
     * Only the base edge id's are returned. All clustered edges id's under clusteredEdgeId are skipped,
     * but scanned recursively to return their base id's. */
    getBaseEdges: PropTypes.shape({
        clusteredEdgeId: PropTypes.string,
        result: PropTypes.arrayOf(PropTypes.string),
    }),

    /** Function call. Returns nothing.
     * Visible edges between clustered nodes are not the same edge as the ones provided in data.edges passed on network creation
     * With each layer of clustering, copies of the edges between clusters are created and the previous edges are hidden, until the cluster is opened.
     * This method takes an edgeId (ie. a base edgeId from data.edges) and applies the options to it and any edges that were created from it while clustering.
     *
     * Example: network.clustering.updateEdge(originalEdge.id, {color : '#aa0000'});
     * This would turn the base edge and any subsequent edges red, so when opening clusters the edges will all be the same color. */
    updateEdge: PropTypes.exact({
        startEdgeId: PropTypes.string,
        options: PropTypes.object
    }),

    /** Function call. Returns nothing.
     * Visible edges between clustered nodes are not the same edge as the ones provided in data.edges passed on network creation
     * With each layer of clustering, copies of the edges between clusters are created and the previous edges are hidden, until the cluster is opened.
     * This method takes an edgeId (ie. a base edgeId from data.edges) and applies the options to it and any edges that were created from it while clustering.
     *
     * Example: network.clustering.updateEdge(originalEdge.id, {color : '#aa0000'});
     * This would turn the base edge and any subsequent edges red, so when opening clusters the edges will all be the same color. */
    updateClusteredNode: PropTypes.exact({
        clusteredNodeId: PropTypes.string,
        options: PropTypes.object
    }),

    /** Function call. Returns true if the node whose ID has been supplied is a cluster. */
    isCluster: PropTypes.shape({
        nodeId: PropTypes.string,
        result: PropTypes.bool,
    }),

    /** Function call. Returns an array of all nodeIds of the nodes that would be released if you open the cluster. */
    getNodesInCluster: PropTypes.shape({
        clusteredNodeId: PropTypes.string,
        result: PropTypes.arrayOf(PropTypes.string),
    }),

    /** Function call.
     * Opens the cluster, releases the contained nodes and edges, removing the cluster node and cluster edges.
     * The options object is optional and currently supports one option, releaseFunction, which is a function that can be used to manually position the nodes after the cluster is opened.
     * function releaseFunction (clusterPosition, containedNodesPositions) {
     *     var newPositions = {};
     *     // clusterPosition = {x:clusterX, y:clusterY};
     *     // containedNodesPositions = {nodeId:{x:nodeX,y:nodeY}, nodeId2....}
     *     newPositions[nodeId] = {x:newPosX, y:newPosY};
     *     return newPositions;
     * }
     * The containedNodesPositions contain the positions of the nodes in the cluster at the moment they were clustered.
     * This function is expected to return the newPositions, which can be the containedNodesPositions (altered) or
     * a new object. This has to be an object with keys equal to the nodeIds that exist in the containedNodesPositions
     * and an {x:x,y:y} position object.
     *
     * Set 'stabilize' to true to re-draw the network immediately and avoid user-visible stabilization.
     *
     * For all nodeIds not listed in this returned object, we will position them at the location of the cluster.
     * This is also the default behaviour when no releaseFunction is defined. */
    openCluster: PropTypes.shape({
        nodeId: PropTypes.string,
        options: PropTypes.object,
        stabilize: PropTypes.bool,
    }),

    /** Layout methods */
    /**
     * Read-only prop.
     * If you like the layout of your network and would like it to start in the same way next time, ask for the seed using this method and put it in the layout.randomSeed option.
     */
    getSeed: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),

    /** Manipulation methods */
    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Programmatically enable the edit mode. Similar effect to pressing the edit button.
     * Returns: None
     */
    enableEditMode: PropTypes.bool,

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Programmatically disable the edit mode. Similar effect to pressing the close icon (small cross in the corner of the toolbar).
     * Returns: None
     */
    disableEditMode: PropTypes.bool,

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Go into addNode mode. Having edit mode or manipulation enabled is not required.
     * To get out of this mode, call disableEditMode().
     * Registered manipulation callbacks still apply.
     * To use these methods without having the manipulation GUI, make sure you set enabled to false.
     * Returns: None
     */
    addNodeMode: PropTypes.bool,

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Edit the selected node. The explanation from addNodeMode applies here as well.
     * Returns: None
     */
    editNode: PropTypes.bool,

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Go into addEdge mode. The explanation from addNodeMode applies here as well.
     * Returns: None
     */
    addEdgeMode: PropTypes.bool,

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Go into editEdge mode. The explanation from addNodeMode applies here as well.
     * Returns: None
     */
    editEdgeMode: PropTypes.bool,

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * Delete selected. Having edit mode or manipulation enabled is not required.
     * Returns: None
     */
    deleteSelected: PropTypes.bool,

    /** Methods to get information on nodes and edges */

    /** Function call.
     * Returns the x y positions in canvas space of the nodes or node with the supplied nodeIds or nodeId as an object:
     * // All nodes in the network.
     * network.getPositions();
     * >   {
     *         a123: { x: 5, y: 12 },
     *         b456: { x: 3, y: 4 },
     *         c789: { x: 7, y: 10 }
     *     }
     *
     *
     * // Specific nodes.
     * network.getPositions(['a123', 'b456']);
     * >   {
     *         a123: { x: 5, y: 12 },
     *         b456: { x: 3, y: 4 },
     *     }
     *
     *
     * // A single node.
     * network.getPositions('a123');
     * >   {
     *         a123: { x: 5, y: 12 }
     *     }
     *
     *
     * Alternative inputs are a string containing a nodeId or nothing. When a string is supplied, the position of the node corresponding to the id is returned in the same format. When nothing is supplied, the positions of all nodes are returned.
     * Note: If a non-existent id is supplied, the method will return an empty object. */
    getPositions: PropTypes.shape({
        nodeIds: PropTypes.array,
        result: PropTypes.object,
    }),

    /** Function call.
     * Returns the x y positions in canvas space of a specific node.
     * network.getPosition('a123');
     * >   { x: 5, y: 12 }
     *
     * If no id is provided, the method will throw a TypeError
     * If an id is provided that does not correspond to a node in the network, the method will throw a ReferenceError. */
    getPosition: PropTypes.shape({
        nodeId: PropTypes.string,
        result: PropTypes.object,
    }),

    /** Write-only property. Pass true value to this property as an output to call the underlying function on the graph.
     * When using the vis.DataSet to load your nodes into the network, this method will put the X and Y positions of all nodes into that dataset. If you're loading your nodes from a database and have this dynamically coupled with the DataSet, you can use this to stabilize your network once, then save the positions in that database through the DataSet so the next time you load the nodes, stabilization will be near instantaneous.
     *
     * If the nodes are still moving and you're using dynamic smooth edges (which is on by default), you can use the option stabilization.onlyDynamicEdges in the physics module to improve initialization time.
     *
     * This method does not support clustering. At the moment it is not possible to cache positions when using clusters since they cannot be correctly initialized from just the positions.
     *  moveNode(nodeId, Number x, Number y)
     *  getBoundingBox(String nodeId)
     *  getConnectedNodes(String nodeId or edgeId, [String direction])
     *  getConnectedEdges(String nodeId)
     * Returns: None
     */
    storePositions: PropTypes.bool,

    /** Function call.
     * You can use this to programmatically move a node. The supplied x and y positions have to be in canvas space! */
    moveNode: PropTypes.shape({
        nodeId: PropTypes.string,
        x: PropTypes.number,
        y: PropTypes.number,
    }),

    /** Function call.
     * Returns a bounding box for the node including label in the format:
     * {
     *   top: Number,
     *   left: Number,
     *   right: Number,
     *   bottom: Number
     * }
     * These values are in canvas space. */
    getBoundingBox: PropTypes.shape({
        nodeId: PropTypes.string,
        result: PropTypes.object,
    }),

    /** Function call.
     * Returns an array of nodeIds of all the nodes that are directly connected to this node or edge.
     *
     * For a node id, returns an array with the id's of the connected nodes.
     * If optional parameter direction is set to string 'from', only parent nodes are returned.
     * If direction is set to 'to', only child nodes are returned.
     * Any other value or undefined returns both parent and child nodes.
     *
     * For an edge id, returns an array: [fromId, toId]. Parameter direction is ignored for edges. */
    getConnectedNodes: PropTypes.shape({
        nodeId: PropTypes.string,
        direction: PropTypes.string,
        result: PropTypes.arrayOf(PropTypes.number),
    }),

    /** Function call.
     * Returns an array of edgeIds of the edges connected to this node. */
    getConnectedEdges: PropTypes.shape({
        nodeId: PropTypes.string,
        result: PropTypes.arrayOf(PropTypes.string),
    }),

    /** Physics methods to control when the simulation should run */
    /** Function call.
     * Start the physics simulation. This is normally done whenever needed and is only really useful
     * if you stop the simulation yourself and wish to continue it afterwards. */
    startSimulation: PropTypes.bool,

    /** Function call.
     * Returns a bounding box for the node including label in the format:
     * {
     *   top: Number,
     *   left: Number,
     *   right: Number,
     *   bottom: Number
     * }
    * These values are in canvas space. */
    stopSimulation: PropTypes.bool,

    /** Function call.
     * You can manually call stabilize at any time. All the stabilization options above are used.
     * You can optionally supply the number of iterations it should do. */
    stabilize: PropTypes.number,

    /** Selection methods for nodes and edges. */
    /** Read-only property.
     * Returns an object with selected nodes and edges ids like this:
     * {
     *   nodes: [Array of selected nodeIds],
     *   edges: [Array of selected edgeIds]
     * } */
    getSelection: PropTypes.object,

    /** Read-only property.
     * Returns an array of selected node ids like so: [nodeId1, nodeId2, ..]. */
    getSelectedNodes: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),

    /** Read-only property.
     * Returns an array of selected edge ids like so: [edgeId1, edgeId2, ..]. */
    getSelectedEdges: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),

    /** Function call.
     * Returns a nodeId or undefined.
     * The DOM positions are expected to be in pixels from the top left corner of the canvas. */
    getNodeAt: PropTypes.shape({
        position: PropTypes.exact({
            x: PropTypes.number,
            y: PropTypes.number,
        }),
        result: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    }),

    /** Function call.
     * Returns an edgeId or undefined.
     * The DOM positions are expected to be in pixels from the top left corner of the canvas. */
    getEdgeAt: PropTypes.shape({
        position: PropTypes.exact({
            x: PropTypes.number,
            y: PropTypes.number,
        }),
        result: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    }),

    /** Function call.
     * Selects the nodes corresponding to the id's in the input array.
     * If highlightEdges is true or undefined, the neighbouring edges will also be selected.
     * This method unselects all other objects before selecting its own objects.
     * Does not fire events. */
    selectNodes: PropTypes.shape({
        nodeIds: PropTypes.array,
        highlightEdges: PropTypes.bool,
    }),

    /** Function call.
     * Selects the edges corresponding to the id's in the input array.
     * This method unselects all other objects before selecting its own objects.
     * Does not fire events.*/
    selectEdges: PropTypes.shape({
        edgeIds: PropTypes.array,
    }),

    /** Function call.
     * Sets the selection, wich must be an object like this:
     * {
     *   nodes: [Array of nodeIds],
     *   edges: [Array of edgeIds]
     * }
     * You can also pass only nodes or edges in selection object. Available options are:
     * {
     *   unselectAll: Boolean,
     *   highlightEdges: Boolean
     * }*/
    setSelection: PropTypes.shape({
        selection: PropTypes.exact({
            nodes: PropTypes.arrayOf(PropTypes.string),
            edges: PropTypes.arrayOf(PropTypes.string),
        }),
        options: PropTypes.shape({
            unselectAll: PropTypes.bool,
            highlightEdges: PropTypes.bool,
        })
    }),

    /** Function call.
     * Unselect all objects. Does not fire events. */
    unselectAll: PropTypes.bool,

    /** Methods to control the viewport for zoom and animation. */
    /** Read-only property.
     * Returns the current scale of the network.
     * 1.0 is comparable to 100%, 0 is zoomed out infinitely.
     */
    getScale: PropTypes.number,

    /** Read-only property.
     * Returns the current central focus point of the view in the form: { x: {Number}, y: {Number} }
     */
    getViewPosition: PropTypes.shape({
        x: PropTypes.number,
        y: PropTypes.number,
    }),

    /** Function call.
     * You can focus on a node with this function. What that means is the view will lock onto that node,
     * if it is moving, the view will also move accordingly. If the view is dragged by the user, the focus is broken.
     * You can supply options to customize the effect:
     * {
     *   scale: Number,
     *   offset: {x:Number, y:Number}
     *   locked: boolean
     *   animation: { // -------------------> can be a boolean too!
     *     duration: Number
     *     easingFunction: String
     *   }
     * }
     * All options except for locked are explained in the moveTo() description below.
     * Locked denotes whether or not the view remains locked to the node once the zoom-in animation is finished.
     * Default value is true. The options object is optional in the focus method.
     */
    focus: PropTypes.shape({
        nodeId: PropTypes.string,
        options: FocusOptions,
    }),

    /** Function call.
     * You can animate or move the camera using the moveTo method. Options are:
     * {
     *   position: {x:Number, y:Number},
     *   scale: Number,
     *   offset: {x:Number, y:Number}
     *   animation: { // -------------------> can be a boolean too!
     *     duration: Number
     *     easingFunction: String
     *   }
     * }
     * The position (in canvas units!) is the position of the central focus point of the camera.
     * The scale is the target zoomlevel. Default value is 1.0. The offset (in DOM units) is how many pixels from the
     * center the view is focussed. Default value is {x:0,y:0}. For animation you can either use a Boolean to use it
     * with the default options or disable it or you can define the duration (in milliseconds) and easing function
     * manually. Available are: linear, easeInQuad, easeOutQuad, easeInOutQuad, easeInCubic, easeOutCubic,
     * easeInOutCubic, easeInQuart, easeOutQuart, easeInOutQuart, easeInQuint, easeOutQuint, easeInOutQuint.
     * You will have to define at least a scale, position or offset. Otherwise, there is nothing to move to.
     */
    moveTo: PropTypes.shape({
        options: MoveToOptions,
    }),

    /** Fit the network to the viewport. */
    fit: PropTypes.shape({
        options: FitOptions,
    }),

    /** Function call.
     * Programmatically release the focussed node.
     */
    releaseNode: PropTypes.bool,

    /** Methods to use with the configurator module. */
    /** Function call.
     * If you use the configurator, you can call this method to get an options object that contains all differences
     * from the default options caused by users interacting with the configurator.
     */
    getOptionsFromConfigurator: PropTypes.object,

    /**
     * Dash-assigned callback that should be called to report property changes
     * to Dash, to make them available for callbacks.
     */
    setProps: PropTypes.func,

};
DashNetwork.defaultProps = {
    data: {
        nodes: [{id: 1, cid: 1, label: 'Node 1', title: 'This is Node 1', level: 1},
            {id: 2, cid: 2, label: 'Node 2', title: 'This is Node 2', level: 2},
            {id: 3, label: 'Node 3', title: 'This is Node 3', level: 2},
            {id: 4, label: 'Node 4', title: 'This is Node 4', level: 3},
            {id: 5, label: 'Node 5', title: 'This is Node 5', level: 3}],
        edges: [{from: 1, to: 3},
            {from: 1, to: 2},
            {from: 2, to: 4},
            {from: 2, to: 5}]
    },
    options: {},
    enableHciEvents: false,
    enablePhysicsEvents: false,
    enableOtherEvents: false,
    enableEditMode: false,
    disableEditMode: false,
    addNodeMode: false,
    editNode: false,
    addEdgeMode: false,
    editEdgeMode: false,
    deleteSelected: false,
    destroy: false,
    redraw: false,
    canvasToDOM: null,
    DOMtoCanvas: null,
    cluster: null,
    clusterByConnection: null,
    clusterNodesByConnection: null,
    clusterByConnections: null,
    setSize: {},
    getPosition: null,
    getPositions: null,
    getBoundingBox: null,
    getConnectedEdges: null,
    getConnectedNodes: null,
    moveNode: null,
    startSimulation: null,
    stopSimulation: null,
    stabilize: null,
    resize: {},
    initRedraw: {},
    beforeDrawing: {},
    afterDrawing: {},
    animationFinished: {},
    configChange: {},
};