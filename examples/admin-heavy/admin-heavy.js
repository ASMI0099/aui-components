// The heavy admin page of the performance lab: a price activity editor shaped like the platform's discount editor,
// larger in every direction. 12,000 products (the demo backend: its own), each with 6-13 SKUs, each SKU sold by 4-9
// stores: a row per SKU and store (included, price, limit, stock, track, channel, start, priority, note, Apply).
//
//   filters      five fields always shown; 88 more from the API's field list (GET /activities/{id}/filter-fields)
//                in a panel that opens and closes with the same motion as the table's groups; saved views
//   table        frozen product column and actions, 18 product columns (shown, hidden, resized: kept in this
//                browser), the products' SKUs and their stores in containers that move; keyword marked
//   pages        20 - 10,000 products: up to 200 with their rows, above that the rows of a product load as it
//                opens, and the page's products are built a part per frame
//   selection    a batch bar: batch edit (a preview, saved in parts), include / exclude, open, export
//   dialogs      the offer (eight sections), the product's details (about 80 attributes, a year of prices drawn),
//                batch edit, columns, saved views, import, validation with Go to the row, the log, shortcuts
//   live stock   the open rows' stock asked every 5 s; a changed cell flashes
//
// Address: ?kit= (see ah-kit.js), ?form=1 (the rows inside a page <form>), ?source=backend (the demo backend on
// 127.0.0.1:8080 instead of the dev server's mock API), ?delay=, ?fail= (passed to the API), ?cv=0 (the groups'
// containers without content-visibility at rest, as the platform's page). window.auiAdminLab drives it from code.
(function () {
    'use strict';

    const AH = window.AH;
    const query = AH.query;
    const KIT = AH.KIT;
    const aui = AH.aui;
    const ROOT = new URL('../../', document.currentScript.src).pathname;
    const IN_FORM = query.get('form') === '1';
    const SOURCE = query.get('source') === 'backend' ? 'backend' : 'mock';
    const API = SOURCE === 'backend' ? 'http://127.0.0.1:8080/api/v1' : ROOT + 'api/v1';
    const ACTIVITY = 1;
    if (query.get('cv') !== '0') document.documentElement.classList.add('ah-cv');
    // Expand all adds at most this many rows a frame (the real page's batch)
    const BATCH_ROWS = 8;
    // pages up to this many products load their rows with them; larger ones per product as it opens
    const EAGER_MAX = 200;
    // a large page's products built this many a frame
    const MOUNT_CHUNK = 250;
    // saves of many rows go in parts of this size
    const SAVE_PART = 2000;
    const PASS_ON = {};
    ['delay', 'fail'].forEach(function (key) { if (query.has(key)) PASS_ON[key] = query.get(key); });
    const STORE_VIEWS = 'aui-admin-heavy.views';
    const STORE_COLUMNS = 'aui-admin-heavy.columns';
    const STORE_KPIS = 'aui-admin-heavy.summary';

    /** The product table's columns: key, label, width (px); lead and actions always shown (and frozen). */
    const COLUMNS = [
        {key: 'lead', label: 'Product', width: 440}, {key: 'cat', label: 'Category', width: 170}, {key: 'state', label: 'State', width: 96},
        {key: 'tags', label: 'Tags', width: 220}, {key: 'base', label: 'Base price', width: 106}, {key: 'act', label: 'Activity price', width: 150},
        {key: 'disc', label: 'Discount', width: 90}, {key: 'margin', label: 'Margin', width: 90}, {key: 'stock', label: 'Stock', width: 170},
        {key: 'sales', label: 'Sales, 30 days', width: 150}, {key: 'rating', label: 'Rating', width: 170}, {key: 'wh', label: 'Warehouse', width: 140},
        {key: 'buyer', label: 'Buyer', width: 100}, {key: 'channels', label: 'Channels', width: 170}, {key: 'period', label: 'Sale period', width: 196},
        {key: 'updated', label: 'Updated', width: 110}, {key: 'rows', label: 'Rows', width: 140}, {key: 'actions', label: '', width: 168}
    ];
    AH.COLUMNS = COLUMNS;
    AH.IN_FORM = IN_FORM;

    // ------------------------------------------------------------------ helpers

    const frame = () => new Promise(done => requestAnimationFrame(() => setTimeout(done, 0)));
    const pad = n => String(n).padStart(2, '0');
    /** A day as 'YYYY-MM-DD', from a text or a Date (the native date fields hold Dates). */
    function day(value) {
        if (!value) return '';
        if (value instanceof Date) return isNaN(value) ? '' : value.getFullYear() + '-' + pad(value.getMonth() + 1) + '-' + pad(value.getDate());
        return String(value).slice(0, 10);
    }
    /** A day for this kit's date fields. */
    const dayValue = text => (aui('date') ? (text || null) : (text ? new Date(String(text).slice(0, 10) + 'T00:00:00') : null));
    /** A time of day as 'HH:mm' (the native time field holds a Date). */
    const timeText = v => (!v ? '' : v instanceof Date ? (isNaN(v) ? '' : pad(v.getHours()) + ':' + pad(v.getMinutes())) : String(v).slice(0, 5));
    const whole = v => v === null || v === undefined || v === '' || (typeof v === 'number' && isFinite(v) && v >= 0 && Math.floor(v) === v);
    const empty = v => v === null || v === undefined || v === '';
    // money with thousands separators (one formatter, made once: thousands of cells use it)
    const MONEY = new Intl.NumberFormat('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    const money = n => '$' + MONEY.format(Number(n));
    const range = (a, b, f) => (a === Infinity ? '-' : a === b ? f(a) : f(a) + ' - ' + f(b));
    const round2 = n => Math.round(n * 100) / 100;
    const CHANNELS = ['both', 'online', 'store'];

    /** A row's values checked as the server checks them: the first problem, or ''. */
    function rowProblem(i) {
        if (typeof i.price !== 'number' || !isFinite(i.price) || i.price < 0.01) return 'a price of at least 0.01 is needed';
        if (Math.abs(i.price * 100 - Math.round(i.price * 100)) > 1e-6) return 'the price has more than two decimals';
        if (!whole(i.limit)) return 'the limit must be a whole number, 0 or more';
        if (!whole(i.stock)) return 'the stock must be a whole number, 0 or more';
        if (i.track && empty(i.stock)) return 'tracked stock needs a number';
        if (i.channel !== undefined && CHANNELS.indexOf(i.channel) === -1) return 'the channel is unknown';
        if (!empty(i.priority) && !(whole(i.priority) && i.priority <= 99)) return 'the priority is a whole number 0-99';
        if (i.note && String(i.note).length > 100) return 'the note is longer than 100 characters';
        return '';
    }
    const rowBody = i => ({id: i.id, price: i.price, limit: empty(i.limit) ? null : i.limit, stock: empty(i.stock) ? null : i.stock,
        track: !!i.track, active: !!i.active, channel: i.channel || 'both', priority: empty(i.priority) ? 0 : i.priority, note: i.note || '',
        startsAt: day(i.startsAt) || null});
    /** A seeded walk (the products' 12 weeks of sales, drawn as a line): the same for the same product. */
    function trendOf(id, level) {
        let a = (id * 2654435761) >>> 0;
        const next = () => {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = Math.imul(a ^ (a >>> 15), a | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const points = [];
        let v = level / 4 + 1;
        for (let k = 0; k < 12; k++) {
            v = Math.max(0, v * (0.8 + next() * 0.45));
            points.push(Math.round(v));
        }
        return points;
    }
    const read = function (key, fallback) {
        try {
            const v = JSON.parse(localStorage.getItem(key));
            return v === null ? fallback : v;
        } catch (e) {
            return fallback;
        }
    };
    const write = function (key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) { /* private mode: kept for this visit only */ }
    };

    window.angular.module('auiExamples')
        .controller('AdminHeavyCtrl', ['$scope', '$http', '$q', '$timeout', '$interval', '$rootScope', 'AuiStatus', 'AuiMessage', 'AuiMessageBox',
            function ($scope, $http, $q, $timeout, $interval, $rootScope, AuiStatus, AuiMessage, AuiMessageBox) {
                const vm = this;
                const opts = list => list.map(v => (typeof v === 'object' ? v : {value: v, label: v}));
                vm.states = [{value: 'active', label: 'Active'}, {value: 'paused', label: 'Paused'}];
                vm.boolOptions = [{value: 'true', label: 'Yes'}, {value: 'false', label: 'No'}];
                vm.rules = [{value: 'percent', label: 'Percent off'}, {value: 'amount', label: 'Amount off'}, {value: 'fixed', label: 'A fixed price'},
                    {value: 'tiered', label: 'Tiers by quantity'}];
                vm.roundings = [{value: 'none', label: 'To the cent'}, {value: '.99', label: 'Ending in .99'}, {value: '.95', label: 'Ending in .95'},
                    {value: '.49', label: 'Ending in .49'}, {value: 'whole', label: 'Whole dollars'}];
                vm.channels = [{value: 'both', label: 'Online and stores'}, {value: 'online', label: 'Online only'}, {value: 'store', label: 'Stores only'}];
                vm.channelText = {both: 'Online and stores', online: 'Online only', store: 'Stores only'};
                vm.backorders = [{value: 'no', label: 'Stop the offer'}, {value: 'allow', label: 'Take back orders'}, {value: 'notify', label: 'Stop, tell shoppers when back'}];
                vm.alertWays = [{value: 'email', label: 'Email'}, {value: 'task', label: 'A task in the inbox'}, {value: 'both', label: 'Both'}];
                vm.zones = opts(['Store local time', 'Head office time', 'UTC']);
                vm.endActions = [{value: 'list', label: 'Back to the list price'}, {value: 'keep', label: 'Keep the activity price'}, {value: 'pause', label: 'Pause the rows'}];
                vm.weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, k) => ({id: k + 1, name: d}));
                vm.stackings = [{value: 'none', label: 'No coupons on top'}, {value: 'coupons', label: 'Shop coupons on top'}, {value: 'all', label: 'Every coupon on top'}];
                vm.memberTiers = opts(['Basic', 'Silver', 'Gold', 'Platinum', 'Staff']);
                vm.openLimits = [{value: 400, label: 'Open 400 rows'}, {value: 1000, label: 'Open 1,000 rows'}, {value: 4000, label: 'Open 4,000 rows'},
                    {value: 10000, label: 'Open 10,000 rows'}, {value: 0, label: 'Open every row'}];
                vm.stateText = {loading: 'Saving…', done: 'Saved', failed: 'Not saved'};
                vm.stockIntent = {'In stock': 'success', 'Low stock': 'warning', 'Out of stock': 'danger', Backorder: 'neutral'};
                vm.sizes = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
                vm.densities = [{value: 'comfortable', label: 'Comfortable'}, {value: 'compact', label: 'Compact'}];
                vm.batchPrice = [{value: 'keep', label: 'Keep'}, {value: 'set', label: 'Set a price'}, {value: 'percent', label: 'Percent off the list price'},
                    {value: 'amount', label: 'Amount off the list price'}];
                vm.batchSet = [{value: 'keep', label: 'Keep'}, {value: 'set', label: 'Set to'}, {value: 'clear', label: 'Clear'}];
                vm.batchFlag = [{value: 'keep', label: 'Keep'}, {value: 'on', label: 'Yes'}, {value: 'off', label: 'No'}];
                vm.batchActiveOptions = [{value: 'keep', label: 'Keep'}, {value: 'on', label: 'Include'}, {value: 'off', label: 'Exclude'}];
                vm.batchChannel = [{value: 'keep', label: 'Keep'}].concat(vm.channels);
                vm.logKinds = [{value: 'load', label: 'Loads'}, {value: 'save', label: 'Saves'}, {value: 'edit', label: 'Offers'}, {value: 'batch', label: 'Batch edits'},
                    {value: 'import', label: 'Imports'}, {value: 'check', label: 'Checks'}, {value: 'live', label: 'Live stock'}];
                vm.editTabs = [{key: 'overview', label: 'Overview'}, {key: 'pricing', label: 'Pricing'}, {key: 'stock', label: 'Stock'}, {key: 'stores', label: 'Stores'},
                    {key: 'schedule', label: 'Schedule'}, {key: 'channels', label: 'Channels and limits'}, {key: 'skus', label: 'SKUs'}, {key: 'history', label: 'History'}];
                vm.detailTabs = [{key: 'attributes', label: 'Attributes'}, {key: 'prices', label: 'Price history'}, {key: 'matrix', label: 'Prices by store'}];
                vm.keyList = [{keys: '/', text: 'Go to the Product filter'}, {keys: '?', text: 'This list'}, {keys: 'Alt+F', text: 'Show or hide the more filters'},
                    {keys: 'Alt+E', text: 'Expand all, or collapse all'}, {keys: 'Ctrl+S', text: 'Save all'}, {keys: 'Alt+→', text: 'The next page'},
                    {keys: 'Alt+←', text: 'The page before'}, {keys: 'Ctrl+Enter', text: 'In the offer dialog: Save'}, {keys: 'Escape', text: 'Close the dialog or the menu'}];
                // the lists of the dialogs, until the API's field list gives them
                vm.opts = {tags: opts(['New', 'Bestseller', 'Clearance', 'Limited', 'Eco', 'Exclusive', 'Bundle deal', 'Seasonal', 'Online only', 'Gift idea']),
                    visibility: opts(['Public', 'Members only', 'Hidden']), channelPriority: opts(['Low', 'Normal', 'High', 'Top'])};

                vm.filter = {x: {}};
                vm.more = {open: false, closing: false, instant: false};
                vm.fields = [];
                vm.fieldGroups = [];
                vm.fieldsError = '';
                vm.page = 1;
                vm.size = 50;
                vm.total = 0;
                vm.products = [];
                vm.loading = false;
                vm.mounting = null;
                vm.saving = false;
                vm.expanded = false;
                vm.openLimit = 4000;
                vm.lazy = false;
                vm.word = '';
                vm.sum = {products: 0, skus: 0, rows: 0, open: 0, dirty: 0, belowCost: 0, margin: 0, discount: 0, revenue: 0, sales: 0, stock: 0};
                vm.lists = {stores: [], categories: []};
                vm.last = '';
                vm.activity = null;
                vm.activityLead = '';
                vm.applied = [];
                vm.activeRows = 0;
                vm.sel = {all: false, count: 0};
                vm.log = [];
                vm.live = {on: false, text: '', busy: false};
                vm.views = read(STORE_VIEWS, []);
                // the figures over the table: shown by default, hidden or shown as last chosen on this browser
                vm.kpisOpen = read(STORE_KPIS, true);
                vm.toggleKpis = () => { vm.kpisOpen = !vm.kpisOpen; write(STORE_KPIS, vm.kpisOpen); };
                const items = new Map();   // row id -> {item, sku, product}, of the loaded rows

                // ---------------------------------------------------------- the API

                function api(method, path, params, body, options) {
                    const clean = {};
                    Object.keys(params || {}).forEach(function (k) {
                        const v = params[k];
                        if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)) clean[k] = Array.isArray(v) ? v.join(',') : v;
                    });
                    return $http({method: method, url: API + path, params: Object.assign(clean, PASS_ON), data: body,
                        timeout: options && options.timeout, headers: options && options.headers}).then(function (response) {
                        return response.data.data;
                    }, function (response) {
                        const message = response.data && response.data.message ? response.data.message
                            : response.status === -1 ? 'The request was cancelled or the server is not there' : 'HTTP ' + response.status;
                        const error = new Error(message);
                        error.status = response.status;
                        return $q.reject(error);
                    });
                }
                const A = '/activities/' + ACTIVITY;

                /** The stores (shops) that sell in the activity, page by page; a lookup asks by id. */
                vm.loadStores = function ($request) {
                    if ($request.values) return api('GET', A + '/shops', {ids: $request.values}, null, {timeout: $request.cancel});
                    return api('GET', A + '/shops', {isPaging: 'true', keyword: $request.query, page: $request.page, size: $request.pageSize},
                        null, {timeout: $request.cancel});
                };
                vm.loadCategories = function ($request) {
                    if ($request.values) return api('GET', '/categories/paths', {ids: $request.values}, null, {timeout: $request.cancel});
                    return api('GET', '/categories/flat', {}, null, {timeout: $request.cancel});
                };
                // every store of the activity: the native lists and the batch dialog's
                api('GET', A + '/shops', {}).then(function (list) {
                    vm.lists.stores = list;
                    vm.storeOptions = list.map(s => ({value: s.id, label: s.name}));
                });
                if (!aui('select')) {
                    api('GET', '/categories/flat', {}).then(function (nodes) {
                        const skip = new Set();
                        vm.lists.categories = nodes.filter(function (n) {
                            if (skip.has(n.parentId) || (n.parentId === null && (n.name === 'Sample Data' || n.name.indexOf('Edge Cases') === 0))) {
                                skip.add(n.id);
                                return false;
                            }
                            return n.level <= 3;
                        }).map(n => ({id: n.id, label: '  '.repeat(n.level - 1) + n.name}));
                    });
                }
                // the native kits' checkbox lists
                vm.allOf = (model, list) => !!(model && list && list.length && list.every(x => model.indexOf(x.id) !== -1));
                vm.flipAll = (model, list) => (vm.allOf(model, list) ? [] : list.map(x => x.id));
                vm.flip = function (model, id) {
                    const at = model.indexOf(id);
                    if (at === -1) model.push(id);
                    else model.splice(at, 1);
                };
                vm.pagesOf = o => Math.max(1, Math.ceil(o.total / o.size));

                // ---------------------------------------------------------- the log

                let logId = 0;
                function addLog(kind, title, text, productId) {
                    vm.log.unshift({id: ++logId, kind: kind, title: title, text: text, productId: productId || null, at: new Date()});
                    if (vm.log.length > 1000) vm.log.length = 1000;
                }

                // ---------------------------------------------------------- the filter fields

                api('GET', A + '/filter-fields').then(function (fields) {
                    vm.fields = fields;
                    const groups = [];
                    fields.forEach(function (f) {
                        let g = groups.filter(x => x.name === f.group)[0];
                        if (!g) groups.push(g = {name: f.group, key: f.group.toLowerCase(), fields: []});
                        g.fields.push(f);
                        if (f.options) vm.opts[f.key] = opts(f.options);
                    });
                    vm.fieldGroups = groups;
                }, function (error) {
                    vm.fieldsError = 'The server has no filter fields (' + error.message + ').';
                });
                const fieldByKey = key => vm.fields.filter(f => f.key === key)[0];
                function isSet(f) {
                    const x = vm.filter.x;
                    if (f.type === 'range' || f.type === 'dates') return !empty(x[f.key + '_min']) || !empty(x[f.key + '_max']);
                    if (f.type === 'multi') return !!(x[f.key] && x[f.key].length);
                    return !empty(x[f.key]);
                }
                /** How many of the more fields are set (of one group, or of all). */
                vm.setIn = function (group) {
                    let n = 0;
                    vm.fields.forEach(f => { if ((!group || f.group === group) && isSet(f)) n += 1; });
                    return n;
                };
                vm.clearMore = function () {
                    vm.filter.x = {};
                };
                /** The more fields as the API's parameters: a.<key>, a.<key>.min, a.<key>.max. */
                function fieldParams() {
                    const p = {};
                    const x = vm.filter.x;
                    vm.fields.forEach(function (f) {
                        if (!isSet(f)) return;
                        if (f.type === 'range') {
                            if (!empty(x[f.key + '_min'])) p['a.' + f.key + '.min'] = x[f.key + '_min'];
                            if (!empty(x[f.key + '_max'])) p['a.' + f.key + '.max'] = x[f.key + '_max'];
                        } else if (f.type === 'dates') {
                            if (day(x[f.key + '_min'])) p['a.' + f.key + '.min'] = day(x[f.key + '_min']);
                            if (day(x[f.key + '_max'])) p['a.' + f.key + '.max'] = day(x[f.key + '_max']);
                        } else if (f.type === 'multi') {
                            p['a.' + f.key] = x[f.key].join('|');
                        } else {
                            p['a.' + f.key] = x[f.key];
                        }
                    });
                    return p;
                }
                const unit = f => (f.unit ? (f.unit === '$' ? '$' : ' ' + f.unit) : '');
                /** The filters a load was asked with, as removable tags. */
                function appliedOf(f) {
                    const list = [];
                    const state = vm.states.filter(x => x.value === f.state)[0];
                    if (f.keyword) list.push({key: 'keyword', text: 'Product: ' + f.keyword});
                    if (state) list.push({key: 'state', text: 'State: ' + state.label});
                    if (f.categoryIds && f.categoryIds.length) list.push({key: 'categoryIds', text: 'Categories: ' + f.categoryIds.length});
                    if (f.storeIds && f.storeIds.length) list.push({key: 'storeIds', text: 'Stores: ' + f.storeIds.length});
                    if (day(f.from) || day(f.to)) list.push({key: 'period', text: 'Sale period: ' + (day(f.from) || '…') + ' - ' + (day(f.to) || '…')});
                    vm.fields.forEach(function (field) {
                        if (!isSet(field)) return;
                        const x = f.x;
                        let text;
                        if (field.type === 'range') {
                            const lo = x[field.key + '_min'];
                            const hi = x[field.key + '_max'];
                            const u = unit(field);
                            const show = v => (u === '$' ? '$' + v : v + u);
                            text = empty(hi) ? 'from ' + show(lo) : empty(lo) ? 'up to ' + show(hi) : show(lo) + ' - ' + show(hi);
                        } else if (field.type === 'dates') {
                            text = (day(x[field.key + '_min']) || '…') + ' - ' + (day(x[field.key + '_max']) || '…');
                        } else if (field.type === 'multi') {
                            const v = x[field.key];
                            text = v.slice(0, 2).join(', ') + (v.length > 2 ? ' +' + (v.length - 2) : '');
                        } else if (field.type === 'bool') {
                            text = x[field.key] === 'true' ? 'Yes' : 'No';
                        } else {
                            text = x[field.key];
                        }
                        list.push({key: 'x.' + field.key, text: field.label + ': ' + text});
                    });
                    return list;
                }
                vm.appliedText = () => vm.applied.map(c => c.text).join('; ');

                // ---------------------------------------------------------- saved views

                /** The filters as plain values (days as texts), to keep. */
                function filterToKeep(f) {
                    const copy = angular.copy(f);
                    copy.from = day(f.from) || null;
                    copy.to = day(f.to) || null;
                    vm.fields.filter(x => x.type === 'dates').forEach(function (x) {
                        ['_min', '_max'].forEach(function (end) {
                            if (copy.x[x.key + end]) copy.x[x.key + end] = day(f.x[x.key + end]);
                        });
                    });
                    return copy;
                }
                function filterFromKept(kept) {
                    const f = angular.copy(kept);
                    f.x = f.x || {};
                    f.from = dayValue(f.from);
                    f.to = dayValue(f.to);
                    Object.keys(f.x).forEach(function (k) {
                        if (/_(min|max)$/.test(k) && typeof f.x[k] === 'string' && /^\d{4}-\d{2}-\d{2}/.test(f.x[k])) f.x[k] = dayValue(f.x[k]);
                    });
                    return f;
                }
                vm.openSaveView = function () {
                    vm.viewsOpen = false;
                    vm.newView = {name: '', home: false};
                    vm.viewDialog = true;
                };
                vm.saveView = function () {
                    if (vm.viewForm) vm.viewForm.$setSubmitted();
                    const name = String(vm.newView.name || '').trim();
                    if (!name) return $q.reject(new Error('A name is needed.'));
                    if (vm.newView.home) vm.views.forEach(v => { v.home = false; });
                    vm.views = vm.views.filter(v => v.name !== name);
                    vm.views.unshift({id: Date.now(), name: name, filter: filterToKeep(vm.lastFilter || vm.filter), count: vm.applied.length, home: !!vm.newView.home});
                    write(STORE_VIEWS, vm.views);
                    AuiMessage.success('The view “' + name + '” is saved.');
                    return true;
                };
                vm.useView = function (v) {
                    vm.viewsOpen = false;
                    return guard(function () {
                        vm.filter = filterFromKept(v.filter);
                        vm.page = 1;
                        return load();
                    });
                };
                vm.dropView = function (v) {
                    vm.viewsOpen = false;
                    return AuiMessageBox.confirm('Delete the view “' + v.name + '”? Its filters are not kept anywhere else.', {title: 'Delete the view', confirmText: 'Delete'})
                        .then(function (yes) {
                            if (!yes) return;
                            vm.views = vm.views.filter(x => x !== v);
                            write(STORE_VIEWS, vm.views);
                        });
                };

                // ---------------------------------------------------------- the columns

                const defaults = {hidden: [], density: 'comfortable', freeze: true, widths: {}, keepWidths: true};
                vm.cols = Object.assign({}, defaults, read(STORE_COLUMNS, {}));
                vm.colOptions = COLUMNS.filter(c => c.key !== 'lead' && c.key !== 'actions').map(c => ({id: c.key, name: c.label}));
                const style = document.createElement('style');
                document.head.appendChild(style);
                function applyColumns() {
                    const hidden = vm.cols.hidden;
                    style.textContent = hidden.map(k => '.ah-table > thead > tr > .ah-c--' + k + ', .ah-product__row > .ah-c--' + k).join(',\n') +
                        (hidden.length ? ' { display: none; }' : '');
                    vm.tableWidth = COLUMNS.filter(c => hidden.indexOf(c.key) === -1).reduce((n, c) => n + (vm.cols.widths[c.key] || c.width), 0);
                    document.body.classList.toggle('ah-compact', vm.cols.density === 'compact');
                    document.body.classList.toggle('ah-nofreeze', !vm.cols.freeze);
                }
                applyColumns();
                vm.widthOf = key => ({width: (vm.cols.widths[key] || COLUMNS.filter(c => c.key === key)[0].width) + 'px'});
                vm.resized = function (key, width) {
                    if (width === null) delete vm.cols.widths[key];
                    else vm.cols.widths[key] = width;
                    applyColumns();
                    if (vm.cols.keepWidths) write(STORE_COLUMNS, vm.cols);
                };
                vm.openColumns = function () {
                    vm.colEdit = {shown: vm.colOptions.map(c => c.id).filter(k => vm.cols.hidden.indexOf(k) === -1), density: vm.cols.density,
                        freeze: vm.cols.freeze, widths: vm.cols.keepWidths};
                    vm.colDialog = true;
                };
                vm.saveColumns = function () {
                    vm.cols.hidden = vm.colOptions.map(c => c.id).filter(k => vm.colEdit.shown.indexOf(k) === -1);
                    vm.cols.density = vm.colEdit.density;
                    vm.cols.freeze = !!vm.colEdit.freeze;
                    vm.cols.keepWidths = !!vm.colEdit.widths;
                    if (!vm.cols.keepWidths) vm.cols.widths = {};
                    applyColumns();
                    write(STORE_COLUMNS, vm.cols);
                    return true;
                };

                // ---------------------------------------------------------- a page's rows

                let loadSeq = 0;
                let pending = null;

                /** A product as the page shows it: closed; its rows (when they came with it) ready. */
                function prepareProduct(p) {
                    p.open = false;
                    p.closing = false;
                    p.instant = false;
                    p.selected = false;
                    p.hue = (p.id * 47) % 360;
                    p.initials = String(p.name).split(/\s+/).slice(0, 2).map(w => w.charAt(0)).join('').toUpperCase();
                    p.trend = trendOf(p.id, p.sales30 || 0);
                    p.tags = p.tags || [];
                    p.priceText = typeof p.activityPrice === 'number' ? money(p.activityPrice) : '-';
                    p.allActive = p.activeCount === p.itemCount;
                    if (p.skus) prepareSkus(p, p.skus);
                    else p.skus = null;
                    return p;
                }
                /** A product's SKUs with their rows: every group closed, the rows known by id. */
                function prepareSkus(p, skus) {
                    p.skus = skus;
                    skus.forEach(function (s) {
                        s.open = false;
                        s.closing = false;
                        s.instant = false;
                        s.limit = undefined;
                        s.items.forEach(function (i) {
                            i.status = '';
                            i.dirty = false;
                            i.stockSeq = 0;
                            i.found = false;
                            if (!aui('date')) i.startsAt = dayValue(i.startsAt);
                            items.set(i.id, {item: i, sku: s, product: p});
                        });
                    });
                    recount(p);
                }

                /** A product's counts: per SKU its active stores, price and margin ranges, stock; the product's. */
                function recount(p) {
                    if (!p.skus) return;
                    let active = 0;
                    let low = Infinity;
                    let high = -Infinity;
                    let below = 0;
                    p.skus.forEach(function (s) {
                        let on = 0;
                        let lo = Infinity;
                        let hi = -Infinity;
                        let mlo = Infinity;
                        let mhi = -Infinity;
                        let stock = 0;
                        s.items.forEach(function (i) {
                            if (i.active) on += 1;
                            const price = i.saved ? i.saved.price : i.price;
                            if (typeof price === 'number') {
                                lo = Math.min(lo, price);
                                hi = Math.max(hi, price);
                                const m = (price - i.cost) / price * 100;
                                mlo = Math.min(mlo, m);
                                mhi = Math.max(mhi, m);
                                if (price < i.cost) below += 1;
                            }
                            if (i.track && typeof i.stock === 'number') stock += i.stock;
                        });
                        s.activeCount = on;
                        s.allActive = on === s.items.length;
                        s.priceText = range(lo, hi, money);
                        s.marginText = range(Math.round(mlo * 10) / 10, Math.round(mhi * 10) / 10, v => v.toFixed(1) + '%');
                        s.stockTotal = stock;
                        active += on;
                        low = Math.min(low, lo);
                        high = Math.max(high, hi);
                    });
                    p.activeCount = active;
                    p.allActive = active === p.itemCount;
                    p.priceText = range(low, high, money);
                    p.belowCost = below;
                }
                /** The products of these rows counted again (after a save). */
                function recountRows(rows) {
                    const ids = new Set(rows.map(i => i.productId));
                    vm.products.forEach(p => { if (ids.has(p.id)) recount(p); });
                    pageCount();
                }
                function summarize() {
                    let skus = 0;
                    let rows = 0;
                    let margin = 0;
                    let discount = 0;
                    let revenue = 0;
                    let sales = 0;
                    let stock = 0;
                    vm.products.forEach(function (p) {
                        skus += p.skuCount;
                        rows += p.itemCount;
                        margin += p.margin || 0;
                        discount += p.discount || 0;
                        revenue += (p.sales30 || 0) * (p.activityPrice || p.price);
                        sales += p.sales30 || 0;
                        stock += p.stock || 0;
                    });
                    const n = vm.products.length || 1;
                    vm.sum = {products: vm.products.length, skus: skus, rows: rows, open: 0, dirty: 0, belowCost: 0, margin: margin / n, discount: discount / n,
                        revenue: revenue, sales: sales, stock: stock};
                    pageCount();
                }
                /** The page's active and changed rows, and those under cost. */
                function pageCount() {
                    let active = 0;
                    let dirty = 0;
                    let below = 0;
                    vm.products.forEach(function (p) {
                        active += p.activeCount;
                        below += p.belowCost || 0;
                    });
                    items.forEach(function (x) { if (x.item.dirty) dirty += 1; });
                    vm.activeRows = active;
                    vm.sum.dirty = dirty;
                    vm.sum.belowCost = below;
                }

                /** The rows of these products (those not loaded yet), in parts of 200 products; progress(done, total). */
                function ensureSkus(list, progress) {
                    const missing = list.filter(p => !p.skus);
                    if (!missing.length) return $q.when(list);
                    const parts = [];
                    for (let k = 0; k < missing.length; k += 200) parts.push(missing.slice(k, k + 200));
                    let done = 0;
                    const seq = loadSeq;
                    return parts.reduce(function (chain, part) {
                        return chain.then(function () {
                            if (seq !== loadSeq) return $q.reject(new Error('The page changed'));
                            return api('GET', A + '/skus', {productIds: part.map(p => p.id)}).then(function (answer) {
                                const byId = new Map(answer.map(a => [a.productId, a.skus]));
                                part.forEach(function (p) {
                                    if (byId.has(p.id) && !p.skus) prepareSkus(p, byId.get(p.id));
                                });
                                done += part.length;
                                if (progress) progress(done, missing.length);
                            });
                        });
                    }, $q.when()).then(function () {
                        pageCount();
                        return list;
                    }, function (error) {
                        if (error.message !== 'The page changed') AuiMessage.error('The rows could not be loaded: ' + error.message);
                        return $q.reject(error);
                    });
                }

                let mountJob = 0;
                /** A large page's products shown a part per frame (MOUNT_CHUNK), the bar under the table counting them. */
                function mount(list, seq) {
                    const job = ++mountJob;
                    if (list.length <= EAGER_MAX) {
                        vm.products = list;
                        return $q.when();
                    }
                    vm.products = list.slice(0, MOUNT_CHUNK);
                    vm.mounting = {done: vm.products.length, total: list.length};
                    return $q(function (resolve) {
                        const step = function () {
                            if (job !== mountJob || seq !== loadSeq) return resolve();
                            $scope.$apply(function () {
                                const next = list.slice(vm.products.length, vm.products.length + MOUNT_CHUNK);
                                Array.prototype.push.apply(vm.products, next);
                                vm.mounting.done = vm.products.length;
                                if (vm.products.length >= list.length) vm.mounting = null;
                            });
                            if (vm.mounting) requestAnimationFrame(step);
                            else resolve();
                        };
                        requestAnimationFrame(step);
                    });
                }

                /**
                 * Loads a page of products (with their rows up to EAGER_MAX products) and shows it, the products closed.
                 * Resolves once the rows are drawn: {fetch, mount} ms.
                 */
                function load() {
                    const seq = ++loadSeq;
                    stopJobs();
                    mountJob += 1;
                    vm.mounting = null;
                    if (pending) pending.resolve();
                    pending = $q.defer();
                    vm.loading = true;
                    const f = vm.filter;
                    const lazy = vm.size > EAGER_MAX;
                    const started = performance.now();
                    return api('GET', A + '/products', Object.assign({
                        page: vm.page, size: vm.size, include: lazy ? undefined : 'items', keyword: f.keyword, state: f.state,
                        categoryIds: f.categoryIds, storeIds: f.storeIds, from: day(f.from), to: day(f.to)
                    }, fieldParams()), null, {timeout: pending.promise}).then(function (data) {
                        if (seq !== loadSeq) return null;
                        const fetched = performance.now();
                        items.clear();
                        const list = data.items.map(prepareProduct);
                        vm.lazy = lazy;
                        vm.word = String(f.keyword || '').trim();
                        vm.applied = appliedOf(f);
                        vm.lastFilter = angular.copy(f);
                        vm.total = data.total;
                        vm.expanded = false;
                        vm.sel = {all: false, count: 0};
                        const scroller = document.getElementById('ah-table');
                        if (scroller) scroller.scrollTop = 0;
                        vm.products = [];
                        vm.loading = false;
                        return mount(list, seq).then(function () {
                            summarize();
                            // the rows are built in this digest; drawn by the next frame
                            return $timeout(angular.noop, 0, false).then(frame).then(function () {
                                const result = {fetch: Math.round(fetched - started), mount: Math.round(performance.now() - fetched)};
                                vm.last = 'Loaded ' + vm.sum.products + ' products (' + vm.sum.rows + ' rows' + (lazy ? ', loaded as they open' : '') +
                                    '): request ' + result.fetch + ' ms, rows built and drawn ' + result.mount + ' ms.';
                                addLog('load', 'Page ' + vm.page + ' loaded', vm.sum.products.toLocaleString('en-US') + ' products of ' +
                                    vm.total.toLocaleString('en-US') + ' in ' + (result.fetch + result.mount) + ' ms' + (vm.applied.length ? ' · ' + vm.applied.length + ' filters' : ''));
                                return result;
                            });
                        });
                    }, function (error) {
                        if (seq !== loadSeq) return null;
                        vm.loading = false;
                        if (error.status !== -1 || !pending) AuiMessage.error('The products could not be loaded: ' + error.message);
                        return $q.reject(error);
                    });
                }

                /** Runs go() now, or after the user agreed to leave the changed rows. */
                function guard(go, onStay) {
                    if (!vm.sum.dirty) return $q.when().then(go);
                    return AuiMessageBox.confirm(vm.sum.dirty.toLocaleString('en-US') + ' changed rows are not saved. Leave them and go on?',
                        {title: 'Unsaved changes', confirmText: 'Leave them'}).then(function (yes) {
                        if (yes) return go();
                        if (onStay) onStay();
                        return null;
                    });
                }
                vm.search = function () {
                    return guard(function () {
                        vm.page = 1;
                        return load();
                    });
                };
                vm.reset = function () {
                    return guard(function () {
                        vm.filter = {x: {}};
                        vm.page = 1;
                        return load();
                    });
                };
                vm.go = function (page, size) {
                    const was = {page: vm.page, size: vm.size};
                    return guard(function () {
                        vm.size = size || vm.size;
                        vm.page = Math.min(Math.max(page, 1), Math.max(vm.pages(), 1));
                        return load();
                    }, function () {
                        // the pager shows the page it was asked for until its page changes: shown again as it was
                        vm.page = page;
                        vm.size = size || vm.size;
                        $timeout(function () {
                            vm.page = was.page;
                            vm.size = was.size;
                        });
                    });
                };
                /** A tag's ×: the list loaded again without that filter. */
                vm.dropFilter = function (c) {
                    return guard(function () {
                        if (c.key === 'period') {
                            delete vm.filter.from;
                            delete vm.filter.to;
                        } else if (c.key.indexOf('x.') === 0) {
                            const k = c.key.slice(2);
                            delete vm.filter.x[k];
                            delete vm.filter.x[k + '_min'];
                            delete vm.filter.x[k + '_max'];
                        } else delete vm.filter[c.key];
                        vm.page = 1;
                        return load();
                    });
                };
                vm.pages = () => Math.ceil(vm.total / vm.size);
                // the row numbers (a CSS counter, no watcher per row): from the first row's place in the whole list, as wide as
                // the page's largest number
                vm.firstIndex = () => (vm.page - 1) * vm.size;
                vm.indexDigits = () => String(vm.firstIndex() + vm.products.length).length;
                vm.rangeText = () => (vm.total ? ((vm.page - 1) * vm.size + 1) + '-' + Math.min(vm.page * vm.size, vm.total) + ' of ' + vm.total : '0 products');

                // A refused number and an empty optional box can both give the page undefined. A refused date can
                // leave the previous day in the model. Ask the mounted fields only when saving or closing their rows.
                function rejectedEditor(container) {
                    if (!container) return null;
                    // A keyboard shortcut can run before the date picker has taken the text on blur.
                    const active = document.activeElement;
                    if (active && container.contains(active) && active.matches('.ah-item aui-date-picker input')) active.blur();
                    const fields = container.querySelectorAll('aui-input[ng-model], aui-date-picker[ng-model], input.ah-in[ng-model]');
                    for (let k = 0; k < fields.length; k++) {
                        const field = fields[k];
                        const box = field.tagName === 'INPUT' ? field : field.querySelector('input:not([type="hidden"])');
                        const model = angular.element(field).controller('ngModel');
                        // The browser also knows about incomplete numbers and days, and a native number's step.
                        if (!model.$invalid && box.validity.valid) continue;
                        return {box: box, name: field.getAttribute('aria-label'), row: field.closest('.ah-item').id.slice('ah-row-'.length)};
                    }
                    return null;
                }
                function reportRejected(field, action) {
                    const message = action + ' Fix ' + field.name + ' in row ' + field.row + '.';
                    AuiMessage.error(message);
                    // Collapse all may have removed many rows above this one.
                    requestAnimationFrame(function () {
                        const box = field.box;
                        if (!box.isConnected) return;
                        box.scrollIntoView({block: 'center', inline: 'center'});
                        box.focus({preventScroll: true});
                    });
                    return new Error(message);
                }

                // ---------------------------------------------------------- opening and closing

                let job = null;
                // the page's promises waiting for a group's motion to end
                const waiters = new Map();
                function stopJobs() {
                    if (job) {
                        cancelAnimationFrame(job.raf);
                        job.done(false);
                        job = null;
                    }
                    waiters.forEach(list => list.forEach(resolve => resolve('stopped')));
                    waiters.clear();
                }
                const shown = s => (s.limit === undefined ? s.items.length : s.limit);
                /** The rows on show: of the open SKU groups in the open products (a closing one no longer counts). */
                function openRows() {
                    let n = 0;
                    vm.products.forEach(p => {
                        if (p.open && !p.closing && p.skus) p.skus.forEach(s => { if (s.open && !s.closing) n += shown(s); });
                    });
                    return n;
                }
                /** A group (a product, a SKU, the more filters) opened or closed with its motion; pressed again while it closes, it turns back. */
                vm.toggle = function (g) {
                    if (g.open && !g.closing) {
                        const bad = g !== vm.more && rejectedEditor(document.getElementById((g.items ? 'ah-sku-' : 'ah-product-') + g.id));
                        if (bad) {
                            reportRejected(bad, 'Cannot close this ' + (g.items ? 'SKU' : 'product') + '.');
                            vm.motionDone(g, 'blocked');
                            return;
                        }
                        g.closing = true;
                    } else if (g.open) g.closing = false;
                    else {
                        g.instant = false;
                        g.closing = false;
                        if (g.items) g.limit = undefined;
                        if (g.skus) reveal(g);
                        g.open = true;
                    }
                    vm.sum.open = openRows();
                };
                /** A product's toggle: its rows loaded first when they did not come with the page (the button shows the wait). */
                vm.toggleProduct = function (p) {
                    if (p.skus) return vm.toggle(p);
                    return ensureSkus([p]).then(() => vm.toggle(p));
                };
                /**
                 * A product about to open: its SKU groups that were open come back at their full height inside it (the
                 * product's container measures them), and one that was closing when the product closed is closed.
                 */
                function reveal(p) {
                    p.skus.forEach(function (s) {
                        if (s.closing) {
                            s.open = false;
                            s.closing = false;
                        } else if (s.open) s.instant = true;
                    });
                }
                /** A group's motion has ended: a closed one leaves the page. */
                vm.motionDone = function (g, phase) {
                    if (phase === 'closed' && g.closing) {
                        g.open = false;
                        g.closing = false;
                    }
                    const list = waiters.get(g);
                    if (list) {
                        waiters.delete(g);
                        list.forEach(resolve => resolve(phase));
                    }
                };
                /** A promise of the group's next motion end ('opened', 'closed'; 'stopped' when the page moved on). */
                const motion = g => new Promise(function (resolve) {
                    if (!waiters.has(g)) waiters.set(g, []);
                    waiters.get(g).push(resolve);
                });

                /**
                 * Expand all, without motion: every product with rows at once, then the SKU groups in page order,
                 * BATCH_ROWS rows a frame, until `limit` rows are open (0: all).
                 */
                function expandAll(limit) {
                    stopJobs();
                    vm.expanded = true;
                    vm.products.forEach(p => {
                        if (p.skus && (!p.open || p.closing)) {
                            if (!p.open) reveal(p);
                            p.instant = !p.open;
                            p.open = true;
                            p.closing = false;
                        }
                    });
                    const queue = [];
                    vm.products.forEach(p => { if (p.skus) p.skus.forEach(s => { if (!s.open || s.closing || s.limit !== undefined) queue.push(s); }); });
                    let open = openRows();
                    const started = performance.now();
                    let frames = 0;
                    let longest = 0;
                    let last = started;
                    return $q(function (resolve) {
                        const current = job = {raf: 0, done: resolve};
                        const step = function () {
                            if (job !== current) return;
                            const now = performance.now();
                            longest = Math.max(longest, now - last);
                            last = now;
                            frames += 1;
                            $scope.$apply(function () {
                                let budget = BATCH_ROWS;
                                while (budget > 0 && queue.length) {
                                    const s = queue[0];
                                    if (!s.open || s.closing) {
                                        if (limit && open >= limit) {
                                            queue.length = 0;
                                            break;
                                        }
                                        s.instant = !s.open;
                                        s.open = true;
                                        s.closing = false;
                                        s.limit = 0;
                                    }
                                    const add = Math.min(budget, s.items.length - s.limit);
                                    s.limit += add;
                                    budget -= add;
                                    open += add;
                                    if (s.limit >= s.items.length) {
                                        s.limit = undefined;
                                        queue.shift();
                                    }
                                }
                                vm.sum.open = open;
                            });
                            if (queue.length) current.raf = requestAnimationFrame(step);
                            else {
                                job = null;
                                frame().then(function () {
                                    const ms = Math.round(performance.now() - started);
                                    vm.last = 'Expand all: ' + open + ' rows open in ' + ms + ' ms (' + frames + ' frames, the longest ' + Math.round(longest) + ' ms).';
                                    resolve({ms: ms, frames: frames, longest: Math.round(longest), open: open});
                                });
                            }
                        };
                        current.raf = requestAnimationFrame(step);
                    });
                }
                /** The products whose rows cover `limit` rows (0: all), in page order. */
                function productsFor(limit) {
                    if (!limit) return vm.products.slice();
                    const list = [];
                    let n = 0;
                    for (let k = 0; k < vm.products.length && n < limit; k++) {
                        list.push(vm.products[k]);
                        n += vm.products[k].itemCount;
                    }
                    return list;
                }
                /** Expand all on a page whose rows load as products open: those rows loaded first (a large amount asked first). */
                function expandLazy(limit) {
                    const list = productsFor(limit);
                    const rows = list.reduce((n, p) => n + (p.skus ? 0 : p.itemCount), 0);
                    const ask = rows > 20000
                        ? AuiMessageBox.confirm('This loads and opens about ' + rows.toLocaleString('en-US') + ' rows of ' + list.length.toLocaleString('en-US') +
                            ' products; the browser can take minutes and much memory. Go on?', {title: 'Open every row', confirmText: 'Open them'})
                        : $q.when(true);
                    return ask.then(function (yes) {
                        if (!yes) return null;
                        vm.mounting = {done: 0, total: list.length};
                        return ensureSkus(list, function (done, total) { vm.mounting = {done: done, total: total}; }).then(function () {
                            vm.mounting = null;
                            return expandAll(limit);
                        }, function () {
                            vm.mounting = null;
                        });
                    });
                }
                /** Collapse all, without motion, keeping only groups with refused edits and their products. */
                function collapseAll() {
                    stopJobs();
                    let first = null;
                    let kept = 0;
                    vm.products.forEach(p => {
                        let keep = false;
                        if (p.skus) {
                            p.skus.forEach(s => {
                                const bad = p.open && s.open && rejectedEditor(document.getElementById('ah-sku-' + s.id));
                                if (bad) {
                                    if (!first) first = bad;
                                    kept += 1;
                                    keep = true;
                                } else {
                                    s.open = false;
                                    s.limit = undefined;
                                }
                                s.closing = false;
                            });
                        }
                        p.open = keep;
                        p.closing = false;
                    });
                    vm.expanded = kept > 0;
                    vm.sum.open = openRows();
                    if (first) reportRejected(first, 'Left ' + kept + ' SKU group' + (kept === 1 ? '' : 's') + ' open with invalid values.');
                }
                vm.toggleAll = function () {
                    if (vm.expanded) return collapseAll();
                    return vm.lazy ? expandLazy(vm.openLimit) : expandAll(vm.openLimit);
                };

                // ---------------------------------------------------------- selection

                vm.selChanged = function () {
                    let n = 0;
                    vm.products.forEach(p => { if (p.selected) n += 1; });
                    vm.sel.count = n;
                    vm.sel.all = n > 0 && n === vm.products.length;
                };
                vm.selectAll = function (value) {
                    vm.products.forEach(p => { p.selected = !!value; });
                    vm.selChanged();
                };
                vm.flipSelect = function (p) {
                    p.menuOpen = false;
                    p.selected = !p.selected;
                    vm.selChanged();
                };
                const selected = () => vm.products.filter(p => p.selected);
                vm.batchActive = function (value) {
                    const list = selected();
                    return ensureSkus(list).then(function () {
                        list.forEach(p => setRows(p, value));
                        pageCount();
                        AuiMessage.info('The rows of ' + list.length + ' products are ' + (value ? 'included' : 'excluded') + '. Save all writes them.');
                    });
                };
                vm.openSelected = function () {
                    const list = selected();
                    return ensureSkus(list).then(function () {
                        list.forEach(p => { if (!p.open || p.closing) vm.toggle(p); });
                    });
                };

                // ---------------------------------------------------------- changes and saves

                vm.changed = function (i) {
                    if (!i.dirty) {
                        i.dirty = true;
                        vm.sum.dirty += 1;
                    }
                };
                vm.itemActive = function (p, s, i) {
                    vm.changed(i);
                    recount(p);
                    pageCount();
                };
                function setRows(p, value, sku) {
                    (sku ? [sku] : p.skus).forEach(s => s.items.forEach(function (i) {
                        if (i.active !== value) {
                            i.active = value;
                            i.dirty = true;
                        }
                    }));
                    recount(p);
                }
                vm.productActive = function (p) {
                    if (!p.skus) return;
                    setRows(p, !!p.allActive);
                    pageCount();
                };
                vm.skuActive = function (p, s) {
                    setRows(p, !!s.allActive, s);
                    pageCount();
                };
                vm.setSku = function (p, s, value) {
                    s.menuOpen = false;
                    setRows(p, value, s);
                    pageCount();
                };
                vm.setProduct = function (p, value) {
                    p.menuOpen = false;
                    return ensureSkus([p]).then(function () {
                        setRows(p, value);
                        pageCount();
                    });
                };
                vm.openSkus = function (p) {
                    p.menuOpen = false;
                    return ensureSkus([p]).then(function () {
                        if (!p.open || p.closing) vm.toggle(p);
                        p.skus.forEach(s => { if (!s.open || s.closing) vm.toggle(s); });
                    });
                };
                /** A native kit's copy (aui-button copies by itself). */
                vm.copy = function (text) {
                    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => AuiMessage.success('Copied ' + text + '.'), () => AuiMessage.error('Not copied.'));
                };

                /** One row's Apply: its button loads and shows its check; the row's status follows the same save. */
                vm.apply = function (p, i) {
                    const bad = rejectedEditor(document.getElementById('ah-row-' + i.id));
                    if (bad) return $q.reject(reportRejected(bad, 'Row not saved.'));
                    const problem = rowProblem(i);
                    if (problem) {
                        AuiMessage.error(i.storeName + ': ' + problem + '.');
                        return $q.reject(new Error(problem));
                    }
                    const request = api('PUT', A + '/items/' + i.id, null, rowBody(i)).then(function (saved) {
                        i.updatedAt = saved.updatedAt;
                        i.dirty = false;
                        i.saved = {price: i.price};
                        recountRows([i]);
                        addLog('save', 'Row saved', p.code + ' · ' + i.storeName + ': ' + money(i.price), p.id);
                        return saved;
                    });
                    AuiStatus.track(i, 'status', request);
                    request.catch(error => AuiMessage.error(i.storeName + ': not saved. ' + error.message));
                    return request;
                };
                /** What Save all saves: every open row, and every changed row. */
                function rowsToSave() {
                    const list = [];
                    vm.products.forEach(p => {
                        if (!p.skus) return;
                        p.skus.forEach(s => {
                            const count = p.open && !p.closing && s.open && !s.closing ? shown(s) : 0;
                            s.items.forEach((i, k) => { if (k < count || i.dirty) list.push(i); });
                        });
                    });
                    return list;
                }
                /**
                 * These rows saved (bodyOf: what is sent for a row; its values by default), in parts of SAVE_PART rows one
                 * after the other; each row's status follows its part. progress(done, total). A failed part stops the rest.
                 */
                function saveRows(rows, key, bodyOf, progress) {
                    // Save all can run directly from the lab, or after the user confirms. Check before mapping to bodies.
                    const field = !bodyOf && rejectedEditor(document.getElementById('ah-table'));
                    if (field) return $q.reject(reportRejected(field, 'Nothing saved.'));
                    const bodies = rows.map(bodyOf || rowBody);
                    const bad = bodies.map((b, k) => [rows[k], rowProblem(b)]).filter(x => x[1]);
                    if (bad.length) {
                        bad.forEach(x => { x[0].status = 'failed'; });
                        return $q.reject(new Error(bad.length + ' row(s) need a fix first, e.g. ' + bad[0][0].storeName + ': ' + bad[0][1] + '.'));
                    }
                    vm.saving = true;
                    let done = 0;
                    const parts = [];
                    for (let k = 0; k < rows.length; k += SAVE_PART) parts.push(k);
                    return parts.reduce(function (chain, start, n) {
                        return chain.then(function () {
                            const part = rows.slice(start, start + SAVE_PART);
                            const request = api('POST', A + '/items/bulk', null, {items: bodies.slice(start, start + SAVE_PART)},
                                {headers: key ? {'Idempotency-Key': key + '-' + n} : undefined});
                            part.forEach(i => AuiStatus.track(i, 'status', request));
                            return request.then(function () {
                                part.forEach(function (i, k) {
                                    i.dirty = false;
                                    i.saved = {price: bodies[start + k].price};
                                    i.updatedAt = new Date().toISOString();
                                });
                                done += part.length;
                                if (progress) progress(done, rows.length);
                            });
                        });
                    }, $q.when()).then(function () {
                        recountRows(rows);
                        return {saved: rows.length};
                    }, function (error) {
                        recountRows(rows);
                        if (done) error.message += ' (' + done.toLocaleString('en-US') + ' rows were saved before)';
                        return $q.reject(error);
                    }).finally(function () {
                        vm.saving = false;
                    });
                }
                vm.saveAll = function () {
                    const bad = rejectedEditor(document.getElementById('ah-table'));
                    if (bad) {
                        reportRejected(bad, 'Nothing saved.');
                        return $q.when(false);
                    }
                    const rows = rowsToSave();
                    if (!rows.length) {
                        AuiMessage.info('Nothing to save: no row is open or changed.');
                        return $q.when(false);
                    }
                    return AuiMessageBox.confirm('Save ' + rows.length.toLocaleString('en-US') + ' rows (every open row and every changed one)?', {
                        title: 'Save all', confirmText: 'Save', confirmLoadingText: 'Saving…', doneText: 'Saved',
                        failText: reason => (reason && reason.message) || 'The rows were not saved.',
                        onConfirm: task => saveRows(rows, task.key)
                    }).then(function (confirmed) {
                        if (confirmed) {
                            AuiMessage.success(rows.length.toLocaleString('en-US') + ' rows saved.');
                            addLog('save', 'Save all', rows.length.toLocaleString('en-US') + ' rows saved');
                        }
                        return confirmed;
                    });
                };

                /** Export: rows as a CSV file (its first column the row id: Import reads it back). */
                vm.exportRows = function (kind) {
                    vm.exportOpen = false;
                    const prep = kind === 'selected' ? ensureSkus(selected()) : $q.when();
                    return prep.then(function () {
                        const cell = v => (v === null || v === undefined ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
                        const lines = [['Row id', 'Product code', 'Product', 'SKU', 'Spec', 'Store', 'Activity price', 'Cost', 'Limit per order', 'Stock', 'Track',
                            'Channel', 'Starts', 'Priority', 'Note', 'Active'].join(',')];
                        let skipped = 0;
                        vm.products.forEach(function (p) {
                            if (kind === 'selected' && !p.selected) return;
                            if (!p.skus) {
                                skipped += 1;
                                return;
                            }
                            p.skus.forEach(function (s) {
                                const count = p.open && !p.closing && s.open && !s.closing ? shown(s) : 0;
                                s.items.forEach(function (i, k) {
                                    if (kind === 'open' && k >= count) return;
                                    if (kind === 'dirty' && !i.dirty) return;
                                    lines.push([i.id, p.code, p.name, s.code, s.spec, i.storeName, i.price, i.cost, i.limit, i.stock, i.track ? 'yes' : 'no', i.channel,
                                        day(i.startsAt), i.priority, i.note, i.active ? 'yes' : 'no'].map(cell).join(','));
                                });
                            });
                        });
                        const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], {type: 'text/csv;charset=utf-8'}));
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = 'activity-' + ACTIVITY + '-' + kind + '-page-' + vm.page + '.csv';
                        document.body.appendChild(link);
                        link.click();
                        link.remove();
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                        AuiMessage.success((lines.length - 1).toLocaleString('en-US') + ' rows exported' +
                            (skipped && kind === 'page' ? ' (the ' + skipped.toLocaleString('en-US') + ' products not opened yet have no rows loaded)' : '') + '.');
                    });
                };

                // ---------------------------------------------------------- live stock

                let liveTimer = null;
                vm.liveChanged = function () {
                    if (liveTimer) $interval.cancel(liveTimer);
                    liveTimer = null;
                    vm.live.text = '';
                    if (!vm.live.on) return;
                    vm.live.text = 'Watching…';
                    liveTimer = $interval(pollStock, 5000);
                    pollStock();
                };
                /** The open rows' stock asked again; a changed one (not being edited) takes the new value, its cell flashes. */
                function pollStock() {
                    if (vm.live.busy) return;
                    const ids = [];
                    vm.products.forEach(p => {
                        if (!p.open || p.closing || !p.skus) return;
                        p.skus.forEach(s => {
                            if (!s.open || s.closing) return;
                            s.items.slice(0, shown(s)).forEach(i => { if (ids.length < 5000) ids.push(i.id); });
                        });
                    });
                    if (!ids.length) {
                        vm.live.text = 'Open some rows to watch their stock';
                        return;
                    }
                    vm.live.busy = true;
                    api('POST', A + '/stock', null, {ids: ids}).then(function (list) {
                        let changed = 0;
                        list.forEach(function (x) {
                            const known = items.get(x.id);
                            if (!known || known.item.dirty) return;
                            const i = known.item;
                            if (i.stock !== x.stock || i.reserved !== x.reserved) {
                                i.stock = x.stock;
                                i.reserved = x.reserved;
                                i.stockSeq += 1;
                                changed += 1;
                            }
                        });
                        const at = new Date();
                        vm.live.text = changed + ' changed of ' + ids.length.toLocaleString('en-US') + ' · ' + pad(at.getHours()) + ':' + pad(at.getMinutes()) + ':' + pad(at.getSeconds());
                        if (changed) addLog('live', 'Stock changed', changed + ' of ' + ids.length.toLocaleString('en-US') + ' watched rows');
                    }, function (error) {
                        vm.live.on = false;
                        vm.liveChanged();
                        AuiMessage.error('Live stock stopped: ' + error.message);
                    }).finally(function () {
                        vm.live.busy = false;
                    });
                }

                // ---------------------------------------------------------- the offer dialog

                vm.edit = {open: false, product: null, form: {}, f: {}, error: '', stores: [], preview: {}, problems: [], warnings: [], tab: 'overview', index: 0,
                    skuOn: {}, history: [], saves: [], storeStock: []};
                vm.openEdit = function (p) {
                    return ensureSkus([p]).then(() => setupEdit(p));
                };
                function setupEdit(p) {
                    const e = vm.edit;
                    e.product = p;
                    e.index = vm.products.indexOf(p);
                    e.tab = e.open ? e.tab : 'overview';
                    e.error = '';
                    e.storeQuery = '';
                    const first = p.skus[0].items;
                    e.stores = first.map(i => ({id: i.storeId, name: i.storeName, code: i.storeCode}));
                    const per = {};
                    first.forEach(function (i) { per[i.storeId] = {channel: i.channel || 'both', priority: i.priority || 0, price: null}; });
                    e.skuOn = {};
                    p.skus.forEach(s => { e.skuOn[s.id] = true; });
                    e.form = {name: p.name, subtitle: '', categoryId: p.categoryId, badges: (p.tags || []).slice(), visibility: 'Public', publishAt: null,
                        active: true, strike: true, countdown: false, description: '', note: '',
                        rule: 'percent', value: p.discount || 10, rounding: 'none', minMargin: 15, guardLowest: true, blockBelowCost: false,
                        tiers: [{qty: 1, off: p.discount || 10}, {qty: 3, off: (p.discount || 10) + 5}],
                        track: false, stock: null, safety: null, backorder: 'no', reserveOnline: 0, lowAlert: false, lowAt: null, alertBy: 'email',
                        storeIds: e.stores.map(s => s.id), per: per,
                        from: dayValue(p.saleFrom), to: dayValue(p.saleTo), zone: 'Store local time', endAction: 'list', days: [1, 2, 3, 4, 5, 6, 7],
                        timeFrom: null, timeTo: null,
                        online: p.online !== false, inStore: p.inStore !== false, marketplace: !!p.marketplace, app: false, priority: 'Normal', stacking: 'none',
                        limit: null, perCustomer: null, members: [], firstOrder: false, skuPrice: {}};
                    e.original = angular.copy(e.form);
                    const byStore = new Map();
                    p.skus.forEach(s => s.items.forEach(function (i) {
                        const r = byStore.get(i.storeId) || {id: i.storeId, name: i.storeName, rows: 0, tracked: 0, stock: 0, reserved: 0};
                        r.rows += 1;
                        if (i.track) {
                            r.tracked += 1;
                            r.stock += i.stock || 0;
                        }
                        r.reserved += i.reserved || 0;
                        byStore.set(i.storeId, r);
                    }));
                    e.storeStock = Array.from(byStore.values());
                    e.history = vm.log.filter(h => h.productId === p.id);
                    const saves = [];
                    p.skus.forEach(s => s.items.forEach(i => { if (i.updatedAt) saves.push({id: i.id, code: s.code, store: i.storeName, price: i.price, at: i.updatedAt}); }));
                    e.saves = saves.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 50);
                    e.open = true;
                    $timeout(function () {
                        if (e.formCtrl) {
                            e.formCtrl.$setPristine();
                            e.formCtrl.$setUntouched();
                        }
                    });
                }
                vm.closeEdit = function () {
                    const e = vm.edit;
                    if (!e.formCtrl || !e.formCtrl.$dirty) {
                        e.open = false;
                        return $q.when(true);
                    }
                    return AuiMessageBox.confirm('Leave the changes to this offer unsaved?', {title: 'Unsaved changes', confirmText: 'Leave them'}).then(function (yes) {
                        if (yes) e.open = false;
                        return yes;
                    });
                };
                vm.resetEdit = function () {
                    vm.edit.form = angular.copy(vm.edit.original);
                    vm.edit.product.skus.forEach(s => { vm.edit.skuOn[s.id] = true; });
                    vm.edit.formCtrl.$setPristine();
                };
                vm.ruleName = () => ({percent: 'Percent off', amount: 'Amount off', fixed: 'Price', tiered: 'Tiers'})[vm.edit.form.rule];
                vm.addTier = function () {
                    const t = vm.edit.form.tiers;
                    const lastTier = t[t.length - 1];
                    t.push({qty: lastTier ? lastTier.qty + 2 : 1, off: lastTier ? Math.min(90, lastTier.off + 5) : 10});
                };
                vm.chooseSkus = function (value) {
                    vm.edit.product.skus.forEach(s => { vm.edit.skuOn[s.id] = value; });
                    vm.edit.formCtrl.$setDirty();
                };
                vm.skuChosen = function () {
                    vm.edit.formCtrl.$setDirty();
                };
                /** A price rounded as the rule asks. */
                function rounded(x, how) {
                    if (!(x > 0)) return x;
                    let v = x;
                    if (how === '.99') v = Math.floor(x) + 0.99;
                    else if (how === '.95') v = Math.floor(x) + 0.95;
                    else if (how === '.49') v = Math.floor(x) + (x - Math.floor(x) <= 0.49 ? 0.49 : 0.99);
                    else if (how === 'whole') v = Math.max(1, Math.round(x));
                    return Math.max(0.01, round2(v));
                }
                /** The price a SKU gets in a store by the dialog's fields: the store's own, the SKU's own, else the rule. */
                function priceBy(f, s, storeId) {
                    const own = f.per[storeId] && f.per[storeId].price;
                    if (typeof own === 'number') return own;
                    const sku = f.skuPrice[s.id];
                    if (typeof sku === 'number') return sku;
                    let x = null;
                    if (f.rule === 'tiered') x = f.tiers.length ? s.price * (1 - (f.tiers[0].off || 0) / 100) : null;
                    else if (typeof f.value !== 'number') x = null;
                    else if (f.rule === 'fixed') x = f.value;
                    else if (f.rule === 'percent') x = s.price * (1 - f.value / 100);
                    else if (f.rule === 'amount') x = s.price - f.value;
                    return x === null ? null : rounded(x, f.rounding);
                }
                vm.tierPrice = function (t) {
                    const s = vm.edit.product && vm.edit.product.skus[0];
                    return s ? rounded(s.price * (1 - (t.off || 0) / 100), vm.edit.form.rounding) : 0;
                };
                /** The dialog's summary and checks: what Save writes, from the fields as they are. */
                function preview() {
                    const e = vm.edit;
                    const p = e.product;
                    const f = e.form;
                    if (!p || !e.open || !p.skus) return;
                    const stores = new Set(f.storeIds || []);
                    const chosen = p.skus.filter(s => e.skuOn[s.id]);
                    let rows = 0;
                    let wl = Infinity;
                    let wh = -Infinity;
                    let nl = Infinity;
                    let nh = -Infinity;
                    let ml = Infinity;
                    let mh = -Infinity;
                    let below = 0;
                    let belowMin = 0;
                    let belowLow = 0;
                    const bySku = {};
                    const skus = p.skus.map(function (s) {
                        const on = !!e.skuOn[s.id];
                        let lo = Infinity;
                        let hi = -Infinity;
                        s.items.forEach(function (i) {
                            lo = Math.min(lo, i.price);
                            hi = Math.max(hi, i.price);
                        });
                        const next = priceBy({per: {}, skuPrice: f.skuPrice, rule: f.rule, value: f.value, tiers: f.tiers, rounding: f.rounding}, s, null);
                        const margin = next ? (next - s.cost) / next * 100 : null;
                        bySku[s.id] = {next: next, margin: margin};
                        s.items.forEach(function (i) {
                            if (!on || !stores.has(i.storeId)) return;
                            rows += 1;
                            wl = Math.min(wl, i.price);
                            wh = Math.max(wh, i.price);
                            const v = priceBy(f, s, i.storeId);
                            if (v === null) return;
                            nl = Math.min(nl, v);
                            nh = Math.max(nh, v);
                            const m = (v - i.cost) / v * 100;
                            ml = Math.min(ml, m);
                            mh = Math.max(mh, m);
                            if (v < i.cost) below += 1;
                            else if (typeof f.minMargin === 'number' && m < f.minMargin) belowMin += 1;
                            if (f.guardLowest && typeof p.lowest30 === 'number' && v < p.lowest30 * (s.price / p.price)) belowLow += 1;
                        });
                        const check = next === null ? '-' : next < s.cost ? 'Under cost' : (typeof f.minMargin === 'number' && margin < f.minMargin) ? 'Low margin' : 'OK';
                        return {id: s.id, code: s.code, spec: s.spec, list: s.price, cost: s.cost, now: range(lo, hi, money), next: next, on: on,
                            change: next === null ? null : (next - s.price) / s.price * 100, margin: margin, check: check};
                    });
                    const days = (f.days || []).slice().sort();
                    const tf = timeText(f.timeFrom);
                    const tt = timeText(f.timeTo);
                    e.preview = {rows: rows, skuCount: chosen.length, storeCount: stores.size, was: range(wl, wh, money),
                        next: nl === Infinity ? 'Enter the rule' : range(nl, nh, money),
                        margin: ml === Infinity ? '-' : range(Math.round(ml * 10) / 10, Math.round(mh * 10) / 10, v => v.toFixed(1) + '%'),
                        limit: empty(f.limit) ? 'No limit' : f.limit + ' per order' + (empty(f.perCustomer) ? '' : ', ' + f.perCustomer + ' per shopper'),
                        stock: f.track ? (empty(f.stock) ? 'Tracked: enter the stock' : f.stock + ' per store, tracked') : 'Not tracked',
                        runs: (day(f.from) || '…') + ' - ' + (day(f.to) || '…') + ' · ' + (days.length === 7 ? 'every day' : days.map(d => vm.weekDays[d - 1].name).join(', ')) +
                            ' · ' + (tf && tt ? tf + '-' + tt : 'all day'),
                        belowCost: below, skus: skus, bySku: bySku};
                    const problems = [];
                    const warnings = [];
                    if (!String(f.name || '').trim()) problems.push({tab: 'overview', text: 'The offer needs a name.'});
                    if (f.rule !== 'tiered' && typeof f.value !== 'number') problems.push({tab: 'pricing', text: 'Enter the ' + vm.ruleName().toLowerCase() + '.'});
                    if (f.rule === 'percent' && f.value > 90) problems.push({tab: 'pricing', text: 'At most 90% off.'});
                    if (f.rule === 'amount' && typeof f.value === 'number' && p.skus.some(s => s.price - f.value < 0.01)) {
                        problems.push({tab: 'pricing', text: 'The amount off is larger than a SKU\'s list price.'});
                    }
                    if (f.rule === 'tiered') {
                        const t = f.tiers;
                        if (!t.length || t.some(x => !(x.qty >= 1) || typeof x.off !== 'number')) problems.push({tab: 'pricing', text: 'Every tier needs a quantity and a share off.'});
                        else if (t.some((x, k) => k && x.qty <= t[k - 1].qty)) problems.push({tab: 'pricing', text: 'The tiers\' quantities must grow.'});
                    }
                    if (f.blockBelowCost && below) problems.push({tab: 'pricing', text: below + ' rows would sell under cost.'});
                    else if (below) warnings.push({tab: 'pricing', text: below + ' rows under cost.'});
                    if (belowMin) warnings.push({tab: 'pricing', text: belowMin + ' rows under a ' + f.minMargin + '% margin.'});
                    if (belowLow) warnings.push({tab: 'pricing', text: belowLow + ' rows under the 30-day low.'});
                    if (f.track && empty(f.stock)) problems.push({tab: 'stock', text: 'Tracked stock needs a number.'});
                    if (f.lowAlert && empty(f.lowAt)) problems.push({tab: 'stock', text: 'The low-stock alert needs its level.'});
                    if (!stores.size) problems.push({tab: 'stores', text: 'Choose at least one store.'});
                    if (!chosen.length) problems.push({tab: 'skus', text: 'Choose at least one SKU.'});
                    if (day(f.from) && day(f.to) && day(f.from) > day(f.to)) problems.push({tab: 'schedule', text: 'The sale ends before it starts.'});
                    if (!days.length) problems.push({tab: 'schedule', text: 'Choose at least one day.'});
                    e.problem = {time: ''};
                    if (!!tf !== !!tt) e.problem.time = 'Give both times, or neither.';
                    else if (tf && tf >= tt) e.problem.time = 'The hours end before they start.';
                    if (e.problem.time) problems.push({tab: 'schedule', text: e.problem.time});
                    if (!f.online && !f.inStore && !f.marketplace) problems.push({tab: 'channels', text: 'Choose at least one channel.'});
                    if (!f.active) warnings.push({tab: 'overview', text: 'The rows will be excluded from the activity.'});
                    Object.keys(e.f).forEach(function (key) {
                        const form = e.f[key];
                        if (form && form.$invalid && !problems.some(x => x.tab === key)) problems.push({tab: key, text: 'Check the marked fields.'});
                    });
                    e.problems = problems;
                    e.warnings = warnings;
                }
                $scope.$watch(() => vm.edit.open && [vm.edit.form, vm.edit.skuOn], preview, true);
                vm.tabProblems = key => vm.edit.problems.filter(x => x.tab === key).length;
                vm.tabHint = function (key) {
                    const e = vm.edit;
                    const f = e.form;
                    if (!e.product || !e.product.skus) return '';
                    switch (key) {
                    case 'overview': return f.active ? 'Included' : 'Excluded';
                    case 'pricing': return f.rule === 'tiered' ? f.tiers.length + ' tiers' : typeof f.value !== 'number' ? 'Not set'
                        : f.rule === 'percent' ? f.value + '% off' : f.rule === 'amount' ? money(f.value) + ' off' : money(f.value);
                    case 'stock': return f.track ? 'Tracked' : 'Not tracked';
                    case 'stores': return (f.storeIds || []).length + ' of ' + e.stores.length;
                    case 'schedule': return (f.days || []).length === 7 ? 'Every day' : (f.days || []).length + ' days';
                    case 'channels': return [f.online, f.inStore, f.marketplace].filter(Boolean).length + ' channels';
                    case 'skus': return e.product.skus.filter(s => e.skuOn[s.id]).length + ' of ' + e.product.skus.length;
                    case 'history': return e.history.length ? e.history.length + ' changes' : 'None yet';
                    default: return '';
                    }
                };
                /** The tabs' keys: up and down move between them (and focus the one chosen). */
                vm.tabKey = function (event) {
                    const keys = vm.editTabs.map(t => t.key);
                    let at = keys.indexOf(vm.edit.tab);
                    if (event.key === 'ArrowDown') at = (at + 1) % keys.length;
                    else if (event.key === 'ArrowUp') at = (at - 1 + keys.length) % keys.length;
                    else if (event.key === 'Home') at = 0;
                    else if (event.key === 'End') at = keys.length - 1;
                    else return;
                    event.preventDefault();
                    vm.edit.tab = keys[at];
                    $timeout(() => { const b = document.getElementById('ah-tab-' + keys[at]); if (b) b.focus(); });
                };
                vm.editKey = function (event) {
                    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                        event.preventDefault();
                        vm.saveEdit(false);
                    }
                };
                /** Save (and next): every chosen row in one save; problems keep the dialog open on their section. */
                vm.saveEdit = function (next) {
                    const e = vm.edit;
                    e.error = '';
                    if (e.formCtrl) e.formCtrl.$setSubmitted();
                    preview();
                    if (e.problems.length) {
                        e.tab = e.problems[0].tab;
                        e.error = 'Fix ' + e.problems.length + (e.problems.length === 1 ? ' problem' : ' problems') + ' first.';
                        return $q.reject(new Error(e.error));
                    }
                    const p = e.product;
                    const f = e.form;
                    const stores = new Set(f.storeIds);
                    const changes = [];
                    p.skus.forEach(s => {
                        if (!e.skuOn[s.id]) return;
                        s.items.forEach(function (i) {
                            if (!stores.has(i.storeId)) return;
                            const per = f.per[i.storeId] || {};
                            changes.push({item: i, values: {price: priceBy(f, s, i.storeId), limit: empty(f.limit) ? null : f.limit, stock: empty(f.stock) ? null : f.stock,
                                track: !!f.track, active: !!f.active, channel: per.channel || 'both', priority: empty(per.priority) ? 0 : per.priority,
                                note: String(f.note || '').slice(0, 100), startsAt: day(f.from) || null}});
                        });
                    });
                    const values = new Map(changes.map(c => [c.item, c.values]));
                    e.saving = true;
                    return saveRows(changes.map(c => c.item), null, i => Object.assign({id: i.id}, values.get(i))).then(function () {
                        changes.forEach(function (c) {
                            Object.assign(c.item, c.values);
                            if (!aui('date')) c.item.startsAt = dayValue(c.values.startsAt);
                            c.item.dirty = false;
                        });
                        p.name = f.name;
                        p.saleFrom = day(f.from) || p.saleFrom;
                        p.saleTo = day(f.to) || p.saleTo;
                        recount(p);
                        pageCount();
                        addLog('edit', 'Offer saved', changes.length + ' rows of ' + p.code + ' · ' + e.preview.next, p.id);
                        AuiMessage.success(changes.length + ' rows of ' + p.code + ' saved.');
                        e.formCtrl.$setPristine();
                        const after = vm.products[e.index + 1];
                        if (next && after) return vm.openEdit(after);
                        e.open = false;
                        return null;
                    }, function (error) {
                        e.error = error.message;
                        return $q.reject(error);
                    }).finally(function () {
                        e.saving = false;
                    });
                };

                // ---------------------------------------------------------- the product's details

                vm.det = {open: false};
                const fmt = function (v, f) {
                    if (v === null || v === undefined || v === '') return '-';
                    if (Array.isArray(v)) return v.length ? v.join(', ') : '-';
                    if (typeof v === 'boolean') return v ? 'Yes' : 'No';
                    if (f && f.unit === '$') return money(v);
                    if (f && f.unit) return (typeof v === 'number' ? v.toLocaleString('en-US') : v) + ' ' + f.unit;
                    // a year is a plain number ("2020", not "2,020")
                    if (f && /year/i.test(f.key)) return String(v);
                    return typeof v === 'number' ? v.toLocaleString('en-US') : String(v);
                };
                vm.openDetails = function (p) {
                    p.menuOpen = false;
                    vm.det = {open: true, tab: 'attributes', loading: true, product: p, data: null, query: '', groups: [], series: [], stores: [], attrCount: 0};
                    return api('GET', A + '/products/' + p.id).then(function (data) {
                        const d = vm.det;
                        if (d.product !== p) return;
                        d.data = data;
                        const profile = data.profile || {};
                        const groups = [{name: 'Identity', rows: [['id', 'Id', data.id], ['name', 'Name', data.name], ['code', 'Code', data.code],
                            ['brandName', 'Brand', data.brandName], ['categoryName', 'Category', data.categoryName], ['skuCount', 'SKUs', data.skuCount],
                            ['storeCount', 'Stores', data.storeCount], ['itemCount', 'Rows', data.itemCount], ['period', 'Sale period', data.saleFrom + ' - ' + data.saleTo]]
                            .map(r => ({key: r[0], label: r[1], text: fmt(r[2])}))}];
                        vm.fieldGroups.forEach(function (g) {
                            groups.push({name: g.name, rows: g.fields.filter(x => x.key in profile).map(x => ({key: x.key, label: x.label, text: fmt(profile[x.key], x)}))});
                        });
                        // attributes the field list does not name
                        const named = new Set(vm.fields.map(x => x.key));
                        const other = Object.keys(profile).filter(k => !named.has(k)).map(k => ({key: k, label: k, text: fmt(profile[k])}));
                        if (other.length) groups.push({name: 'Other', rows: other});
                        d.groups = groups;
                        d.attrCount = groups.reduce((n, g) => n + g.rows.length, 0);
                        d.series = (data.history || []).map((h, k) => Object.assign({}, h, {shown: k < 4, hidden: k >= 4}));
                        d.stores = data.skus && data.skus[0] ? data.skus[0].items.map(i => ({id: i.storeId, name: i.storeName})) : [];
                    }, function (error) {
                        AuiMessage.error('The details could not be loaded: ' + error.message);
                        vm.det.open = false;
                    }).finally(function () {
                        vm.det.loading = false;
                    });
                };

                // ---------------------------------------------------------- batch edit

                vm.batch = {open: false};
                vm.openBatch = function () {
                    const list = selected();
                    vm.batch = {open: true, products: list, rowCount: list.reduce((n, p) => n + p.itemCount, 0), preview: null, belowCost: 0, error: '',
                        progress: null, saving: false, list: {page: 1, size: 50, total: 0}, storeOptions: vm.storeOptions || [],
                        form: {priceAction: 'keep', price: null, rounding: 'none', limitAction: 'keep', limit: null, stockAction: 'keep', stock: null,
                            track: 'keep', active: 'keep', channel: 'keep', storeIds: []}};
                };
                vm.batchValueName = () => ({set: 'New price', percent: 'Percent off', amount: 'Amount off'})[vm.batch.form.priceAction] || 'Value';
                /** The batch's new values of a row (the same object as the row's own, where nothing changes). */
                function batchValues(f, s, i) {
                    const was = {price: i.price, limit: empty(i.limit) ? null : i.limit, stock: empty(i.stock) ? null : i.stock, track: !!i.track, active: !!i.active,
                        channel: i.channel || 'both'};
                    const next = Object.assign({}, was);
                    if (f.priceAction === 'set') next.price = f.price;
                    else if (f.priceAction === 'percent') next.price = rounded(s.price * (1 - f.price / 100), f.rounding);
                    else if (f.priceAction === 'amount') next.price = rounded(s.price - f.price, f.rounding);
                    if (f.limitAction === 'set') next.limit = f.limit;
                    else if (f.limitAction === 'clear') next.limit = null;
                    if (f.stockAction === 'set') next.stock = f.stock;
                    else if (f.stockAction === 'clear') next.stock = null;
                    if (f.track !== 'keep') next.track = f.track === 'on';
                    if (f.active !== 'keep') next.active = f.active === 'on';
                    if (f.channel !== 'keep') next.channel = f.channel;
                    return {was: was, next: next};
                }
                vm.previewBatch = function () {
                    const b = vm.batch;
                    const f = b.form;
                    b.error = '';
                    if (f.priceAction !== 'keep' && !(f.price > 0)) {
                        b.error = 'Enter the ' + vm.batchValueName().toLowerCase() + '.';
                        return $q.reject(new Error(b.error));
                    }
                    b.progress = {done: 0, total: b.products.length, text: 'Loading the rows…'};
                    return ensureSkus(b.products, function (done, total) {
                        b.progress = {done: done, total: total, text: 'Loading the rows of ' + done.toLocaleString('en-US') + ' of ' + total.toLocaleString('en-US') + ' products…'};
                    }).then(function () {
                        const stores = f.storeIds && f.storeIds.length ? new Set(f.storeIds) : null;
                        const list = [];
                        let below = 0;
                        b.products.forEach(p => p.skus.forEach(s => s.items.forEach(function (i) {
                            if (stores && !stores.has(i.storeId)) return;
                            const v = batchValues(f, s, i);
                            const keys = Object.keys(v.next);
                            if (keys.every(k => v.next[k] === v.was[k])) return;
                            if (v.next.price < i.cost) below += 1;
                            list.push({id: i.id, item: i, product: p.code, sku: s.code, store: i.storeName, was: v.was, next: v.next});
                        })));
                        b.preview = list;
                        b.belowCost = below;
                        b.list = {page: 1, size: 50, total: list.length};
                        b.progress = null;
                    }, function (error) {
                        b.progress = null;
                        b.error = error.message;
                    });
                };
                vm.applyBatch = function () {
                    const b = vm.batch;
                    const list = b.preview || [];
                    if (!list.length) return $q.when();
                    b.saving = true;
                    b.error = '';
                    b.progress = {done: 0, total: list.length, text: 'Saving…'};
                    const byItem = new Map(list.map(r => [r.item, r.next]));
                    return saveRows(list.map(r => r.item), 'batch-' + Date.now(), i => Object.assign(rowBody(i), byItem.get(i)), function (done, total) {
                        b.progress = {done: done, total: total, text: done.toLocaleString('en-US') + ' of ' + total.toLocaleString('en-US') + ' rows saved…'};
                    }).then(function () {
                        list.forEach(r => Object.assign(r.item, r.next));
                        b.products.forEach(recount);
                        pageCount();
                        addLog('batch', 'Batch edit', list.length.toLocaleString('en-US') + ' rows of ' + b.products.length + ' products saved');
                        AuiMessage.success(list.length.toLocaleString('en-US') + ' rows saved.');
                        b.open = false;
                    }, function (error) {
                        b.error = 'Stopped: ' + error.message;
                        return $q.reject(error);
                    }).finally(function () {
                        b.saving = false;
                        b.progress = null;
                    });
                };

                // ---------------------------------------------------------- import

                vm.imp = {open: false};
                vm.openImport = function () {
                    vm.imp = {open: true, text: '', file: '', rows: null, list: {page: 1, size: 50, total: 0}, valid: 0, bad: 0, unknown: 0, progress: null, saving: false};
                };
                vm.readFile = function (file) {
                    if (!file) return;
                    if (file.size > 20 * 1024 * 1024) {
                        AuiMessage.error('The file is larger than 20 MB.');
                        return;
                    }
                    const reader = new FileReader();
                    reader.onload = function () {
                        $scope.$apply(function () {
                            vm.imp.text = String(reader.result || '');
                            vm.imp.file = file.name + ' · ' + Math.round(file.size / 1024).toLocaleString('en-US') + ' KB';
                            vm.readImport();
                        });
                    };
                    reader.readAsText(file);
                };
                /** CSV text as rows of cells (quoted cells may hold commas, quotes and line ends). */
                function parseCsv(text) {
                    const rows = [];
                    let row = [];
                    let cell = '';
                    let quoted = false;
                    for (let k = 0; k < text.length; k++) {
                        const c = text[k];
                        if (quoted) {
                            if (c === '"' && text[k + 1] === '"') {
                                cell += '"';
                                k += 1;
                            } else if (c === '"') quoted = false;
                            else cell += c;
                        } else if (c === '"') quoted = true;
                        else if (c === ',') {
                            row.push(cell);
                            cell = '';
                        } else if (c === '\n' || c === '\r') {
                            if (c === '\r' && text[k + 1] === '\n') k += 1;
                            row.push(cell);
                            rows.push(row);
                            row = [];
                            cell = '';
                        } else cell += c;
                    }
                    if (cell || row.length) {
                        row.push(cell);
                        rows.push(row);
                    }
                    return rows.filter(r => r.some(x => x.trim()));
                }
                vm.readImport = function () {
                    const im = vm.imp;
                    const table = parseCsv(String(im.text || '').replace(/^﻿/, ''));
                    if (!table.length) {
                        im.rows = [];
                        return;
                    }
                    const head = table[0].map(h => h.trim().toLowerCase());
                    const col = name => head.indexOf(name);
                    const hasHead = col('row id') !== -1;
                    const at = hasHead ? {id: col('row id'), product: col('product code'), store: col('store'), price: col('activity price'), limit: col('limit per order'),
                        stock: col('stock'), track: col('track'), channel: col('channel'), starts: col('starts'), priority: col('priority'), note: col('note'), active: col('active')}
                        : {id: 0, product: 1, store: 5, price: 6, limit: 8, stock: 9, track: 10, channel: 11, starts: 12, priority: 13, note: 14, active: 15};
                    const num = v => (v === undefined || String(v).trim() === '' ? null : Number(v));
                    const yes = v => /^(yes|true|1)$/i.test(String(v || '').trim());
                    const rows = table.slice(hasHead ? 1 : 0, 100001).map(function (cells, k) {
                        const get = key => (at[key] >= 0 ? cells[at[key]] : undefined);
                        const r = {line: k + (hasHead ? 2 : 1), id: Number(get('id')), product: get('product') || '', store: get('store') || '', price: num(get('price')),
                            limit: num(get('limit')), stock: num(get('stock')), track: yes(get('track')), channel: (get('channel') || 'both').trim(),
                            startsAt: (get('starts') || '').trim() || null, priority: num(get('priority')), note: get('note') || '', active: get('active') === undefined ? true : yes(get('active'))};
                        r.problem = !(r.id > 0) ? 'no row id' : rowProblem(r) || (r.startsAt && !/^\d{4}-\d{2}-\d{2}$/.test(r.startsAt) ? 'the start is not a day' : '');
                        r.known = items.has(r.id);
                        return r;
                    });
                    im.rows = rows;
                    im.valid = rows.filter(r => !r.problem).length;
                    im.bad = rows.length - im.valid;
                    im.unknown = rows.filter(r => !r.problem && !r.known).length;
                    im.list = {page: 1, size: 50, total: rows.length};
                };
                vm.saveImport = function () {
                    const im = vm.imp;
                    const list = im.rows.filter(r => !r.problem);
                    const parts = [];
                    for (let k = 0; k < list.length; k += SAVE_PART) parts.push(list.slice(k, k + SAVE_PART));
                    im.saving = true;
                    let done = 0;
                    const body = r => ({id: r.id, price: r.price, limit: r.limit, stock: r.stock, track: r.track, active: r.active, channel: r.channel,
                        priority: r.priority === null ? 0 : r.priority, note: r.note, startsAt: r.startsAt});
                    return parts.reduce((chain, part) => chain.then(() => api('POST', A + '/items/bulk', null, {items: part.map(body)}).then(function () {
                        done += part.length;
                        im.progress = {done: done, total: list.length, text: done.toLocaleString('en-US') + ' of ' + list.length.toLocaleString('en-US') + ' rows saved…'};
                        part.forEach(function (r) {
                            const known = items.get(r.id);
                            if (!known) return;
                            Object.assign(known.item, body(r), {dirty: false, saved: {price: r.price}, updatedAt: new Date().toISOString()});
                            if (!aui('date')) known.item.startsAt = dayValue(r.startsAt);
                        });
                    })), $q.when()).then(function () {
                        vm.products.forEach(recount);
                        pageCount();
                        addLog('import', 'Import', list.length.toLocaleString('en-US') + ' rows saved' + (im.file ? ' from ' + im.file : ''));
                        AuiMessage.success(list.length.toLocaleString('en-US') + ' rows imported.');
                        im.open = false;
                    }, function (error) {
                        AuiMessage.error('The import stopped: ' + error.message + (done ? ' (' + done.toLocaleString('en-US') + ' rows were saved)' : ''));
                        return $q.reject(error);
                    }).finally(function () {
                        im.saving = false;
                        im.progress = null;
                    });
                };

                // ---------------------------------------------------------- validation

                vm.val = {open: false};
                vm.validateAll = function () {
                    const started = performance.now();
                    const list = [];
                    let checked = 0;
                    const counts = {error: 0, cost: 0, margin: 0, empty: 0, dirty: 0};
                    vm.products.forEach(p => {
                        if (!p.skus) return;
                        p.skus.forEach(s => s.items.forEach(function (i) {
                            checked += 1;
                            const problem = rowProblem(i);
                            const add = (level, kind, text) => {
                                counts[kind] += 1;
                                list.push({level: level, kind: kind, text: text, product: p, sku: s, item: i});
                            };
                            if (problem) add('bad', 'error', 'The row ' + problem + '.');
                            else if (i.price < i.cost) add('bad', 'cost', 'Under cost: ' + money(i.price) + ' for a cost of ' + money(i.cost) + '.');
                            else if ((i.price - i.cost) / i.price < 0.1) add('warn', 'margin', 'Margin under 10%.');
                            if (i.active && i.track && i.stock === 0) add('warn', 'empty', 'Included and tracked, with no stock.');
                            if (i.dirty) add('info', 'dirty', 'Changed, not saved.');
                        }));
                    });
                    const order = {bad: 0, warn: 1, info: 2};
                    list.sort((a, b) => order[a.level] - order[b.level]);
                    const unloaded = vm.products.filter(p => !p.skus).length;
                    vm.val = {open: true, list: list, checked: checked, ms: Math.round(performance.now() - started), pager: {page: 1, size: 50, total: list.length}, unloaded: unloaded,
                        kinds: [{key: 'error', level: 'bad', text: 'invalid', count: counts.error}, {key: 'cost', level: 'bad', text: 'under cost', count: counts.cost},
                            {key: 'margin', level: 'warn', text: 'low margin', count: counts.margin}, {key: 'empty', level: 'warn', text: 'no stock', count: counts.empty},
                            {key: 'dirty', level: 'info', text: 'not saved', count: counts.dirty}]};
                    addLog('check', 'Validate', checked.toLocaleString('en-US') + ' rows: ' + (counts.error + counts.cost) + ' problems, ' + (counts.margin + counts.empty) + ' notes' +
                        (unloaded ? ' (' + unloaded + ' products not loaded)' : ''));
                };
                /** A result's Go to the row: its product and SKU opened (with their motion), the row brought into view and marked. */
                vm.goToRow = function (r) {
                    vm.val.open = false;
                    const p = r.product;
                    const s = r.sku;
                    const steps = [];
                    if (!p.open || p.closing) {
                        steps.push(() => {
                            const ended = motion(p);
                            vm.toggle(p);
                            return ended;
                        });
                    }
                    if (!s.open || s.closing || (s.limit !== undefined && s.items.indexOf(r.item) >= s.limit)) {
                        steps.push(() => {
                            s.limit = undefined;
                            if (s.open && !s.closing) return null;
                            const ended = motion(s);
                            vm.toggle(s);
                            return ended;
                        });
                    }
                    return steps.reduce((chain, step) => chain.then(() => $q.when(step())), $q.when()).then(function () {
                        return $timeout(function () {
                            const row = document.getElementById('ah-row-' + r.item.id);
                            if (row) row.scrollIntoView({block: 'center', behavior: 'smooth'});
                            r.item.found = true;
                            $timeout(() => { r.item.found = false; }, 2400);
                        }, 0);
                    });
                };

                // ---------------------------------------------------------- the log, the shortcuts

                vm.logView = {kind: '', query: ''};
                vm.openLog = function () {
                    vm.logDialog = true;
                };
                vm.clearLog = function () {
                    return AuiMessageBox.confirm('Clear the ' + vm.log.length + ' entries of the log?', {title: 'Clear the log', confirmText: 'Clear'}).then(function (yes) {
                        if (yes) vm.log = [];
                    });
                };
                vm.openKeys = function () {
                    vm.keysDialog = true;
                };
                const typing = el => el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
                const anyDialog = () => vm.edit.open || vm.det.open || vm.batch.open || vm.imp.open || vm.val.open || vm.logDialog || vm.keysDialog || vm.colDialog || vm.viewDialog;
                function onKey(event) {
                    if (anyDialog() || document.querySelector('.aui-message-box, dialog[open]')) return;
                    const run = fn => {
                        event.preventDefault();
                        $scope.$apply(fn);
                    };
                    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') return run(() => vm.saveAll());
                    if (event.altKey && event.key.toLowerCase() === 'f') return run(() => { if (vm.fieldGroups.length) vm.toggle(vm.more); });
                    if (event.altKey && event.key.toLowerCase() === 'e') return run(() => vm.toggleAll());
                    if (event.altKey && event.key === 'ArrowRight') return run(() => { if (vm.page < vm.pages()) vm.go(vm.page + 1, vm.size); });
                    if (event.altKey && event.key === 'ArrowLeft') return run(() => { if (vm.page > 1) vm.go(vm.page - 1, vm.size); });
                    if (typing(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
                    if (event.key === '/') {
                        event.preventDefault();
                        const input = document.querySelector('.ah-frow input');
                        if (input) input.focus();
                    } else if (event.key === '?') run(() => vm.openKeys());
                }
                document.addEventListener('keydown', onKey);
                function beforeLeave(event) {
                    if (!vm.sum.dirty) return;
                    event.preventDefault();
                    event.returnValue = '';
                }
                window.addEventListener('beforeunload', beforeLeave);

                // ---------------------------------------------------------- counts for the page and the driver

                function counts() {
                    let watchers = 0;
                    let scopes = 0;
                    const walk = function (scope) {
                        for (let s = scope; s; s = s.$$nextSibling) {
                            scopes += 1;
                            watchers += (s.$$watchers || []).length;
                            if (s.$$childHead) walk(s.$$childHead);
                        }
                    };
                    walk($rootScope);
                    return {watchers: watchers, scopes: scopes, elements: document.getElementsByTagName('*').length, open: vm.sum.open, rows: vm.sum.rows};
                }
                // the page's heading: the activity's name; under it its code, period and size
                api('GET', A).then(function (a) {
                    vm.activity = a;
                    vm.activityLead = a.code + ' · ' + String(a.from).slice(0, 16) + ' - ' + String(a.to).slice(0, 16) + ' · ' +
                        a.productCount.toLocaleString('en-US') + ' products' + (a.itemCount ? ' · ' + a.itemCount.toLocaleString('en-US') + ' rows' : '');
                });
                // a view marked to open first
                const home = vm.views.filter(v => v.home)[0];
                if (home) vm.filter = filterFromKept(home.filter);
                const first = load();
                const find = (list, id) => list.filter(g => !id || g.id === id)[0];
                window.auiAdminLab = {
                    kit: KIT,
                    inForm: IN_FORM,
                    source: SOURCE,
                    ready: first,
                    counts: counts,
                    /** Loads a page with these filters / page / size (the table rebuilt): {fetch, mount}. */
                    load: function (options) {
                        options = options || {};
                        return $q.when().then(function () {
                            if (options.filter) vm.filter = Object.assign({x: {}}, options.filter);
                            if (options.size) vm.size = options.size;
                            vm.page = options.page || 1;
                            return load();
                        });
                    },
                    expandAll: limit => $q.when().then(() => (vm.lazy ? expandLazy(limit || 0) : expandAll(limit || 0))),
                    collapseAll: () => $scope.$apply(collapseAll),
                    /** Opens or closes the group of this SKU (the first one by default; its product opened at once first); resolves once its motion has ended. */
                    toggle: function (skuId) {
                        const withRows = vm.products.filter(p => p.skus);
                        const target = find([].concat(...withRows.map(p => p.skus)), skuId);
                        if (!target) return Promise.reject(new Error('No such SKU on this page'));
                        const owner = withRows.filter(p => p.skus.indexOf(target) !== -1)[0];
                        const ready = owner.open && !owner.closing ? Promise.resolve() : new Promise(function (resolve) {
                            $scope.$apply(function () {
                                reveal(owner);
                                owner.instant = true;
                                owner.closing = false;
                                owner.open = true;
                            });
                            frame().then(resolve);
                        });
                        return ready.then(function () {
                            const ended = motion(target);
                            $scope.$apply(() => vm.toggle(target));
                            return ended.then(phase => frame().then(() => ({id: target.id, open: target.open, phase: phase})));
                        });
                    },
                    /** The same for a product (its SKU lines; its rows loaded first when needed). */
                    toggleProduct: function (productId) {
                        const target = find(vm.products, productId);
                        if (!target) return Promise.reject(new Error('No such product on this page'));
                        return $q.when(target.skus || ensureSkus([target])).then(function () {
                            const ended = motion(target);
                            vm.toggle(target);
                            return ended.then(phase => frame().then(() => ({id: target.id, open: target.open, phase: phase})));
                        });
                    },
                    /** The more filters opened or closed; resolves once the motion has ended. */
                    toggleFilters: function () {
                        const ended = motion(vm.more);
                        $scope.$apply(() => vm.toggle(vm.more));
                        return ended.then(phase => frame().then(() => ({open: vm.more.open, phase: phase})));
                    },
                    /** The last load's or Expand all's timing, as text. */
                    last: () => vm.last,
                    /** Save all without the confirm. */
                    saveAll: () => $q.when().then(() => saveRows(rowsToSave())),
                    openEdit: index => $q.when().then(() => vm.openEdit(vm.products[index || 0])),
                    closeEdit: () => $scope.$apply(() => { vm.edit.open = false; }),
                    openDetails: index => $q.when().then(() => vm.openDetails(vm.products[index || 0])),
                    closeDetails: () => $scope.$apply(() => { vm.det.open = false; }),
                    select: n => $scope.$apply(() => { vm.products.slice(0, n).forEach(p => { p.selected = true; }); vm.selChanged(); }),
                    openBatch: () => $scope.$apply(() => vm.openBatch()),
                    live: on => $scope.$apply(() => { vm.live.on = !!on; vm.liveChanged(); }),
                    state: () => ({page: vm.page, size: vm.size, total: vm.total, sum: vm.sum, expanded: vm.expanded, loading: vm.loading, mounting: vm.mounting,
                        lazy: vm.lazy, fields: vm.fields.length, more: vm.more.open})
                };
                $scope.$on('$destroy', function () {
                    stopJobs();
                    if (liveTimer) $interval.cancel(liveTimer);
                    document.removeEventListener('keydown', onKey);
                    window.removeEventListener('beforeunload', beforeLeave);
                });
            }]);
})();
