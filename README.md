# Webpack Stats Report
> Generating [Webpack](https://github.com/webpack/webpack) [Stats](https://webpack.js.org/api/stats/) Report in HTML Grid. 

![npm](https://img.shields.io/npm/v/webpack-stats-report)
![npm](https://img.shields.io/npm/dt/webpack-stats-report)

## Preview Example Reports
* [stats-report-wsr.html](https://cenfun.github.io/webpack-stats-report/stats-report-wsr.html)
* [stats-report-test.html](https://cenfun.github.io/webpack-stats-report/stats-report-test.html)

## Install
```sh
npm i webpack-stats-report -D
```
## Usage

### As a webpack plugin
```js
// webpack.config.js
const StatsReportPlugin = require("webpack-stats-report").StatsReportPlugin;
module.exports = {
    // ... configuration settings here ...
    plugins: [new StatsReportPlugin({ 
        //options
        title: "Stats Report - webpack-stats-report",
        output: ".temp/stats-report.html"
    })]
};
```

### As a Node API
```js
const webpack = require('webpack');
const StatsReportGenerator = require("webpack-stats-report").StatsReportGenerator;
webpack(webpackConfig, async (err, stats) => {
   await StatsReportGenerator({
        //options
        title: "Stats Report - webpack-stats-report",
        output: ".temp/stats-report.html",
        //require one more option stats
        stats: stats.toJson({
            //source for gzipSize = true
            source: true,
            reasons: false,
            chunkModules: false
        })
    });
});
```

## Options
```js
//default options
{
    title: "Stats Report",
    output: "stats-report.html",
    outputStatsJson: false,
    gzipSize: false
    ...
}
```
more details: [options.js](lib/options.js)

## Development and tests

Use Node.js 22.22.2+ (22.x), 24.15.0+ (24.x), or 26+ for the development toolchain.

```sh
npm i
npm run build       # lint and build dist/webpack-stats-report.js
npm test            # build and run the Node/Webpack regression tests
```

The tests generate fresh HTML and stats JSON in a temporary directory, without modifying the example reports in `docs/`. To also verify the standalone report UI in Chromium:

```sh
npx playwright install chromium
npm run test:browser
```

See [test/test.js](test/test.js).

## Refresh the example reports

Run `npm run docs` after installing dependencies. This rebuilds the report UI and regenerates `docs/stats-report-wsr.{html,json}` and `docs/stats-report-test.{html,json}`. Review and commit those four files to update the GitHub Pages examples. The command does not change `docs/index.html`.

## Changelog
see [CHANGELOG.md](CHANGELOG.md)