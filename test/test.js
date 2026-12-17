const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const zlib = require('node:zlib');
const { inflateSync } = require('lz-utils');
const webpack = require('webpack');
const { StatsReportGenerator, StatsReportPlugin } = require('../lib');
const options = require('../lib/options.js');
const Util = require('../lib/util.js');
const fixtureConfig = require('./webpack.fixture.js');

const tempDir = async (t) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'webpack-stats-report-'));
    t.after(() => fs.rm(dir, {
        recursive: true, force: true
    }));
    return dir;
};

const compile = (webpackConfig) => new Promise((resolve, reject) => {
    webpack(webpackConfig, (err, stats) => {
        if (err) {
            reject(err);
        } else {
            resolve(stats);
        }
    });
});

const readReport = async (file) => {
    const html = await fs.readFile(file, 'utf8');
    const match = html.match(/window\.statsData='([^']+)'/);
    assert.ok(match, 'report embeds compressed stats');
    return JSON.parse(inflateSync(match[1]));
};

test('matches source, external and loader paths', () => {
    for (const prefix of ['', '.', './', '../', '../../', './../../']) {
        assert.equal(Util.formatMatchPath(`${prefix}a/b/c`), 'a/b/c');
    }
    assert.equal(Util.formatMatchPath('../../a/b/c/../'), 'a/b/c/../');
    const {
        source, external, loader
    } = options.moduleTypes;
    for (const name of ['./packages/home/src/components/ sync \\.js$', './src/mixin/ sync \\.js$', 'multi ./src/main.ts']) {
        assert.equal(Util.isMatch(name, source.patterns), true);
    }
    assert.equal(Util.isMatch('/test/cases sync ^\\.\\/[^/]+\\/index\\.js$', source.patterns), false);
    for (const name of ['name', 'pre-name', 'node_modules/pre-name', '@package/pre-name', '@pre-package/pre-name']) {
        assert.equal(Util.isMatch(`external "${name}"`, external.patterns), true);
    }
    assert.equal(Util.isMatch('../d-loader', loader.patterns), false);
    assert.equal(Util.isMatch('../../node_modules/xxx-loader/path-to', loader.patterns), true);
});

test('generates a report from grouped or partial stats and gzips binary assets as bytes', async (t) => {
    const dir = await tempDir(t);
    const binary = Buffer.from(Array.from({
        length: 256
    }, (_, i) => i));
    await fs.writeFile(path.join(dir, 'binary.png'), binary);
    const report = await StatsReportGenerator({
        output: path.join(dir, 'grouped'),
        gzipSize: true,
        stats: {
            outputPath: dir,
            assets: [{
                type: 'assets by path',
                children: [{
                    name: 'binary.png', size: binary.length
                }]
            }],
            modules: [{
                type: 'modules by path',
                children: [{
                    name: './src/index.js', size: 0, source: ''
                }]
            }]
        }
    });
    const data = await readReport(report.output);
    assert.deepEqual(data.info.errors, []);
    assert.deepEqual(data.info.warnings, []);
    assert.equal(data.assets.subs.length, 1);
    assert.equal(data.modules.subs.length, 1);
    const [asset] = data.assets.subs;
    const [module] = data.modules.subs;
    assert.equal(data.map[asset.name], 'binary.png');
    assert.equal(asset.sizeGzip, zlib.gzipSync(binary, {
        level: 9
    }).length);
    assert.equal(data.map[module.name], './src/index.js');
    assert.equal(module.sizeGzip, zlib.gzipSync('').length);

    const empty = await StatsReportGenerator({
        output: path.join(dir, 'empty'), stats: {}
    });
    const emptyData = await readReport(empty.output);
    assert.deepEqual(emptyData.assets.subs, []);
    assert.deepEqual(emptyData.modules.subs, []);
});

test('expands nested module groups and measures their child sources', async (t) => {
    const dir = await tempDir(t);
    const childSource = 'export default 1;';
    const report = await StatsReportGenerator({
        output: path.join(dir, 'nested'),
        gzipSize: true,
        stats: {
            modules: [{
                name: './src/entry.js + 1 modules',
                size: childSource.length,
                source: '// concatenated bundle',
                modules: [{
                    type: 'modules by path',
                    name: './src/',
                    children: [{
                        name: './src/child.js', size: childSource.length, source: childSource
                    }]
                }, {
                    type: 'modules by path',
                    name: './node_modules/',
                    filteredChildren: 3
                }]
            }]
        }
    });
    const data = await readReport(report.output);
    const [parent] = data.modules.subs;
    assert.deepEqual(parent.subs.map((item) => data.map[item.name]), ['./src/child.js']);
    assert.equal(parent.subs[0].sizeGzip, zlib.gzipSync(childSource).length);
});

