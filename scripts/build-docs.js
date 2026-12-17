// npm run docs: rebuild the two GitHub Pages report snapshots in docs/.
const fs = require('node:fs/promises');
const path = require('node:path');
const webpack = require('webpack');
const { StatsReportGenerator } = require('../lib');
const config = require('../webpack.config.js');
const fixtureConfig = require('../test/webpack.fixture.js');

const root = path.resolve(__dirname, '..');

const compile = (webpackConfig) => new Promise((resolve, reject) => {
    webpack(webpackConfig, (error, stats) => {
        if (error) {
            reject(error);
        } else if (stats.hasErrors()) {
            reject(new Error(stats.toString({
                all: false, errors: true, errorDetails: true
            })));
        } else {
            if (stats.hasWarnings()) {
                console.warn(stats.toString({
                    all: false, warnings: true
                }));
            }
            resolve(stats);
        }
    });
});

const writeReport = async (stats, name, title) => {
    await StatsReportGenerator({
        stats,
        title,
        output: path.join(root, 'docs', `${name}.html`),
        outputStatsJson: true,
        gzipSize: true
    });
    console.log(`Updated docs/${name}.html and docs/${name}.json`);
};

const buildDocs = async () => {
    const tempRoot = path.join(root, '.temp');
    await fs.mkdir(tempRoot, {
        recursive: true
    });
    const dir = await fs.mkdtemp(path.join(tempRoot, 'docs-'));
    try {
        const selfStats = await compile({
            ... config, context: root
        });
        const fixtureStats = await compile(fixtureConfig(dir));
        await writeReport(selfStats, 'stats-report-wsr', 'Stats Report - webpack-stats-report');
        await writeReport(fixtureStats, 'stats-report-test', 'Stats Report - test');
    } finally {
        await fs.rm(dir, {
            recursive: true, force: true
        });
    }
};

buildDocs().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
