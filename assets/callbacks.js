window.dashvisCallbacks = {
    logEvent: event => console.log('Network event', event),
    joinFirst: node => node.cid === 1,
    keepProperties: options => options,
    labelNode: (node, done) => done({...node, label: 'hello world'}),
};
