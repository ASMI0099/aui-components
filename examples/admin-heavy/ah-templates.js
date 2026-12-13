// The heavy admin page's templates (window.AH.TEMPLATES), built from the kit's controls (ah-kit.js): the filter panel,
// the table's bars, the table (products > SKUs > store rows, frozen first and last columns), and the dialogs' bodies.
// Each is compiled by ah-template="name".
(function () {
    'use strict';

    const AH = window.AH;
    const C = AH.C;
    const aui = AH.aui;

    const th = (key, content, extra) => `<th class="ah-c ah-c--${key}"${extra || ''}>${content}</th>`;
    const td = (key, content, extra) => `<td class="ah-c ah-c--${key}"${extra || ''}>${content}</td>`;
    const ICON_ONLY = {variant: 'ghost', size: 'sm'};
    const btn = o => C.button(o);
    const menuItem = (text, icon, click, disabled, extra) => btn(Object.assign({text: text, icon: icon, variant: 'ghost', size: 'sm', block: true, click: click,
        disabled: disabled}, extra || {}));
    /** A dialog's tab panel: its own form (its problems are its tab's mark), its sections. */
    const pane = (key, title, lead, body) => `<section class="ah-pane" role="tabpanel" id="ah-panel-${key}" aria-labelledby="ah-tab-${key}" ` +
        `ng-show="vm.edit.tab === '${key}'" ng-form="vm.edit.f.${key}"><header class="ah-pane__head"><h3>${title}</h3><p>${lead}</p></header>${body}</section>`;
    const card = (title, note, body, cls) => `<div class="ah-box${cls ? ' ' + cls : ''}"><div class="ah-box__head"><h4>${title}</h4>` +
        (note ? `<p>${note}</p>` : '') + `</div><div class="ah-box__grid">${body}</div></div>`;
    /** A small pager over a list held in the page (o: an object with page, size, total). */
    const listPager = o => (aui('select')
        ? `<aui-pagination current-page="${o}.page" page-size="${o}.size" total="${o}.total" total-text="range" size="sm" layout="total, prev, pager, next" ` +
            `on-change="${o}.page = $page"></aui-pagination>`
        : `<span class="ah-pager"><span>{{ ${o}.total | number }} in all</span><button type="button" class="ah-btn ah-btn--sm" ng-click="${o}.page = ${o}.page - 1" ` +
            `ng-disabled="${o}.page <= 1">Previous</button><span>Page {{ ${o}.page }} of {{ vm.pagesOf(${o}) }}</span><button type="button" class="ah-btn ah-btn--sm" ` +
            `ng-click="${o}.page = ${o}.page + 1" ng-disabled="${o}.page >= vm.pagesOf(${o})">Next</button></span>`);

    // ------------------------------------------------------------------ the filter panel

    /** One filter field of the API's list, by its type; its values in vm.filter.x (ranges: <key>_min, <key>_max). */
    function filterField(f) {
        const m = 'vm.filter.x.' + f.key;
        const longUnit = f.unit && f.unit.length > 2;
        const label = f.label + (longUnit ? ' (' + f.unit + ')' : '');
        switch (f.type) {
        case 'text': return C.text({model: m, label: label, placeholder: 'Contains…', max: 40, clearable: true});
        case 'select': return C.select({model: m, options: 'vm.opts.' + f.key, label: label, placeholder: 'Any', clearable: true});
        case 'multi': return C.select({model: m, options: 'vm.opts.' + f.key, label: label, placeholder: 'Any', clearable: true, multiple: true, filterable: true});
        case 'bool': return C.select({model: m, options: 'vm.boolOptions', label: label, placeholder: 'Any', clearable: true});
        case 'range': return C.range({label: label, min: m + '_min', max: m + '_max', unit: longUnit ? null : f.unit});
        case 'dates': return C.dateRange({start: m + '_min', end: m + '_max', label: label});
        default: return '';
        }
    }

    /**
     * The more fields are built once - in the browser's idle time after the field list came, or at the first opening -
     * in a hidden stage of the filter panel (laid out at the panel's width), and moved into the panel's container while
     * it is open: an opening only moves them, its motion starts at once. Built on the stage's scope, they live on
     * while the container comes and goes.
     */
    function buildFields(stage) {
        if (stage.node) return stage.node;
        const groups = stage.scope.vm.fieldGroups;
        const node = document.createElement('div');
        node.className = 'ah-fsets';
        node.innerHTML = groups.map(g => `<fieldset class="ah-fgroup ah-fgroup--${g.key}"><legend class="ah-fgroup__name">${g.name}` +
            `<span class="ah-fgroup__count" ng-if="vm.setIn('${g.name}')">{{ vm.setIn('${g.name}') }} set</span></legend>` +
            `<div class="ah-fgrid">${g.fields.map(filterField).join('')}</div></fieldset>`).join('');
        stage.el.appendChild(node);
        stage.compile(window.angular.element(node))(stage.scope.$new());
        stage.node = node;
        return node;
    }
    let stage = null;

    window.angular.module('auiExamples')
        /** ah-filter-stage: the hidden place of the more fields while the panel is closed (see buildFields). */
        .directive('ahFilterStage', ['$compile', function ($compile) {
            return {
                restrict: 'A',
                link: function (scope, element) {
                    stage = {el: element[0], scope: scope, compile: $compile, node: null};
                    element[0].setAttribute('inert', '');
                    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 600));
                    const stop = scope.$watch(() => scope.vm.fieldGroups.length, function (n) {
                        if (!n) return;
                        stop();
                        idle(() => { if (!stage.node) scope.$apply(() => buildFields(stage)); }, {timeout: 3000});
                    });
                }
            };
        }])
        /** The panel's container of the more fields: holds them while it is open; gives them back to the stage as it goes. */
        .directive('ahFilterFields', function () {
            return {
                restrict: 'A',
                link: function (scope, element) {
                    if (!stage || !scope.vm.fieldGroups.length) {
                        element.html('<p class="ah-fmore__none">' + (scope.vm.fieldsError || 'The filter fields are loading…') + '</p>');
                        return;
                    }
                    const node = buildFields(stage);
                    element[0].appendChild(node);
                    // the container's scope goes before its elements are removed: the fields leave first
                    scope.$on('$destroy', () => stage.el.appendChild(node));
                }
            };
        });

    const TEMPLATES = {
        // the panel: its head (applied filters, saved views), the first line (always shown), the more fields (collapsible)
        filters: () =>
            `<div class="ah-fhead"><h2 class="ah-fhead__title">Filters</h2>` +
            `<span class="ah-fhead__applied" ng-if="vm.applied.length">${C.applied()}</span>` +
            `<span class="ah-fhead__side">` +
            C.menu({aria: 'Saved views', text: true, icon: 'filter', open: 'vm.viewsOpen', width: 300, placement: 'bottom-end', items:
                `<div class="ah-views"><p class="ah-views__none" ng-if="!vm.views.length">No saved views yet. Set some filters and save them here.</p>` +
                `<div class="ah-views__row" ng-repeat="v in vm.views track by v.id">` +
                btn({text: '{{ v.name }}<span class=\'ah-views__meta\'>{{ v.count }} filters{{ v.home ? \' · opens first\' : \'\' }}</span>', variant: 'ghost', size: 'sm', block: true,
                    click: 'vm.useView(v)'}) +
                btn(Object.assign({aria: 'Delete the view {{ v.name }}', icon: 'delete', click: 'vm.dropView(v)'}, ICON_ONLY)) + `</div></div>` +
                `<div class="ah-views__foot">` + menuItem('Save these filters as a view…', 'add', 'vm.openSaveView()', '!vm.applied.length') + `</div>`}) +
            btn({text: 'More filters<span class=\'ah-badge\' ng-if=\'vm.setIn()\'>{{ vm.setIn() }}</span>', click: 'vm.toggle(vm.more)',
                expanded: 'vm.more.open && !vm.more.closing', controls: 'ah-more-filters', disabled: '!vm.fieldGroups.length',
                title: '{{ vm.fields.length }} more filter fields (Alt+F)'}) +
            `<span class="ah-sep" aria-hidden="true"></span>` +
            btn({text: 'Reset', icon: 'refresh', click: 'vm.reset()'}) +
            btn({text: 'Search', icon: 'search', variant: 'solid', intent: 'brand', click: 'vm.search()'}) +
            `</span></div>` +
            `<div class="ah-frow">` +
            C.text({model: 'vm.filter.keyword', name: 'keyword', label: 'Product', placeholder: 'Name or code', max: 40, clearable: true}) +
            C.select({model: 'vm.filter.state', options: 'vm.states', label: 'State', placeholder: 'Any state', clearable: true}) +
            C.category({model: 'vm.filter.categoryIds', label: 'Category', placeholder: 'Any category', multiple: true}) +
            C.stores({model: 'vm.filter.storeIds', label: 'Stores', placeholder: 'Any store'}) +
            C.dateRange({start: 'vm.filter.from', end: 'vm.filter.to', label: 'Sale period'}) +
            `</div>` +
            `<div class="ah-fmore" ng-if="vm.more.open"><div class="ah-collapse" id="ah-more-filters" ah-collapse="vm.more" ah-collapse-size="900" ` +
            `ah-collapse-done="vm.motionDone(vm.more, $phase)"><div class="ah-fmore__in"><div ah-filter-fields></div>` +
            `<div class="ah-fmore__foot"><span>{{ vm.fields.length }} fields in {{ vm.fieldGroups.length }} groups · {{ vm.setIn() || 'none' }} set</span>` +
            btn({text: 'Clear these fields', icon: 'close', variant: 'ghost', size: 'sm', click: 'vm.clearMore()', disabled: '!vm.setIn()'}) +
            btn({text: 'Search', icon: 'search', variant: 'solid', intent: 'brand', size: 'sm', click: 'vm.search()'}) +
            `</div></div></div></div>`,

        // the figures over the table: the activity and this page; shown or hidden by the Summary button (hidden: not built)
        kpis: () =>
            `<div class="ah-kpis-head">` + btn({text: 'Summary', size: 'sm', variant: 'ghost', click: 'vm.toggleKpis()', expanded: '!!vm.kpisOpen', controls: 'ah-kpis'}) + `</div>` +
            `<div id="ah-kpis"><dl class="ah-kpis" ng-if="vm.kpisOpen">` +
            `<div><dt>Products in the activity</dt><dd>{{ vm.activity.productCount | number }}</dd><small>{{ vm.total | number }} match the filters</small></div>` +
            `<div><dt>On this page</dt><dd>{{ vm.sum.products | number }}</dd><small>{{ vm.sum.skus | number }} SKUs · {{ vm.sum.rows | number }} rows</small></div>` +
            `<div><dt>Active rows</dt><dd>{{ vm.activeRows | number }}</dd><small>{{ vm.sum.rows ? (vm.activeRows / vm.sum.rows * 100 | number: 0) : 0 }}% of the page</small></div>` +
            `<div ng-class="{'is-warn': vm.sum.dirty}"><dt>Changed, not saved</dt><dd>{{ vm.sum.dirty | number }}</dd><small>{{ vm.sum.dirty ? 'Save all writes them' : 'Nothing waiting' }}</small></div>` +
            `<div ng-class="{'is-bad': vm.sum.belowCost}"><dt>Below cost</dt><dd>{{ vm.sum.belowCost | number }}</dd><small>rows loaded</small></div>` +
            `<div><dt>Average margin</dt><dd>{{ vm.sum.margin | number: 1 }}%</dd><small>discount {{ vm.sum.discount | number: 1 }}%</small></div>` +
            `<div><dt>Revenue, 30 days</dt><dd>{{ vm.sum.revenue | currency: '$': 0 }}</dd><small>{{ vm.sum.sales | number }} sold</small></div>` +
            `</dl></div>`,

        // the table's top bar; with products selected, the batch bar instead
        toolbar: () =>
            `<div class="ah-toolbar" ng-if="!vm.sel.count">` +
            btn({text: '{{ vm.expanded ? \'Collapse all\' : \'Expand all\' }}', click: 'vm.toggleAll()', expanded: '!!vm.expanded', expandIcon: 'plus',
                controls: 'ah-table', disabled: 'vm.loading || vm.mounting || !vm.products.length'}) +
            `<span class="ah-open-up">` + C.select({model: 'vm.openLimit', options: 'vm.openLimits', aria: 'Rows Expand all opens'}) + `</span>` +
            `<span class="ah-sep" aria-hidden="true"></span>` +
            btn({text: 'Save all<span class=\'ah-badge\' ng-if=\'vm.sum.dirty\'>{{ vm.sum.dirty }}</span>', icon: 'check', variant: 'solid', intent: 'brand',
                click: 'vm.saveAll()', disabled: 'vm.loading || !vm.products.length'}) +
            btn({text: 'Validate', icon: 'circle-check', click: 'vm.validateAll()', disabled: 'vm.loading || !vm.products.length',
                title: 'Check every loaded row'}) +
            btn({text: 'Import', icon: 'upload', click: 'vm.openImport()'}) +
            C.menu({aria: 'Export', text: true, icon: 'download', open: 'vm.exportOpen', placement: 'bottom-start', width: 240, items:
                menuItem('This page\'s rows', 'download', 'vm.exportRows(\'page\')', '!vm.products.length') +
                menuItem('The open rows', 'download', 'vm.exportRows(\'open\')', '!vm.sum.open') +
                menuItem('The changed rows', 'download', 'vm.exportRows(\'dirty\')', '!vm.sum.dirty')}) +
            `<span class="ah-toolbar__side">` +
            `<span class="ah-live" ng-class="{'is-on': vm.live.on}" title="The open rows' stock asked every 5 seconds">` +
            C.check({model: 'vm.live.on', text: 'Live stock', change: 'vm.liveChanged()'}) + `</span>` +
            btn({aria: 'Columns', icon: 'settings', click: 'vm.openColumns()', title: 'Columns: shown, row height, frozen'}) +
            btn({text: 'Log<span class=\'ah-badge ah-badge--soft\' ng-if=\'vm.log.length\'>{{ vm.log.length }}</span>', icon: 'info', click: 'vm.openLog()',
                title: 'Activity log of this visit'}) +
            btn(Object.assign({aria: 'Keyboard shortcuts', icon: 'help', click: 'vm.openKeys()', title: 'Keyboard shortcuts (?)'}, ICON_ONLY)) +
            `</span></div>` +
            `<div class="ah-toolbar ah-toolbar--batch" ng-if="vm.sel.count" role="region" aria-label="Selected products">` +
            `<b class="ah-batch__count">{{ vm.sel.count | number }} selected</b>` +
            btn({text: 'Select all {{ vm.products.length | number }} on the page', variant: 'link', size: 'sm', click: 'vm.selectAll(true)',
                disabled: 'vm.sel.count === vm.products.length'}) +
            btn({text: 'Clear', variant: 'link', size: 'sm', click: 'vm.selectAll(false)'}) +
            `<span class="ah-sep" aria-hidden="true"></span>` +
            btn({text: 'Batch edit…', icon: 'square-pen', variant: 'solid', intent: 'brand', click: 'vm.openBatch()'}) +
            btn({text: 'Include their rows', icon: 'check', click: 'vm.batchActive(true)'}) +
            btn({text: 'Exclude their rows', icon: 'close', click: 'vm.batchActive(false)'}) +
            btn({text: 'Open them', icon: 'expand', click: 'vm.openSelected()'}) +
            btn({text: 'Export', icon: 'download', click: 'vm.exportRows(\'selected\')'}) +
            `</div>`,

        // the table's bottom bar: the page's totals (or the rows being built), the pages
        footer: () =>
            `<div class="ah-footer"><div class="ah-footer__totals" aria-live="polite">` +
            `<span ng-if="vm.mounting" class="ah-mount"><span class="ah-mount__bar"><i ng-style="{width: (vm.mounting.done / vm.mounting.total * 100) + '%'}"></i></span>` +
            `Building rows {{ vm.mounting.done | number }} of {{ vm.mounting.total | number }}…</span>` +
            `<span ng-if="!vm.mounting">{{ vm.sum.products | number }} products · {{ vm.sum.skus | number }} SKUs · {{ vm.sum.rows | number }} rows · ` +
            `<b>{{ vm.sum.open | number }}</b> open · stock {{ vm.sum.stock | number }} · {{ vm.lazy ? 'rows load as products open' : 'rows loaded with the page' }}` +
            `<span class="ah-live__when" ng-if="vm.live.on"> · live stock: {{ vm.live.text }}</span></span>` +
            `</div>` + C.pager() + `</div>`,

        table: () => {
            const items =
                `<table class="ah-items"><thead><tr>` +
                th('lead', `<span class="ah-lead ah-lead--item"><span class="ah-sr">Included</span><span class="ah-lead__text">Store</span></span>`) +
                th('price', 'Activity price') + th('cost', 'Cost') + th('margin', 'Margin') + th('limit', 'Limit per order') + th('stock', 'Stock') +
                th('reserved', 'Reserved') + th('track', 'Track') + th('channel', 'Channel') + th('starts', 'Starts') + th('priority', 'Priority') +
                th('note', 'Note') + th('updated', 'Updated') + th('fill', '') + th('actions', '<span class="ah-sr">Save</span>') + `</tr></thead><tbody>` +
                `<tr class="ah-item" id="ah-row-{{ ::i.id }}" ng-repeat="i in s.items | limitTo: s.limit track by i.id" ` +
                `ng-class="{'is-off': !i.active, 'is-dirty': i.dirty, 'is-found': i.found}">` +
                td('lead', `<span class="ah-lead ah-lead--item">` +
                    C.check({model: 'i.active', aria: 'Include {{ ::i.storeName }}', change: 'vm.itemActive(p, s, i)', disabled: 'vm.saving'}) +
                    `<span class="ah-lead__text"><span class="ah-name">{{ ::i.storeName }}</span><span class="ah-code">{{ ::i.storeCode }} · row {{ ::i.id }}</span></span></span>`) +
                td('price', C.number({model: 'i.price', name: 'price_{{ ::i.id }}', aria: 'Price', min: '0.01', precision: 2, prefix: '$', required: true,
                    disabled: '!i.active || vm.saving', change: 'vm.changed(i)'})) +
                td('cost', '{{ ::i.cost | currency }}') +
                td('margin', `<span class="ah-margin" ng-class="{'is-low': i.price && (i.price - i.cost) / i.price < 0.15, 'is-bad': i.price < i.cost}">` +
                    `{{ i.price ? ((i.price - i.cost) / i.price * 100 | number: 1) + '%' : '-' }}</span>`) +
                td('limit', C.number({model: 'i.limit', name: 'limit_{{ ::i.id }}', aria: 'Limit per order', min: '0', precision: 0, placeholder: 'No limit',
                    disabled: '!i.active || vm.saving', change: 'vm.changed(i)'})) +
                td('stock', `<span class="ah-flash-box" ah-flash="i.stockSeq">` + C.number({model: 'i.stock', name: 'stock_{{ ::i.id }}', aria: 'Stock', min: '0',
                    precision: 0, ngRequired: 'i.track', disabled: '!i.active || vm.saving', change: 'vm.changed(i)'}) + `</span>`) +
                td('reserved', '{{ i.reserved | number }}') +
                td('track', C.check({model: 'i.track', text: 'Track', change: 'vm.changed(i)', disabled: '!i.active || vm.saving'})) +
                td('channel', C.select({model: 'i.channel', options: 'vm.channels', aria: 'Channel', change: 'vm.changed(i)', disabled: '!i.active || vm.saving'})) +
                td('starts', C.date({model: 'i.startsAt', aria: 'Starts', placeholder: 'With the sale', change: 'vm.changed(i)', disabled: '!i.active || vm.saving'})) +
                td('priority', C.number({model: 'i.priority', name: 'priority_{{ ::i.id }}', aria: 'Priority', min: '0', max: '99', precision: 0,
                    disabled: '!i.active || vm.saving', change: 'vm.changed(i)'})) +
                td('note', C.text({model: 'i.note', aria: 'Note', placeholder: 'For the team', max: 100, change: 'vm.changed(i)', disabled: 'vm.saving'})) +
                td('updated', `<span class="ah-when">{{ i.updatedAt ? (i.updatedAt | date: 'MM-dd HH:mm:ss') : 'Not saved yet' }}</span>`) +
                td('fill', '') +
                td('actions', `<span class="ah-actions">` + btn({text: 'Apply', icon: 'check', size: 'sm', click: 'vm.apply(p, i)', doneText: 'Saved',
                    disabled: '!i.dirty || vm.saving'}) + C.status('i.status') + `</span>`) +
                `</tr></tbody></table>`;
            const skus =
                `<table class="ah-skus"><tbody class="ah-sku" ng-repeat="s in p.skus track by s.id">` +
                `<tr class="ah-sku__row">` +
                td('lead', `<span class="ah-lead ah-lead--sku">` +
                    btn({text: '{{ ::s.items.length }} stores', size: 'sm', variant: 'ghost', click: 'vm.toggle(s)', expanded: 's.open && !s.closing',
                        controls: 'ah-sku-{{ ::s.id }}'}) +
                    `<span class="ah-lead__text"><span class="ah-name">{{ ::s.spec }}</span><span class="ah-code">{{ ::s.code }}</span></span></span>`) +
                td('list', '<span class="ah-key">List</span>{{ ::s.price | currency }}') +
                td('skucost', '<span class="ah-key">Cost</span>{{ ::s.cost | currency }}') +
                td('range', '<span class="ah-key">Activity</span>{{ s.priceText }}') +
                td('mrange', '<span class="ah-key">Margin</span>{{ s.marginText }}') +
                td('skustock', '<span class="ah-key">Stock</span>{{ s.stockTotal | number }}') +
                td('active', `<span class="ah-active">` + C.check({model: 's.allActive', aria: 'Include every store of {{ ::s.code }}', change: 'vm.skuActive(p, s)',
                    indeterminate: 's.activeCount > 0 && s.activeCount < s.items.length', disabled: 'vm.saving'}) +
                    `<span>{{ s.activeCount }} / {{ ::s.items.length }} active</span></span>`) +
                td('barcode', '<span class="ah-mono">{{ ::s.barcode }}</span>') +
                td('weight', '{{ ::s.weight }} kg') + td('fill', '') +
                td('actions', C.menu({aria: 'Actions for {{ ::s.code }}', open: 's.menuOpen', items:
                    menuItem('Include every store', 'check', 'vm.setSku(p, s, true)', 'vm.saving || s.activeCount === s.items.length') +
                    menuItem('Exclude every store', 'close', 'vm.setSku(p, s, false)', 'vm.saving || s.activeCount === 0') +
                    btn({text: 'Copy the SKU code', icon: 'copy', variant: 'ghost', size: 'sm', block: true, copy: '{{ ::s.code }}', copyFrom: 's.code'})})) +
                `</tr>` +
                `<tr class="ah-detail" ng-if="s.open"><td class="ah-detail__cell" colspan="11">` +
                `<div class="ah-collapse" id="ah-sku-{{ ::s.id }}" ah-collapse="s" ah-collapse-size="31 + s.items.length * 49" ah-collapse-done="vm.motionDone(s, $phase)">` +
                items + `</div></td></tr></tbody></table>`;
            const head = `<thead><tr>` + window.AH.COLUMNS.map(function (c) {
                const resize = c.key === 'actions' ? '' : `<span class="ah-resize" ah-resize="${c.key}" ah-resize-done="vm.resized($key, $width)" aria-hidden="true"></span>`;
                if (c.key === 'lead') {
                    return th('lead', `<span class="ah-lead"><span class="ah-index" aria-hidden="true">#</span>` + C.check({model: 'vm.sel.all', aria: 'Select every product on this page', change: 'vm.selectAll(vm.sel.all)',
                        indeterminate: 'vm.sel.count > 0 && vm.sel.count < vm.products.length', disabled: 'vm.loading || !vm.products.length'}) +
                        `<span class="ah-lead__toggle-head">SKUs</span><span class="ah-lead__text">Product</span>` +
                        `<span class="ah-sort" ng-if="vm.word">matches “{{ vm.word }}” marked</span></span>` + resize, ' ng-style="vm.widthOf(\'lead\')"');
                }
                if (c.key === 'rows') {
                    return th('rows', `<span class="ah-th-help">Rows` + C.help('One row per SKU and store: its price, limits, stock and channel. The box includes or ' +
                        'excludes every row of the product.', 'About rows') + `</span>` + resize, ' ng-style="vm.widthOf(\'rows\')"');
                }
                return th(c.key, (c.label ? c.label : `<span class="ah-sr">Actions</span>`) + resize, ` ng-style="vm.widthOf('${c.key}')"`);
            }).join('') + `</tr></thead>`;
            const product =
                `<tbody class="ah-product" ng-repeat="p in vm.products track by p.id" ng-class="{'is-selected': p.selected}">` +
                `<tr class="ah-product__row">` +
                td('lead', `<span class="ah-lead"><span class="ah-index" aria-hidden="true"></span>` + C.check({model: 'p.selected', aria: 'Select {{ ::p.code }}', change: 'vm.selChanged()'}) +
                    btn({text: '{{ ::p.skuCount }} SKUs', size: 'sm', variant: 'ghost', click: 'vm.toggleProduct(p)', expanded: 'p.open && !p.closing',
                        controls: 'ah-product-{{ ::p.id }}'}) +
                    `<span class="ah-avatar" ng-attr-style="--ah-hue: {{ ::p.hue }}" aria-hidden="true">{{ ::p.initials }}</span>` +
                    `<span class="ah-lead__text"><span class="ah-name" ah-highlight="p.name" ah-highlight-word="vm.word"></span>` +
                    `<span class="ah-code">{{ ::p.code }} · {{ ::p.brandName }}</span></span></span>`) +
                td('cat', '{{ ::p.categoryName }}') +
                td('state', C.tag({on: 'p.activeCount > 0', yes: 'Active', no: 'Paused'})) +
                td('tags', C.tags({list: 'p.tags', max: 2})) +
                td('base', '{{ ::p.price | currency }}') +
                td('act', '{{ p.priceText }}') +
                td('disc', '{{ ::p.discount }}%') +
                td('margin', `<span class="ah-margin" ng-class="{'is-low': p.margin < 15, 'is-bad': p.margin < 0}">{{ p.margin | number: 1 }}%</span>`) +
                td('stock', `<span class="ah-stock"><span class="ah-num">{{ ::p.stock | number }}</span>` +
                    C.tag({text: '{{ ::p.stockStatus }}', intent: '{{ ::vm.stockIntent[p.stockStatus] }}'}) + `</span>`) +
                td('sales', `<span class="ah-sales"><span class="ah-num">{{ ::p.sales30 | number }}</span><svg class="ah-spark" ah-spark="p.trend" aria-hidden="true"></svg></span>`) +
                td('rating', `<span class="ah-rating" title="{{ ::p.reviews | number }} reviews"><span class="ah-stars" ng-attr-style="--ah-r: {{ ::p.rating }}" aria-hidden="true"></span>` +
                    `{{ ::p.rating | number: 1 }} <span class="ah-muted">({{ ::p.reviews | number }})</span></span>`) +
                td('wh', '{{ ::p.warehouse }}') +
                td('buyer', '{{ ::p.buyer }}') +
                td('channels', `<span class="ah-chans"><span class="ah-chan" ng-if="::p.online">Online</span><span class="ah-chan" ng-if="::p.inStore">Stores</span>` +
                    `<span class="ah-chan" ng-if="::p.marketplace">Market</span></span>`) +
                td('period', '{{ p.saleFrom }} - {{ p.saleTo }}') +
                td('updated', '{{ ::p.updated }}') +
                td('rows', `<span class="ah-active">` + C.check({model: 'p.allActive', aria: 'Include every row of {{ ::p.code }}', change: 'vm.productActive(p)',
                    indeterminate: 'p.activeCount > 0 && p.activeCount < p.itemCount', disabled: 'vm.saving || !p.skus'}) +
                    `<span>{{ p.activeCount | number }} / {{ ::p.itemCount | number }}</span></span>`) +
                td('actions', `<span class="ah-actions">` +
                    btn({text: 'Edit', icon: 'square-pen', size: 'sm', click: 'vm.openEdit(p)', disabled: 'vm.saving'}) +
                    btn(Object.assign({aria: 'Details of {{ ::p.code }}', icon: 'info', click: 'vm.openDetails(p)'}, ICON_ONLY)) +
                    C.menu({aria: 'More actions for {{ ::p.code }}', open: 'p.menuOpen', items:
                        menuItem('Open its details', 'info', 'vm.openDetails(p)') +
                        menuItem('Open every SKU', 'expand', 'vm.openSkus(p)') +
                        menuItem('Include every row', 'check', 'vm.setProduct(p, true)', 'vm.saving || p.activeCount === p.itemCount') +
                        menuItem('Exclude every row', 'close', 'vm.setProduct(p, false)', 'vm.saving || p.activeCount === 0') +
                        menuItem('{{ p.selected ? \'Unselect\' : \'Select\' }} for a batch', 'check', 'vm.flipSelect(p)') +
                        btn({text: 'Copy the product code', icon: 'copy', variant: 'ghost', size: 'sm', block: true, copy: '{{ ::p.code }}', copyFrom: 'p.code'})}) +
                    `</span>`) + `</tr>` +
                `<tr class="ah-detail" ng-if="p.open"><td class="ah-detail__cell" colspan="${window.AH.COLUMNS.length}">` +
                `<div class="ah-collapse" id="ah-product-{{ ::p.id }}" ah-collapse="p" ah-collapse-size="p.skus.length * 45" ah-collapse-done="vm.motionDone(p, $phase)">` +
                skus + `</div></td></tr></tbody>`;
            const rows = `<table class="ah-table" ng-attr-style="width: {{ vm.tableWidth }}px; counter-reset: ah-index {{ vm.firstIndex() }}; --ah-index-w: {{ vm.indexDigits() }}ch">` + head + product + `</table>` +
                `<p class="ah-empty" ng-if="!vm.loading && !vm.products.length">No products match the filters.</p>`;
            return AH.IN_FORM ? `<form name="vm.tableForm" novalidate>${rows}</form>` : `<div>${rows}</div>`;
        },

        // ---------------------------------------------------------------- the offer dialog

        editHead: () =>
            `<div class="ah-dlg-head"><span class="ah-avatar ah-avatar--lg" ng-attr-style="--ah-hue: {{ vm.edit.product.hue }}" aria-hidden="true">{{ vm.edit.product.initials }}</span>` +
            `<div class="ah-dlg-head__text"><h2 id="ah-edit-title">{{ vm.edit.form.name || vm.edit.product.name }}` +
            C.tag({on: 'vm.edit.product.activeCount > 0', yes: 'Active', no: 'Paused'}) +
            `<span class="ah-dirty" ng-if="vm.edit.formCtrl.$dirty">Changed</span></h2>` +
            `<p>{{ vm.edit.product.code }} · {{ vm.edit.product.brandName }} · {{ vm.edit.product.categoryName }} · {{ vm.edit.product.skuCount }} SKUs × ` +
            `{{ vm.edit.product.storeCount }} stores · {{ vm.edit.product.supplier }}</p></div>` +
            `<dl class="ah-dlg-head__facts"><div><dt>Base</dt><dd>{{ vm.edit.product.price | currency }}</dd></div>` +
            `<div><dt>Activity now</dt><dd>{{ vm.edit.product.priceText }}</dd></div>` +
            `<div><dt>Margin</dt><dd>{{ vm.edit.product.margin | number: 1 }}%</dd></div>` +
            `<div><dt>Stock</dt><dd>{{ vm.edit.product.stock | number }}</dd></div>` +
            `<div><dt>Sales, 30 d</dt><dd>{{ vm.edit.product.sales30 | number }}</dd></div>` +
            `<div><dt>Rating</dt><dd>{{ vm.edit.product.rating | number: 1 }}</dd></div></dl>` +
            `<span class="ah-dlg-head__tools">` +
            btn({text: 'Copy code', icon: 'copy', variant: 'ghost', size: 'sm', copy: '{{ vm.edit.product.code }}', copyFrom: 'vm.edit.product.code'}) +
            btn({text: 'Details', icon: 'info', variant: 'ghost', size: 'sm', click: 'vm.openDetails(vm.edit.product)'}) +
            btn(Object.assign({aria: 'Close', icon: 'close', click: 'vm.closeEdit()'}, ICON_ONLY)) + `</span></div>`,

        edit: () => {
            const nav = `<nav class="ah-dlg__nav" aria-label="Sections of the offer"><div role="tablist" aria-orientation="vertical" class="ah-tabs">` +
                `<button type="button" role="tab" class="ah-tab" ng-repeat="t in vm.editTabs track by t.key" id="ah-tab-{{ t.key }}" aria-controls="ah-panel-{{ t.key }}" ` +
                `aria-selected="{{ vm.edit.tab === t.key }}" tabindex="{{ vm.edit.tab === t.key ? 0 : -1 }}" ` +
                `ng-class="{'is-on': vm.edit.tab === t.key, 'is-bad': vm.tabProblems(t.key)}" ng-click="vm.edit.tab = t.key" ng-keydown="vm.tabKey($event)">` +
                `<span class="ah-tab__label">{{ t.label }}</span><span class="ah-tab__hint">{{ vm.tabHint(t.key) }}</span>` +
                `<span class="ah-tab__mark" ng-if="vm.tabProblems(t.key)" aria-label="{{ vm.tabProblems(t.key) }} to fix">{{ vm.tabProblems(t.key) }}</span></button>` +
                `</div><p class="ah-dlg__nav-note">Every section is saved together. Ctrl+Enter saves.</p></nav>`;

            const overview = pane('overview', 'Overview', 'What shoppers see of the offer, and whether its rows take part.',
                card('Offer', 'The name and the line under it show on the product page and in the cart.',
                    C.text({model: 'vm.edit.form.name', name: 'name', label: 'Offer name', max: 60, required: true, wide: true}) +
                    C.text({model: 'vm.edit.form.subtitle', name: 'subtitle', label: 'Line under the name', placeholder: 'e.g. Winter price, while stock lasts', max: 80, wide: true}) +
                    C.category({model: 'vm.edit.form.categoryId', label: 'Shown under', placeholder: 'Its own category'}) +
                    C.select({model: 'vm.edit.form.badges', options: 'vm.opts.tags', label: 'Badges', placeholder: 'No badge', multiple: true, clearable: true}) +
                    C.select({model: 'vm.edit.form.visibility', options: 'vm.opts.visibility', label: 'Visibility'}) +
                    C.dateTime({model: 'vm.edit.form.publishAt', label: 'Publish at'})) +
                card('Taking part', 'Excluded rows keep their values; the shop does not sell them at the activity price.',
                    `<div class="ah-checklist ah-wide">` + C.check({model: 'vm.edit.form.active', text: 'Include the chosen rows in the activity'}) +
                    C.check({model: 'vm.edit.form.strike', text: 'Show the list price struck through'}) +
                    C.check({model: 'vm.edit.form.countdown', text: 'Show a countdown to the end of the sale'}) + `</div>`) +
                card('Texts', 'The description is for shoppers; the note only for the team (the first 100 characters go to each row).',
                    C.textarea({model: 'vm.edit.form.description', label: 'Description', max: 600, rows: 4}) +
                    C.textarea({model: 'vm.edit.form.note', label: 'Internal note', max: 200, rows: 2})));

            const pricing = pane('pricing', 'Pricing', 'One rule for every chosen row, rounded, with the SKUs\' own prices where set.',
                card('The rule', 'A fixed price, a share or an amount off each SKU\'s list price, or tiers by quantity.',
                    C.group({label: 'Activity price', id: 'ah-edit-price', wide: true, inner:
                        C.select({model: 'vm.edit.form.rule', options: 'vm.rules', aria: 'Price rule', plain: true, groupWidth: '46%'}) +
                        C.number({model: 'vm.edit.form.value', name: 'value', aria: '{{ vm.ruleName() }}', min: '0.01', precision: 2, ngRequired: 'vm.edit.form.rule !== \'tiered\'',
                            plain: true, prefix: '{{ vm.edit.form.rule === \'percent\' ? \'%\' : \'$\' }}', disabled: 'vm.edit.form.rule === \'tiered\''})}) +
                    C.select({model: 'vm.edit.form.rounding', options: 'vm.roundings', label: 'Rounding'}) +
                    C.number({model: 'vm.edit.form.minMargin', name: 'minMargin', label: 'Warn below margin', min: '0', max: '90', precision: 0, suffix: '%'}) +
                    `<div class="ah-checklist ah-wide">` + C.check({model: 'vm.edit.form.guardLowest', text: 'Warn when a price goes under the lowest price of the last 30 days'}) +
                    C.check({model: 'vm.edit.form.blockBelowCost', text: 'Refuse to save a price under cost'}) + `</div>`) +
                `<div class="ah-box" ng-if="vm.edit.form.rule === 'tiered'"><div class="ah-box__head"><h4>Quantity tiers</h4><p>A share off the list price from a quantity on; the first ` +
                `tier is the price of one.</p></div><table class="ah-mini"><thead><tr><th>From quantity</th><th>Off the list price</th><th>Price of the first SKU</th><th></th></tr></thead>` +
                `<tbody><tr ng-repeat="t in vm.edit.form.tiers track by $index"><td>` +
                C.number({model: 't.qty', name: 'tierQty{{ $index }}', aria: 'From quantity', min: '1', precision: 0, required: true}) + `</td><td>` +
                C.number({model: 't.off', name: 'tierOff{{ $index }}', aria: 'Percent off', min: '0', max: '90', precision: 1, suffix: '%', required: true}) +
                `</td><td class="ah-num">{{ vm.tierPrice(t) | currency }}</td><td>` +
                btn(Object.assign({aria: 'Remove the tier', icon: 'delete', click: 'vm.edit.form.tiers.splice($index, 1)', disabled: 'vm.edit.form.tiers.length < 2'}, ICON_ONLY)) +
                `</td></tr></tbody></table>` + btn({text: 'Add a tier', icon: 'add', size: 'sm', variant: 'ghost', click: 'vm.addTier()', disabled: 'vm.edit.form.tiers.length >= 6'}) + `</div>` +
                `<div class="ah-box"><div class="ah-box__head"><h4>What each SKU gets</h4><p>From the rule, the rounding and the SKU's own price (SKUs section). ` +
                `<span class="ah-warn-text" ng-if="vm.edit.preview.belowCost">{{ vm.edit.preview.belowCost }} rows under cost.</span></p></div>` +
                `<div class="ah-mini-scroll"><table class="ah-mini ah-mini--wide"><thead><tr><th>SKU</th><th>Spec</th><th class="ah-num">List</th><th class="ah-num">Cost</th>` +
                `<th class="ah-num">Now</th><th class="ah-num">After save</th><th class="ah-num">Change</th><th class="ah-num">Margin</th><th>Check</th></tr></thead>` +
                `<tbody><tr ng-repeat="r in vm.edit.preview.skus track by r.id" ng-class="{'is-off': !r.on}"><td class="ah-mono">{{ r.code }}</td><td>{{ r.spec }}</td>` +
                `<td class="ah-num">{{ r.list | currency }}</td><td class="ah-num">{{ r.cost | currency }}</td><td class="ah-num">{{ r.now }}</td>` +
                `<td class="ah-num ah-strong">{{ r.on ? (r.next === null ? '-' : (r.next | currency)) : 'Not chosen' }}</td>` +
                `<td class="ah-num" ng-class="{'is-down': r.change < 0, 'is-up': r.change > 0}">{{ r.change === null ? '-' : (r.change | number: 1) + '%' }}</td>` +
                `<td class="ah-num"><span class="ah-margin" ng-class="{'is-low': r.margin !== null && r.margin < vm.edit.form.minMargin, 'is-bad': r.margin !== null && r.margin < 0}">` +
                `{{ r.margin === null ? '-' : (r.margin | number: 1) + '%' }}</span></td><td>{{ r.check }}</td></tr></tbody></table></div></div>`);

            const stock = pane('stock', 'Stock', 'How much each store may sell at the activity price, and what happens when it runs out.',
                card('Activity stock', 'Tracked stock stops the offer in a store when it runs out.',
                    `<div class="ah-checklist ah-wide">` + C.check({model: 'vm.edit.form.track', text: 'Track the activity stock'}) + `</div>` +
                    C.number({model: 'vm.edit.form.stock', name: 'stock', label: 'Stock per store', min: '0', precision: 0, ngRequired: 'vm.edit.form.track'}) +
                    C.number({model: 'vm.edit.form.safety', name: 'safety', label: 'Keep back per store', min: '0', precision: 0, placeholder: 'Nothing'}) +
                    C.select({model: 'vm.edit.form.backorder', options: 'vm.backorders', label: 'When it runs out'}) +
                    C.number({model: 'vm.edit.form.reserveOnline', name: 'reserveOnline', label: 'Kept for online orders', min: '0', max: '100', precision: 0, suffix: '%'})) +
                card('Alerts', 'Sent to the buyer of the product ({{ vm.edit.product.buyer }}).',
                    `<div class="ah-checklist ah-wide">` + C.check({model: 'vm.edit.form.lowAlert', text: 'Tell the buyer when a store gets low'}) + `</div>` +
                    C.number({model: 'vm.edit.form.lowAt', name: 'lowAt', label: 'Low at', min: '0', precision: 0, ngRequired: 'vm.edit.form.lowAlert', disabled: '!vm.edit.form.lowAlert'}) +
                    C.select({model: 'vm.edit.form.alertBy', options: 'vm.alertWays', label: 'Tell by', disabled: '!vm.edit.form.lowAlert'})) +
                `<div class="ah-box"><div class="ah-box__head"><h4>Stock in the stores now</h4><p>The rows' own stock; the stock above replaces it on save.</p></div>` +
                `<div class="ah-mini-scroll"><table class="ah-mini"><thead><tr><th>Store</th><th class="ah-num">Rows</th><th class="ah-num">Tracked</th><th class="ah-num">Stock</th>` +
                `<th class="ah-num">Reserved</th></tr></thead><tbody><tr ng-repeat="r in vm.edit.storeStock track by r.id"><td>{{ r.name }}</td><td class="ah-num">{{ r.rows }}</td>` +
                `<td class="ah-num">{{ r.tracked }}</td><td class="ah-num">{{ r.stock | number }}</td><td class="ah-num">{{ r.reserved | number }}</td></tr></tbody></table></div></div>`);

            const stores = pane('stores', 'Stores', 'The stores of this product that take the offer, each with its own channel, priority and, if set, its own price.',
                `<div class="ah-box">` + C.checks({model: 'vm.edit.form.storeIds', options: 'vm.edit.stores', label: 'Apply to stores', name: 'stores', min: 1, columns: 3}) + `</div>` +
                `<div class="ah-box"><div class="ah-box__head"><h4>Per store</h4><p>{{ vm.edit.form.storeIds.length }} of {{ vm.edit.stores.length }} stores chosen. ` +
                `An own price comes before the rule.</p></div><div class="ah-box__tools">` +
                C.text({model: 'vm.edit.storeQuery', aria: 'Find a store', placeholder: 'Find a store', clearable: true}) + `</div>` +
                `<div class="ah-mini-scroll"><table class="ah-mini ah-mini--wide"><thead><tr><th>Store</th><th>Channel</th><th>Priority</th><th>Own price</th><th class="ah-num">Rows</th></tr></thead>` +
                `<tbody><tr ng-repeat="s in vm.edit.stores | filter: {name: vm.edit.storeQuery} track by s.id" ng-class="{'is-off': vm.edit.form.storeIds.indexOf(s.id) === -1}">` +
                `<td>{{ s.name }}<span class="ah-code">{{ s.code }}</span></td><td>` +
                C.select({model: 'vm.edit.form.per[s.id].channel', options: 'vm.channels', aria: 'Channel in {{ s.name }}',
                    disabled: 'vm.edit.form.storeIds.indexOf(s.id) === -1'}) + `</td><td>` +
                C.number({model: 'vm.edit.form.per[s.id].priority', name: 'pri{{ s.id }}', aria: 'Priority in {{ s.name }}', min: '0', max: '99', precision: 0,
                    disabled: 'vm.edit.form.storeIds.indexOf(s.id) === -1'}) + `</td><td>` +
                C.number({model: 'vm.edit.form.per[s.id].price', name: 'own{{ s.id }}', aria: 'Own price in {{ s.name }}', min: '0.01', precision: 2, prefix: '$',
                    placeholder: 'By the rule', disabled: 'vm.edit.form.storeIds.indexOf(s.id) === -1'}) + `</td>` +
                `<td class="ah-num">{{ vm.edit.product.skus.length }}</td></tr></tbody></table></div></div>`);

            const schedule = pane('schedule', 'Schedule', 'When the offer runs: its days, the hours of each day, and what happens at its end.',
                card('Period', 'Inside the activity\'s own period ({{ vm.activity.from | limitTo: 10 }} - {{ vm.activity.to | limitTo: 10 }}).',
                    C.dateRange({start: 'vm.edit.form.from', end: 'vm.edit.form.to', label: 'Sale period', wide: true}) +
                    C.select({model: 'vm.edit.form.zone', options: 'vm.zones', label: 'Time zone'}) +
                    C.select({model: 'vm.edit.form.endAction', options: 'vm.endActions', label: 'At the end'})) +
                `<div class="ah-box">` + C.checks({model: 'vm.edit.form.days', options: 'vm.weekDays', label: 'On these days', name: 'days', min: 1, columns: 7}) + `</div>` +
                card('Hours', 'Leave both empty for the whole day.',
                    C.time({model: 'vm.edit.form.timeFrom', label: 'From'}) + C.time({model: 'vm.edit.form.timeTo', label: 'Until'}) +
                    `<p class="ah-field-note ah-wide" ng-if="vm.edit.problem.time">{{ vm.edit.problem.time }}</p>`));

            const channels = pane('channels', 'Channels and limits', 'Where shoppers get the offer and how much one may buy.',
                card('Channels', 'A store row\'s own channel (Stores section) comes first.',
                    `<div class="ah-checklist ah-checklist--grid ah-wide">` + C.check({model: 'vm.edit.form.online', text: 'Online shop'}) +
                    C.check({model: 'vm.edit.form.inStore', text: 'In the stores'}) + C.check({model: 'vm.edit.form.marketplace', text: 'Marketplace'}) +
                    C.check({model: 'vm.edit.form.app', text: 'App only price'}) + `</div>` +
                    C.select({model: 'vm.edit.form.priority', options: 'vm.opts.channelPriority', label: 'Channel priority'}) +
                    C.select({model: 'vm.edit.form.stacking', options: 'vm.stackings', label: 'With coupons'})) +
                card('Limits', 'Empty: no limit.',
                    C.number({model: 'vm.edit.form.limit', name: 'limit', label: 'Limit per order', min: '0', precision: 0, placeholder: 'No limit'}) +
                    C.number({model: 'vm.edit.form.perCustomer', name: 'perCustomer', label: 'Limit per shopper', min: '0', precision: 0, placeholder: 'No limit'}) +
                    C.select({model: 'vm.edit.form.members', options: 'vm.memberTiers', label: 'Only for members', placeholder: 'Every shopper', multiple: true, clearable: true}) +
                    `<div class="ah-checklist">` + C.check({model: 'vm.edit.form.firstOrder', text: 'First order only'}) + `</div>`));

            const skus = pane('skus', 'SKUs', 'The SKUs that take the offer; an own price comes before the rule.',
                `<div class="ah-box"><div class="ah-box__head"><h4>{{ vm.edit.form.skuIds.length }} of {{ vm.edit.product.skus.length }} SKUs chosen</h4>` +
                `<p>` + btn({text: 'Choose all', variant: 'link', size: 'sm', click: 'vm.chooseSkus(true)'}) + btn({text: 'None', variant: 'link', size: 'sm', click: 'vm.chooseSkus(false)'}) +
                `</p></div><div class="ah-mini-scroll"><table class="ah-mini ah-mini--wide"><thead><tr><th class="ah-mini__check"><span class="ah-sr">Chosen</span></th><th>SKU</th>` +
                `<th>Spec</th><th class="ah-num">List</th><th class="ah-num">Cost</th><th>Own price</th><th class="ah-num">After save</th><th class="ah-num">Margin</th></tr></thead>` +
                `<tbody><tr ng-repeat="s in vm.edit.product.skus track by s.id" ng-class="{'is-off': !vm.edit.skuOn[s.id]}"><td class="ah-mini__check">` +
                C.check({model: 'vm.edit.skuOn[s.id]', aria: 'Choose {{ s.code }}', change: 'vm.skuChosen()'}) + `</td><td class="ah-mono">{{ s.code }}</td><td>{{ s.spec }}</td>` +
                `<td class="ah-num">{{ s.price | currency }}</td><td class="ah-num">{{ s.cost | currency }}</td><td>` +
                C.number({model: 'vm.edit.form.skuPrice[s.id]', name: 'sku{{ s.id }}', aria: 'Own price of {{ s.code }}', min: '0.01', precision: 2, prefix: '$',
                    placeholder: 'By the rule', disabled: '!vm.edit.skuOn[s.id]'}) + `</td>` +
                `<td class="ah-num ah-strong">{{ vm.edit.preview.bySku[s.id].next === null ? '-' : (vm.edit.preview.bySku[s.id].next | currency) }}</td>` +
                `<td class="ah-num">{{ vm.edit.preview.bySku[s.id].margin === null ? '-' : (vm.edit.preview.bySku[s.id].margin | number: 1) + '%' }}</td></tr></tbody></table></div></div>`);

            const history = pane('history', 'History', 'What this session changed on the product, newest first, and the rows\' last saves.',
                `<div class="ah-box"><ol class="ah-timeline" ng-if="vm.edit.history.length"><li ng-repeat="h in vm.edit.history track by h.id">` +
                `<span class="ah-timeline__dot" ng-class="'is-' + h.kind"></span><div><b>{{ h.title }}</b><span>{{ h.text }}</span></div><time>{{ h.at | date: 'HH:mm:ss' }}</time></li></ol>` +
                `<p class="ah-muted" ng-if="!vm.edit.history.length">No change in this session yet.</p></div>` +
                `<div class="ah-box"><div class="ah-box__head"><h4>Last saves of its rows</h4></div><div class="ah-mini-scroll"><table class="ah-mini"><thead><tr><th>SKU</th>` +
                `<th>Store</th><th class="ah-num">Price</th><th>Saved</th></tr></thead><tbody><tr ng-repeat="r in vm.edit.saves track by r.id"><td class="ah-mono">{{ r.code }}</td>` +
                `<td>{{ r.store }}</td><td class="ah-num">{{ r.price | currency }}</td><td>{{ r.at | date: 'yyyy-MM-dd HH:mm:ss' }}</td></tr></tbody></table>` +
                `<p class="ah-muted" ng-if="!vm.edit.saves.length">None of its rows was saved yet.</p></div></div>`);

            const side = `<aside class="ah-dlg__side" aria-label="What Save writes"><h3>Save writes</h3><dl class="ah-facts">` +
                `<div><dt>Rows</dt><dd><b>{{ vm.edit.preview.rows | number }}</b> ({{ vm.edit.preview.skuCount }} SKUs × {{ vm.edit.preview.storeCount }} stores)</dd></div>` +
                `<div><dt>Price now</dt><dd>{{ vm.edit.preview.was }}</dd></div>` +
                `<div><dt>After save</dt><dd class="ah-facts__next">{{ vm.edit.preview.next }}</dd></div>` +
                `<div><dt>Margin after save</dt><dd>{{ vm.edit.preview.margin }}</dd></div>` +
                `<div><dt>Limit per order</dt><dd>{{ vm.edit.preview.limit }}</dd></div>` +
                `<div><dt>Stock</dt><dd>{{ vm.edit.preview.stock }}</dd></div>` +
                `<div><dt>Runs</dt><dd>{{ vm.edit.preview.runs }}</dd></div>` +
                `<div><dt>In the activity</dt><dd>` + C.tag({on: 'vm.edit.form.active', yes: 'Included', no: 'Excluded'}) + `</dd></div></dl>` +
                `<div class="ah-checks-list"><h4>{{ vm.edit.problems.length ? vm.edit.problems.length + ' to fix' : (vm.edit.warnings.length ? 'Ready, with notes' : 'Ready to save') }}</h4>` +
                `<ul><li ng-repeat="x in vm.edit.problems track by $index" class="is-bad"><button type="button" class="ah-linkish" ng-click="vm.edit.tab = x.tab">{{ x.text }}</button></li>` +
                `<li ng-repeat="x in vm.edit.warnings track by $index" class="is-warn"><button type="button" class="ah-linkish" ng-click="vm.edit.tab = x.tab">{{ x.text }}</button></li></ul></div>` +
                `<p class="ah-dlg__error" role="alert">{{ vm.edit.error }}</p></aside>`;

            return `<form name="vm.edit.formCtrl" class="ah-dlg" novalidate ng-keydown="vm.editKey($event)">${nav}<div class="ah-dlg__main">` +
                overview + pricing + stock + stores + schedule + channels + skus + history + `</div>${side}</form>`;
        },

        editFoot: () =>
            `<div class="ah-dlg-foot"><span class="ah-dlg-foot__left">` +
            btn({text: 'Reset the changes', icon: 'refresh', variant: 'ghost', click: 'vm.resetEdit()', disabled: '!vm.edit.formCtrl.$dirty || vm.edit.saving'}) +
            `<span class="ah-muted">{{ vm.edit.index + 1 }} of {{ vm.products.length }} on this page</span></span>` +
            `<span class="ah-dlg-foot__right">` +
            btn({text: 'Cancel', click: 'vm.closeEdit()', disabled: 'vm.edit.saving'}) +
            btn({text: 'Save and next', click: 'vm.saveEdit(true)', disabled: 'vm.edit.index >= vm.products.length - 1',
                loadingText: 'Saving…'}) +
            btn({text: 'Save', icon: 'check', variant: 'solid', intent: 'brand', click: 'vm.saveEdit(false)', loadingText: 'Saving…', doneText: 'Saved'}) +
            `</span></div>`,

        // ---------------------------------------------------------------- the product's details

        details: () =>
            `<div class="ah-det"><div class="ah-det__tabs" role="tablist" aria-label="Details">` +
            `<button type="button" role="tab" class="ah-tab ah-tab--top" ng-repeat="t in vm.detailTabs track by t.key" aria-selected="{{ vm.det.tab === t.key }}" ` +
            `ng-class="{'is-on': vm.det.tab === t.key}" ng-click="vm.det.tab = t.key">{{ t.label }}</button></div>` +
            `<div class="ah-det__loading" ng-if="vm.det.loading">Loading the details…</div>` +
            `<div class="ah-det__body" ng-if="!vm.det.loading && vm.det.data">` +
            // attributes: every field of the profile, by group, with a search
            `<div ng-show="vm.det.tab === 'attributes'"><div class="ah-box__tools">` +
            C.text({model: 'vm.det.query', aria: 'Find an attribute', placeholder: 'Find an attribute or a value', clearable: true}) +
            `<span class="ah-muted">{{ vm.det.attrCount }} attributes</span></div>` +
            `<div class="ah-attrs"><section class="ah-attrs__group" ng-repeat="g in vm.det.groups track by g.name" ng-if="(g.rows | filter: vm.det.query).length">` +
            `<h4>{{ g.name }}</h4><dl><div ng-repeat="r in g.rows | filter: vm.det.query track by r.key"><dt>{{ r.label }}</dt><dd>{{ r.text }}</dd></div></dl></section></div></div>` +
            // prices: a year per SKU, drawn
            `<div ng-show="vm.det.tab === 'prices'"><div class="ah-chart" ah-chart="vm.det.series"></div>` +
            `<div class="ah-legend"><label class="ah-legend__item" ng-repeat="s in vm.det.series track by s.skuId"><input type="checkbox" ng-model="s.shown" ng-change="s.hidden = !s.shown">` +
            `<i ng-style="{background: s.color}"></i>{{ s.code.slice(-2) }} {{ s.spec }}<span class="ah-muted">{{ s.points[364] | currency }}</span></label></div></div>` +
            // the rows: SKUs by stores
            `<div ng-show="vm.det.tab === 'matrix'"><p class="ah-muted">Activity price per SKU and store; struck through: excluded.</p><div class="ah-mini-scroll">` +
            `<table class="ah-mini ah-matrix"><thead><tr><th>SKU</th><th ng-repeat="st in vm.det.stores track by st.id">{{ st.name }}</th></tr></thead><tbody>` +
            `<tr ng-repeat="s in vm.det.data.skus track by s.id"><th>{{ s.code }}<span class="ah-code">{{ s.spec }}</span></th>` +
            `<td class="ah-num" ng-repeat="i in s.items track by i.id" ng-class="{'is-off': !i.active}">{{ i.price | currency }}</td></tr></tbody></table></div></div>` +
            `</div></div>`,

        // ---------------------------------------------------------------- batch edit

        batch: () =>
            `<form name="vm.batch.formCtrl" class="ah-batch" novalidate>` +
            `<p class="ah-batch__lead">{{ vm.batch.products.length | number }} products, {{ vm.batch.rowCount | number }} rows. Each field set to Keep leaves the rows' own value.</p>` +
            `<div class="ah-batch__grid">` +
            card('Price', '',
                C.select({model: 'vm.batch.form.priceAction', options: 'vm.batchPrice', label: 'Price'}) +
                C.number({model: 'vm.batch.form.price', name: 'price', label: '{{ vm.batchValueName() }}', min: '0.01', precision: 2,
                    ngRequired: 'vm.batch.form.priceAction !== \'keep\'', disabled: 'vm.batch.form.priceAction === \'keep\''}) +
                C.select({model: 'vm.batch.form.rounding', options: 'vm.roundings', label: 'Rounding', disabled: 'vm.batch.form.priceAction === \'keep\''})) +
            card('Limits and stock', '',
                C.select({model: 'vm.batch.form.limitAction', options: 'vm.batchSet', label: 'Limit per order'}) +
                C.number({model: 'vm.batch.form.limit', name: 'limit', label: 'Limit', min: '0', precision: 0, disabled: 'vm.batch.form.limitAction !== \'set\''}) +
                C.select({model: 'vm.batch.form.stockAction', options: 'vm.batchSet', label: 'Stock'}) +
                C.number({model: 'vm.batch.form.stock', name: 'stock', label: 'Stock per row', min: '0', precision: 0, disabled: 'vm.batch.form.stockAction !== \'set\''}) +
                C.select({model: 'vm.batch.form.track', options: 'vm.batchFlag', label: 'Track stock'})) +
            card('Taking part', '',
                C.select({model: 'vm.batch.form.active', options: 'vm.batchActiveOptions', label: 'In the activity'}) +
                C.select({model: 'vm.batch.form.channel', options: 'vm.batchChannel', label: 'Channel'}) +
                C.select({model: 'vm.batch.form.storeIds', options: 'vm.batch.storeOptions', label: 'Only in stores', placeholder: 'Every store', multiple: true, clearable: true,
                    filterable: true})) +
            `</div>` +
            `<div class="ah-box"><div class="ah-box__head"><h4>Preview</h4><p>{{ vm.batch.preview ? (vm.batch.preview.length | number) + ' rows change' : 'Press Preview to see the rows that change.' }}` +
            `<span class="ah-warn-text" ng-if="vm.batch.belowCost"> {{ vm.batch.belowCost | number }} under cost.</span></p></div>` +
            `<div class="ah-progress" ng-if="vm.batch.progress"><span class="ah-mount__bar"><i ng-style="{width: (vm.batch.progress.done / vm.batch.progress.total * 100) + '%'}"></i></span>` +
            `{{ vm.batch.progress.text }}</div>` +
            `<div class="ah-mini-scroll" ng-if="vm.batch.preview.length"><table class="ah-mini ah-mini--wide"><thead><tr><th>Product</th><th>SKU</th><th>Store</th>` +
            `<th class="ah-num">Price</th><th class="ah-num">Limit</th><th class="ah-num">Stock</th><th>Track</th><th>Channel</th><th>Active</th></tr></thead><tbody>` +
            `<tr ng-repeat="r in vm.batch.preview | limitTo: vm.batch.list.size : (vm.batch.list.page - 1) * vm.batch.list.size track by r.id">` +
            `<td>{{ r.product }}</td><td class="ah-mono">{{ r.sku }}</td><td>{{ r.store }}</td>` +
            `<td class="ah-num" ng-class="{'is-changed': r.was.price !== r.next.price}">{{ r.was.price | currency }} → <b>{{ r.next.price | currency }}</b></td>` +
            `<td class="ah-num" ng-class="{'is-changed': r.was.limit !== r.next.limit}">{{ r.next.limit === null ? 'None' : r.next.limit }}</td>` +
            `<td class="ah-num" ng-class="{'is-changed': r.was.stock !== r.next.stock}">{{ r.next.stock === null ? '-' : r.next.stock }}</td>` +
            `<td ng-class="{'is-changed': r.was.track !== r.next.track}">{{ r.next.track ? 'Yes' : 'No' }}</td>` +
            `<td ng-class="{'is-changed': r.was.channel !== r.next.channel}">{{ vm.channelText[r.next.channel] }}</td>` +
            `<td ng-class="{'is-changed': r.was.active !== r.next.active}">{{ r.next.active ? 'Yes' : 'No' }}</td></tr></tbody></table></div>` +
            `<div class="ah-mini-pager" ng-if="vm.batch.preview.length > vm.batch.list.size">` + listPager('vm.batch.list') + `</div>` +
            `</div><p class="ah-dlg__error" role="alert">{{ vm.batch.error }}</p></form>`,

        batchFoot: () =>
            `<div class="ah-dlg-foot"><span class="ah-dlg-foot__left ah-muted">Saved in parts of 2,000 rows; a part that fails stops the rest.</span><span class="ah-dlg-foot__right">` +
            btn({text: 'Close', click: 'vm.batch.open = false', disabled: 'vm.batch.saving'}) +
            btn({text: 'Preview', icon: 'search', click: 'vm.previewBatch()', disabled: 'vm.batch.saving'}) +
            btn({text: 'Apply to {{ vm.batch.preview ? (vm.batch.preview.length | number) : \'the\' }} rows', icon: 'check', variant: 'solid', intent: 'brand',
                click: 'vm.applyBatch()', disabled: '!vm.batch.preview.length || vm.batch.saving', loadingText: 'Saving…', doneText: 'Saved'}) +
            `</span></div>`,

        // ---------------------------------------------------------------- the smaller dialogs

        columns: () =>
            `<div class="ah-cols">` +
            C.checks({model: 'vm.colEdit.shown', options: 'vm.colOptions', label: 'Columns shown', name: 'columns', columns: 3}) +
            `<div class="ah-box__grid">` + C.select({model: 'vm.colEdit.density', options: 'vm.densities', label: 'Row height'}) +
            `<div class="ah-checklist">` + C.check({model: 'vm.colEdit.freeze', text: 'Keep the product and its actions in view while scrolling sideways'}) +
            C.check({model: 'vm.colEdit.widths', text: 'Keep the widths I dragged'}) + `</div></div>` +
            `<p class="ah-muted">Saved in this browser. The product column and the actions are always shown.</p></div>`,

        saveView: () =>
            `<form name="vm.viewForm" class="ah-cols" novalidate>` +
            C.text({model: 'vm.newView.name', name: 'viewName', label: 'Name', max: 40, required: true}) +
            `<div class="ah-checklist">` + C.check({model: 'vm.newView.home', text: 'Open the page with this view'}) + `</div>` +
            `<p class="ah-muted">Keeps {{ vm.applied.length }} filters: {{ vm.appliedText() }}.</p></form>`,

        importer: () =>
            `<div class="ah-import"><div class="ah-import__src"><div class="ah-box"><div class="ah-box__head"><h4>1. The rows</h4>` +
            `<p>A CSV file as Export writes it (its first column is the row id), or the same text pasted here.</p></div>` +
            `<label class="ah-file"><input type="file" accept=".csv,text/csv" ah-file="vm.readFile($file)"><span>Choose a CSV file…</span></label>` +
            C.textarea({model: 'vm.imp.text', label: 'Or paste the rows', rows: 6, max: 2000000, placeholder: 'Row id,Product,…'}) +
            `<div class="ah-import__go">` + btn({text: 'Read the rows', icon: 'search', click: 'vm.readImport()', disabled: '!vm.imp.text'}) +
            `<span class="ah-muted">{{ vm.imp.file }}</span></div></div></div>` +
            `<div class="ah-box" ng-if="vm.imp.rows"><div class="ah-box__head"><h4>2. What is in it</h4><p><b>{{ vm.imp.valid | number }}</b> rows to save · ` +
            `<span ng-class="{'ah-warn-text': vm.imp.bad}">{{ vm.imp.bad | number }} with a problem</span> · {{ vm.imp.unknown | number }} not on this page (saved, not shown)</p></div>` +
            `<div class="ah-mini-scroll"><table class="ah-mini ah-mini--wide"><thead><tr><th class="ah-num">Line</th><th class="ah-num">Row id</th><th>Product</th><th>Store</th>` +
            `<th class="ah-num">Price</th><th class="ah-num">Limit</th><th class="ah-num">Stock</th><th>Track</th><th>Active</th><th>Check</th></tr></thead><tbody>` +
            `<tr ng-repeat="r in vm.imp.rows | limitTo: vm.imp.list.size : (vm.imp.list.page - 1) * vm.imp.list.size track by r.line" ng-class="{'is-bad': r.problem}">` +
            `<td class="ah-num">{{ r.line }}</td><td class="ah-num">{{ r.id }}</td><td>{{ r.product }}</td><td>{{ r.store }}</td><td class="ah-num">{{ r.price }}</td>` +
            `<td class="ah-num">{{ r.limit }}</td><td class="ah-num">{{ r.stock }}</td><td>{{ r.track ? 'Yes' : 'No' }}</td><td>{{ r.active ? 'Yes' : 'No' }}</td>` +
            `<td>{{ r.problem || 'OK' }}</td></tr></tbody></table></div>` +
            `<div class="ah-mini-pager" ng-if="vm.imp.rows.length > vm.imp.list.size">` + listPager('vm.imp.list') + `</div></div>` +
            `<div class="ah-progress" ng-if="vm.imp.progress"><span class="ah-mount__bar"><i ng-style="{width: (vm.imp.progress.done / vm.imp.progress.total * 100) + '%'}"></i></span>` +
            `{{ vm.imp.progress.text }}</div></div>`,

        importFoot: () =>
            `<div class="ah-dlg-foot"><span class="ah-dlg-foot__left ah-muted">Only the rows without a problem are saved.</span><span class="ah-dlg-foot__right">` +
            btn({text: 'Close', click: 'vm.imp.open = false', disabled: 'vm.imp.saving'}) +
            btn({text: 'Save {{ vm.imp.valid | number }} rows', icon: 'upload', variant: 'solid', intent: 'brand', click: 'vm.saveImport()',
                disabled: '!vm.imp.valid || vm.imp.saving', loadingText: 'Saving…', doneText: 'Saved'}) + `</span></div>`,

        checks: () =>
            `<div class="ah-valid"><div class="ah-valid__sum"><span ng-repeat="k in vm.val.kinds track by k.key" class="ah-valid__kind" ng-class="'is-' + k.level">` +
            `<b>{{ k.count | number }}</b> {{ k.text }}</span><span class="ah-muted">{{ vm.val.checked | number }} rows checked in {{ vm.val.ms }} ms</span></div>` +
            `<p class="ah-muted" ng-if="!vm.val.list.length">Every loaded row passes.</p>` +
            `<div class="ah-mini-scroll" ng-if="vm.val.list.length"><table class="ah-mini ah-mini--wide"><thead><tr><th>Product</th><th>SKU</th><th>Store</th><th>Problem</th><th></th></tr></thead>` +
            `<tbody><tr ng-repeat="r in vm.val.list | limitTo: vm.val.pager.size : (vm.val.pager.page - 1) * vm.val.pager.size track by $index" ng-class="'is-' + r.level">` +
            `<td>{{ r.product.code }}</td><td class="ah-mono">{{ r.sku.code }}</td><td>{{ r.item.storeName }}</td><td>{{ r.text }}</td><td>` +
            btn({text: 'Go to the row', size: 'sm', variant: 'ghost', icon: 'expand', iconEnd: true, click: 'vm.goToRow(r)'}) + `</td></tr></tbody></table></div>` +
            `<div class="ah-mini-pager" ng-if="vm.val.list.length > vm.val.pager.size">` + listPager('vm.val.pager') + `</div></div>`,

        log: () =>
            `<div class="ah-log"><div class="ah-box__tools">` +
            C.select({model: 'vm.logView.kind', options: 'vm.logKinds', aria: 'Kind', placeholder: 'Every kind', clearable: true}) +
            C.text({model: 'vm.logView.query', aria: 'Find in the log', placeholder: 'Find in the log', clearable: true}) +
            btn({text: 'Clear the log', icon: 'delete', variant: 'ghost', size: 'sm', click: 'vm.clearLog()', disabled: '!vm.log.length'}) + `</div>` +
            `<ol class="ah-timeline"><li ng-repeat="h in vm.log | filter: (vm.logView.kind ? {kind: vm.logView.kind} : undefined) | filter: vm.logView.query | limitTo: 300 track by h.id">` +
            `<span class="ah-timeline__dot" ng-class="'is-' + h.kind"></span><div><b>{{ h.title }}</b><span>{{ h.text }}</span></div><time>{{ h.at | date: 'HH:mm:ss' }}</time></li></ol>` +
            `<p class="ah-muted" ng-if="!vm.log.length">Nothing yet: loads, saves, imports and batch edits show here.</p></div>`,

        keys: () =>
            `<table class="ah-mini ah-keys"><tbody><tr ng-repeat="k in vm.keyList track by k.keys"><td><kbd ng-repeat="x in k.keys.split('+') track by $index">{{ x }}</kbd></td>` +
            `<td>{{ k.text }}</td></tr></tbody></table>`
    };

    window.AH.TEMPLATES = TEMPLATES;
})();
