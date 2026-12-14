// Count actual work instead of timing the machine. Each check gets a new tree.
(function () {
    window.__ngErrors = [];
    angular.module('treePerformance', ['aui']).factory('$exceptionHandler', function () {
        return function (error) { window.__ngErrors.push(String(error)); };
    });

    const {frames, until} = AuiTest;
    const tests = [];
    const items = (count, start = 1) => Array.from({length: count}, (_, i) =>
        ({id: start + i, label: 'Item ' + (start + i), isLeaf: true}));
    const branch = id => ({id, label: 'Branch ' + id, children: items(1, id + 1)});

    function check(name, expected, run) {
        tests.push([name, expected, async () => {
            const injector = angular.element(document.body).injector();
            const s = injector.get('$rootScope').$new();
            const form = document.createElement('form');
            document.getElementById('fixture').appendChild(form);
            s.api = {};
            const restore = [];
            function wrap(object, method, observe) {
                const original = object[method];
                const own = Object.prototype.hasOwnProperty.call(object, method);
                object[method] = function () {
                    observe.apply(null, arguments);
                    return original.apply(this, arguments);
                };
                restore.push(() => {
                    if (own) object[method] = original;
                    else delete object[method];
                });
            }
            const apply = fn => s.$apply(fn);
            function mount(attrs = '') {
                const el = angular.element('<aui-tree-select ng-model="value" api="api" options="data" ' + attrs + '></aui-tree-select>');
                form.appendChild(el[0]);
                apply(() => injector.get('$compile')(el)(s));
                return el.controller('auiTreeSelect');
            }
            try {
                return await run({s, form, mount, apply, wrap, engine: injector.get('auiTreeEngine'), kit: injector.get('auiControlKit')});
            } finally {
                if (!s.$$destroyed) s.$destroy();
                restore.reverse().forEach(fn => fn());
                angular.element(form).remove();
            }
        }]);
    }

    check('P1 no rows built or linked before first opening, selected value and API ready',
        [0, 0, 'Item 80', '80', 'Item 80', 80], ({s, form, mount, apply, wrap, engine}) => {
            let visits = 0;
            wrap(engine, 'visibleRows', () => { visits += 1; });
            s.data = items(80);
            s.value = 80;
            const c = mount();
            const before = [visits, form.querySelectorAll('[role=treeitem]').length, c.displayText,
                form.querySelector('input.aui-select__hidden-input').value, s.api.getNode(80).label];
            apply(() => s.api.open());
            return before.concat(form.querySelectorAll('[role=treeitem]').length);
        });

    check('P2 only the window needs highlighted labels, including after scrolling away from the checked row',
        [true, true, 'true', [1, 2000]], async ({s, form, mount, apply, wrap, kit}) => {
            let labels = 0;
            s.data = items(2000);
            s.value = [2000];
            const c = mount('multiple check-strictly');
            wrap(kit, 'highlightSegments', () => { labels += 1; });
            apply(() => s.api.open());
            const active = () => document.getElementById(c.activeDomId());
            await until(() => active() && active().textContent.trim() === 'Item 2000', 1200);
            const checked = active().getAttribute('aria-checked');
            form.querySelector('[role=tree]').scrollTop = 0;
            await until(() => c.viewRows[0].node.value === 1, 1000);
            form.querySelector('[role=treeitem]').click();
            return [labels < 200, c.rows.length === 2000, checked, s.value];
        });

    check('P3 checking a parent reuses the logical rows and the ordered parent selection',
        [0, 1, [1], 'true', 'Item 2'], ({s, form, mount, apply, wrap, engine}) => {
            s.data = [branch(1)];
            const c = mount('multiple value-strategy="parent" default-expand-level="all"');
            apply(() => s.api.open());
            let visits = 0;
            let ordered = 0;
            wrap(engine, 'visibleRows', () => { visits += 1; });
            wrap(engine, 'strategyNodes', () => { ordered += 1; });
            form.querySelector('[role=treeitem]').click();
            return [visits, ordered, s.value, c.rows[1].ariaChecked, c.rows[1].node.label];
        });

    check('P4 a loading indicator needs no tree walk, a clean page appends without reindexing the old children',
        [0, true, true, 121, 120, 'Item 121', [1, 2]], async ({s, form, mount, apply, wrap, engine}) => {
            let finish;
            const calls = [];
            s.data = [{id: 1, label: 'Branch'}];
            s.load = page => {
                calls.push(page);
                if (page === 1) return {items: items(100, 2), hasMore: true};
                return new Promise(resolve => { finish = resolve; });
            };
            const c = mount('load-children="load($request.page)"');
            apply(() => s.api.open());
            await frames(5);   // let the opening finish centring the choice before expanding the branch
            apply(() => s.api.expand(1));
            await until(() => c.rows.length === 102, 1000);
            await frames(1);   // scroll as soon as the new window is drawn, before a late row measurement
            let walks = 0;
            let fullBuild = false;
            wrap(engine, 'visibleRows', () => { walks += 1; });
            wrap(engine, 'build', data => { if (data === s.data) fullBuild = true; });
            const list = form.querySelector('[role=tree]');
            list.scrollTop = list.scrollHeight;
            if (!await until(() => !!finish, 1000)) throw new Error('Scrolling did not request page two');
            const loading = [walks, !!list.querySelector('.aui-tree-select__more-row--loading')];
            finish(items(21, 101));
            await until(() => c.rows.length === 121, 1000);
            return loading.concat(!fullBuild, c.rows.length, c.rows[1].node.setSize, s.api.getNode(121).label, [calls]);
        });

    check('P5 replacing options keeps surviving expansions and drops obsolete ones',
        [true, false], ({s, mount, apply}) => {
            s.data = [branch(1), branch(3)];
            const c = mount();
            apply(() => { s.api.open(); s.api.expandAll(); });
            apply(() => { s.data = [branch(1), branch(5)]; });
            apply(() => { s.data = [branch(1), branch(3)]; });
            return c.rows.filter(r => !r.depth).map(r => r.expanded);
        });

    // methods on the api object that still act (a released one is the shared function that does nothing)
    const live = api => Object.keys(api).filter(name => !AuiTest.inertApi(api[name])).length;

    check('P6 native reset and teardown survive inputs named after form methods',
        ['2', 0], async ({s, form, mount}) => {
            form.innerHTML = '<input name="addEventListener"><input name="removeEventListener">';
            s.data = items(2);
            s.value = 2;
            mount();
            const hidden = form.querySelector('.aui-select__hidden-input');
            form.reset();
            await AuiTest.sleep(20);
            s.$destroy();
            return [hidden.value, live(s.api)];
        });

    check('P7 teardown removes the hidden input listeners even if the input is held',
        [], ({s, mount, wrap}) => {
            const live = new Set();
            const track = add => function (type, listener) {
                if (type === 'focus' || type === 'invalid') {
                    if (add) live.add(listener);
                    else live.delete(listener);
                }
            };
            wrap(HTMLInputElement.prototype, 'addEventListener', track(true));
            wrap(HTMLInputElement.prototype, 'removeEventListener', track(false));
            mount();
            s.$destroy();
            return Array.from(live).map(fn => fn.name);
        });

    check('P8 removal in the trigger focus handler leaves no pending mouseup',
        0, ({s, form, mount, wrap}) => {
            mount();
            const trigger = form.querySelector('.aui-select__trigger');
            const listeners = new Set();
            wrap(document, 'addEventListener', (type, fn) => { if (type === 'mouseup') listeners.add(fn); });
            wrap(document, 'removeEventListener', (type, fn) => { if (type === 'mouseup') listeners.delete(fn); });
            trigger.addEventListener('focus', () => s.$destroy(), {once: true});
            trigger.dispatchEvent(new MouseEvent('mousedown', {bubbles: true, cancelable: true}));
            const count = listeners.size;
            document.dispatchEvent(new MouseEvent('mouseup'));
            return count;
        });

    check('P9 the field releases its API when its own scope ends first',
        [true, 0], ({s, form, mount}) => {
            mount();
            angular.element(form.querySelector('aui-tree-select')).isolateScope().$destroy();
            return [!s.$destroyed, live(s.api)];
        });

    check('P10 search from one folded root to a deep match reveals and checks the first match',
        [true, [1]], async ({s, form, mount, apply}) => {
            s.data = items(150);
            for (let i = 0; i < 35; i += 1) s.data = [{id: 'folder' + i, label: 'Folder', children: s.data}];
            const c = mount('multiple check-strictly searchable');
            apply(() => s.api.open());
            await frames(4);
            const box = form.querySelector('.aui-select__search-input');
            AuiTest.type(box, 'Item');
            await frames(4);
            const el = document.getElementById(c.activeDomId());
            const visible = !!el && el.textContent.trim() === 'Item 1' &&
                el.getBoundingClientRect().bottom <= form.querySelector('[role=tree]').getBoundingClientRect().bottom + 1;
            if (!c.keyboardMode) AuiTest.key(box, 'Enter');
            AuiTest.key(box, 'Enter');
            return [visible, s.value];
        });

    check('P11 a refreshed leaf no longer shows children loaded for the old branch',
        ['Leaf', 1, null], async ({s, mount, apply}) => {
            let loads = 0;
            s.roots = () => ++loads === 1 ? [{id: 1, label: 'Branch'}] : [{id: 1, label: 'Leaf', isLeaf: true}];
            s.children = () => items(1, 2);
            const c = mount('load-options="roots()" load-children="children()" cache-ttl="50"');
            apply(() => s.api.open());
            await until(() => c.rows.length === 1, 1000);
            apply(() => s.api.expand(1));
            await until(() => c.rows.length === 2, 1000);
            apply(() => s.api.close());
            await AuiTest.sleep(100);
            apply(() => s.api.open());
            await until(() => loads === 2 && !c.listRefreshing(), 1000);
            apply(() => s.api.close());
            apply(() => s.api.open());
            return [c.rows[0].node.label, c.rows.length, s.api.getNode(2)];
        });

    AuiTest.run('aui-tree-select: rendering and cleanup', tests);
})();