test('compiles a Webpack fixture and produces a fresh standalone report and stats JSON', async (t) => {
    const dir = await tempDir(t);
    const output = path.join(dir, 'report.html');
    const config = fixtureConfig(dir);
    config.plugins = [... config.plugins, new StatsReportPlugin({
        title: 'Stats Report - test', output, outputStatsJson: true, gzipSize: true
    })];
    const stats = await compile(config);
    const diagnostics = stats.toString({
        all: false, errors: true, errorDetails: true, warnings: true, colors: false
    });
    assert.equal(stats.hasErrors(), false, diagnostics);
    assert.equal(stats.hasWarnings(), false, diagnostics);

    const data = await readReport(output);
    const raw = JSON.parse(await fs.readFile(path.join(dir, 'report.json'), 'utf8'));
    assert.equal(data.title, 'Stats Report - test');
    assert.equal(data.info.hash, stats.hash);
    assert.equal(raw.hash, stats.hash);
    assert.deepEqual(data.assets.subs.map((asset) => data.map[asset.name]).sort(), ['entry1.js', 'entry2.js']);
    assert.ok(data.assets.subs.every((asset) => asset.sizeGzip > 0));
    assert.ok(data.modules.subs.length > 0);

    await t.test('renders, switches tabs, filters and opens module UI in Chromium', {
        skip: !process.argv.includes('--browser')
    }, async () => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch();
        try {
            const page = await browser.newPage();
            page.setDefaultTimeout(5000);
            const errors = [];
            page.on('pageerror', (error) => errors.push(error));
            await page.goto(pathToFileURL(output).href);
            await page.getByText('Stats Report - test', {
                exact: true
            }).waitFor();
            const tabBar = page.locator('.vui-tab.vui-report-header');
            assert.notEqual(await tabBar.evaluate((element) => {
                return element.ownerDocument.defaultView.getComputedStyle(element).backgroundColor;
            }), 'rgba(0, 0, 0, 0)');
            for (const width of [1280, 360]) {
                await page.setViewportSize({
                    width, height: 720
                });
                const header = await tabBar.boundingBox();
                const title = await tabBar.locator(':scope > .vui-title').boundingBox();
                const webpackIcon = await tabBar.locator(':scope > .vui-report-links .vui-icon-webpack').boundingBox();
                const githubIcon = await tabBar.locator(':scope > .vui-report-links .vui-icon-github').boundingBox();
                assert.ok(Math.abs((title.x + title.width / 2) - (header.x + header.width / 2)) <= 1);
                assert.ok(Math.abs((header.x + header.width) - (githubIcon.x + githubIcon.width) - 10) <= 1);
                assert.ok(webpackIcon.x + webpackIcon.width < githubIcon.x);
                assert.equal(webpackIcon.y, githubIcon.y);
            }
            await page.setViewportSize({
                width: 1280, height: 720
            });
            const modules = page.locator('.vui-grid-modules');
            await modules.locator('.tg-row').first().waitFor();
            await page.getByText('Assets', {
                exact: true
            }).click();
            await page.locator('.vui-grid-assets .tg-row').first().waitFor();
            await page.locator('.vui-pane:visible input').fill('entry2');
            await page.locator('.vui-pane:visible .vui-filter-info').getByText(/Found 1 assets/).waitFor();
            await page.getByText('Modules', {
                exact: true
            }).click();
            await modules.locator('.tg-row').first().waitFor();
            await modules.locator('.tg-row .tg-cell').first().dblclick();
            await page.getByText('Module Detail', {
                exact: true
            }).waitFor();
            await page.locator('.vui-flyover-icon:has(.vui-icon-close)').click();
            await page.getByText('Module Detail', {
                exact: true
            }).waitFor({
                state: 'hidden'
            });
            await page.getByText('Module Types', {
                exact: true
            }).click();
            await page.getByText('Module Types Definition', {
                exact: true
            }).waitFor();
            await page.locator('.vui-modal-table tbody tr').first().waitFor();
            assert.deepEqual(errors, []);
        } finally {
            await browser.close();
        }
    });
});
