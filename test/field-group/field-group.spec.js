// Field-group suite (page: field-group.html, fixture: field-group.fixture.js):
// - joined: one border between two parts (1px over), square corners where they meet, one height, role="group", an
//   aui-input given the boxed style;
// - sizes: the group's size reaches its fields without one, and is the height and text size of its buttons and texts
//   (a button's own size too);
// - widths: a part keeps its own flex width, the fields share the rest, a new value moves nothing;
// - layers: the parts and their roots make no layer of their own; the focused or open part over its neighbour, the
//   invalid one too; an open select's list drawn over the group under it;
// - a part's message under that part, the parts still level, no part stretched;
// - parts shown by ng-if: the corners follow the first and last part;
// - a page's own role, style and size kept; the parts act as alone (a button's click); no watcher of its own.
(function () {
    const {sleep} = AuiTest;
    const scope = () => angular.element(document.body).scope();
    const apply = fn => { const s = scope(); s.$apply(() => fn(s)); };
    const group = id => document.getElementById(id);
    const css = (el, prop) => getComputedStyle(el).getPropertyValue(prop);
    const rect = el => el.getBoundingClientRect();
    const frameOf = part => part.querySelector('.aui-select__trigger, .aui-input__form-trigger, .aui-button') || part;
    const frames = id => Array.from(group(id).children).map(frameOf);
    const corners = el => [css(el, 'border-top-left-radius'), css(el, 'border-top-right-radius')].join(' ');
    const round = n => Math.round(n * 10) / 10;
    const count = s => { let n = (s.$$watchers || []).length; for (let c = s.$$childHead; c; c = c.$$nextSibling) n += count(c); return n; };
    // an element that makes a layer of its own (a stacking context) would keep a select's list under the next group
    const layered = el => { const cs = getComputedStyle(el); return cs.zIndex !== 'auto' || cs.transform !== 'none' || cs.isolation === 'isolate' || cs.filter !== 'none' || Number(cs.opacity) < 1 || /transform|opacity/.test(cs.willChange); };

    const tests = [];
    const T = (name, expect, fn) => tests.push({name, expect, fn});

    T('FG1 joined: each part 1px over the one before (one border between them), square corners where they meet, the outer ones kept, one height (34px), role="group", an aui-input given the boxed style',
        {overlap: [1], corners: ['3px 0px', '0px 3px'], heights: [34, 34], role: 'group', boxed: true},
        async () => {
            const f = frames('g-price');
            return {
                overlap: f.slice(1).map((fr, i) => round(rect(f[i]).right - rect(fr).left)),
                corners: f.map(corners),
                heights: f.map(fr => round(rect(fr).height)),
                role: group('g-price').getAttribute('role'),
                boxed: !!group('g-price').querySelector('aui-input .aui-input__form-trigger')
            };
        });

    T('FG2 sizes: small 28px and 13px text, large 40px and 15px, for its fields, texts and buttons (a button\'s own size too); the fields without a size take the group\'s; no size: 34px (a button of size sm too)',
        {small: {heights: [28, 28, 28, 28], text: '13px', field: '13px'}, large: {heights: [40, 40, 40, 40], text: '15px', button: '15px'}, plain: [34, 34]},
        async () => {
            return {
                small: {heights: frames('g-small').map(f => round(rect(f).height)), text: css(group('g-small').querySelector('.aui-field-group__text'), 'font-size'),
                    field: css(group('g-small').querySelector('aui-input input'), 'font-size')},
                large: {heights: frames('g-large').map(f => round(rect(f).height)), text: css(group('g-large').querySelector('.aui-field-group__text'), 'font-size'),
                    button: css(group('g-large').querySelector('.aui-button'), 'font-size')},
                plain: frames('g-search').map(f => round(rect(f).height))
            };
        });

    T('FG3 widths: a part keeps its own flex width (150px), the field takes the rest of the row (460px), a new value moves nothing',
        {select: 150, fills: true, steady: true},
        async () => {
            const parts = Array.from(group('g-price').children);
            const before = parts.map(p => round(rect(p).width));
            apply(s => { s.m.op = 'ge'; });
            await sleep(50);
            const after = parts.map(p => round(rect(p).width));
            apply(s => { s.m.op = 'gt'; });
            const g = rect(group('g-price'));
            return {select: before[0], fills: Math.abs(rect(parts[1]).right - g.right) < 0.6 && round(g.width) === 460,
                steady: before.join() === after.join()};
        });

    T('FG4 layers: the parts and their roots make no layer of their own; the focused part over its neighbour (2), an invalid one over it too (1); an open select over its neighbour, its list drawn over the group under it',
        {noLayers: true, focused: ['auto', '2'], open: '2', listOnTop: [true, true, true], underCovered: true},
        async () => {
            const all = Array.from(document.querySelectorAll('aui-field-group > *'));
            const noLayers = all.every(p => !layered(p) && !layered(p.firstElementChild || p));
            const input = group('g-price').querySelector('aui-input input');
            input.focus();
            await sleep(30);
            const focused = frames('g-price').map(f => css(f, 'z-index'));
            input.blur();
            const trigger = frames('g-price')[0];
            trigger.click();
            await sleep(400);
            const panel = group('g-price').querySelector('.aui-select__panel');
            const pr = rect(panel);
            const listOnTop = [[pr.left + 8, pr.top + 8], [pr.left + pr.width / 2, pr.top + pr.height / 2], [pr.left + 8, pr.bottom - 8]]
                .map(([x, y]) => { const el = document.elementFromPoint(x, y); return !!el && panel.contains(el); });
            const under = rect(frames('g-under')[0]);
            const underCovered = pr.bottom > under.top && pr.top < under.bottom;   // the list really lies over the group under it
            const open = css(trigger, 'z-index');
            trigger.click();
            await sleep(300);
            return {noLayers, focused, open, listOnTop, underCovered};
        });

    T('FG5 a part\'s message: under that part ("Enter a price" once it is left empty), the invalid part over its neighbours; the parts still level, the button not stretched',
        {text: 'Enter a price', underIt: true, invalidZ: '1', level: true, button: 34},
        async () => {
            const input = group('g-req').querySelector('aui-input input');
            input.focus();
            input.blur();
            input.dispatchEvent(new FocusEvent('blur'));
            scope().$apply();
            await sleep(300);
            const part = group('g-req').querySelector('aui-input');
            const message = part.querySelector('.aui-field-message');
            const f = frames('g-req');
            return {
                text: message ? message.textContent.trim() : '',
                underIt: !!message && rect(message).top >= rect(f[1]).bottom && rect(message).left >= rect(part).left - 0.5,
                invalidZ: css(f[1], 'z-index'),
                level: f.every(fr => Math.abs(rect(fr).top - rect(f[0]).top) < 0.6),
                button: round(rect(f[2]).height)
            };
        });

    T('FG6 parts shown by ng-if: the corners follow the first and the last part shown',
        {shown: {parts: 4, corners: ['3px 0px', '0px 0px', '0px 0px', '0px 3px']}, hidden: {parts: 2, corners: ['3px 0px', '0px 3px']}},
        async () => {
            const look = () => ({parts: group('g-range').children.length, corners: frames('g-range').map(corners)});
            const shown = look();
            apply(s => { s.showTo = false; });
            await sleep(50);
            const hidden = look();
            apply(s => { s.showTo = true; });
            await sleep(50);
            return {shown, hidden};
        });

    T('FG7 a page\'s own settings are kept: its role, an aui-input\'s style and size; a field without a size takes the group\'s',
        {role: 'presentation', basic: true, inputSmall: true, selectLarge: 40},
        async () => ({
            role: group('g-own').getAttribute('role'),
            basic: !!group('g-own').querySelector('aui-input .aui-input-container'),
            inputSmall: group('g-own').querySelector('aui-input > .aui-input').classList.contains('aui-input--small'),
            selectLarge: round(rect(group('g-own').querySelector('.aui-select__trigger')).height)
        }));

    T('FG8 the parts act as they do alone: a button\'s click reaches the page; the group itself adds no watcher',
        {searches: 1, watchers: 0},
        async () => {
            frames('g-search')[1].click();
            await sleep(50);
            const $compile = angular.element(document.body).injector().get('$compile');
            const s = scope().$new();
            const el = $compile('<aui-field-group><span class="aui-field-group__text">a</span><span class="aui-field-group__text">b</span></aui-field-group>')(s);
            s.$digest();
            const watchers = count(s);
            s.$destroy();
            el.remove();
            return {searches: scope().searches, watchers};
        });

    T('FG9 group-width: "30%" of the group, a share ("2": twice a field without one), "60px" for a button; the parts fill the group',
        {percent: 138, ratio: 2, button: 60, fills: true},
        async () => {
            const parts = Array.from(group('g-shares').children);
            const w = parts.map(p => rect(p).width);
            const g = rect(group('g-shares'));
            return {percent: round(w[0]), ratio: round(w[1] / w[2]), button: round(w[3]),
                fills: Math.abs(rect(parts[3]).right - g.right) < 0.6};
        });

    T('FG10 group-width, any value: too small keeps the part\'s least width (select 100px, input 5 characters 70px, button its text); too large takes what the others leave, they keep theirs, nothing spills; anything else is ignored (an equal share); a {{ }} value is followed',
        {small: {select: 100, input: 70, button: true, inside: true},
            large: ['120%', '2000px', '100%'].map(v => ({value: v, select: 100, button: true, fills: true, inside: true})),
            selectAll: {input: 70, inside: true},
            ignored: ['80vm', 'abc', '-5', '0', '30 %'].map(v => ({value: v, even: true})),
            live: [138, true]},
        async () => {
            const parts = Array.from(group('g-x').children);
            const set = async w => { apply(s => { s.w = Object.assign({sel: '', inp: '', btn: ''}, w); }); await sleep(40); };
            const widths = () => parts.map(p => round(rect(p).width));
            const inside = () => rect(parts[2]).right <= rect(group('g-x')).right + 0.6;
            await set({});
            const buttonOwn = widths()[2];
            await set({sel: '1%', inp: '1%', btn: '2px'});
            let w = widths();
            const small = {select: w[0], input: w[1], button: w[2] === buttonOwn, inside: inside()};
            const large = [];
            for (const v of ['120%', '2000px', '100%']) {
                await set({inp: v});
                w = widths();
                large.push({value: v, select: w[0], button: w[2] === buttonOwn,
                    fills: Math.abs(rect(parts[2]).right - rect(group('g-x')).right) < 0.6, inside: inside()});
            }
            await set({sel: '100%'});
            w = widths();
            const selectAll = {input: w[1], inside: inside()};
            const ignored = [];
            for (const v of ['80vm', 'abc', '-5', '0', '30 %']) {
                await set({sel: v});
                w = widths();
                ignored.push({value: v, even: Math.abs(w[0] - w[1]) < 1.5});
            }
            await set({sel: '30%'});
            const live = [widths()[0]];
            await set({});
            w = widths();
            live.push(Math.abs(w[0] - w[1]) < 1.5);
            return {small, large, selectAll, ignored, live};
        });

    T('FG11 a part that ng-if brings back keeps its group-width ("2": twice its neighbour)',
        {before: 2, after: 2},
        async () => {
            const ratio = () => { const inputs = group('g-range').querySelectorAll('aui-input'); return round(rect(inputs[1]).width / rect(inputs[0]).width); };
            const before = ratio();
            apply(s => { s.showTo = false; });
            await sleep(40);
            apply(s => { s.showTo = true; });
            await sleep(40);
            return {before, after: ratio()};
        });

    T('FG12 size="{{ }}": the fields follow it with the group\'s buttons (small 28px, large 40px, none 34px), all level',
        {small: [28, 28, 28], large: [40, 40, 40], none: [34, 34, 34]},
        async () => {
            const heights = async size => { apply(s => { s.gsize = size; }); await sleep(60); return frames('g-dyn').map(f => round(rect(f).height)); };
            const small = await heights('small');
            const large = await heights('large');
            const none = await heights('');
            return {small, large, none};
        });

    T('FG13 a multiple select is given one line of tags (+N, the string \'responsive\') and keeps the group\'s height; a page\'s own max-tag-count is kept',
        {given: "'responsive'", oneLine: 34, own: '2'},
        async () => {
            await sleep(100);
            const selects = group('g-multi').querySelectorAll('aui-select');
            return {given: selects[0].getAttribute('max-tag-count'), oneLine: round(rect(frames('g-multi')[1]).height),
                own: selects[1].getAttribute('max-tag-count')};
        });

    T('FG15 an aui-input\'s own width (280) stays inside its part: its frame never reaches the next part',
        {inside: true, ownWidthSet: true},
        async () => {
            const parts = Array.from(group('g-own-width').children);
            return {inside: rect(frameOf(parts[0])).right <= rect(parts[1]).left + 1.5,
                ownWidthSet: parts[0].querySelector('.aui-input').style.width === '280px'};
        });

    T('FG16 a block button takes its own width in a group: the row fits, the input keeps the rest',
        {fits: true, natural: true},
        async () => {
            const parts = Array.from(group('g-block').children);
            const g = rect(group('g-block'));
            return {fits: rect(parts[1]).right <= g.right + 0.6, natural: rect(parts[1]).width < g.width / 2};
        });

    T('FG17 multiple written as multiple or data-multiple, with a page variable named responsive (true): both are given the responsive tag line',
        {given: ["'responsive'", "'responsive'"], responsive: [true, true]},
        async () => {
            await sleep(100);
            const selects = Array.from(group('g-resp').querySelectorAll('aui-select'));
            return {given: selects.map(s => s.getAttribute('max-tag-count')),
                responsive: selects.map(s => !!s.querySelector('.aui-select__tags--responsive'))};
        });

    T('FG18 a page\'s own count (5 tags in a 100px part): the "+N" is never hidden (the tags may take a second line, documented)',
        {countShown: true},
        async () => {
            await sleep(100);
            const part = group('g-count').querySelector('aui-select');
            const count = part.querySelector('.aui-select__selected-display .aui-select__tag--count');
            const frame = rect(frameOf(part));
            const c = count && rect(count);
            return {countShown: !!c && c.width > 0 && c.left >= frame.left - 0.5 && c.right <= frame.right + 0.5 && c.top >= frame.top - 0.5 && c.bottom <= frame.bottom + 0.5};
        });

    T('FG19 the group\'s size reaches its fields however it is written: {{ :: }} with a field ng-if brings back after the variable changed, and ng-attr-size',
        {once: [28, 28], attr: [40, 40]},
        async () => {
            apply(s => { s.onceSize = 'large'; s.showOnce = false; });
            await sleep(40);
            apply(s => { s.showOnce = true; });
            await sleep(60);
            const once = frames('g-once').map(f => round(rect(f).height));
            apply(s => { s.attrSize = 'large'; });
            await sleep(60);
            const attr = frames('g-attr').map(f => round(rect(f).height));
            apply(s => { s.attrSize = ''; });
            return {once, attr};
        });

    T('FG20 a small select with locked tags (disabled: no remove button) keeps its 28px, alone and in a small group',
        {alone: 28, grouped: [28, 28]},
        async () => {
            await sleep(100);
            return {alone: round(rect(document.querySelector('#s-locked .aui-select__trigger')).height),
                grouped: frames('g-locked').map(f => round(rect(f).height))};
        });

    T('FG21 an icon-only button with a group-width fills its part (80px), one with an invalid one stays square (34px); an invalid group-width gives back the page\'s own inline flex',
        {wide: [80, 80], square: [34, 34], ownFlex: ['0 1 80px', '0 0 50px']},
        async () => {
            const host = id => document.getElementById(id);
            const wide = [round(rect(host('b-icon-wide')).width), round(rect(host('b-icon-wide').querySelector('.aui-button')).width)];
            const square = [round(rect(host('b-icon-bad').querySelector('.aui-button')).width), round(rect(host('b-icon-bad').querySelector('.aui-button')).height)];
            apply(s => { s.w.txt = '80px'; });
            await sleep(40);
            const set = css(host('t-own-flex'), 'flex');
            apply(s => { s.w.txt = 'abc'; });
            await sleep(40);
            return {wide, square, ownFlex: [set, css(host('t-own-flex'), 'flex')]};
        });

    T('FG22 the focus rules: the fields\' in one rule, the button\'s :focus-visible in its own (a browser without it drops only that one)',
        {fieldsRule: true, buttonRule: true},
        async () => {
            let fieldsRule = false, buttonRule = false;
            Array.from(document.styleSheets).forEach(sheet => {
                let rules;
                try { rules = sheet.cssRules; } catch (e) { return; }
                Array.from(rules).forEach(r => {
                    const sel = AuiTest.selectorOf(r);
                    if (sel.indexOf('aui-field-group .aui-input__form-trigger:focus-within') >= 0) fieldsRule = sel.indexOf(':focus-visible') < 0;
                    if (sel === 'aui-field-group .aui-button:focus-visible') buttonRule = true;
                });
            });
            return {fieldsRule, buttonRule};
        });

    T('FG14 buttons side by side: a 1px line where solid or soft ones meet (on the second, over the joint), none on the first, none between outline ones, none after a field, none on a button outside a group; a button in a group is positioned, its focus over its neighbours',
        {solid: ['none', '1px -1px', '1px -1px'], soft: ['none', '1px -1px'], outline: ['none', 'none'], afterField: 'none', alone: 'none', aloneStatic: true,
            positioned: true, focused: '2'},
        async () => {
            const line = el => { const cs = getComputedStyle(el, '::before'); return cs.content === 'none' || cs.content === 'normal' ? 'none' : cs.width + ' ' + cs.left; };
            const boxes = id => Array.from(group(id).querySelectorAll('.aui-button'));
            const alone = document.querySelector('#b-alone .aui-button');
            const solid = boxes('g-btn-solid');
            solid[1].focus();
            const focused = css(solid[1], 'z-index');
            solid[1].blur();
            return {
                solid: solid.map(line), soft: boxes('g-btn-soft').map(line), outline: boxes('g-btn-outline').map(line),
                afterField: line(group('g-search').querySelector('.aui-button')),
                alone: line(alone), aloneStatic: css(alone, 'position') === 'static',
                positioned: solid.every(b => css(b, 'position') === 'relative'), focused
            };
        });

    T('FG23 group-width written as data-group-width: an icon-only button fills its part (120px) as with group-width',
        {host: 120, button: 120},
        async () => {
            const host = document.getElementById('b-data-wide');
            return {host: round(rect(host).width), button: round(rect(host.querySelector('.aui-button')).width)};
        });

    T('FG24 the page\'s own inline flex is never rewritten: an ignored group-width keeps a lone flex-grow (3); the page\'s !important flex wins over a group-width and keeps its !important',
        {grow: {style: 'flex-grow: 3', grow: '3'}, important: {grow: '2', priority: 'important', after: 'important'}},
        async () => {
            const grow = document.getElementById('i-grow');
            const imp = document.getElementById('i-important');
            apply(s => { s.w.important = '80px'; });
            await sleep(40);
            const withWidth = css(imp, 'flex-grow');
            const priority = imp.style.getPropertyPriority('flex-grow');
            apply(s => { s.w.important = 'abc'; });
            await sleep(40);
            return {grow: {style: grow.getAttribute('style'), grow: css(grow, 'flex-grow')},
                important: {grow: withWidth, priority, after: imp.style.getPropertyPriority('flex-grow')}};
        });

    T('FG25 a part compiled on its own and put into a group after its first digest takes its group-width (160px)',
        {width: 160},
        async () => {
            const injector = angular.element(document.body).injector();
            const part = injector.get('$compile')('<aui-input ng-model="m.q" group-width="160px"></aui-input>')(scope())[0];
            apply(() => {});
            group('g-late').appendChild(part);
            apply(() => {});
            await sleep(40);
            return {width: round(rect(part).width)};
        });

    T('FG26 a multiple select or tree-select in a narrow group keeps 124px: its "+N" whole beside the clear button and arrow ("+125", "+1250")',
        {parts: [{width: 124, count: '+125', whole: true}, {width: 124, count: '+1250', whole: true}, {width: 124, count: '+125', whole: true}]},
        async () => {
            await sleep(200);
            const parts = ['g-narrow-125', 'g-narrow-1250', 'g-narrow-tree'].map(id => group(id).children[0]);
            return {parts: parts.map(part => {
                const count = part.querySelector('.aui-select__tag--count');
                const row = count.parentNode;
                return {width: round(rect(part).width), count: count.textContent.trim(),
                    whole: count.scrollWidth <= count.clientWidth && rect(count).right <= rect(row).right + 0.5};
            })};
        });

    T('FG0 no Angular errors on the page',
        {errors: []},
        async () => ({errors: AuiTest.angularErrors()}));

    AuiTest.run('aui-field-group', tests);
})();
