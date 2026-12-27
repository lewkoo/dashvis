# Migrating from 0.1.x to 0.2.0

Use Python 3.11 or newer and Dash 4.5.2–4.x. Change `app.run_server()` to `app.run()`. Use the installation steps in the README for this unreleased version. The component now uses vis-network 10 and vis-data 8. Update any separately hosted stylesheets to match.

## Move JavaScript out of Dash properties

Previously, `{"event_name": "click", "callback": "function log(e) { console.log(e); }"}` passed source code to the browser. Inline code now raises a validation error. Define functions in an application-owned file such as `assets/network.js` before rendering the graph.

```js
window.dashvisCallbacks = {
    log: event => console.log(event),
    save: (item, done) => done(item),
    join: node => node.cid === 1,
    summarize: (options, children) => ({...options, label: String(children.length)}),
    highlight: values => { values.color = 'orange'; },
    draw: ({ctx, x, y}) => ({
        drawNode() { ctx.fillRect(x - 5, y - 5, 10, 10); },
        nodeDimensions: {width: 10, height: 10}
    })
};
```

Replace each old function string with its registered name. Keep signatures compatible with the corresponding vis-network method.

| Property | Old value example | New value |
| --- | --- | --- |
| on, once, off | `callback: "function log(e) { console.log(e); }"` | `{"event_name": "click", "callback": "log"}` |
| options.manipulation.addNode, addEdge, editNode, editEdge, deleteNode, deleteEdge | `"function(item, done) { done(item); }"` | `"save"` |
| cluster options joinCondition | `"node => node.cid === 1"` | `"join"` |
| cluster options processProperties | `"(options, children) => ({...options, label: String(children.length)})"` | `"summarize"` |
| options.nodes.ctxRenderer and options.groups[group].ctxRenderer | Inline renderer returning drawNode and nodeDimensions | `"draw"` with shape `"custom"` |
| chosen.node and chosen.label in nodes or groups | `"values => { values.color = 'orange'; }"` | `"highlight"` |

Use the same registered function and event name for removal. Keep registry entries stable for the lifetime of the graph. Callback names must be simple identifiers, directly owned by the registry. Unknown names and dotted paths are rejected. Register only functions that all callers of your app are allowed to invoke.

## Other corrections

- Use `edgeIds` for selectEdges. Pass `position` with x and y to getNodeAt and getEdgeAt. Their result is a single ID or null.
- Send a fresh command to repeat an operation. Mount a new graph after destroy.
- The examples use Dash text areas and the local [callback registry](assets/callbacks.js). The former live JavaScript editor has been removed.
