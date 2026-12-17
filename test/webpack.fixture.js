const path = require('node:path');
const config = require('../webpack.config.js');

module.exports = (outputPath) => ({
    ... config,
    context: path.resolve(__dirname, '..'),
    entry: {
        entry1: './test/src/entry1.js', entry2: './test/src/entry2.js'
    },
    output: {
        path: outputPath, filename: '[name].js'
    },
    externals: ['vue']
});
