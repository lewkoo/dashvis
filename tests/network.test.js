import React from 'react';
import {cleanup, render} from '@testing-library/react';
import {afterEach, beforeEach, expect, test, vi} from 'vitest';
import {Network} from 'vis-network';
import {DashNetwork} from '../src/lib';

vi.mock('vis-network', () => ({Network: vi.fn()}));

let net, setProps, update, mount, unmount, handler;
const getters = ['getSelection', 'getSelectedNodes', 'getSelectedEdges', 'getScale',
    'getViewPosition', 'getOptionsFromConfigurator'];
const actions = ['redraw', 'enableEditMode', 'disableEditMode', 'addNodeMode', 'editNode',
    'addEdgeMode', 'editEdgeMode', 'deleteSelected', 'storePositions', 'startSimulation',
    'stopSimulation', 'unselectAll', 'releaseNode'];
const commands = [
    ['setSize', {width:'40%',height:'50%'}, ['40%', '50%']],
    ['updateEdge', {startEdgeId:7,options:{}}, [7,{}]],
    ['updateClusteredNode', {clusteredNodeId:8,options:{}}, [8,{}]],
    ['moveNode', {nodeId:1,x:2,y:3}, [1,2,3]],
    ['stabilize', 42, [42]],
    ['selectNodes', {nodeIds:[1],highlightEdges:false}, [[1],false]],
    ['selectEdges', {edgeIds:[2]}, [[2]]],
    ['setSelection', {selection:{edges:[1]},options:{}}, [{edges:[1]},{}]],
    ['focus', {nodeId:7,options:{scale:2}}, [7,{scale:2}]],
    ['moveTo', {options:{scale:3}}, [{scale:3}]],
    ['fit', {options:{nodes:[5]}}, [{nodes:[5]}]],
];
const queries = [
    ['findNode', {nodeId:1}, [1], [2], ['2']],
    ['getClusteredEdges', {baseEdgeId:3}, [3], [4], ['4']],
    ['getBaseEdges', {clusteredEdgeId:4}, [4], [3], ['3']],
    ['isCluster', {nodeId:3}, [3], false],
    ['getNodesInCluster', {clusteredNodeId:4}, [4], [2], ['2']],
    ['getPositions', {nodeIds:[2]}, [[2]], {2:{x:1,y:2}}],
    ['getPosition', {nodeId:2}, [2], {x:1,y:2}],
    ['getBoundingBox', {nodeId:4}, [4], {top:8}],
    ['getConnectedNodes', {nodeId:7,direction:'to'}, [7,'to'], [8]],
    ['getConnectedEdges', {nodeId:7}, [7], [9]],
    ['getNodeAt', {position:{x:1,y:2}}, [{x:1,y:2}], 0],
    ['getEdgeAt', {position:{x:2,y:3}}, [{x:2,y:3}], undefined, null],
];
const clusters = ['cluster', 'clusterByConnection', 'clusterNodesByConnection', 'clusterByConnections',
    'clusterByHubsize', 'clusterOutliers', 'openCluster'];
const groups = {
    enableHciEvents: 'click doubleClick oncontext hold release select selectNode selectEdge deselectNode deselectEdge dragStart dragging dragEnd controlNodeDragging controlNodeDragEnd hoverNode blurNode hoverEdge blurEdge zoom showPopup hidePopup',
    enablePhysicsEvents: 'startStabilizing stabilizationProgress stabilizationIterationsDone stabilized',
    enableOtherEvents: 'resize initRedraw beforeDrawing afterDrawing animationFinished configChange',
};

beforeEach(() => {
    handler = vi.fn();
    window.dashvisCallbacks = {handler};
    setProps = vi.fn();
    net = {physics:{options:{stabilization:{fit:true}}}};
    for (const key of [...getters, ...actions, ...clusters, ...commands.map(c => c[0]), ...queries.map(q => q[0]),
        'canvasToDOM','DOMtoCanvas','destroy','getSeed','on','off','once','setOptions']) net[key] = vi.fn();
    net.getSeed.mockReturnValue(45);
    Network.mockReset().mockImplementation(function () {return net;});
    mount = (initial = {}) => {
        let props = {id:'graph', setProps, ...initial};
        const view = render(React.createElement(DashNetwork, props));
        unmount = view.unmount;
        update = patch => {
            props = {...props, ...patch};
            view.rerender(React.createElement(DashNetwork, props));
        };
        setProps.mockClear();
        return Network.mock.calls[0];
    };
});
afterEach(() => {
    cleanup();
    delete window.dashvisCallbacks;
});

