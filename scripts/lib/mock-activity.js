'use strict';
/**
 * The price activity of the heavy admin page (examples/admin-heavy/), for the mock API: 12,000 products, each with a
 * profile of about 80 attributes, 6-13 SKUs and 4-9 stores; every value built from a seed of the product's id (the same
 * on every start), the SKUs and their store rows only when first asked.
 *
 * The filter fields are described once here (FIELDS: key, label, group, type and, for lists, options) - the page builds
 * its filter panel from GET /activities/{id}/filter-fields - and applied by one engine: a query parameter a.<key>
 * (text: contains; select / bool: equal; multi: any of a comma list), a.<key>.min / a.<key>.max (range: numbers;
 * dates: YYYY-MM-DD, inclusive).
 */

const ACTIVITY = {id: 1, code: 'A0001', name: 'Winter price event', status: 1, from: '2026-12-01 00:00:00', to: '2027-01-15 23:59:59'};
const ACTIVITY_SIZE = 12000;
const COLORS = ['Black', 'White', 'Grey', 'Blue', 'Red', 'Green', 'Sand', 'Navy', 'Olive', 'Plum'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
const CHANNELS = ['both', 'online', 'store'];

const LISTS = {
    supplier: ['Northwind Supply', 'Bluebird Trading', 'Keystone Goods', 'Harbor Wholesale', 'Summit Sourcing', 'Maple Distribution',
        'Ironwood Partners', 'Silverline Goods'],
    buyer: ['Buyer 01', 'Buyer 02', 'Buyer 03', 'Buyer 04', 'Buyer 05', 'Buyer 06', 'Buyer 07', 'Buyer 08'],
    season: ['All year', 'Spring', 'Summer', 'Autumn', 'Winter'],
    collection: ['Core', 'Essentials', 'Studio', 'Outdoor', 'Premium', 'Kids', 'Home', 'Travel'],
    lifecycle: ['Draft', 'Active', 'Phase out', 'Discontinued'],
    tags: ['New', 'Bestseller', 'Clearance', 'Limited', 'Eco', 'Exclusive', 'Bundle deal', 'Seasonal', 'Online only', 'Gift idea'],
    material: ['Cotton', 'Steel', 'Aluminium', 'Plastic', 'Glass', 'Wood', 'Leather', 'Ceramic', 'Silicone', 'Bamboo'],
    pattern: ['Plain', 'Striped', 'Printed', 'Checked', 'Textured'],
    ageGroup: ['All ages', 'Adult', 'Teen', 'Child', 'Baby'],
    priceRule: ['Fixed price', 'Percent off', 'Amount off', 'Tiered'],
    rounding: ['None', '.99', '.95', '.49', 'Whole'],
    warehouse: ['WH-01 Central', 'WH-02 Harbor', 'WH-03 Hill', 'WH-04 River', 'WH-05 Lake', 'WH-06 Park', 'WH-07 Ridge', 'WH-08 Valley'],
    stockStatus: ['In stock', 'Low stock', 'Out of stock', 'Backorder'],
    shippingClass: ['Standard', 'Bulky', 'Oversize', 'Letter', 'Cold chain'],
    packaging: ['Box', 'Bag', 'Tube', 'Pallet', 'None'],
    taxClass: ['Standard', 'Reduced', 'Zero', 'Exempt'],
    certification: ['Safety tested', 'Recycled material', 'Organic', 'Energy rated', 'Food safe', 'Child safe'],
    ageRating: ['None', '3+', '8+', '14+', '18+'],
    visibility: ['Public', 'Members only', 'Hidden'],
    channelPriority: ['Low', 'Normal', 'High', 'Top'],
    color: COLORS,
    size: SIZES
};

// key, label, group, type (text | range | select | multi | bool | dates), unit; options: LISTS[list || key]
const F = (key, label, group, type, extra) => Object.assign({key: key, label: label, group: group, type: type}, extra || {});
const FIELD_LIST = [
    F('code', 'Product code', 'Product', 'text'), F('barcode', 'Barcode', 'Product', 'text'),
    F('brand', 'Brand', 'Product', 'multi'), F('supplier', 'Supplier', 'Product', 'multi'), F('buyer', 'Buyer', 'Product', 'select'),
    F('season', 'Season', 'Product', 'select'), F('collection', 'Collection', 'Product', 'select'), F('modelYear', 'Model year', 'Product', 'range'),
    F('tags', 'Tags', 'Product', 'multi'), F('lifecycle', 'Lifecycle', 'Product', 'select'), F('material', 'Material', 'Product', 'multi'),
    F('color', 'Color', 'Product', 'multi'), F('size', 'Size', 'Product', 'multi'), F('pattern', 'Pattern', 'Product', 'select'),
    F('ageGroup', 'Age group', 'Product', 'select'),

    F('basePrice', 'Base price', 'Price', 'range', {unit: '$'}), F('activityPrice', 'Activity price', 'Price', 'range', {unit: '$'}),
    F('cost', 'Cost', 'Price', 'range', {unit: '$'}), F('margin', 'Margin', 'Price', 'range', {unit: '%'}),
    F('discount', 'Discount', 'Price', 'range', {unit: '%'}), F('priceRule', 'Price rule', 'Price', 'select'),
    F('hasLimit', 'Has a limit', 'Price', 'bool'), F('limit', 'Limit per order', 'Price', 'range'), F('rounding', 'Rounding', 'Price', 'select'),
    F('priceLocked', 'Price locked', 'Price', 'bool'), F('taxIncluded', 'Tax included', 'Price', 'bool'),
    F('lowest30', '30-day low', 'Price', 'range', {unit: '$'}),

    F('stock', 'Warehouse stock', 'Stock', 'range'), F('tracked', 'Stock tracked', 'Stock', 'bool'), F('warehouse', 'Warehouse', 'Stock', 'multi'),
    F('safetyStock', 'Safety stock', 'Stock', 'range'), F('leadTime', 'Lead time', 'Stock', 'range', {unit: 'd'}),
    F('moq', 'Minimum order', 'Stock', 'range'), F('stockStatus', 'Stock status', 'Stock', 'select'), F('reorder', 'Reorder due', 'Stock', 'bool'),
    F('reserved', 'Reserved', 'Stock', 'range'), F('inbound', 'Inbound', 'Stock', 'range'), F('stockValue', 'Stock value', 'Stock', 'range', {unit: '$'}),

    F('sales7', 'Sales 7 d', 'Sales', 'range'), F('sales30', 'Sales 30 d', 'Sales', 'range'), F('sales365', 'Sales 365 d', 'Sales', 'range'),
    F('revenue30', 'Revenue 30 d', 'Sales', 'range', {unit: '$'}), F('rating', 'Rating', 'Sales', 'range', {unit: '★'}),
    F('reviews', 'Reviews', 'Sales', 'range'), F('returnRate', 'Return rate', 'Sales', 'range', {unit: '%'}),
    F('conversion', 'Conversion', 'Sales', 'range', {unit: '%'}), F('views30', 'Views 30 d', 'Sales', 'range'),
    F('wishlist', 'On wish lists', 'Sales', 'range'), F('rank', 'Category rank', 'Sales', 'range'),

    F('weight', 'Weight', 'Logistics', 'range', {unit: 'kg'}), F('length', 'Length', 'Logistics', 'range', {unit: 'cm'}),
    F('width', 'Width', 'Logistics', 'range', {unit: 'cm'}), F('height', 'Height', 'Logistics', 'range', {unit: 'cm'}),
    F('shippingClass', 'Shipping class', 'Logistics', 'select'), F('fragile', 'Fragile', 'Logistics', 'bool'),
    F('hazardous', 'Hazardous', 'Logistics', 'bool'), F('packaging', 'Packaging', 'Logistics', 'select'),
    F('shipsIn', 'Ships in', 'Logistics', 'range', {unit: 'd'}), F('freeShipping', 'Free shipping', 'Logistics', 'bool'),

    F('taxClass', 'Tax class', 'Compliance', 'select'), F('certification', 'Certification', 'Compliance', 'multi'),
    F('warranty', 'Warranty', 'Compliance', 'range', {unit: 'mo'}), F('ageRating', 'Age rating', 'Compliance', 'select'),
    F('battery', 'Battery included', 'Compliance', 'bool'), F('recyclable', 'Recyclable', 'Compliance', 'bool'),
    F('batch', 'Batch number', 'Compliance', 'text'),

    F('created', 'Created', 'Dates', 'dates'), F('updated', 'Updated', 'Dates', 'dates'), F('launched', 'Launched', 'Dates', 'dates'),
    F('lastSold', 'Last sold', 'Dates', 'dates'), F('restock', 'Next restock', 'Dates', 'dates'), F('publish', 'Publish at', 'Dates', 'dates'),

    F('online', 'Sold online', 'Channels', 'bool'), F('inStore', 'Sold in stores', 'Channels', 'bool'),
    F('marketplace', 'On the marketplace', 'Channels', 'bool'), F('appOnly', 'App only', 'Channels', 'bool'),
    F('visibility', 'Visibility', 'Channels', 'select'), F('featured', 'Featured', 'Channels', 'bool'), F('bundle', 'Bundle', 'Channels', 'bool'),
    F('giftWrap', 'Gift wrap', 'Channels', 'bool'), F('preorder', 'Pre-order', 'Channels', 'bool'),
    F('channelPriority', 'Channel priority', 'Channels', 'select'),

    F('hasImages', 'Has images', 'Content', 'bool'), F('imageCount', 'Images', 'Content', 'range'), F('hasVideo', 'Has a video', 'Content', 'bool'),
    F('descLength', 'Word count', 'Content', 'range'), F('note', 'Note contains', 'Content', 'text'),
    F('score', 'Listing score', 'Content', 'range')
];

/** A seeded random number generator (mulberry32): the same numbers for the same seed. */
function random(seed) {
    let a = seed >>> 0;
    return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const DAY = 86400000;
const dayText = ms => new Date(ms).toISOString().slice(0, 10);
const round2 = n => Math.round(n * 100) / 100;

/**
 * The activity over a catalog: products (the first ACTIVITY_SIZE on sale), their profiles, SKUs and store rows, what
 * was saved over them, and the filter engine.
 */
function buildActivity(catalog) {
    const products = catalog.products.filter(p => p.status === 1).slice(0, ACTIVITY_SIZE);
    const stores = catalog.stores.filter(s => s.status === 1);
    const byId = new Map(products.map(p => [p.id, p]));
    const skus = new Map();
    const profiles = new Map();
    const saved = new Map();
    const brands = Array.from(new Set(products.map(p => p.brandName))).sort();

    const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
    const some = (rnd, list, most) => list.filter(() => rnd() < most / list.length).slice(0, most);

    /** The product's attributes (the filter fields' values), built once. */
    const profileOf = function (product) {
        if (profiles.has(product.id)) return profiles.get(product.id);
        const r = random(product.id * 2654435761 + 97);
        const base = product.price;
        const discount = Math.round(5 + r() * 30);
        const costRatio = 0.35 + r() * 0.35;
        const activityPrice = round2(base * (1 - discount / 100));
        const cost = round2(base * costRatio);
        const stock = r() < 0.08 ? 0 : Math.floor(r() * 4000);
        const safety = Math.floor(r() * 200);
        const sales30 = Math.floor(r() * 900);
        const created = Date.UTC(2023, 0, 1) + Math.floor(r() * 1300) * DAY;
        const p = {
            code: product.code, barcode: String(4000000000000 + product.id * 7919 % 999999999999), brand: product.brandName,
            supplier: pick(r, LISTS.supplier), buyer: pick(r, LISTS.buyer), season: pick(r, LISTS.season), collection: pick(r, LISTS.collection),
            modelYear: 2019 + Math.floor(r() * 9), tags: some(r, LISTS.tags, 3), lifecycle: r() < 0.8 ? 'Active' : pick(r, LISTS.lifecycle),
            material: some(r, LISTS.material, 2), color: some(r, COLORS, 3), size: some(r, SIZES, 4), pattern: pick(r, LISTS.pattern),
            ageGroup: pick(r, LISTS.ageGroup),
            basePrice: base, activityPrice: activityPrice, cost: cost, margin: Math.round((activityPrice - cost) / activityPrice * 1000) / 10,
            discount: discount, priceRule: pick(r, LISTS.priceRule), hasLimit: r() < 0.5, limit: Math.floor(r() * 20),
            rounding: pick(r, LISTS.rounding), priceLocked: r() < 0.1, taxIncluded: r() < 0.7, lowest30: round2(activityPrice * (0.9 + r() * 0.1)),
            stock: stock, tracked: r() < 0.6, warehouse: some(r, LISTS.warehouse, 2), safetyStock: safety, leadTime: 1 + Math.floor(r() * 60),
            moq: 1 + Math.floor(r() * 50), stockStatus: stock === 0 ? (r() < 0.5 ? 'Out of stock' : 'Backorder') : stock < safety ? 'Low stock' : 'In stock',
            reorder: stock < safety, reserved: Math.floor(r() * Math.min(stock + 1, 300)), inbound: r() < 0.4 ? Math.floor(r() * 2000) : 0,
            stockValue: Math.round(stock * cost),
            sales7: Math.floor(sales30 * (0.15 + r() * 0.2)), sales30: sales30, sales365: Math.floor(sales30 * (8 + r() * 6)),
            revenue30: Math.round(sales30 * activityPrice), rating: Math.round((2.5 + r() * 2.5) * 10) / 10, reviews: Math.floor(r() * 3000),
            returnRate: Math.round(r() * 150) / 10, conversion: Math.round(r() * 80) / 10, views30: Math.floor(sales30 * (20 + r() * 60)),
            wishlist: Math.floor(r() * 1500), rank: 1 + Math.floor(r() * 500),
            weight: Math.round(r() * 300) / 10, length: 5 + Math.floor(r() * 120), width: 5 + Math.floor(r() * 80), height: 1 + Math.floor(r() * 60),
            shippingClass: pick(r, LISTS.shippingClass), fragile: r() < 0.2, hazardous: r() < 0.05, packaging: pick(r, LISTS.packaging),
            shipsIn: 1 + Math.floor(r() * 10), freeShipping: r() < 0.4,
            taxClass: pick(r, LISTS.taxClass), certification: some(r, LISTS.certification, 2), warranty: [0, 6, 12, 24, 36][Math.floor(r() * 5)],
            ageRating: pick(r, LISTS.ageRating), battery: r() < 0.25, recyclable: r() < 0.5, batch: 'B' + String(100000 + Math.floor(r() * 899999)),
            created: dayText(created), updated: dayText(Date.UTC(2026, 9, 1) + Math.floor(r() * 70) * DAY),
            launched: dayText(created + Math.floor(r() * 90) * DAY), lastSold: dayText(Date.UTC(2026, 10, 1) + Math.floor(r() * 40) * DAY),
            restock: dayText(Date.UTC(2026, 11, 1) + Math.floor(r() * 75) * DAY), publish: dayText(Date.UTC(2026, 10, 15) + Math.floor(r() * 30) * DAY),
            online: r() < 0.85, inStore: r() < 0.7, marketplace: r() < 0.3, appOnly: r() < 0.05, visibility: r() < 0.85 ? 'Public' : pick(r, LISTS.visibility),
            featured: r() < 0.1, bundle: r() < 0.1, giftWrap: r() < 0.3, preorder: r() < 0.05, channelPriority: pick(r, LISTS.channelPriority),
            hasImages: r() < 0.95, imageCount: Math.floor(r() * 12), hasVideo: r() < 0.2, descLength: 20 + Math.floor(r() * 600),
            note: r() < 0.15 ? pick(r, ['Check the photos', 'Price match asked', 'New supplier', 'Low margin', 'Keep in stock']) : '',
            score: Math.floor(40 + r() * 60)
        };
        profiles.set(product.id, p);
        return p;
    };

    // the stores of a product (every SKU of it sold by the same ones)
    const storesOf = function (product) {
        const rnd = random(product.id * 7919 + 17);
        const list = stores.slice().sort(() => rnd() - 0.5).slice(0, 4 + Math.floor(rnd() * 6));
        return list.sort((a, b) => a.id - b.id);
    };
    // about 5% of the products are paused: none of their rows active
    const pausedOf = product => random(product.id * 104729 + 3)() < 0.05;
    /** A product's SKUs with their store rows, kept once built; peek: built for a count only, not kept (a large page). */
    const skusOf = function (product, peek) {
        if (skus.has(product.id)) return skus.get(product.id);
        const rnd = random(product.id * 104729 + 3);
        const paused = rnd() < 0.05;
        const profile = profileOf(product);
        const sellers = storesOf(product);
        const count = 6 + Math.floor(rnd() * 8);
        const specs = [];
        for (let c = 0; c < COLORS.length && specs.length < count; c++) {
            for (let s = 0; s < SIZES.length && specs.length < count; s++) {
                if (rnd() < 0.45) specs.push(COLORS[c] + ' / ' + SIZES[s]);
            }
        }
        while (specs.length < count) specs.push('Pack of ' + (specs.length + 1));
        const list = specs.map(function (spec, k) {
            const id = product.id * 100 + k + 1;
            const price = round2(product.price * (0.85 + rnd() * 0.3));
            const cost = round2(price * (profile.cost / profile.basePrice));
            return {id: id, productId: product.id, code: product.code + '-' + String(k + 1).padStart(2, '0'), spec: spec, price: price, cost: cost,
                barcode: String(Number(profile.barcode) + k + 1), weight: Math.round(profile.weight * (0.9 + rnd() * 0.2) * 10) / 10,
                items: sellers.map(function (store, j) {
                    const track = rnd() < 0.5;
                    return {id: id * 100 + j + 1, skuId: id, productId: product.id, storeId: store.id, storeName: store.name, storeCode: store.code,
                        cost: cost, price: Math.max(0.01, round2(price * (1 - profile.discount / 100) * (0.95 + rnd() * 0.1))),
                        limit: rnd() < 0.5 ? null : 1 + Math.floor(rnd() * 10), stock: track ? Math.floor(rnd() * 500) : null, track: track,
                        reserved: Math.floor(rnd() * 20), channel: CHANNELS[Math.floor(rnd() * 3)],
                        startsAt: rnd() < 0.3 ? dayText(Date.UTC(2026, 11, 1) + Math.floor(rnd() * 20) * DAY) : null,
                        priority: Math.floor(rnd() * 10), note: '', active: !paused && rnd() < 0.8, updatedAt: null};
                })};
        });
        if (!peek) skus.set(product.id, list);
        return list;
    };
    // an item as it is now: as built, with what was saved over it
    const itemNow = function (item) {
        const own = saved.get(item.id);
        return own ? Object.assign({}, item, own) : Object.assign({}, item);
    };
    const findItem = function (itemId) {
        const product = byId.get(Math.floor(itemId / 10000));
        if (!product) return null;
        const sku = skusOf(product).find(s => s.id === Math.floor(itemId / 100));
        return sku ? sku.items.find(i => i.id === itemId) || null : null;
    };
    // each product's sale period: 7-30 days inside the activity's
    const start = Date.UTC(2026, 11, 1);
    const periodOf = function (product) {
        const rnd = random(product.id * 31337 + 11);
        const from = Math.floor(rnd() * 31);
        const to = Math.min(from + 6 + Math.floor(rnd() * 24), 45);
        return {saleFrom: dayText(start + from * DAY), saleTo: dayText(start + to * DAY)};
    };
    // the state without building the rows when none were asked yet (nothing saved over them then)
    const stateOf = function (product) {
        if (!skus.has(product.id)) return pausedOf(product) ? 'paused' : 'active';
        return skusOf(product).some(s => s.items.some(i => itemNow(i).active)) ? 'active' : 'paused';
    };

    /** The filter fields, with their options (the brands: those of the activity's products). */
    const fields = FIELD_LIST.map(function (f) {
        const one = Object.assign({}, f);
        if (f.type === 'select' || f.type === 'multi') one.options = f.key === 'brand' ? brands : LISTS[f.key];
        return one;
    });
    const fieldByKey = new Map(fields.map(f => [f.key, f]));

    /** The products that pass every a.<key> parameter of the query. */
    const filterByFields = function (list, q) {
        const tests = [];
        fields.forEach(function (f) {
            const value = q['a.' + f.key];
            const min = q['a.' + f.key + '.min'];
            const max = q['a.' + f.key + '.max'];
            if (f.type === 'text' && value) {
                const v = String(value).toLowerCase();
                tests.push(p => String(p[f.key] || '').toLowerCase().indexOf(v) !== -1);
            } else if (f.type === 'select' && value) {
                tests.push(p => p[f.key] === value);
            } else if (f.type === 'bool' && (value === 'true' || value === 'false')) {
                const v = value === 'true';
                tests.push(p => p[f.key] === v);
            } else if (f.type === 'multi' && value) {
                const wanted = String(value).split('|').filter(Boolean);
                tests.push(p => (Array.isArray(p[f.key]) ? p[f.key] : [p[f.key]]).some(v => wanted.indexOf(v) !== -1));
            } else if (f.type === 'range' && (min !== undefined || max !== undefined)) {
                const lo = min === undefined || min === '' ? -Infinity : Number(min);
                const hi = max === undefined || max === '' ? Infinity : Number(max);
                tests.push(p => p[f.key] >= lo && p[f.key] <= hi);
            } else if (f.type === 'dates' && (min || max)) {
                tests.push(p => (!min || p[f.key] >= String(min).slice(0, 10)) && (!max || p[f.key] <= String(max).slice(0, 10)));
            }
        });
        if (!tests.length) return list;
        return list.filter(function (product) {
            const p = profileOf(product);
            return tests.every(t => t(p));
        });
    };

    /** A day's price of a SKU over the last 365 days (the details' chart): a walk around its price, seeded. */
    const historyOf = function (sku) {
        const rnd = random(sku.id * 48271 + 5);
        const points = [];
        let price = sku.price;
        for (let d = 0; d < 365; d++) {
            price = Math.max(sku.price * 0.6, Math.min(sku.price * 1.25, price * (1 + (rnd() - 0.5) * 0.03)));
            if (rnd() < 0.01) price = price * (0.8 + rnd() * 0.1);
            points.push(round2(price));
        }
        return points;
    };

    return {products: products, byId: byId, storesOf: storesOf, skusOf: skusOf, periodOf: periodOf, stateOf: stateOf, itemNow: itemNow,
        findItem: findItem, saved: saved, profileOf: profileOf, fields: fields, fieldByKey: fieldByKey, filterByFields: filterByFields,
        historyOf: historyOf};
}

/** A saved item's fields checked as the page's form checks them; the first problem, or ''. */
function itemProblem(body) {
    const price = body.price;
    if (typeof price !== 'number' || !isFinite(price) || price < 0.01) return 'price: a number of at least 0.01 is required';
    if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) return 'price: at most two decimals';
    const whole = v => v === null || v === undefined || (typeof v === 'number' && isFinite(v) && v >= 0 && Math.floor(v) === v);
    if (!whole(body.limit)) return 'limit: empty or a whole number of at least 0';
    if (!whole(body.stock)) return 'stock: empty or a whole number of at least 0';
    if (body.track === true && (body.stock === null || body.stock === undefined)) return 'stock: required while stock is tracked';
    if (body.channel !== undefined && CHANNELS.indexOf(body.channel) === -1) return 'channel: both, online or store';
    if (body.priority !== undefined && body.priority !== null && !(whole(body.priority) && body.priority <= 99)) return 'priority: a whole number 0-99';
    if (body.note !== undefined && body.note !== null && (typeof body.note !== 'string' || body.note.length > 100)) return 'note: a text of at most 100 characters';
    if (body.startsAt !== undefined && body.startsAt !== null && !/^\d{4}-\d{2}-\d{2}$/.test(String(body.startsAt))) return 'startsAt: a day as YYYY-MM-DD, or empty';
    return '';
}

/**
 * The activity's routes for the mock API (method, pattern, handler(match, query, body)). deps: act(id) (the activity,
 * built once), data() (the catalog), page(list, q, defaultSize), ids(text), matches(text, keyword), listOf(rows, q,
 * fields), notFound(what), badRequest(message).
 */
function routes(deps) {
    const {act, data, page, ids, matches, listOf, notFound, badRequest} = deps;

    /** A product's row: what the table shows, its SKUs (with their store rows) when asked. */
    const productRow = function (a, product, withSkus) {
        const profile = a.profileOf(product);
        const category = data().byId.get(product.categoryId);
        const row = {id: product.id, code: product.code, name: product.name, brandName: product.brandName, categoryId: product.categoryId,
            categoryName: category ? category.name : '', price: product.price, storeCount: a.storesOf(product).length, state: a.stateOf(product),
            tags: profile.tags, margin: profile.margin, discount: profile.discount, stock: profile.stock, stockStatus: profile.stockStatus,
            sales30: profile.sales30, rating: profile.rating, reviews: profile.reviews, warehouse: profile.warehouse[0] || '', buyer: profile.buyer,
            supplier: profile.supplier, lifecycle: profile.lifecycle, online: profile.online, inStore: profile.inStore, marketplace: profile.marketplace,
            updated: profile.updated, activityPrice: profile.activityPrice, lowest30: profile.lowest30, discountRule: profile.priceRule};
        Object.assign(row, a.periodOf(product));
        // the counts need the rows: built for the products of the page only
        const list = a.skusOf(product, !withSkus);
        let items = 0;
        let active = 0;
        const skus = list.map(function (sku) {
            const now = sku.items.map(a.itemNow);
            items += now.length;
            active += now.filter(i => i.active).length;
            return {id: sku.id, productId: sku.productId, code: sku.code, spec: sku.spec, price: sku.price, cost: sku.cost, barcode: sku.barcode,
                weight: sku.weight, items: now};
        });
        row.skuCount = list.length;
        row.itemCount = items;
        row.activeCount = active;
        row.state = active ? 'active' : 'paused';
        if (withSkus) row.skus = skus;
        return row;
    };

    /** Every item checked first (one problem: nothing saved), then all saved with one time. */
    const saveItems = function (a, list) {
        const found = list.map(function (one) {
            const item = one && a.findItem(Number(one.id));
            if (!item) throw notFound('item ' + (one && one.id));
            const now = a.itemNow(item);
            const fields = {price: one.price, limit: one.limit === undefined ? null : one.limit, stock: one.stock === undefined ? null : one.stock,
                track: one.track === true, active: one.active !== false,
                channel: one.channel === undefined ? now.channel : one.channel, priority: one.priority === undefined ? now.priority : one.priority,
                note: one.note === undefined ? now.note : (one.note || ''), startsAt: one.startsAt === undefined ? now.startsAt : (one.startsAt || null)};
            const problem = itemProblem(fields);
            if (problem) throw badRequest('item ' + item.id + ': ' + problem);
            return {item: item, fields: fields};
        });
        const at = new Date().toISOString();
        return found.map(function (f) {
            a.saved.set(f.item.id, Object.assign({}, a.saved.get(f.item.id), f.fields, {updatedAt: at}));
            return a.itemNow(f.item);
        });
    };

    return [
        ['GET', /^\/activities\/(\d+)$/, function (m) {
            const a = act(m[1]);
            return Object.assign({}, ACTIVITY, {productCount: a.products.length});
        }],
        ['GET', /^\/activities\/(\d+)\/filter-fields$/, function (m) {
            return act(m[1]).fields;
        }],
        ['GET', /^\/activities\/(\d+)\/products$/, function (m, q) {
            const a = act(m[1]);
            const keyword = String(q.keyword || '').trim().toLowerCase();
            let list = a.products;
            if (keyword) list = list.filter(p => matches(p.name, keyword) || matches(p.code, keyword));
            const categoryIds = ids([q.categoryId, q.categoryIds].filter(Boolean).join(','));
            if (categoryIds.length) {
                const wanted = new Set();
                const walk = function (id) {
                    wanted.add(id);
                    data().byId.get(id).childIds.forEach(walk);
                };
                categoryIds.filter(id => data().byId.has(id)).forEach(walk);
                list = list.filter(p => wanted.has(p.categoryId));
            }
            // a sale period that overlaps from..to (YYYY-MM-DD; either end may be left out)
            const from = String(q.from || '').slice(0, 10);
            const to = String(q.to || '').slice(0, 10);
            if (from || to) {
                list = list.filter(function (p) {
                    const period = a.periodOf(p);
                    return (!to || period.saleFrom <= to) && (!from || period.saleTo >= from);
                });
            }
            const storeIds = ids(q.storeIds);
            if (storeIds.length) list = list.filter(p => a.storesOf(p).some(s => storeIds.indexOf(s.id) !== -1));
            if (q.state === 'active' || q.state === 'paused') list = list.filter(p => a.stateOf(p) === q.state);
            list = a.filterByFields(list, q);
            const withSkus = q.include === 'items';
            if (withSkus && Number(q.size) > 500) throw badRequest('size: at most 500 with include=items');
            const one = page(list, q, 20);
            one.items = one.items.map(p => productRow(a, p, withSkus));
            return one;
        }],
        ['GET', /^\/activities\/(\d+)\/products\/(\d+)$/, function (m) {
            // one product's details: every attribute and a year of prices per SKU
            const a = act(m[1]);
            const product = a.byId.get(Number(m[2]));
            if (!product) throw notFound('product ' + m[2] + ' in the activity');
            const row = productRow(a, product, true);
            row.profile = a.profileOf(product);
            row.history = a.skusOf(product).map(s => ({skuId: s.id, code: s.code, spec: s.spec, points: a.historyOf(s)}));
            return row;
        }],
        ['GET', /^\/activities\/(\d+)\/products\/(\d+)\/skus$/, function (m) {
            const a = act(m[1]);
            const product = a.byId.get(Number(m[2]));
            if (!product) throw notFound('product ' + m[2] + ' in the activity');
            return productRow(a, product, true).skus;
        }],
        ['GET', /^\/activities\/(\d+)\/skus$/, function (m, q) {
            // the SKUs (with their store rows) of several products at once: products opened on a large page
            const a = act(m[1]);
            const list = ids(q.productIds);
            if (!list.length) throw badRequest('productIds: one or more product ids are required');
            if (list.length > 500) throw badRequest('productIds: at most 500 at once');
            return list.map(function (id) {
                const product = a.byId.get(id);
                if (!product) throw notFound('product ' + id + ' in the activity');
                return {productId: id, skus: productRow(a, product, true).skus};
            });
        }],
        ['POST', /^\/activities\/(\d+)\/stock$/, function (m, q, body) {
            // the stock of these rows now: a share of them changed since the last ask (sales and deliveries, simulated);
            // a POST: up to 5,000 ids do not fit in a URL
            const a = act(m[1]);
            if (!body || !Array.isArray(body.ids)) throw badRequest('ids: a list of row ids is required');
            if (body.ids.length > 5000) throw badRequest('ids: at most 5,000 at once');
            const list = body.ids.map(Number).filter(n => Number.isInteger(n) && n > 0);
            return list.map(function (id) {
                const item = a.findItem(id);
                if (!item) return null;
                const now = a.itemNow(item);
                if (now.track && Math.random() < 0.12) {
                    const stock = Math.max(0, (now.stock || 0) + (Math.random() < 0.7 ? -1 : 1) * (1 + Math.floor(Math.random() * 6)));
                    a.saved.set(id, Object.assign({}, a.saved.get(id), {stock: stock}));
                    return {id: id, stock: stock, reserved: now.reserved};
                }
                return {id: id, stock: now.stock, reserved: now.reserved};
            }).filter(Boolean);
        }],
        ['GET', /^\/activities\/(\d+)\/shops$/, function (m, q) {
            act(m[1]);
            return listOf(q.ids ? data().stores : data().stores.filter(s => s.status === 1), q, ['name', 'code']);
        }],
        ['PUT', /^\/activities\/(\d+)\/items\/(\d+)$/, function (m, q, body) {
            const a = act(m[1]);
            const item = a.findItem(Number(m[2]));
            if (!item) throw notFound('item ' + m[2]);
            return saveItems(a, [Object.assign({}, body, {id: item.id})])[0];
        }],
        ['POST', /^\/activities\/(\d+)\/items\/bulk$/, function (m, q, body) {
            const a = act(m[1]);
            const list = body && Array.isArray(body.items) ? body.items : null;
            if (!list || !list.length) throw badRequest('items: a list of at least one item is required');
            if (list.length > 20000) throw badRequest('items: at most 20,000 in one save');
            return {saved: saveItems(a, list).length};
        }]
    ];
}

module.exports = {ACTIVITY: ACTIVITY, ACTIVITY_SIZE: ACTIVITY_SIZE, FIELD_LIST: FIELD_LIST, LISTS: LISTS, buildActivity: buildActivity,
    itemProblem: itemProblem, routes: routes};
