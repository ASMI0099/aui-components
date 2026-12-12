'use strict';
// The examples' mock API: the price activity of the heavy admin page (its products, SKUs, items, and the saves).
const test = require('node:test');
const assert = require('node:assert');
const {EventEmitter} = require('node:events');
const mockApi = require('../../scripts/lib/mock-api');

const api = mockApi.create();

/** One request through the API's handler: {status, body}. A body is sent as JSON for PUT / POST. */
function call(method, path, body) {
    return new Promise(function (resolve) {
        const req = new EventEmitter();
        req.method = method;
        req.url = '/api/v1' + path + (path.indexOf('?') === -1 ? '?' : '&') + 'delay=0';
        const res = new EventEmitter();
        let status = 0;
        res.writeHead = function (code) { status = code; };
        res.end = function (text) { resolve({status: status, body: JSON.parse(text)}); };
        api.handle(req, res);
        if (method !== 'GET') {
            if (body !== undefined) req.emit('data', Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)));
            req.emit('end');
        }
    });
}

test('the activity: its products page by page, the same on every start', async function () {
    const info = await call('GET', '/activities/1');
    assert.strictEqual(info.status, 200);
    assert.strictEqual(info.body.data.productCount, 12000);
    const first = await call('GET', '/activities/1/products?page=1&size=10');
    const page = first.body.data;
    assert.strictEqual(page.total, 12000);
    assert.strictEqual(page.items.length, 10);
    const row = page.items[0];
    assert.ok(row.skuCount >= 6 && row.skuCount <= 13, 'SKUs per product: ' + row.skuCount);
    assert.ok(row.storeCount >= 4 && row.storeCount <= 9, 'stores per product: ' + row.storeCount);
    assert.strictEqual(row.itemCount, row.skuCount * row.storeCount);
    assert.strictEqual(row.skus, undefined, 'no SKUs without include=items');
    const again = mockApi.create();
    const other = await new Promise(function (resolve) {
        const req = new EventEmitter();
        req.method = 'GET';
        req.url = '/api/v1/activities/1/products?page=1&size=10&delay=0';
        const res = new EventEmitter();
        res.writeHead = function () {};
        res.end = function (text) { resolve(JSON.parse(text).data); };
        again.handle(req, res);
    });
    assert.deepStrictEqual(other.items.map(r => [r.id, r.itemCount]), page.items.map(r => [r.id, r.itemCount]));
});

test('include=items: each product with its SKUs and their items; the SKU route answers the same', async function () {
    const page = (await call('GET', '/activities/1/products?page=2&size=5&include=items')).body.data;
    const product = page.items[0];
    assert.strictEqual(product.skus.length, product.skuCount);
    const item = product.skus[0].items[0];
    assert.deepStrictEqual(Object.keys(item).sort(), ['active', 'channel', 'cost', 'id', 'limit', 'note', 'price', 'priority', 'productId',
        'reserved', 'skuId', 'startsAt', 'stock', 'storeCode', 'storeId', 'storeName', 'track', 'updatedAt'].sort());
    assert.strictEqual(Math.floor(item.id / 100), product.skus[0].id);
    assert.strictEqual(Math.floor(product.skus[0].id / 100), product.id);
    const skus = (await call('GET', '/activities/1/products/' + product.id + '/skus')).body.data;
    assert.deepStrictEqual(skus, product.skus);
    // about 62 items a product: a page of 50 products holds about 3,000 rows when all are open
    const fifty = (await call('GET', '/activities/1/products?page=1&size=50')).body.data.items;
    const rows = fifty.reduce((n, p) => n + p.itemCount, 0);
    assert.ok(rows > 2000 && rows < 4500, 'rows in 50 products: ' + rows);
});