test.each(actions)('%s runs once and resets', key => {
    mount();
    update({[key]:true});
    update({style:{}});
    expect(net[key]).toHaveBeenCalledTimes(1);
    expect(setProps).toHaveBeenCalledWith({[key]:false});
});
test.each(commands)('%s forwards new arguments', (key, value, args) => {
    mount();
    update({[key]:value});
    update({[key]:null});
    expect(net[key]).toHaveBeenCalledExactlyOnceWith(...args);
});
test.each(queries)('%s publishes its result without feedback', (key, value, args, result, expected = result) => {
    mount();
    net[key].mockReturnValue(result);
    update({[key]:value});
    const response = {[key]:{...value,result:expected}};
    expect(setProps).toHaveBeenCalledWith(response);
    update(structuredClone(response));
    expect(net[key]).toHaveBeenCalledExactlyOnceWith(...args);
});
test.each(getters)('%s reports changes only', key => {
    mount();
    net[key].mockReturnValue([2]);
    update({style:{}});
    update({[key]:[2]});
    expect(setProps).toHaveBeenCalledExactlyOnceWith({[key]:[2]});
});
test.each(['canvasToDOM','DOMtoCanvas'])('%s converts once', key => {
    mount();
    net[key].mockReturnValue({x:2,y:3});
    update({[key]:{x:1,y:1}});
    update({[key]:{x:2,y:3}});
    expect(net[key]).toHaveBeenCalledExactlyOnceWith({x:1,y:1});
    expect(setProps).toHaveBeenCalledWith({[key]:{x:2,y:3}});
});
test.each(clusters)('%s resolves clustering callbacks and restores fit', key => {
    mount();
    const options = {joinCondition:'handler', processProperties:'handler'};
    const p = {nodeId:7,nodeIds:[7,8],hubsize:4,options:key==='clusterByConnections'?[options,options]:options,stabilize:true};
    update({[key]:p});
    const fn = ['clusterNodesByConnection','clusterByConnections'].includes(key) ? net.clusterByConnection : net[key];
    if (key === 'openCluster') expect(fn).toHaveBeenCalledWith(7);
    else expect(fn.mock.calls.at(-1).at(-1)).toEqual({joinCondition:handler,processProperties:handler});
    expect(net.stabilize).toHaveBeenCalledOnce();
    expect(net.setOptions).toHaveBeenLastCalledWith({physics:{stabilization:{fit:true}}});
});
for (const [flag, list] of Object.entries(groups)) {
    test.each(list.split(' '))('%s emits a Dash event', name => {
        mount({[flag]:true});
        const listener = net.on.mock.calls.find(([event]) => event === name)[1];
        const params = {controlEdge:{from:0,to:2}};
        listener(params);
        expect(setProps).toHaveBeenCalledWith({[name]:name.endsWith('Drawing')?{[name+' ID']:1}:params});
    });
    test.each(list.split(' '))('%s can be individually enabled and removed', name => {
        mount();
        update({[flag]:[name,name,'unknown']});
        expect(net.on).toHaveBeenCalledExactlyOnceWith(name,expect.any(Function));
        update({[flag]:false});
        expect(net.off).toHaveBeenCalledWith(...net.on.mock.calls[0]);
    });
}
test.each(['on','once','off'])('%s uses the exact registered function', key => {
    mount();
    update({[key]:{event_name:'click',callback:'handler'}});
    expect(net[key]).toHaveBeenCalledWith('click',handler);
});
test.each(['toString','constructor','__proto__','missing','a.b','() => 1','alert(1)','',null,7,'data'])(
    'rejects callback %j', name => {
        mount();
        window.dashvisCallbacks.data = 2;
        expect(() => update({on:{event_name:'click',callback:name}})).toThrow(/registered/);
        expect(net.on).not.toHaveBeenCalled();
    });
