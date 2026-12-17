const sass = require('sass-embedded');
const VueLoaderPlugin = require('vue-loader').VueLoaderPlugin;
const TerserPlugin = require('terser-webpack-plugin');
const { DefinePlugin } = require('webpack');

module.exports = {
    mode: 'production',
    // mode: 'development',
    // https://webpack.js.org/configuration/devtool/#devtool
    // devtool: 'source-map',

    output: {
        filename: 'webpack-stats-report.js',
        umdNamedDefine: true,
        library: 'webpack-stats-report',
        libraryTarget: 'umd'
    },

    plugins: [new VueLoaderPlugin(), new DefinePlugin({
        __VUE_OPTIONS_API__: false,
        __VUE_PROD_DEVTOOLS__: false,
        __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false
    })],

    // The report intentionally ships as one self-contained script.
    performance: {
        maxAssetSize: 320 * 1024,
        maxEntrypointSize: 320 * 1024
    },

    optimization: {
        // minimize: true, auto enabled with production mode
        minimizer: [
            new TerserPlugin({
                terserOptions: {
                    output: {
                        comments: false
                    }
                },
                extractComments: false
            })
        ]
    },

    module: {
        parser: {
            javascript: {
                exportsPresence: 'error'
            }
        },
        rules: [{
            test: /\.js$/,
            exclude: /node_modules/,
            use: {
                loader: 'babel-loader',
                options: {
                    cacheDirectory: false,
                    babelrc: false,
                    presets: [['@babel/preset-env', {
                        'targets': [
                            'defaults',
                            'not IE 11',
                            'maintained node versions'
                        ]
                    }]]
                }
            }
        }, {
            test: /\.(css|scss)$/,
            use: [{
                loader: 'style-loader',
                options: {
                    // Reuses a single style element
                    injectType: 'singletonStyleTag',
                    attributes: {
                        // Add custom attrs to style for debug
                        context: 'webpack-stats-report'
                    }
                }
            }, {
                loader: 'css-loader',
                options: {
                    esModule: false,
                    import: false,
                    sourceMap: false
                }
            }, {
                loader: 'sass-loader',
                options: {
                    implementation: sass, api: 'modern-compiler'
                }
            }]
        }, {
            test: /\.vue$/,
            loader: 'vue-loader'
        }, {
            test: /\.(svg|png)$/i,
            type: 'asset/inline'
        }]
    }
};