test('filters: keyword, store, state, sale period', async function () {
    const all = (await call('GET', '/activities/1/products?size=3000')).body.data.items;
    const word = all[7].name.split(' ')[1].toLowerCase();
    const byWord = (await call('GET', '/activities/1/products?size=3000&keyword=' + encodeURIComponent(word))).body.data;
    assert.ok(byWord.total > 0 && byWord.items.every(p => p.name.toLowerCase().indexOf(word) !== -1));
    const store = (await call('GET', '/activities/1/products/' + all[0].id + '/skus')).body.data[0].items[0].storeId;
    const byStore = (await call('GET', '/activities/1/products?size=500&include=items&storeIds=' + store)).body.data;
    assert.ok(byStore.total > 0 && byStore.total < 12000);
    assert.ok(byStore.items.every(p => p.skus[0].items.some(i => i.storeId === store)));
    assert.strictEqual((await call('GET', '/activities/1/products?size=501&include=items')).status, 400);
    const paused = (await call('GET', '/activities/1/products?size=3000&state=paused')).body.data;
    assert.ok(paused.total > 200 && paused.items.every(p => p.state === 'paused' && p.activeCount === 0), 'paused: ' + paused.total);
    const period = (await call('GET', '/activities/1/products?size=3000&from=2027-01-10&to=2027-01-12')).body.data;
    assert.ok(period.total > 0 && period.total < 12000, 'in the period: ' + period.total);
    assert.ok(period.items.every(p => p.saleFrom <= '2027-01-12' && p.saleTo >= '2027-01-10'));
    assert.ok(all.every(p => /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(p.saleFrom) && p.saleFrom <= p.saleTo));
});

test('a save: checked as the form checks it, kept, and shown by the next read', async function () {
    const skus = (await call('GET', '/activities/1/products/' + (await call('GET', '/activities/1/products?size=1')).body.data.items[0].id + '/skus')).body.data;
    const item = skus[0].items[0];
    const ok = await call('PUT', '/activities/1/items/' + item.id, {price: 12.34, limit: null, stock: 7, track: true, active: true});
    assert.strictEqual(ok.status, 200);
    assert.strictEqual(ok.body.data.price, 12.34);
    assert.ok(ok.body.data.updatedAt);
    const read = (await call('GET', '/activities/1/products/' + item.productId + '/skus')).body.data[0].items[0];
    assert.strictEqual(read.price, 12.34);
    assert.strictEqual(read.stock, 7);
    const bad = [
        [{price: 12.345, stock: 1, track: false}, 'two decimals'],
        [{price: 0, track: false}, 'at least 0.01'],
        [{price: 5, limit: -1, track: false}, 'limit'],
        [{price: 5, stock: null, track: true}, 'required while stock is tracked']
    ];
    for (const [body, words] of bad) {
        const answer = await call('PUT', '/activities/1/items/' + item.id, body);
        assert.strictEqual(answer.status, 400, JSON.stringify(body));
        assert.ok(answer.body.message.indexOf(words) !== -1, answer.body.message);
    }
    // nothing of a refused save is kept
    assert.strictEqual((await call('GET', '/activities/1/products/' + item.productId + '/skus')).body.data[0].items[0].price, 12.34);
});

test('a bulk save: all or none; failures asked for; wrong methods, bodies and ids', async function () {
    const skus = (await call('GET', '/activities/1/products/' + (await call('GET', '/activities/1/products?page=3&size=1')).body.data.items[0].id + '/skus')).body.data;
    const items = skus[0].items.slice(0, 3);
    const good = items.map(i => ({id: i.id, price: 9.99, limit: 2, stock: i.track ? 5 : null, track: i.track, active: true}));
    const done = await call('POST', '/activities/1/items/bulk', {items: good});
    assert.strictEqual(done.body.data.saved, 3);
    const mixed = good.map(g => Object.assign({}, g, {price: 8.88}));
    mixed[2].price = 1.234;
    const refused = await call('POST', '/activities/1/items/bulk', {items: mixed});
    assert.strictEqual(refused.status, 400);
    const now = (await call('GET', '/activities/1/products/' + items[0].productId + '/skus')).body.data[0].items;
    assert.deepStrictEqual(now.slice(0, 3).map(i => i.price), [9.99, 9.99, 9.99], 'nothing saved when one item is wrong');
    assert.strictEqual((await call('PUT', '/activities/1/items/' + items[0].id + '?fail=1', good[0])).status, 500);
    assert.strictEqual((await call('PUT', '/activities/1/items/99', good[0])).status, 404);
    assert.strictEqual((await call('PUT', '/activities/2/items/' + items[0].id, good[0])).status, 404);
    assert.strictEqual((await call('PUT', '/activities/1/items/' + items[0].id, 'not json')).status, 400);
    assert.strictEqual((await call('DELETE', '/activities/1/items/' + items[0].id)).status, 405);
    assert.strictEqual((await call('POST', '/products')).status, 405);
    assert.strictEqual((await call('GET', '/nothing/here')).status, 404);
    assert.strictEqual((await call('GET', '/stats')).status, 200);
    const shops = (await call('GET', '/activities/1/shops?isPaging=true&page=1&size=10')).body.data;
    assert.ok(shops.total > 30 && shops.items.length === 10 && shops.items.every(s => s.status === 1));
    assert.deepStrictEqual((await call('GET', '/activities/1/shops?ids=13,2')).body.data.map(s => s.id), [13, 2]);
});

