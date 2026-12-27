const TerserPlugin = require("terser-webpack-plugin");
const path = require('node:path');

module.exports = {
    optimization: {minimizer: [new TerserPlugin()]},
    entry: './src/lib/index.js',
    output: {
        path: path.resolve(__dirname, 'dashvis'),
        filename: 'dashvis.min.js',
        library: {name: 'dashvis', type: 'window'},
    },
    devtool: 'source-map',
    externals: {react: 'React'},
};
