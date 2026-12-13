// Tag suite (page: tag.html, fixture: tag.fixture.js):
// - its look: the defaults (aui-select's tag: a neutral pill, 24px, 12px text), the class on a page's own element alike,
//   sizes and shapes; no watchers, and its cost per tag;
// - every intent and variant, and custom colours, 4.5:1 for the text in the light, dark and black themes;
// - attributes written with {{ }} followed: intent, icon, colour; icon classes; a colour CSS cannot read ignored;
// - long labels cut with an ellipsis, their whole text as a tooltip while cut; max-width;
// - closable: named "Remove {label}", on-close with $event, the click kept from a row behind, never removed by itself,
//   the focus to the next tag (else the previous) once the page's data lets it go; a promise: busy, one call, the
//   width kept, the tag kept when it fails; disabled: nothing;
// - checkable: a toggle button (aria-pressed) by click, Enter and Space, the model followed both ways, the width kept;
//   disabled: out of the tab order, nothing;
// - a page's span rules do not reach its label.
(function () {
    const {sleep} = AuiTest;
    const scope = () => angular.element(document.body).scope();
    const apply = fn => { const s = scope(); s.$apply(() => fn(s)); };
    const host = id => document.getElementById(id);
    const rect = el => el.getBoundingClientRect();
    const css = (el, prop) => getComputedStyle(el).getPropertyValue(prop);
    const click = el => el.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail: 1}));
    const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true, cancelable: true}));
    const count = s => { let n = (s.$$watchers || []).length; for (let c = s.$$childHead; c; c = c.$$nextSibling) n += count(c); return n; };
    const removeOf = el => el.querySelector('.aui-tag__remove');
    const nameOf = button => button.getAttribute('aria-labelledby').split(' ').map(id => host(id).textContent.trim()).join(' ');

    // colours as the screen draws them: a 1px canvas paints the layers (any CSS colour, its alpha) and reads the pixel
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    const paint = layers => {
        ctx.clearRect(0, 0, 1, 1);
        layers.forEach(c => { ctx.fillStyle = 'transparent'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); });
        return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
    };
    const lum = rgb => {
        const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    // the tag's text against its fill on the page's surface
    const contrastOf = (tag, surface) => ratio(paint([surface, css(tag, 'color')]), paint([surface, css(tag, 'background-color')]));

    const tests = [];
    const T = (name, expect, fn) => tests.push({name, expect, fn});

    T('TG1 the default: aui-select\'s tag colours (fill, text, border), aui-button\'s xs size (26px, 2px corners, 12px text), the label wrapped and centred across (a wider tag too) and down (its capitals\' box: equal room above and below, every size); the class on a page\'s span looks the same',
        {select: true, height: 26, radius: '2px', font: '12px', label: 'Draft', centred: true, down: true, classAlike: true},
        async () => {
            const tag = host('t-plain');
            const st = host('t-select-tag');
            const same = (a, b, props) => props.every(p => css(a, p) === css(b, p));
            return {
                select: same(tag, st, ['background-color', 'color', 'border-top-color']),
                height: Math.round(rect(tag).height),
                radius: css(tag, 'border-top-left-radius'),
                font: css(tag, 'font-size'),
                label: tag.querySelector('.aui-tag__label').textContent,
                centred: (() => {
                    tag.style.width = '120px';
                    const t = rect(tag);
                    const l = rect(tag.querySelector('.aui-tag__label'));
                    tag.style.width = '';
                    return Math.abs((l.left - t.left) - (t.right - l.right)) < 1;
                })(),
                // where text-box is supported the label is the capitals' box plus equal padding: its middle is the tag's
                down: !CSS.supports('text-box', 'trim-both cap alphabetic') || ['t-plain', 't-2xs', 't-sm', 't-md', 't-lg', 't-xl', 't-pill'].every(id => {
                    const t = rect(host(id));
                    const label = host(id).querySelector('.aui-tag__label');
                    const l = rect(label);
                    return css(label, 'padding-top') === css(label, 'padding-bottom') && Math.abs((l.top - t.top) - (t.bottom - l.bottom)) < 0.1;
                }),
                classAlike: same(tag, host('t-class'), ['background-color', 'color', 'border-top-color', 'height', 'font-size'])
            };
        });

    T('TG2 sizes: 2xs 20px; xs (the default), sm, md, lg, xl as high as aui-button of the size, with its text size and corners; shape="pill" round ends',
        {tiny: 20, sameAsButtons: ['xs 26 12px 2px', 'sm 30 13px 3px', 'md 34 14px 4px', 'lg 40 15px 5px', 'xl 48 16px 6px'], pill: '13px'},
        async () => {
            const box = id => host(id).querySelector('.aui-button') || host(id);
            const look = el => Math.round(rect(el).height) + ' ' + css(el, 'font-size') + ' ' + css(el, 'border-top-left-radius');
            return {
                tiny: Math.round(rect(host('t-2xs')).height),
                sameAsButtons: ['xs', 'sm', 'md', 'lg', 'xl'].map(size => {
                    const tag = host(size === 'xs' ? 't-plain' : 't-' + size), button = box('b-' + size);
                    return look(tag) === look(button) ? size + ' ' + look(tag) : size + ' differs: tag ' + look(tag) + ', button ' + look(button);
                }),
                pill: css(host('t-pill'), 'border-top-left-radius')
            };
        });

    T('TG3 no watchers: 100 repeated tags have as many as 100 spans with the class; a tag costs under 0.1 ms to compile',
        {sameWatchers: true, fast: true},
        async () => {
            const watchers = id => Array.prototype.reduce.call(host(id).children, (n, el) => n + count(angular.element(el).scope()), 0);
            const $compile = angular.element(document.body).injector().get('$compile');
            const time = html => {
                const box = document.createElement('div');
                box.innerHTML = new Array(2000).fill(html).join('');
                document.body.appendChild(box);
                const t0 = performance.now();
                $compile(box)(scope().$new());
                const ms = performance.now() - t0;
                box.remove();
                return ms;
            };
            const spans = time('<span class="aui-tag" intent="success">Paid</span>');
            const tags = time('<aui-tag intent="success">Paid</aui-tag>');
            return {sameWatchers: watchers('many-tags') === watchers('many-spans'), fast: (tags - spans) / 2000 < 0.1};
        });

    T('TG4 every intent and variant, and custom colours: text 4.5:1 or more on its fill, in the light, dark and black themes',
        {failing: []},
        async () => {
            const $compile = angular.element(document.body).injector().get('$compile');
            const box = host('contrast');
            const intents = ['neutral', 'brand', 'success', 'warning', 'danger'];
            const variants = ['soft', 'solid', 'outline', 'dot'];
            // and colours near the white / black turn (#777777 and its neighbours)
            const colours = ['#7c3aed', '#0891b2', '#db2777', '#65a30d', '#facc15', '#334155', '#ff4d4f', '#a3e635',
                '#737373', '#767676', '#777777', '#787878', '#7a7a7a', '#3b82f6', '#e05d44'];
            let html = '';
            intents.forEach(i => variants.forEach(v => { html += `<aui-tag intent="${i}" variant="${v}">${i} ${v}</aui-tag>`; }));
            colours.forEach(c => ['soft', 'solid'].forEach(v => { html += `<aui-tag color="${c}" variant="${v}">${c} ${v}</aui-tag>`; }));
            // toggles of every intent and variant, on and off (a variant does not change a toggle's look)
            intents.forEach(i => variants.forEach(v => [true, false].forEach(on => {
                html += `<aui-tag checkable ng-model="toggles['${i}${v}${on}']" ng-init="toggles['${i}${v}${on}'] = ${on}" intent="${i}" variant="${v}">toggle ${i} ${v} ${on ? 'on' : 'off'}</aui-tag>`;
            })));
            box.innerHTML = html;
            const s = scope().$new();
            s.toggles = {};
            $compile(box)(s);
            s.$digest();
            const failing = [];
            for (const [theme, surface] of [['light', '#ffffff'], ['dark', '#191919'], ['black', '#000000']]) {
                if (theme === 'light') document.documentElement.removeAttribute('data-aui-theme');
                else document.documentElement.setAttribute('data-aui-theme', theme);
                box.style.background = surface;
                await sleep(30);
                Array.prototype.forEach.call(box.querySelectorAll('aui-tag'), tag => {
                    const r = contrastOf(tag, surface);
                    if (r < 4.5) failing.push(theme + ' ' + tag.textContent.trim() + ' ' + r.toFixed(2));
                });
            }
            document.documentElement.removeAttribute('data-aui-theme');
            s.$destroy();
            box.textContent = '';
            box.style.background = '';
            return {failing};
        });

    T('TG5 attributes written with {{ }} are followed: intent, icon, colour; an icon font\'s classes; a colour CSS cannot read is ignored',
        {before: {success: true, icon: 'svg', color: true}, after: {danger: true, icon: 'svg', color: false}, iconClass: 'aui-tag__icon fa fa-tag', badColor: false},
        async () => {
            const tag = host('t-follow');
            const read = intent => ({
                [intent]: tag.getAttribute('intent') === intent,
                icon: tag.firstElementChild.tagName.toLowerCase(),
                color: tag.hasAttribute('data-color') && tag.style.getPropertyValue('--aui-tag-custom') !== ''
            });
            const before = read('success');
            apply(s => { s.look = {intent: 'danger', icon: 'close', color: ''}; });
            await sleep(20);
            const after = read('danger');
            return {before, after, iconClass: host('t-icon-class').querySelector('i').className, badColor: host('t-bad-color').hasAttribute('data-color')};
        });

    T('TG6 a long label is cut with an ellipsis, its whole text a tooltip while cut (none on a whole one); max-width in px',
        {withinRoom: true, cut: true, tip: 'A category name far longer than its room', shortTip: null, maxWidth: 80, narrowRoom: true},
        async () => {
            const long = host('t-long');
            const label = long.querySelector('.aui-tag__label');
            label.dispatchEvent(new PointerEvent('pointerover', {bubbles: true}));
            const shortLabel = host('t-short').querySelector('.aui-tag__label');
            shortLabel.dispatchEvent(new PointerEvent('pointerover', {bubbles: true}));
            return {
                withinRoom: rect(long).width <= 120.5,
                cut: label.scrollWidth > label.clientWidth,
                tip: label.getAttribute('title'),
                shortTip: shortLabel.getAttribute('title'),
                maxWidth: Math.round(rect(host('t-max')).width),
                // max-width="200" in a 100px box: within the box still
                narrowRoom: rect(host('t-max-narrow')).width <= 100.5
            };
        });

    T('TG7 closable: "Remove {label}", on-close with $event, the row behind gets no click; the page removes it and the focus goes to the next tag, after the last to the previous',
        {name: 'Remove Green', log: ['close Green click'], rowClicks: 0, focusNext: 'Remove Blue', focusPrevious: 'Remove Red', left: ['Red']},
        async () => {
            scope().log.length = 0;
            const tags = () => Array.from(host('removable').querySelectorAll('aui-tag'));
            const green = removeOf(tags()[1]);
            const name = nameOf(green);
            green.focus();
            click(green);
            await sleep(20);
            const focusNext = nameOf(document.activeElement);
            const blue = removeOf(tags()[1]);
            click(blue);
            await sleep(20);
            const focusPrevious = nameOf(document.activeElement);
            return {name, log: scope().log.slice(0, 1), rowClicks: scope().rowClicks, focusNext, focusPrevious, left: tags().map(t => t.querySelector('.aui-tag__label').textContent.trim())};
        });

    T('TG8 on-close returning a promise: busy (aria-busy) and called once until it settles, the width kept; refused: the tag stays, not busy',
        {busy: 'true', calls: 1, sameWidth: true, after: null, stays: true},
        async () => {
            scope().log.length = 0;
            const tag = host('t-later');
            const width = rect(tag).width;
            click(removeOf(tag));
            click(removeOf(tag));
            await sleep(20);
            const busy = tag.getAttribute('aria-busy');
            const sameWidth = Math.abs(rect(tag).width - width) < 0.5;
            apply(s => s.pending.reject());
            await sleep(20);
            return {busy, calls: scope().log.filter(l => l === 'close later').length, sameWidth, after: tag.getAttribute('aria-busy'), stays: document.body.contains(tag)};
        });

    T('TG9 a disabled closable tag: its remove button is disabled (out of the tab order) and does nothing; a 2xs tag\'s remove target is still 24px (past the tag\'s edge)',
        {disabled: true, log: [], target: [true, true, true, true]},
        async () => {
            scope().log.length = 0;
            const off = removeOf(host('t-closed-off'));
            click(off);
            await sleep(20);
            const r = rect(removeOf(host('t-close-2xs')));
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            const hits = [[0, -11.5], [0, 11.5], [-11.5, 0], [11.5, 0]].map(([dx, dy]) => {
                const el = document.elementFromPoint(cx + dx, cy + dy);
                return !!el && el.closest('.aui-tag__remove') === removeOf(host('t-close-2xs'));
            });
            return {disabled: off.disabled, log: scope().log.slice(), target: hits};
        });

    T('TG10 checkable: a toggle button (aria-pressed) in the tab order; click, Enter and Space flip the model; the page\'s change shows; the width stays; ng-disabled: out of the tab order, nothing',
        {role: 'button', tab: 0, pressed: ['true', 'false', 'true', 'false'], fromPage: 'true', sameWidth: true, off: {tab: -1, aria: 'true', model: true}},
        async () => {
            const a = host('t-check-a');
            const width = rect(a).width;
            const pressed = [a.getAttribute('aria-pressed')];
            click(a);
            pressed.push(a.getAttribute('aria-pressed'));
            key(a, 'Enter');
            pressed.push(a.getAttribute('aria-pressed'));
            key(a, ' ');
            pressed.push(a.getAttribute('aria-pressed'));
            apply(s => { s.picked.a = true; });
            await sleep(20);
            const fromPage = a.getAttribute('aria-pressed');
            const sameWidth = Math.abs(rect(a).width - width) < 0.5;
            apply(s => { s.picked.b = true; });
            const off = host('t-check-off');
            click(off);
            await sleep(20);
            return {role: a.getAttribute('role'), tab: a.tabIndex, pressed, fromPage, sameWidth,
                off: {tab: off.tabIndex, aria: off.getAttribute('aria-disabled'), model: scope().picked.b}};
        });

    T('TG11 the class on a page\'s own <a> and <button>: the tag\'s height and colours; the button\'s click reaches the page',
        {linkAlike: true, buttonAlike: true, log: ['button tag']},
        async () => {
            scope().log.length = 0;
            const brand = document.createElement('aui-tag');
            brand.setAttribute('intent', 'brand');
            brand.textContent = 'Brand';
            host('t-link').parentNode.appendChild(brand);
            const same = el => ['height', 'background-color', 'color', 'font-size'].every(p => css(el, p) === css(brand, p));
            const result = {linkAlike: same(host('t-link')), buttonAlike: same(host('t-button'))};
            brand.remove();
            click(host('t-button'));
            await sleep(20);
            return Object.assign(result, {log: scope().log.slice()});
        });

    T('TG12 a page\'s span rules do not reach its label (padding, size, weight, colour)',
        {padding: '0px', size: '12px', weight: '400', sameColor: true},
        async () => {
            const tag = host('t-hostile');
            const label = tag.querySelector('.aui-tag__label');
            return {padding: css(label, 'padding-left'), size: css(label, 'font-size'), weight: css(label, 'font-weight'), sameColor: css(label, 'color') === css(tag, 'color')};
        });

    T('TG13 the label is marked by what its letters reach: capitals / digits / tall letters none, short letters only "short", a tail (g, p, y) "tail" (its padding below 0.5em); a {{ }} label by its written text, and again when it changes',
        {cap: '', short: 'short', tail: 'tail 6px', shortTail: 'short tail', follow: ['short', '']},
        async () => {
            const marks = id => {
                const label = host(id).querySelector('.aui-tag__label');
                return ['short', 'tail'].filter(m => label.classList.contains('aui-tag__label--' + m)).join(' ');
            };
            const follow = [marks('t-w-follow')];
            const scope = angular.element(host('t-w-follow')).scope();
            scope.$apply(() => { scope.word = 'Draft'; });
            await new Promise(resolve => setTimeout(resolve, 0));
            follow.push(marks('t-w-follow'));
            const tailPad = CSS.supports('text-box', 'trim-both cap alphabetic') ? css(host('t-w-tail').querySelector('.aui-tag__label'), 'padding-bottom') : '6px';
            return {cap: marks('t-w-cap'), short: marks('t-w-short'), tail: marks('t-w-tail') + ' ' + tailPad, shortTail: marks('t-w-short-tail'), follow};
        });

    T('TG14 aui-tag-group: max 3 of 6 shown, "+3 more" (aria-expanded false); it shows all ("Show less"), then 3 again; its size reaches its tags, its +N and Clear all (aui-button md); role group',
        {shown: [3, 6, 3], more: ['+3 more', 'Show less', '+3 more'], expanded: ['false', 'true', 'false'], heights: [34, 34], clearSize: 'md', role: 'group'},
        async () => {
            const group = host('g-main');
            const more = group.querySelector('.aui-tag-group__more');
            const shown = () => Array.from(group.querySelectorAll('aui-tag')).filter(t => t.getClientRects().length).length;
            const seen = {shown: [shown()], more: [more.textContent.trim()], expanded: [more.getAttribute('aria-expanded')]};
            for (let i = 0; i < 2; i++) {
                click(more);
                await sleep(10);
                seen.shown.push(shown());
                seen.more.push(more.textContent.trim());
                seen.expanded.push(more.getAttribute('aria-expanded'));
            }
            const clear = group.querySelector('.aui-tag-group__clear .aui-button');
            return Object.assign(seen, {
                heights: [Math.round(rect(group.querySelector('aui-tag')).height), Math.round(rect(more).height)],
                clearSize: clear && clear.getAttribute('data-size'),
                role: group.getAttribute('role')
            });
        });

    T('TG15 aui-tag-group: down to max, no "+N"; the last tag removed with the focus: the focus goes to the group; Clear all calls on-clear with $event, the page empties it, the focus (on Clear all) goes to the group and Clear all hides',
        {moreHidden: true, lastFocus: 'g-main', log: ['clear click'], clearFocus: 'g-main', clearHidden: true},
        async () => {
            const group = host('g-main');
            apply(s => { s.groupTags = ['Alpha', 'Bravo', 'Delta']; });
            await sleep(10);
            const moreHidden = group.querySelector('.aui-tag-group__more').hidden;
            // remove the tags one by one from the keyboard's focus: the last one hands the focus to the group
            apply(s => { s.groupTags = ['Alpha']; });
            await sleep(10);
            const remove = removeOf(group.querySelector('aui-tag'));
            remove.focus();
            click(remove);
            await sleep(20);
            const lastFocus = document.activeElement && document.activeElement.id;
            // Clear all
            apply(s => { s.groupTags = ['Alpha', 'Bravo']; s.log.length = 0; });
            await sleep(10);
            const clearButton = group.querySelector('.aui-tag-group__clear .aui-button');
            clearButton.focus();
            click(clearButton);
            await sleep(20);
            const result = {moreHidden, lastFocus, log: scope().log.slice(), clearFocus: document.activeElement && document.activeElement.id,
                clearHidden: group.querySelector('.aui-tag-group__clear').hidden};
            apply(s => { s.groupTags = ['Alpha', 'Bravo', 'Delta', 'Echo', 'Kilo', 'Lima']; });
            return result;
        });

    T('TG16 a custom colour\'s dot (variant="dot") 3:1 or more against its tag in the light, dark and black themes (a slate, black, white or pale one too); a colour in range keeps its own dot',
        {failing: [], kept: ['light #7c3aed', 'light #0891b2', 'dark #facc15', 'black #65a30d']},
        async () => {
            const $compile = angular.element(document.body).injector().get('$compile');
            const box = host('contrast');
            const colours = ['#334155', '#1e1b4b', '#000000', '#ffffff', '#fde68a', '#facc15', '#7c3aed', '#db2777', '#0891b2', '#65a30d'];
            box.innerHTML = colours.map(c => `<aui-tag color="${c}" variant="dot">${c}</aui-tag>`).join('');
            const s = scope().$new();
            $compile(box)(s);
            s.$digest();
            const failing = [];
            const kept = [];
            const keep = ['light #7c3aed', 'light #0891b2', 'dark #facc15', 'black #65a30d'];
            for (const [theme, surface] of [['light', '#ffffff'], ['dark', '#191919'], ['black', '#000000']]) {
                if (theme === 'light') document.documentElement.removeAttribute('data-aui-theme');
                else document.documentElement.setAttribute('data-aui-theme', theme);
                box.style.background = surface;
                await sleep(30);
                Array.prototype.forEach.call(box.querySelectorAll('aui-tag'), tag => {
                    const fill = css(tag, 'background-color');
                    const dot = paint([surface, fill, getComputedStyle(tag, '::before').backgroundColor]);
                    const r = ratio(dot, paint([surface, fill]));
                    const name = theme + ' ' + tag.textContent.trim();
                    if (r < 3) failing.push(name + ' ' + r.toFixed(2));
                    const own = paint([surface, fill, tag.textContent.trim()]);
                    if (keep.indexOf(name) >= 0 && dot.every((v, i) => Math.abs(v - own[i]) <= 1)) kept.push(name);
                });
            }
            document.documentElement.removeAttribute('data-aui-theme');
            s.$destroy();
            box.textContent = '';
            box.style.background = '';
            return {failing, kept};
        });

    async function withGroup(labels, max, check) {
        const $compile = angular.element(document.body).injector().get('$compile');
        const s = scope().$new();
        s.labels = labels;
        s.drop = label => { s.labels.splice(s.labels.indexOf(label), 1); };
        const el = $compile(`<aui-tag-group max="${max}">
            <aui-tag ng-repeat="label in labels track by label" closable ng-disabled="label === 'Off'" on-close="drop(label)">{{ label }}</aui-tag>
        </aui-tag-group>`)(s);
        document.body.appendChild(el[0]);
        try {
            s.$digest();
            await sleep(0);
            return await check(s, el[0], Array.from(el[0].querySelectorAll('.aui-tag__remove')));
        } finally {
            s.$destroy();
            el.remove();
        }
    }

    function bulkRemoval(keep) {
        const labels = Array.from({length: 40}, (_, i) => 'Tag ' + i);
        return withGroup(labels, labels.length, async (s, group, buttons) => {
            buttons[0].focus();
            let moves = 0;
            let scanned = 0;
            group.addEventListener('focusin', () => { moves += 1; });
            // Count the entries returned by list scans, independent of the speed of the machine.
            [group, group.querySelector('.aui-tag-group__items')].forEach(list => {
                const query = list.querySelectorAll.bind(list);
                list.querySelectorAll = selector => {
                    const matches = query(selector);
                    scanned += matches.length;
                    return matches;
                };
            });
            s.$apply(() => { s.labels = labels.slice(labels.length - keep); });
            await sleep(0);
            const target = keep ? buttons[buttons.length - keep] : group;
            return {moves, linear: scanned <= 2 * buttons.length, focused: document.activeElement === target};
        });
    }

    T('TG17 bulk removal keeps list scans linear and focuses the first survivor directly',
        {moves: 1, linear: true, focused: true}, () => bulkRemoval(2));

    T('TG18 removing all tags with the first focused hands focus straight to the group',
        {moves: 1, linear: true, focused: true}, () => bulkRemoval(0));

    function removeVisible(labels, max, index) {
        return withGroup(labels, max, async (s, group, buttons) => {
            buttons[index].focus();
            click(buttons[index]);
            await sleep(0);
            return buttons.indexOf(document.activeElement);
        });
    }

    T('TG19 max 1: removing the only visible tag focuses the newly revealed one',
        1, () => removeVisible(['A', 'B', 'C'], 1, 0));

    T('TG20 max 2: the newly revealed next tag wins over the previous one',
        2, () => removeVisible(['A', 'B', 'C'], 2, 1));

    T('TG21 a disabled neighbour is skipped on the way to the newly revealed tag',
        2, () => removeVisible(['A', 'Off', 'C'], 2, 0));

    T('TG22 on-close opens a dialog after the digest: no other tag takes focus even briefly',
        {removed: true, dialog: true, moves: 0}, () => withGroup(['A', 'B'], 2, async (s, group, buttons) => {
            const dialog = document.createElement('dialog');
            const ok = dialog.appendChild(document.createElement('button'));
            document.body.appendChild(dialog);
            try {
                buttons[0].focus();
                let moves = 0;
                group.addEventListener('focusin', () => { moves += 1; });
                s.drop = () => {
                    s.labels.shift();
                    // A non-modal dialog leaves the other buttons focusable, so a late handoff would steal focus.
                    s.$$postDigest(() => {
                        dialog.show();
                        ok.focus();
                    });
                };
                click(buttons[0]);
                await sleep(0);
                return {removed: !buttons[0].isConnected, dialog: document.activeElement === ok, moves};
            } finally {
                dialog.close();
                dialog.remove();
            }
        }));

    T('TG23 a second focused removal in the same turn uses the latest list and hands off focus only once',
        {moves: 1, focused: true}, () => withGroup(['A', 'B'], 2, async (s, group, buttons) => {
            buttons[0].focus();
            let moves = 0;
            buttons[1].addEventListener('focus', () => { moves += 1; });
            s.$apply(() => { s.labels = ['B', 'C']; });
            group.querySelectorAll('.aui-tag__remove')[1].focus();
            s.$apply(() => s.drop('C'));
            await sleep(0);
            return {moves, focused: document.activeElement === buttons[1]};
        }));

    T('TG0 no Angular errors on the page',
        {errors: []},
        async () => ({errors: AuiTest.angularErrors()}));

    AuiTest.run('aui-tag', tests);
})();
