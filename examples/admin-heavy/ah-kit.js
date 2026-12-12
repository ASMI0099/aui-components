// The heavy admin page's controls and directives (window.AH): each control is written once and built from aui-*
// components or native controls, as the address asks:
//   ?kit=aui (default)  every control an aui-* component
//   ?kit=native         every control a native one
//   ?kit=input | checkbox | button | select | date | status
//                       native, with that one family as aui-* (select: aui-select, aui-tree-select, aui-pagination;
//                       status: aui-tag, aui-status; button: aui-button, aui-popover)
// The dialogs themselves (aui-modal, AuiMessageBox, AuiMessage) are the same in every kit; the fields in them follow it.
(function () {
    'use strict';

    const query = new URLSearchParams(location.search);
    const FAMILIES = ['input', 'checkbox', 'button', 'select', 'date', 'status'];
    const KITS = ['aui', 'native'].concat(FAMILIES);
    const KIT = KITS.indexOf(query.get('kit')) !== -1 ? query.get('kit') : 'aui';
    /** Whether a family is built from aui-* components in this kit. */
    const aui = family => KIT === 'aui' || KIT === family;

    const attr = (name, value) => (value === undefined || value === null || value === false ? '' : value === true ? ' ' + name : ' ' + name + '="' + value + '"');
    /** A field with its label (the filter panel, the dialogs); a table cell passes no label. */
    const field = (label, control, wide) => (label ? '<div class="ex-form__field' + (wide ? ' ah-wide' : '') + '">' + control + '</div>' : control);
    const nativeLabel = (label, control, wide) => (label ? '<label class="ah-native' + (wide ? ' ah-wide' : '') + '"><span class="ah-native__label">' + label + '</span>' +
        control + '</label>' : control);
    /** A native button's icon: the family's drawing (as an icon font would give it). */
    const nativeIcon = name => (name ? '<span class="ah-ico" ah-ico="' + name + '"></span>' : '');
    const style = o => (o.plain ? '' : ' input-style-type="form"');

    const C = {
        /** o: model, name, label (shown) or aria (cell), placeholder, max, required, clearable, change, disabled, wide */
        text(o) {
            if (aui('input')) {
                return field(o.label, '<aui-input' + style(o) + ' ng-model="' + o.model + '"' + attr('name', o.name) +
                    (o.label ? ' show-label label-text="' + o.label + '"' : attr('aria-label', o.aria)) + attr('placeholder', o.placeholder) +
                    attr('value-max-length', o.max) + attr('required', o.required) + attr('clearable', o.clearable) + attr('show-errors', o.required) +
                    attr('on-change', o.change) + attr('disabled', o.disabled) + '></aui-input>', o.wide);
            }
            return nativeLabel(o.label, '<input type="text" class="ah-in" ng-model="' + o.model + '"' + attr('name', o.name) +
                attr('aria-label', o.label ? null : o.aria) + attr('placeholder', o.placeholder) + attr('maxlength', o.max) +
                attr('required', o.required) + attr('ng-change', o.change) + attr('ng-disabled', o.disabled) + '>', o.wide);
        },
        /** A number: o.min, o.precision (2: money; 0: whole numbers), o.prefix, o.suffix, o.required, o.ngRequired, o.plain, ... */
        number(o) {
            if (aui('input')) {
                return field(o.label, '<aui-input' + style(o) + ' input-type="number" inputmode="' + (o.precision ? 'decimal' : 'numeric') + '"' +
                    ' ng-model="' + o.model + '"' + attr('name', o.name) + (o.label ? ' show-label label-text="' + o.label + '"' : attr('aria-label', o.aria)) +
                    attr('min', o.min) + attr('max', o.max) + ' precision="' + (o.precision || 0) + '"' + attr('prefix-text', o.prefix) + attr('suffix-text', o.suffix) +
                    attr('placeholder', o.placeholder) + attr('required', o.required) + attr('ng-required', o.ngRequired) +
                    attr('show-errors', !!o.label && !!(o.required || o.ngRequired)) +
                    attr('on-change', o.change) + attr('disabled', o.disabled) + '></aui-input>', o.wide);
            }
            const input = '<input type="number" class="ah-in" step="' + (o.precision ? Math.pow(10, -o.precision) : 1) + '" ng-model="' + o.model + '"' +
                attr('name', o.name) + attr('aria-label', o.label ? null : o.aria) + attr('min', o.min) + attr('max', o.max) + attr('placeholder', o.placeholder) +
                attr('required', o.required) + attr('ng-required', o.ngRequired) + attr('ng-change', o.change) + attr('ng-disabled', o.disabled) + '>';
            const boxed = o.prefix || o.suffix ? '<span class="ah-affix">' + (o.prefix ? '<span class="ah-affix__text">' + o.prefix + '</span>' : '') + input +
                (o.suffix ? '<span class="ah-affix__text">' + o.suffix + '</span>' : '') + '</span>' : input;
            return nativeLabel(o.label, boxed, o.wide);
        },
        textarea(o) {
            if (aui('input')) {
                return field(o.label, '<aui-textarea ng-model="' + o.model + '" show-label label-text="' + o.label + '" rows="' + (o.rows || 3) + '"' +
                    attr('value-max-length', o.max) + attr('placeholder', o.placeholder) + ' show-count></aui-textarea>', true);
            }
            return nativeLabel(o.label, '<textarea class="ah-in" rows="' + (o.rows || 3) + '" ng-model="' + o.model + '"' + attr('maxlength', o.max) +
                attr('placeholder', o.placeholder) + '></textarea>', true);
        },
        /** o: model, text (shown beside the box) or aria (a bare box), change, disabled, indeterminate */
        check(o) {
            if (aui('checkbox')) {
                return '<aui-checkbox ng-model="' + o.model + '"' + attr('label', o.text) + attr('aria-label', o.aria) + attr('on-change', o.change) +
                    attr('disabled', o.disabled) + attr('indeterminate', o.indeterminate) + attr('size', o.size) + '></aui-checkbox>';
            }
            const box = '<input type="checkbox" ng-model="' + o.model + '"' + attr('aria-label', o.aria) + attr('ng-change', o.change) +
                attr('ng-disabled', o.disabled) + attr('ah-indeterminate', o.indeterminate) + '>';
            return o.text ? '<label class="ah-check">' + box + '<span>' + o.text + '</span></label>' : box;
        },
        /**
         * o: text (markup; none: an icon alone, named by o.aria), click, variant, intent, size, icon, iconEnd, doneText,
         * loadingText, loading, disabled, expanded (an expression), controls, expandIcon, aria, title, copy (a text to
         * copy; copyFrom: the same as an expression, for the native button), block
         */
        button(o) {
            if (aui('button')) {
                return '<aui-button' + attr('size', o.size) + attr('variant', o.variant || 'outline') + attr('intent', o.intent || (o.variant ? null : 'neutral')) +
                    (o.click ? ' on-click="' + o.click + '"' : '') +
                    attr('icon', o.icon) + attr('icon-position', o.iconEnd ? 'end' : null) + attr('aria-label', o.aria) + attr('title', o.title) +
                    attr('done-text', o.doneText) + attr('loading-text', o.loadingText) + attr('loading', o.loading) + attr('disabled', o.disabled) +
                    attr('expanded', o.expanded) + attr('controls', o.controls) + attr('expand-icon', o.expandIcon) + attr('copy-text', o.copy) +
                    attr('block', o.block ? 'true' : null) + attr('class', o.cls) + '>' + (o.text || '') + '</aui-button>';
            }
            const look = 'ah-btn' + (o.size === 'sm' ? ' ah-btn--sm' : '') + (o.variant === 'solid' ? ' ah-btn--solid' : '') +
                (o.variant === 'ghost' ? ' ah-btn--ghost' : '') + (o.variant === 'link' ? ' ah-btn--link' : '') + (o.intent === 'danger' ? ' ah-btn--danger' : '') +
                (o.block ? ' ah-btn--block' : '') + (o.text ? '' : ' ah-btn--icon') + (o.cls ? ' ' + o.cls : '');
            const click = o.copyFrom ? 'vm.copy(' + o.copyFrom + ')' : o.click;
            const disabled = o.loading ? '(' + (o.disabled || 'false') + ') || (' + o.loading + ')' : o.disabled;
            return '<button type="button" class="' + look + '"' + (click ? ' ng-click="' + click + '"' : '') + attr('ng-disabled', disabled) +
                attr('aria-label', o.aria) + attr('title', o.title || (o.text ? null : o.aria)) +
                (o.expanded ? ' aria-expanded="{{ !!(' + o.expanded + ') }}"' : '') + attr('aria-controls', o.controls) + '>' +
                (o.expanded ? (o.expandIcon === 'plus' ? '<span class="ah-plus" aria-hidden="true"></span>' : '<span class="ah-chevron" aria-hidden="true"></span>') : '') +
                (o.iconEnd ? '' : nativeIcon(o.icon)) + (o.text ? '<span>' + o.text + '</span>' : '') + (o.iconEnd ? nativeIcon(o.icon) : '') + '</button>';
        },
        /** Plain options: o.model, o.options (an expression of {value, label}), o.label or o.aria, o.placeholder, o.clearable, o.multiple */
        select(o) {
            if (aui('select')) {
                return field(o.label, '<aui-select' + style(o) + attr('group-width', o.groupWidth) + ' ng-model="' + o.model + '" options="' + o.options + '"' +
                    ' label-field="label" value-field="value"' + (o.label ? ' show-label label-text="' + o.label + '"' : attr('aria-label', o.aria)) +
                    attr('multiple', o.multiple) + (o.multiple ? ' max-tag-count="responsive"' : '') + attr('filterable', o.filterable) +
                    attr('placeholder', o.placeholder) + attr('clearable', o.clearable) + attr('on-change', o.change) + attr('disabled', o.disabled) + '></aui-select>', o.wide);
            }
            return nativeLabel(o.label, '<select class="ah-in' + (o.multiple ? ' ah-multi' : '') + '" ng-model="' + o.model + '"' + attr('multiple', o.multiple) +
                ' ng-options="x.value as x.label for x in ' + o.options + '"' + attr('aria-label', o.label ? null : o.aria) + attr('ng-change', o.change) +
                attr('ng-disabled', o.disabled) + '>' + (o.placeholder && !o.multiple ? '<option value="">' + o.placeholder + '</option>' : '') + '</select>', o.wide);
        },
        /** The stores, several: aui-select loads them page by page from the server; the native list has them all. */
        stores(o) {
            if (aui('select')) {
                return field(o.label, '<aui-select input-style-type="form" ng-model="' + o.model + '" multiple show-label label-text="' + o.label + '"' +
                    ' load-options="vm.loadStores($request)" page-size="20" lookup-enabled label-field="name" value-field="id"' +
                    ' max-tag-count="responsive" placeholder="' + o.placeholder + '" clearable></aui-select>');
            }
            return nativeLabel(o.label, '<select class="ah-in ah-multi" multiple ng-model="' + o.model + '"' +
                ' ng-options="s.id as s.name for s in vm.lists.stores"></select>');
        },
        /** A category: aui-tree-select over the whole tree (remote); the native list holds the first three levels. */
        category(o) {
            if (aui('select')) {
                return field(o.label, '<aui-tree-select input-style-type="form" ng-model="' + o.model + '" show-label label-text="' + o.label + '"' +
                    ' load-options="vm.loadCategories($request)" lookup-enabled label-field="name" value-field="id" parent-field="parentId"' +
                    attr('multiple', o.multiple) + (o.multiple ? ' value-strategy="parent" max-tag-count="responsive"' : '') +
                    ' placeholder="' + o.placeholder + '" clearable></aui-tree-select>');
            }
            return nativeLabel(o.label, '<select class="ah-in" ng-model="' + o.model + '" ng-options="c.id as c.label for c in vm.lists.categories">' +
                '<option value="">' + o.placeholder + '</option></select>');
        },
        /** A range of days: o.start, o.end (aui: 'YYYY-MM-DD' texts; native: Date objects) */
        dateRange(o) {
            if (aui('date')) {
                return field(o.label, '<aui-date-picker type="daterange" show-label label-text="' + o.label + '" start-model="' + o.start + '"' +
                    ' end-model="' + o.end + '" shortcuts clearable></aui-date-picker>', o.wide);
            }
            return nativeLabel(o.label, '<span class="ah-range"><input type="date" class="ah-in" ng-model="' + o.start + '" aria-label="From">' +
                '<span aria-hidden="true">-</span><input type="date" class="ah-in" ng-model="' + o.end + '" aria-label="To"></span>', o.wide);
        },
        /** One day: o.model ('YYYY-MM-DD' for aui, a Date for native), o.label or o.aria, o.placeholder, o.change, o.disabled */
        date(o) {
            if (aui('date')) {
                return field(o.label, '<aui-date-picker' + style(o) + ' ng-model="' + o.model + '"' + (o.label ? ' show-label label-text="' + o.label + '"' : attr('aria-label', o.aria)) +
                    attr('placeholder', o.placeholder) + attr('on-change', o.change) + attr('disabled', o.disabled) + ' clearable></aui-date-picker>');
            }
            return nativeLabel(o.label, '<input type="date" class="ah-in" ng-model="' + o.model + '"' + attr('aria-label', o.label ? null : o.aria) +
                attr('ng-change', o.change) + attr('ng-disabled', o.disabled) + '>');
        },
        dateTime(o) {
            if (aui('date')) {
                return field(o.label, '<aui-date-picker type="datetime" show-label label-text="' + o.label + '" ng-model="' + o.model + '" clearable></aui-date-picker>');
            }
            return nativeLabel(o.label, '<input type="datetime-local" class="ah-in" ng-model="' + o.model + '">');
        },
        time(o) {
            if (aui('date')) {
                return field(o.label, '<aui-time-picker ng-model="' + o.model + '" format="HH:mm" value-format="HH:mm" minute-step="15" show-label label-text="' +
                    o.label + '" clearable></aui-time-picker>');
            }
            return nativeLabel(o.label, '<input type="time" class="ah-in" step="900" ng-model="' + o.model + '">');
        },
        /** A tag whose words and tone follow a value: o.on, o.yes, o.no; or o.text with o.intent (expressions in {{ }}) */
        tag(o) {
            const text = o.text || '{{ ' + o.on + ' ? \'' + o.yes + '\' : \'' + o.no + '\' }}';
            const intent = o.intent || '{{ ' + o.on + ' ? \'success\' : \'neutral\' }}';
            if (aui('status')) return '<aui-tag size="' + (o.size || 'sm') + '" intent="' + intent + '">' + text + '</aui-tag>';
            return '<span class="ah-tag ah-tag--' + intent + '">' + text + '</span>';
        },
        /** A row of short tags from a list: o.list (an expression), at most o.max shown, then +N */
        tags(o) {
            const more = '<span class="ah-more-count" ng-if="' + o.list + '.length > ' + o.max + '">+{{ ' + o.list + '.length - ' + o.max + ' }}</span>';
            if (aui('status')) {
                return '<span class="ah-tagrow"><aui-tag size="sm" ng-repeat="t in ' + o.list + ' | limitTo: ' + o.max + ' track by $index">{{ t }}</aui-tag>' + more + '</span>';
            }
            return '<span class="ah-tagrow"><span class="ah-tag" ng-repeat="t in ' + o.list + ' | limitTo: ' + o.max + ' track by $index">{{ t }}</span>' + more + '</span>';
        },
        status(state) {
            if (aui('status')) return '<aui-status state="' + state + '" size="sm" aria-live="off"></aui-status>';
            return '<span class="ah-state" ng-class="\'is-\' + ' + state + '">{{ vm.stateText[' + state + '] }}</span>';
        },
        pager() {
            if (aui('select')) {
                return '<aui-pagination current-page="vm.page" page-size="vm.size" total="vm.total" page-size-items="vm.sizes" max-page-size="10000" total-text="range"' +
                    ' loading="vm.loading" on-change="vm.go($page, $pageSize)" size="sm"></aui-pagination>';
            }
            return '<span class="ah-pager"><span>{{ vm.rangeText() }}</span>' +
                '<button type="button" class="ah-btn ah-btn--sm" ng-click="vm.go(vm.page - 1, vm.size)" ng-disabled="vm.page <= 1 || vm.loading">Previous</button>' +
                '<span>Page {{ vm.page }} of {{ vm.pages() }}</span>' +
                '<button type="button" class="ah-btn ah-btn--sm" ng-click="vm.go(vm.page + 1, vm.size)" ng-disabled="vm.page >= vm.pages() || vm.loading">Next</button>' +
                '<select class="ah-in ah-in--sm" ng-model="vm.size" ng-options="n as (n | number) + \' / page\' for n in vm.sizes" ng-change="vm.go(1, vm.size)" aria-label="Products per page"></select></span>';
        },
        /** A menu of actions behind an icon (o.aria names it; o.open: its open state, o.items: buttons). aui: aui-popover; native: a <details>. */
        menu(o) {
            const list = '<div class="ah-menu" role="group" aria-label="' + o.aria + '">' + o.items + '</div>';
            if (aui('button')) {
                // with a text: a button of the toolbar's look (its own trigger); without: the popover's icon
                const trigger = o.text ? '<popover-trigger>' + C.button({text: o.aria + (o.badge || ''), icon: o.icon, size: o.size}) + '</popover-trigger>' : '';
                return '<aui-popover trigger-icon="' + (o.icon || 'more') + '" trigger-text="' + o.aria + '" show-trigger-text="false"' +
                    ' placement="' + (o.placement || 'bottom-end') + '" width="' + (o.width || 240) + '" content-padding="none" is-open="' + o.open + '">' +
                    trigger + '<popover-content>' + list + '</popover-content><popover-footer></popover-footer></aui-popover>';
            }
            return '<details class="ah-more" ah-details-open="' + o.open + '"><summary class="ah-btn' + (o.text ? '' : ' ah-btn--sm ah-btn--ghost ah-btn--icon') + '"' +
                ' aria-label="' + o.aria + '" title="' + o.aria + '">' + nativeIcon(o.icon || 'more') + (o.text ? '<span>' + o.aria + '</span>' : '') + '</summary>' +
                list + '</details>';
        },
        /** A note behind an info icon (hover or press it): aui-popover; native: the icon with a title. */
        help(text, name) {
            if (aui('button')) {
                return '<aui-popover trigger-icon="info" trigger-text="' + name + '" show-trigger-text="false" trigger-on="hover" placement="bottom" width="280">' +
                    '<popover-content>' + text + '</popover-content><popover-footer></popover-footer></aui-popover>';
            }
            return '<span class="ah-help" role="img" aria-label="' + name + ': ' + text + '" title="' + text + '">' + nativeIcon('info') + '</span>';
        },
        /** The filters the list was loaded with, each one removable, and Clear all: aui-tag-group; native: chips. */
        applied() {
            if (aui('status')) {
                return '<aui-tag-group max="3" size="sm" aria-label="Applied filters" on-clear="vm.reset()">' +
                    '<aui-tag ng-repeat="c in vm.applied track by c.key" size="sm" closable on-close="vm.dropFilter(c)">{{ c.text }}</aui-tag></aui-tag-group>';
            }
            return '<span class="ah-chips" role="group" aria-label="Applied filters"><span class="ah-chip" ng-repeat="c in vm.applied | limitTo: 3 track by c.key">{{ c.text }}' +
                '<button type="button" class="ah-chip__x" aria-label="Remove {{ c.text }}" ng-click="vm.dropFilter(c)">×</button></span>' +
                '<span class="ah-chip" ng-if="vm.applied.length > 3">+{{ vm.applied.length - 3 }} more</span>' +
                '<button type="button" class="ah-btn ah-btn--sm ah-btn--ghost" ng-click="vm.reset()">Clear all</button></span>';
        },
        /** Joined controls under one label (o.label, o.id, o.inner): aui-field-group (its parts all aui-*); otherwise a row of them. */
        group(o) {
            if (aui('input') && aui('select')) {
                return '<div class="ex-form__field' + (o.wide ? ' ah-wide' : '') + '"><span class="ah-group-label" id="' + o.id + '">' + o.label + '</span>' +
                    '<aui-field-group aria-labelledby="' + o.id + '">' + o.inner + '</aui-field-group></div>';
            }
            return '<div class="ah-native' + (o.wide ? ' ah-wide' : '') + '" role="group" aria-labelledby="' + o.id + '"><span class="ah-native__label" id="' + o.id + '">' +
                o.label + '</span><div class="ah-joined">' + o.inner + '</div></div>';
        },
        /** A range of numbers in one box: its name, From, To (aui-field-group with a leading text). o.min, o.max: models; o.unit */
        range(o) {
            const num = (model, place) => (aui('input')
                ? '<aui-input input-type="number" inputmode="decimal" ng-model="' + model + '" placeholder="' + place + '" aria-label="' + o.label + ': ' + place.toLowerCase() + '"' +
                    attr(o.unit === '$' ? 'prefix-text' : 'suffix-text', o.unit) + '></aui-input>'
                : '<input type="number" class="ah-in" step="any" ng-model="' + model + '" placeholder="' + place + '" aria-label="' + o.label + ': ' + place.toLowerCase() + '">');
            if (aui('input')) {
                return '<div class="ex-form__field"><aui-field-group aria-label="' + o.label + '"><span class="aui-field-group__text ah-range-name">' + o.label + '</span>' +
                    num(o.min, 'From') + '<span class="aui-field-group__text">-</span>' + num(o.max, 'To') + '</aui-field-group></div>';
            }
            return '<div class="ah-native ah-native--inline" role="group" aria-label="' + o.label + '"><span class="ah-native__label">' + o.label + (o.unit ? ' (' + o.unit + ')' : '') +
                '</span><div class="ah-joined">' + num(o.min, 'From') + num(o.max, 'To') + '</div></div>';
        },
        /** Several of a short list as boxes (o.model: the chosen values, o.options: {id, name}), with Select all. */
        checks(o) {
            if (aui('checkbox')) {
                return '<div class="ex-form__field ah-wide"><span class="ah-group-label">' + o.label + '</span>' +
                    '<aui-checkbox-group aria-label="' + o.label + '" name="' + o.name + '" ng-model="' + o.model + '" options="' + o.options + '"' +
                    ' label-field="name" value-field="id" show-select-all="true"' + attr('min', o.min) + ' show-errors="true" layout="grid" columns="' + (o.columns || 3) + '"' +
                    ' container-border="true"' + attr('on-change', o.change) + '></aui-checkbox-group></div>';
            }
            return '<div class="ah-native ah-wide" role="group" aria-label="' + o.label + '"><span class="ah-native__label">' + o.label + '</span>' +
                '<div class="ah-checks" style="--ah-cols: ' + (o.columns || 3) + '"><label class="ah-check"><input type="checkbox" ng-checked="vm.allOf(' + o.model + ', ' + o.options + ')"' +
                ' ng-click="' + o.model + ' = vm.flipAll(' + o.model + ', ' + o.options + ')' + (o.change ? '; ' + o.change : '') + '"><span>Select all</span></label>' +
                '<label class="ah-check" ng-repeat="x in ' + o.options + ' track by x.id"><input type="checkbox" ng-checked="' + o.model + '.indexOf(x.id) !== -1"' +
                ' ng-click="vm.flip(' + o.model + ', x.id)' + (o.change ? '; ' + o.change : '') + '"><span>{{ x.name }}</span></label></div></div>';
        }
    };

    window.angular.module('auiExamples')
        /** Compiles one of the page's templates (window.AH.TEMPLATES, built for the kit) into the element. */
        .directive('ahTemplate', ['$compile', function ($compile) {
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    element.html(window.AH.TEMPLATES[attrs.ahTemplate]());
                    $compile(element.contents())(scope);
                }
            };
        }])
        /** A native button's icon: the family's drawing. */
        .directive('ahIco', ['auiIcons', function (icons) {
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    const svg = icons.draw(attrs.ahIco, 'ah-ico__svg');
                    if (typeof svg === 'string') element[0].innerHTML = svg;
                    else element[0].appendChild(svg);
                }
            };
        }])
        /** A native menu's open state, both ways (a <details>); a press outside it, or Escape, closes it. */
        .directive('ahDetailsOpen', ['$parse', function ($parse) {
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    const get = $parse(attrs.ahDetailsOpen);
                    const el = element[0];
                    scope.$watch(get, function (open) { el.open = !!open; });
                    el.addEventListener('toggle', function () {
                        if (!!get(scope) !== el.open) scope.$apply(() => get.assign(scope, el.open));
                    });
                    const outside = function (e) {
                        if (el.open && (e.type === 'keydown' ? e.key === 'Escape' : !el.contains(e.target))) el.open = false;
                    };
                    document.addEventListener('pointerdown', outside, true);
                    document.addEventListener('keydown', outside, true);
                    scope.$on('$destroy', function () {
                        document.removeEventListener('pointerdown', outside, true);
                        document.removeEventListener('keydown', outside, true);
                    });
                }
            };
        }])
        /** A native checkbox's mixed look. */
        .directive('ahIndeterminate', function () {
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    scope.$watch(attrs.ahIndeterminate, function (value) { element[0].indeterminate = !!value; });
                }
            };
        })
        /**
         * ah-collapse="group": the container of a group's rows (a product's SKUs, a SKU's stores, the filter panel's
         * fields), opened and closed by animating its height and opacity, as the platform's page does: the rows are a
         * table inside one container, and only the container moves. The group's flags: open (the container exists while
         * true, ng-if), closing (true: it goes to 0, then ah-collapse-done runs with $phase 'closed' and the page removes
         * it; false again: it turns back from where it is), instant (opened without motion: Expand all). An opening that
         * has settled runs ah-collapse-done with $phase 'opened'. ah-collapse-size: its height guess while it is out of
         * view and not drawn (content-visibility, see the CSS). No motion with prefers-reduced-motion.
         */
        .directive('ahCollapse', ['$parse', function ($parse) {
            const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
            // a longer way takes longer: 180-360 ms
            const duration = px => Math.round(Math.min(360, Math.max(180, 160 + px * 0.12)));
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    const el = element[0];
                    const group = scope.$eval(attrs.ahCollapse);
                    if (attrs.ahCollapseSize) el.style.setProperty('--ah-size', scope.$eval(attrs.ahCollapseSize) + 'px');
                    const done = $parse(attrs.ahCollapseDone);
                    const still = () => !!(reduced && reduced.matches);
                    let phase = '';
                    let timer = 0;
                    let raf = 0;

                    function stop() {
                        cancelAnimationFrame(raf);
                        clearTimeout(timer);
                        raf = 0;
                        timer = 0;
                    }
                    /** The motion has ended: at rest (its own height), or closed (the page removes it). */
                    function settle(inDigest) {
                        const was = phase;
                        stop();
                        phase = '';
                        el.classList.remove('is-moving');
                        el.style.transition = '';
                        el.style.opacity = '';
                        if (was === 'opening') {
                            el.style.height = '';
                            done(scope, {$phase: 'opened'});
                        } else if (was === 'closing') {
                            if (inDigest) done(scope, {$phase: 'closed'});
                            else scope.$apply(() => done(scope, {$phase: 'closed'}));
                        }
                    }
                    /** From the height it has now (at rest or moving) to its content's height, or to 0. */
                    function run(opening) {
                        const from = el.getBoundingClientRect().height;
                        const to = opening ? el.scrollHeight : 0;
                        const ms = duration(Math.abs(to - from));
                        el.style.transition = 'none';
                        el.style.height = from + 'px';
                        void el.offsetHeight;
                        el.style.transition = 'height ' + ms + 'ms ' + (opening ? 'cubic-bezier(0.2, 0, 0, 1)' : 'cubic-bezier(0.4, 0, 1, 1)') +
                            ', opacity ' + Math.round(ms * (opening ? 0.8 : 0.6)) + 'ms ' + (opening ? 'ease-out' : 'ease-in');
                        el.style.height = to + 'px';
                        el.style.opacity = opening ? '1' : '0';
                        timer = setTimeout(() => settle(false), ms + 80);
                    }
                    function open(fromZero) {
                        stop();
                        phase = 'opening';
                        if (still()) return settle(true);
                        el.classList.add('is-moving');
                        if (!fromZero) return run(true);
                        el.style.height = '0px';
                        el.style.opacity = '0';
                        raf = requestAnimationFrame(function () {
                            raf = 0;
                            run(true);
                        });
                    }
                    function close() {
                        stop();
                        phase = 'closing';
                        if (still()) return settle(true);
                        el.classList.add('is-moving');
                        run(false);
                    }
                    function ended(e) {
                        if (e.target === el && e.propertyName === 'height' && phase) settle(false);
                    }

                    el.addEventListener('transitionend', ended);
                    if (group.instant) group.instant = false;
                    else open(true);
                    scope.$watch(() => group.closing, function (closing, was) {
                        if (closing === was) return;
                        if (closing) close();
                        else open(false);
                    });
                    scope.$on('$destroy', function () {
                        stop();
                        el.removeEventListener('transitionend', ended);
                    });
                }
            };
        }])
        /** ah-highlight="text" ah-highlight-word="word": the text, the word marked wherever it occurs (any case). */
        .directive('ahHighlight', function () {
            const escape = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    scope.$watchGroup([attrs.ahHighlight, attrs.ahHighlightWord], function (values) {
                        const text = values[0] == null ? '' : String(values[0]);
                        const word = values[1] ? String(values[1]).trim() : '';
                        if (!word) {
                            element[0].textContent = text;
                            return;
                        }
                        const lower = text.toLowerCase();
                        const w = word.toLowerCase();
                        let html = '';
                        let at = 0;
                        for (let i = lower.indexOf(w); i !== -1; i = lower.indexOf(w, at)) {
                            html += escape(text.slice(at, i)) + '<mark>' + escape(text.slice(i, i + w.length)) + '</mark>';
                            at = i + w.length;
                        }
                        element[0].innerHTML = html + escape(text.slice(at));
                    });
                }
            };
        })
        /**
         * ah-resize="key": a drag handle at a header cell's right edge; the column's width follows the pointer (60px
         * at least) and is reported to ah-resize-done(key, width). A double click gives the width back.
         */
        .directive('ahResize', ['$parse', function ($parse) {
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    const handle = element[0];
                    const cell = handle.parentElement;
                    const report = $parse(attrs.ahResizeDone);
                    handle.addEventListener('pointerdown', function (e) {
                        e.preventDefault();
                        e.stopPropagation();
                        const start = e.clientX;
                        const width = cell.getBoundingClientRect().width;
                        const table = cell.closest('table');
                        const tableWidth = table ? table.getBoundingClientRect().width : 0;
                        handle.setPointerCapture(e.pointerId);
                        handle.classList.add('is-dragging');
                        const move = function (ev) {
                            const w = Math.max(60, Math.round(width + ev.clientX - start));
                            cell.style.width = w + 'px';
                            if (table) table.style.width = Math.round(tableWidth + w - width) + 'px';
                        };
                        const up = function () {
                            handle.removeEventListener('pointermove', move);
                            handle.removeEventListener('pointerup', up);
                            handle.classList.remove('is-dragging');
                            const w = Math.round(cell.getBoundingClientRect().width);
                            scope.$apply(() => report(scope, {$key: attrs.ahResize, $width: w}));
                        };
                        handle.addEventListener('pointermove', move);
                        handle.addEventListener('pointerup', up);
                    });
                    handle.addEventListener('dblclick', function () {
                        cell.style.width = '';
                        scope.$apply(() => report(scope, {$key: attrs.ahResize, $width: null}));
                    });
                }
            };
        }])
        /**
         * ah-chart="series" (a list of {code, spec, points: 365 prices, hidden}): a line per series over the last year,
         * drawn as SVG, with a crosshair and the day's prices following the pointer (no digest while it moves).
         */
        .directive('ahChart', function () {
            const NS = 'http://www.w3.org/2000/svg';
            const COLORS = ['#0d6efd', '#16a34a', '#dc2626', '#9333ea', '#ea580c', '#0891b2', '#ca8a04', '#db2777', '#4b5563', '#65a30d', '#7c3aed', '#0f766e', '#b45309'];
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    const box = element[0];
                    const W = 960;
                    const H = 320;
                    const P = {l: 56, r: 16, t: 16, b: 28};
                    let series = [];
                    let lo = 0;
                    let hi = 1;
                    const svg = document.createElementNS(NS, 'svg');
                    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
                    svg.setAttribute('class', 'ah-chart__svg');
                    svg.setAttribute('role', 'img');
                    box.appendChild(svg);
                    const tip = document.createElement('div');
                    tip.className = 'ah-chart__tip';
                    tip.hidden = true;
                    box.appendChild(tip);
                    const x = d => P.l + d * (W - P.l - P.r) / 364;
                    const y = v => H - P.b - (v - lo) / (hi - lo || 1) * (H - P.t - P.b);
                    const el = (name, a) => {
                        const n = document.createElementNS(NS, name);
                        Object.keys(a).forEach(k => n.setAttribute(k, a[k]));
                        return n;
                    };
                    let cross = null;
                    function draw() {
                        while (svg.firstChild) svg.removeChild(svg.firstChild);
                        const shown = series.filter(s => !s.hidden);
                        const all = [].concat(...shown.map(s => s.points));
                        lo = all.length ? Math.min.apply(null, all) * 0.97 : 0;
                        hi = all.length ? Math.max.apply(null, all) * 1.03 : 1;
                        for (let k = 0; k <= 4; k++) {
                            const v = lo + (hi - lo) * k / 4;
                            svg.appendChild(el('line', {x1: P.l, x2: W - P.r, y1: y(v), y2: y(v), class: 'ah-chart__grid'}));
                            const t = el('text', {x: P.l - 8, y: y(v) + 4, class: 'ah-chart__axis', 'text-anchor': 'end'});
                            t.textContent = '$' + v.toFixed(0);
                            svg.appendChild(t);
                        }
                        ['12 months ago', '9', '6', '3', 'today'].forEach(function (label, k) {
                            const t = el('text', {x: x(k * 91), y: H - 8, class: 'ah-chart__axis', 'text-anchor': k === 0 ? 'start' : k === 4 ? 'end' : 'middle'});
                            t.textContent = k === 0 || k === 4 ? label : label + ' months ago';
                            svg.appendChild(t);
                        });
                        series.forEach(function (s, k) {
                            s.color = COLORS[k % COLORS.length];
                            if (s.hidden) return;
                            svg.appendChild(el('polyline', {points: s.points.map((v, d) => x(d).toFixed(1) + ',' + y(v).toFixed(1)).join(' '),
                                class: 'ah-chart__line', stroke: s.color}));
                        });
                        cross = el('line', {y1: P.t, y2: H - P.b, class: 'ah-chart__cross', visibility: 'hidden'});
                        svg.appendChild(cross);
                        svg.setAttribute('aria-label', 'Prices over the last year of ' + shown.length + ' SKUs');
                    }
                    svg.addEventListener('pointermove', function (e) {
                        const r = svg.getBoundingClientRect();
                        const sx = (e.clientX - r.left) * W / r.width;
                        const d = Math.max(0, Math.min(364, Math.round((sx - P.l) / (W - P.l - P.r) * 364)));
                        cross.setAttribute('x1', x(d));
                        cross.setAttribute('x2', x(d));
                        cross.setAttribute('visibility', 'visible');
                        const shown = series.filter(s => !s.hidden).slice(0, 8);
                        tip.innerHTML = '<b>' + (364 - d) + ' days ago</b>' + shown.map(s => '<span><i style="background:' + s.color + '"></i>' + s.code.slice(-2) + ' ' +
                            s.spec + ': $' + s.points[d].toFixed(2) + '</span>').join('');
                        tip.hidden = false;
                        tip.style.left = Math.min(r.width - 220, Math.max(0, (e.clientX - r.left) + 12)) + 'px';
                    });
                    svg.addEventListener('pointerleave', function () {
                        tip.hidden = true;
                        if (cross) cross.setAttribute('visibility', 'hidden');
                    });
                    scope.$watch(attrs.ahChart, function (value) {
                        series = value || [];
                        draw();
                    });
                    scope.$watch(() => series.map(s => s.hidden ? 1 : 0).join(''), draw);
                }
            };
        });

    window.angular.module('auiExamples')
        /** ah-spark="points": a small line of the points (12 weeks of sales), drawn into the <svg> it is on. */
        .directive('ahSpark', function () {
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    const svg = element[0];
                    svg.setAttribute('viewBox', '0 0 60 18');
                    svg.setAttribute('preserveAspectRatio', 'none');
                    const points = scope.$eval(attrs.ahSpark) || [];
                    const max = Math.max.apply(null, points.concat([1]));
                    const line = points.map((v, k) => (k * 60 / Math.max(points.length - 1, 1)).toFixed(1) + ',' + (17 - v / max * 16).toFixed(1)).join(' ');
                    svg.innerHTML = '<polyline points="' + line + '" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/>';
                }
            };
        })
        /** ah-flash="count": the element flashes each time the count grows (a cell the live stock changed). */
        .directive('ahFlash', function () {
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    const el = element[0];
                    scope.$watch(attrs.ahFlash, function (now, was) {
                        if (!now || now === was) return;
                        el.classList.remove('is-flash');
                        void el.offsetWidth;
                        el.classList.add('is-flash');
                    });
                    el.addEventListener('animationend', () => el.classList.remove('is-flash'));
                }
            };
        })
        /** ah-file="handler($file)" on a file input: the file chosen, handed over (the input emptied for the next one). */
        .directive('ahFile', ['$parse', function ($parse) {
            return {
                restrict: 'A',
                link: function (scope, element, attrs) {
                    const run = $parse(attrs.ahFile);
                    element.on('change', function () {
                        const file = element[0].files && element[0].files[0];
                        scope.$apply(() => run(scope, {$file: file}));
                        element[0].value = '';
                    });
                }
            };
        }]);

    window.AH = {query: query, KIT: KIT, KITS: KITS, aui: aui, C: C};
})();
