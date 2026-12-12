// Performance: large tables of fields. The same rows built from aui-* components or from native controls, measured in
// this browser: the watchers, scopes and elements they add, the first render, a click anywhere (one digest of the page),
// a keystroke in one field, and groups of rows opened and closed while the others stay on the page (the SKU table of the
// performance reports). window.auiPerf.run(config) runs one measurement from code (the headless runners use it).
(function () {
    'use strict';

    const sleep = ms => new Promise(done => setTimeout(done, ms));
    // to the next frame: style, layout and paint of what the digest changed are done
    const frame = () => new Promise(done => requestAnimationFrame(() => setTimeout(done, 0)));
    const median = list => { const s = list.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

    // a numeric price field as the SKU page writes it (discountActivityInfo.ftl), and its native counterpart
    const priceAui = (field, text) => `<aui-input input-style-type="form" input-type="number" min="0.01" prefix-text="$" precision="2"
        inputmode="decimal" show-label="false" name="${field}_{{$index}}" ng-model="r.${field}" disabled="!r.id || !!t.deleting || t.searching"
        on-change="t.noop(r, $value)" on-finish="t.noop(r, $value)" placeholder="${text}"></aui-input>`;
    const priceNative = (field, text) => `<input type="number" step="0.01" min="0.01" name="${field}_{{$index}}" ng-model="r.${field}"
        ng-disabled="!r.id || !!t.deleting || t.searching" placeholder="${text}" aria-label="${text}">`;

    // the cells a row can hold: the aui-* markup and the native markup that does the same
    const CELLS = {
        check: {title: 'Select', aui: '<aui-checkbox ng-model="t.sel[r.id]" disabled="!r.id" on-change="t.noop()" aria-label="Select the row"></aui-checkbox>',
            native: '<input type="checkbox" ng-model="t.sel[r.id]" ng-disabled="!r.id" aria-label="Select the row">'},
        name: {title: 'Name', aui: '<aui-input input-style-type="form" ng-model="r.name" placeholder="Name" clearable value-max-length="60" aria-label="Name"></aui-input>',
            native: '<input type="text" ng-model="r.name" placeholder="Name" maxlength="60" aria-label="Name">'},
        price: {title: 'Price', aui: priceAui('price', 'Price'), native: priceNative('price', 'Price')},
        cost: {title: 'Cost', aui: priceAui('cost', 'Cost'), native: priceNative('cost', 'Cost')},
        stock: {title: 'Stock', aui: priceAui('stock', 'Stock'), native: priceNative('stock', 'Stock')},
        status: {title: 'Status', aui: '<aui-select ng-model="r.status" options="t.statuses" label-field="label" value-field="value" aria-label="Status"></aui-select>',
            native: '<select ng-model="r.status" ng-options="o.value as o.label for o in t.statuses" aria-label="Status"></select>'},
        date: {title: 'Date', aui: '<aui-date-picker ng-model="r.day" placeholder="Date" aria-label="Date"></aui-date-picker>',
            native: '<input type="date" ng-model="r.when" aria-label="Date">'},
        tag: {title: 'State', aui: '<aui-tag intent="{{ r.stock > 0 ? \'success\' : \'neutral\' }}">{{ r.stock > 0 ? \'In stock\' : \'Sold out\' }}</aui-tag>',
            native: '<span class="pf-tag" ng-class="{\'is-on\': r.stock > 0}">{{ r.stock > 0 ? \'In stock\' : \'Sold out\' }}</span>'},
        action: {title: '', aui: '<aui-button size="sm" on-click="t.noop(r)">Edit</aui-button>',
            native: '<button type="button" class="pf-btn" ng-click="t.noop(r)">Edit</button>'}
    };

    const ROWS = {
        sku: {label: 'SKU row: checkbox + price (the reports)', cells: ['check', 'price']},
        prices: {label: 'Three prices: checkbox + price, cost, stock', cells: ['check', 'price', 'cost', 'stock']},
        busy: {label: 'Busy row: checkbox, name, 3 prices, status, date, state, button', cells: ['check', 'name', 'price', 'cost', 'stock', 'status', 'date', 'tag', 'action']}
    };
    const LAYOUTS = {
        flat: 'One table',
        groups: 'Groups of 7 rows, closed ones removed (ng-if)',
        hidden: 'Groups of 7 rows, closed ones hidden (ng-show)'
    };
    const GROUP_SIZE = 7;

    // the measured sets: what the reports saw, then more of it
    const SETS = {
        standard: {label: 'Standard set (about 1-2 minutes)', runs: [].concat(
            ...['sku', 'prices'].map(row => [100, 400, 1000].map(rows => ({row, rows, layout: 'flat'}))),
            [100, 400].map(rows => ({row: 'busy', rows, layout: 'flat'})),
            ['groups', 'hidden'].map(layout => ({row: 'prices', rows: 399, layout}))
        )},
        heavy: {label: 'Heavy set (several minutes; the tab stops answering during each aui run)', runs: [
            {row: 'busy', rows: 1000, layout: 'flat'},
            {row: 'prices', rows: 2000, layout: 'flat'},
            {row: 'busy', rows: 2000, layout: 'flat'},
            {row: 'busy', rows: 399, layout: 'hidden'}
        ]}
    };

    function rowsMarkup(list, cells, mode) {
        return '<div class="pf-row" ng-repeat="r in ' + list + ' track by r.id"><span class="pf-num">{{ r.id }}</span>' +
            cells.map(c => '<div class="pf-cell pf-cell--' + c + '">' + CELLS[c][mode] + '</div>').join('') + '</div>';
    }

    function stageMarkup(cfg) {
        const cells = cfg.cells || ROWS[cfg.row].cells;
        const head = '<div class="pf-row pf-row--head"><span class="pf-num">#</span>' +
            cells.map(c => '<div class="pf-cell pf-cell--' + c + '">' + CELLS[c].title + '</div>').join('') + '</div>';
        if (cfg.layout === 'flat') {
            return '<form name="t.form" class="pf-table" novalidate>' + head + rowsMarkup('t.rows', cells, cfg.mode) + '</form>';
        }
        const show = cfg.layout === 'hidden' ? 'ng-show="g.open"' : 'ng-if="g.open"';
        return '<form name="t.form" class="pf-table" novalidate>' + head +
            '<div class="pf-group" ng-repeat="g in t.groups track by g.id">' +
            '<div class="pf-group__head"><button type="button" class="pf-toggle" ng-click="t.toggle(g)" aria-expanded="{{ g.open }}">{{ g.open ? \'-\' : \'+\' }}</button>' +
            '<span>Group {{ g.id }} - {{ g.rows.length }} rows</span></div>' +
            '<div class="pf-group__body" ' + show + '>' + rowsMarkup('g.rows', cells, cfg.mode) + '</div></div></form>';
    }

    function makeRows(count) {
        const list = [];
        for (let i = 1; i <= count; i += 1) {
            list.push({id: i, name: 'Item ' + i, price: 12.5 + (i % 9), cost: 8 + (i % 5), stock: (i * 7) % 40,
                status: ['draft', 'sale', 'paused', 'ended'][i % 4], day: null, when: null});
        }
        return list;
    }

    window.angular.module('auiExamples').controller('PerformanceCtrl', ['$scope', '$rootScope', '$compile', '$element',
        function ($scope, $rootScope, $compile, $element) {
            const vm = this;
            vm.ROWS = ROWS;
            vm.LAYOUTS = LAYOUTS;
            vm.SETS = SETS;
            vm.rowOptions = Object.keys(ROWS).map(k => ({value: k, label: ROWS[k].label}));
            vm.layoutOptions = Object.keys(LAYOUTS).map(k => ({value: k, label: LAYOUTS[k]}));
            vm.countOptions = [50, 100, 400, 1000, 2000].map(n => ({value: n, label: n + ' rows'}));
            vm.modeOptions = [{value: 'aui', label: 'aui-* components'}, {value: 'native', label: 'Native controls'}];
            vm.cfg = {row: 'prices', rows: 400, layout: 'flat', mode: 'aui'};
            vm.results = [];
            vm.perComponent = [];
            vm.busy = false;
            vm.status = 'Ready.';
            vm.stageNote = '';

            let stageScope = null;
            let stopAsked = false;
            const stageHost = () => $element[0].querySelector('#pf-stage');

            function counts() {
                let watchers = 0;
                let scopes = 0;
                const walk = scope => {
                    for (let s = scope; s; s = s.$$nextSibling) {
                        scopes += 1;
                        watchers += (s.$$watchers || []).length;
                        if (s.$$childHead) walk(s.$$childHead);
                    }
                };
                walk($rootScope);
                return {watchers, scopes, elements: document.getElementsByTagName('*').length};
            }

            function digestTime(times) {
                const list = [];
                for (let i = 0; i < times; i += 1) {
                    const a = performance.now();
                    $rootScope.$digest();
                    list.push(performance.now() - a);
                }
                return median(list);
            }

            async function say(text) {
                vm.status = text;
                $scope.$applyAsync();
                await frame();
                await frame();
            }

            function clearStage() {
                if (stageScope) {
                    stageScope.$destroy();
                    stageScope = null;
                }
                const host = stageHost();
                while (host.firstChild) host.removeChild(host.firstChild);
            }

            /*
             * One measurement. cfg: row (sku | prices | busy) or cells (a list of CELLS keys), rows, layout (flat | groups |
             * hidden), mode (aui | native). Each step is timed alone, with the page otherwise quiet.
             */
            async function run(cfg) {
                cfg = Object.assign({layout: 'flat', mode: 'aui'}, cfg);
                const cells = cfg.cells || ROWS[cfg.row].cells;
                const label = (cfg.cells ? cells.join('+') : cfg.row) + ', ' + cfg.rows + ' rows, ' + cfg.mode;
                clearStage();
                await sleep(300);
                await say('Measuring: ' + label + ' ...');
                const before = counts();
                const baseClick = digestTime(9);

                stageScope = $rootScope.$new();
                const t = stageScope.t = {
                    rows: [], groups: [], sel: {}, deleting: false, searching: false, noop: function () {},
                    statuses: [{label: 'Draft', value: 'draft'}, {label: 'On sale', value: 'sale'}, {label: 'Paused', value: 'paused'}, {label: 'Ended', value: 'ended'}],
                    toggle: g => { g.open = !g.open; }
                };
                const el = angular.element(stageMarkup(Object.assign({}, cfg, {cells})));
                stageHost().appendChild(el[0]);
                $compile(el)(stageScope);
                $rootScope.$digest();
                await frame();

                const data = makeRows(cfg.rows);
                const result = {label, row: cfg.cells ? cells.join('+') : cfg.row, layout: cfg.layout, mode: cfg.mode, rows: cfg.rows,
                    fields: cfg.rows * cells.length, baseClick};

                // the first render: the digest that builds the rows (closed groups: their heads only), then to the next frame
                let a = performance.now();
                stageScope.$apply(() => {
                    if (cfg.layout === 'flat') t.rows = data;
                    else {
                        const groups = [];
                        for (let i = 0; i < data.length; i += GROUP_SIZE) groups.push({id: groups.length + 1, open: false, rows: data.slice(i, i + GROUP_SIZE)});
                        t.groups = groups;
                    }
                });
                result.render = performance.now() - a;
                await frame();
                result.renderPaint = performance.now() - a;
                await sleep(400);

                // groups: every group opened at once ("Expand all")
                if (cfg.layout !== 'flat') {
                    a = performance.now();
                    stageScope.$apply(() => t.groups.forEach(g => { g.open = true; }));
                    result.expand = performance.now() - a;
                    await frame();
                    result.expandPaint = performance.now() - a;
                }
                await sleep(800);
                await frame();

                const after = counts();
                result.watchers = after.watchers - before.watchers;
                result.scopes = after.scopes - before.scopes;
                result.elements = after.elements - before.elements;
                result.heap = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null;

                // a click anywhere: one digest of the whole page (before the click's own work)
                result.click = digestTime(15);

                // a keystroke in one field of the middle row: its input event runs the page's digest
                const rowEls = stageHost().querySelectorAll('.pf-row:not(.pf-row--head)');
                const box = rowEls.length ? rowEls[Math.floor(rowEls.length / 2)].querySelector('input:not([type=checkbox]):not([type=date])') : null;
                if (box) {
                    const keys = [];
                    for (let i = 0; i < 9; i += 1) {
                        box.value = box.type === 'number' ? String(20 + i) : 'Item ' + i;
                        a = performance.now();
                        box.dispatchEvent(new Event('input', {bubbles: true}));
                        keys.push(performance.now() - a);
                        await sleep(50);
                    }
                    result.keystroke = median(keys);
                }

                // groups: the middle group closed and opened again while all the others stay open (5 times each)
                if (cfg.layout !== 'flat' && t.groups.length) {
                    const g = t.groups[Math.floor(t.groups.length / 2)];
                    const close = [];
                    const open = [];
                    const step = async (list, value) => {
                        const b = performance.now();
                        stageScope.$apply(() => { g.open = value; });
                        await frame();
                        list.push(performance.now() - b);
                        await sleep(250);
                    };
                    for (let i = 0; i < 5; i += 1) {
                        await step(close, false);
                        await step(open, true);
                    }
                    result.close7 = median(close);
                    result.open7 = median(open);
                }
                vm.stageNote = label + ' (on the page now; Clear removes it)';
                vm.status = 'Measured: ' + label + '.';
                return result;
            }

            async function runList(list) {
                vm.busy = true;
                stopAsked = false;
                const done = [];
                try {
                    for (let i = 0; i < list.length; i += 1) {
                        if (stopAsked) break;
                        for (const mode of (list[i].mode ? [list[i].mode] : ['aui', 'native'])) {
                            if (stopAsked) break;
                            await say('Run ' + (i + 1) + ' of ' + list.length + ': ' + (list[i].row || '') + ' ' + list[i].rows + ' rows, ' + mode + ' ...');
                            const r = await run(Object.assign({}, list[i], {mode}));
                            r.n = vm.results.length + 1;
                            vm.results.push(r);
                            done.push(r);
                            $scope.$applyAsync();
                            await sleep(200);
                        }
                    }
                    vm.status = stopAsked ? 'Stopped.' : 'Done.';
                } catch (e) {
                    vm.status = 'Failed: ' + (e && e.message ? e.message : e);
                } finally {
                    vm.busy = false;
                    $scope.$applyAsync();
                }
                return done;
            }

            vm.runOne = () => runList([Object.assign({}, vm.cfg)]);
            vm.runSet = key => runList(SETS[key].runs);
            vm.stop = () => { stopAsked = true; };
            vm.clear = () => { clearStage(); vm.stageNote = ''; };
            vm.clearResults = () => { vm.results = []; vm.text = ''; };

            // what one instance of each component costs, next to its native control (200 of them, one a row)
            vm.measureComponents = async () => {
                vm.busy = true;
                const N = 200;
                const list = [];
                try {
                    await say('Measuring an empty row ...');
                    const empty = await run({cells: [], rows: N, layout: 'flat', mode: 'native'});
                    for (const cell of ['check', 'name', 'price', 'status', 'date', 'tag', 'action']) {
                        for (const mode of ['aui', 'native']) {
                            await say('Measuring ' + cell + ' (' + mode + ') ...');
                            const r = await run({cells: [cell], rows: N, layout: 'flat', mode});
                            list.push({cell, mode, title: CELLS[cell].title || 'Button',
                                watchers: (r.watchers - empty.watchers) / N, scopes: (r.scopes - empty.scopes) / N,
                                elements: (r.elements - empty.elements) / N, render: (r.render - empty.render) / N * 100,
                                click: (r.click - empty.click) / N * 100});
                        }
                    }
                    vm.perComponent = list;
                    vm.status = 'Done.';
                } catch (e) {
                    vm.status = 'Failed: ' + (e && e.message ? e.message : e);
                } finally {
                    clearStage();
                    vm.stageNote = '';
                    vm.busy = false;
                    $scope.$applyAsync();
                }
                return list;
            };

            const fmt = (v, d) => (v === undefined || v === null) ? '' : Number(v).toFixed(d);
            vm.fmt = fmt;
            vm.asText = () => {
                const head = ['#', 'row', 'layout', 'controls', 'rows', 'fields', 'watchers', 'scopes', 'elements', 'render ms', 'to paint ms',
                    'expand all ms', 'click ms', 'keystroke ms', 'close 7 ms', 'open 7 ms'];
                const lines = vm.results.map(r => [r.n, r.row, r.layout, r.mode, r.rows, r.fields, r.watchers, r.scopes, r.elements,
                    fmt(r.render, 0), fmt(r.renderPaint, 0), fmt(r.expandPaint, 0), fmt(r.click, 1), fmt(r.keystroke, 1),
                    fmt(r.close7, 0), fmt(r.open7, 0)].join('\t'));
                return [head.join('\t')].concat(lines).join('\n');
            };
            vm.copy = () => {
                vm.text = vm.asText();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(vm.text).then(() => { vm.copied = true; $scope.$applyAsync(); }, () => {});
                }
            };

            // for the headless runners: one measurement, a list, the components' table
            window.auiPerf = {
                run: cfg => run(cfg).then(r => { r.n = vm.results.length + 1; vm.results.push(r); $scope.$applyAsync(); return r; }),
                runList: list => runList(list),
                components: () => vm.measureComponents(),
                clear: () => vm.clear(),
                SETS: SETS
            };
            $scope.$on('$destroy', clearStage);
        }]);
})();