test('the filter fields: described by the API, each type applied by its a.<key> parameters', async function () {
    const fields = (await call('GET', '/activities/1/filter-fields')).body.data;
    assert.ok(fields.length >= 80, 'fields: ' + fields.length);
    const types = new Set(fields.map(f => f.type));
    ['text', 'range', 'select', 'multi', 'bool', 'dates'].forEach(t => assert.ok(types.has(t), t));
    assert.ok(fields.filter(f => f.type === 'select' || f.type === 'multi').every(f => Array.isArray(f.options) && f.options.length > 1));
    const total = q => call('GET', '/activities/1/products?size=1&' + q).then(r => r.body.data.total);
    const all = await total('');
    const ranged = await total('a.margin.min=30&a.margin.max=40');
    assert.ok(ranged > 0 && ranged < all, 'margin 30-40: ' + ranged);
    const yes = await total('a.featured=true');
    const no = await total('a.featured=false');
    assert.strictEqual(yes + no, all);
    const two = await total('a.warehouse=' + encodeURIComponent('WH-01 Central|WH-02 Harbor'));
    const one = await total('a.warehouse=' + encodeURIComponent('WH-01 Central'));
    assert.ok(two > one && one > 0);
    const both = await total('a.margin.min=30&a.featured=true');
    assert.ok(both <= yes && both <= await total('a.margin.min=30'));
    assert.ok(await total('a.updated.min=2026-11-01&a.updated.max=2026-11-07') > 0);
    assert.ok(await total('a.season=Winter') > 0);
    assert.ok(await total('a.batch=B1') > 0);
    // a page as large as 10,000 products (rows counted, none sent)
    const big = (await call('GET', '/activities/1/products?size=10000')).body.data;
    assert.strictEqual(big.items.length, 10000);
    assert.strictEqual(big.items[0].skus, undefined);
});

test('large pages: SKUs of several products at once; stock now; the details of a product', async function () {
    const page = (await call('GET', '/activities/1/products?size=3')).body.data.items;
    const batch = (await call('GET', '/activities/1/skus?productIds=' + page.map(p => p.id).join(','))).body.data;
    assert.deepStrictEqual(batch.map(b => b.productId), page.map(p => p.id));
    assert.strictEqual(batch[0].skus.length, page[0].skuCount);
    assert.strictEqual((await call('GET', '/activities/1/skus')).status, 400);
    const ids = batch[0].skus[0].items.map(i => i.id);
    const stock = (await call('POST', '/activities/1/stock', {ids: ids})).body.data;
    assert.deepStrictEqual(stock.map(s => s.id), ids);
    assert.strictEqual((await call('POST', '/activities/1/stock', {})).status, 400);
    assert.strictEqual((await call('POST', '/activities/1/stock', {ids: new Array(5001).fill(ids[0])})).status, 400);
    const details = (await call('GET', '/activities/1/products/' + page[0].id)).body.data;
    assert.ok(Object.keys(details.profile).length >= 75);
    assert.strictEqual(details.history.length, page[0].skuCount);
    assert.strictEqual(details.history[0].points.length, 365);
    const item = batch[0].skus[0].items[0];
    const saved = await call('PUT', '/activities/1/items/' + item.id, {price: 5, track: false, channel: 'online', priority: 3, note: 'x', startsAt: '2026-12-20'});
    assert.strictEqual(saved.body.data.channel, 'online');
    assert.strictEqual((await call('PUT', '/activities/1/items/' + item.id, {price: 5, track: false, channel: 'mail'})).status, 400);
    assert.strictEqual((await call('PUT', '/activities/1/items/' + item.id, {price: 5, track: false, startsAt: 'soon'})).status, 400);
});
