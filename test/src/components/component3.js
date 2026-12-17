import Component from './component.vue';

// Test dependencies bundled from node_modules.
import semver from 'semver';

// test ignore
// "browser": {
//     "fs": false,
//     "os": false
// },
import 'fs';
import 'os';

// test other
import options from '../../../lib/options.js';

// test module
import EC from 'eight-colors';

import json5 from 'json5';

// error modules
// import errorModule from 'error-module';

const component = {
    semver,
    options,
    EC,
    json5,
    // errorModule,
    Component
};

export default component;