test('rejects unknown events', () => {
    mount();
    expect(() => update({once:{event_name:'unknown',callback:'handler'}})).toThrow(/Unknown/);
});
const paths = [
    ...['addNode','addEdge','editNode','editEdge','deleteNode','deleteEdge'].map(k => 'manipulation.'+k),
    ...['nodes','groups.red'].flatMap(k => ['ctxRenderer','chosen.label','chosen.node'].map(field => k+'.'+field)),
];
test.each(paths)('%s resolves without mutating options', path => {
    const nested = value => path.split('.').reduceRight((obj,key) => ({[key]:obj}),value);
    const options = nested('handler');
    const [, , resolved] = mount({options});
    expect(resolved).toEqual(nested(handler));
    expect(options).toEqual(nested('handler'));
    update({options:{manipulation:{addNode:false}}});
    expect(net.setOptions).toHaveBeenCalledWith({manipulation:{addNode:false}});
});
test.each(paths)('%s refuses inline code', path => {
    mount();
    const options = path.split('.').reduceRight((obj,key) => ({[key]:obj}),'function () {}');
    expect(() => update({options})).toThrow(/registered/);
});
test.each(['joinCondition','processProperties'])('refuses unknown %s', key => {
    mount();
    expect(() => update({cluster:{options:{[key]:'missing'}}})).toThrow(/registered/);
    expect(net.cluster).not.toHaveBeenCalled();
});
test.each(['nodes','edges'])('%s reconciles removal, updates and additions', key => {
    const data = {nodes:[],edges:[],[key]:[{id:1},{id:2}]};
    const [, sets] = mount({data});
    update({data:{...data,[key]:[{id:2,label:'updated'},{id:3}]}});
    expect(sets[key].get()).toEqual([{id:2,label:'updated'},{id:3}]);
    expect(Network).toHaveBeenCalledOnce();
});
test('does not write generated IDs into input', () => {
    const data = {nodes:[{id:1}],edges:[{from:1,to:1}]};
    const [, sets] = mount({data});
    expect(sets.edges.getIds()).toHaveLength(1);
    expect(data.edges[0]).not.toHaveProperty('id');
});
test('updates a large graph in place', () => {
    const nodes = Array.from({length:10000},(_,id) => ({id}));
    const [, sets] = mount({data:{nodes,edges:[]}});
    update({data:{nodes:nodes.slice(2500),edges:[]}});
    expect(sets.nodes.length).toBe(7500);
    expect(Network).toHaveBeenCalledOnce();
});
test('destroy and subsequent unmount suppress late callbacks', () => {
    mount({enableHciEvents:['click']});
    const listener = net.on.mock.calls[0][1];
    update({destroy:true});
    update({redraw:true});
    unmount();
    listener({});
    expect(net.destroy).toHaveBeenCalledOnce();
    expect(setProps).not.toHaveBeenCalled();
});
test.each(['deselectNode','deselectEdge'])('%s strips cyclic references', name => {
    mount({enableHciEvents:[name]});
    const node = {id:1};
    node.self = node;
    net.on.mock.calls[0][1]({previousSelection:{nodes:[node],edges:[2]}});
    expect(setProps).toHaveBeenCalledWith({[name]:{previousSelection:{nodes:[{id:1}],edges:[{id:2}]}}});
});
test('ignores incomplete edge operations', () => {
    mount({enableHciEvents:['controlNodeDragEnd']});
    net.on.mock.calls[0][1]({controlEdge:{from:0}});
    expect(setProps).not.toHaveBeenCalled();
});
test.each([{}, {nodes:[null], edges:[]}, {nodes:[], edges:[false]}, {nodes:[],edges:{}}])(
    'rejects invalid graph data before replacing either collection %j', data => {
        const [, sets] = mount();
        const before = sets.nodes.getIds();
        expect(() => update({data})).toThrow(/node and edge/);
        expect(sets.nodes.getIds()).toEqual(before);
    });
test.each(['on','once'])('%s registers at mount and stays stable', key => {
    mount({[key]:{event_name:'click',callback:'handler'}});
    update({style:{}});
    expect(net[key]).toHaveBeenCalledExactlyOnceWith('click',handler);
});
