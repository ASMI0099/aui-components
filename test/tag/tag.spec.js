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

    T('TG1 the default: aui-select\'s tag colours (fill, text, border), 24px, aui-button\'s 4px corners, 12px text, the label wrapped and centred across (a wider tag too) and down (its capitals\' box: equal room above and below, every size); the class on a page\'s span looks the same',
        {select: true, height: 24, radius: '4px', font: '12px', label: 'Draft', centred: true, down: true, classAlike: true},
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
                down: !CSS.supports('text-box', 'trim-both cap alphabetic') || ['t-plain', 't-sm', 't-lg', 't-pill'].every(id => {
                    const t = rect(host(id));
                    const label = host(id).querySelector('.aui-tag__label');
                    const l = rect(label);
                    return css(label, 'padding-top') === css(label, 'padding-bottom') && Math.abs((l.top - t.top) - (t.bottom - l.bottom)) < 0.1;
                }),
                classAlike: same(tag, host('t-class'), ['background-color', 'color', 'border-top-color', 'height', 'font-size'])
            };
        });

    T('TG2 sizes and shapes: sm 20px, lg 28px (13px text), shape="pill" round ends',
        {sm: 20, lg: 28, lgFont: '13px', pill: '12px'},
        async () => ({
            sm: Math.round(rect(host('t-sm')).height),
            lg: Math.round(rect(host('t-lg')).height),
            lgFont: css(host('t-lg'), 'font-size'),
            pill: css(host('t-pill'), 'border-top-left-radius')
        }));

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
            const colours = ['#7c3aed', '#0891b2', '#db2777', '#65a30d', '#facc15', '#334155', '#ff4d4f', '#a3e635'];
            let html = '';
            intents.forEach(i => variants.forEach(v => { html += `<aui-tag intent="${i}" variant="${v}">${i} ${v}</aui-tag>`; }));
            colours.forEach(c => ['soft', 'solid'].forEach(v => { html += `<aui-tag color="${c}" variant="${v}">${c} ${v}</aui-tag>`; }));
            box.innerHTML = html;
            const s = scope().$new();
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
        {withinRoom: true, cut: true, tip: 'A category name far longer than its room', shortTip: null, maxWidth: '80px'},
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
                maxWidth: host('t-max').style.maxWidth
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

    T('TG9 a disabled closable tag: its remove button does nothing',
        {log: []},
        async () => {
            scope().log.length = 0;
            click(removeOf(host('t-closed-off')));
            await sleep(20);
            return {log: scope().log.slice()};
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

    T('TG0 no Angular errors on the page',
        {errors: []},
        async () => ({errors: AuiTest.angularErrors()}));

    AuiTest.run('aui-tag', tests);
})();
