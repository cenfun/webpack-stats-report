const plus = require('eslint-config-plus');
const vue = require('eslint-plugin-vue');
const globals = require('globals');

module.exports = [
    {
        ignores: ['.temp/', 'dist/']
    },
    ... vue.configs['flat/recommended'],
    {
        files: ['**/*.{js,cjs,vue}'],
        rules: {
            ... plus.rules,
            'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'warn',
            'vue/multi-word-component-names': 'off'
        }
    },
    {
        files: ['src/**/*.{js,vue}', 'test/src/**/*.{js,vue}'],
        languageOptions: {
            globals: globals.browser
        }
    },
    {
        files: ['test/src/entry2.js'],
        languageOptions: {
            globals: {
                require: 'readonly'
            }
        }
    },
    {
        files: ['lib/**/*.js', '*.{js,cjs}', 'test/*.js', 'scripts/**/*.js'],
        languageOptions: {
            sourceType: 'commonjs',
            globals: globals.node
        }
    }
];
