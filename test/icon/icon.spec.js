// Icon suite (page: icon.html, fixture: icon.fixture.js):
// - aui-icon: the family's drawing by name (a family name in capitals too), the spinner, an icon font's classes, an
//   empty icon of the same size; decoration unless aria-label names it; the sizes of aui-button's icons and a number;
//   the intents' colours, else the text's; {{ }} followed; draw traced in each time it is shown; no watcher, no link
//   work for a static icon (built once, copied with a repeated row);
// - a page's rules for svg, path, span and i, and a container's icon tokens, do not change its look;
// - aui-status: nothing while idle (its room kept); the spinner, the drawn check, the cross; the texts written, else
//   the state's name for screen readers and as a tooltip; the outcome read out, not the loading; the same width and the
//   mark in the same place in every state; no drawing when it opens done; one watcher; parts back after a page's script
//   emptied it; gone during a state: nothing left.
(function () {
    const {sleep} = AuiTest;
    const scope = () => angular.element(document.body).scope();
    const apply = fn => { const s = scope(); s.$apply(() => fn(s)); };
    const host = id => document.getElementById(id);
    const rect = el => el.getBoundingClientRect();
    // a colour as rgb() (a color-mix() result is given as color(srgb r g b))
    const rgb = c => { const m = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(c); return m ? 'rgb(' + [m[1], m[2], m[3]].map(v => Math.round(v * 255)).join(', ') + ')' : c; };
    const near = (a, b, by) => Math.abs(a - b) <= (by === undefined ? 0.5 : by);
    const svgOf = id => host(id).querySelector('svg');
    const pathsOf = svg => svg ? Array.prototype.map.call(svg.querySelectorAll('path'), p => p.getAttribute('d')).join('|') : null;
    const drawing = name => pathsOf(angular.element(document.body).injector().get('auiIcons').draw(name, 'x'));
    const count = s => { let n = (s.$$watchers || []).length; for (let c = s.$$childHead; c; c = c.$$nextSibling) n += count(c); return n; };
    const watchersIn = id => Array.prototype.reduce.call(host(id).children, (n, el) => n + count(angular.element(el).scope()), 0);
    const parts = id => {
        const box = host(id).querySelector('.aui-status__box');
        const mark = box.querySelector('.aui-status__mark');
        const text = box.querySelector('.aui-status__text');
        const svg = mark ? mark.querySelector('svg') : null;
        return {box, mark, text, svg, spinner: !!mark && !!mark.querySelector('.aui-icon__spinner'),
            icon: svg ? (pathsOf(svg) === drawing('circle-check') ? 'circle-check' : pathsOf(svg) === drawing('circle-close') ? 'circle-close' : pathsOf(svg)) : null};
    };

    const tests = [];
    const T = (name, expect, fn) => tests.push({name, expect, fn});

    T('I1 a family icon by name: its drawing (a name in capitals too), 17.5px (md, as an aui-button\'s icon), hidden from screen readers; aria-label names it an image; a page\'s own role and aria-hidden kept',
        {plain: {paths: true, size: 17.5, hidden: 'true', role: null}, upper: true, named: {role: 'img', hidden: null}, own: {role: 'presentation', hidden: 'false'}},
        async () => {
            const r = rect(svgOf('i-plain'));
            return {plain: {paths: pathsOf(svgOf('i-plain')) === drawing('check'), size: Math.round(r.width * 100) / 100,
                    hidden: host('i-plain').getAttribute('aria-hidden'), role: host('i-plain').getAttribute('role')},
                upper: pathsOf(svgOf('i-upper')) === drawing('check'),
                named: {role: host('i-named').getAttribute('role'), hidden: host('i-named').getAttribute('aria-hidden')},
                own: {role: host('i-own-hidden').getAttribute('role'), hidden: host('i-own-hidden').getAttribute('aria-hidden')}};
        });

    T('I2 "spinner": the family\'s turning ring in the icon\'s box; an icon font\'s classes: its <i> in the same box; no name: an empty drawing of the same size',
        {spin: {ring: true, turns: 'aui-button-spin', box: true}, font: {classes: true, box: true}, empty: {paths: 0, box: true}},
        async () => {
            const box = rect(svgOf('i-plain')).width;
            const ring = host('i-spin').querySelector('.aui-icon__spinner');
            const font = host('i-font').querySelector('i');
            return {spin: {ring: !!ring, turns: getComputedStyle(ring).animationName, box: near(rect(host('i-spin')).width, box)},
                font: {classes: !!font && font.classList.contains('fa') && font.classList.contains('fa-user'), box: near(rect(font).width, box)},
                empty: {paths: svgOf('i-empty').querySelectorAll('path').length, box: near(rect(svgOf('i-empty')).width, box)}};
        });

    T('I3 sizes: xs to xl the icon of an aui-button of that size; a number in px (the spinner and an icon font\'s glyph in that box too)',
        {xs: true, sm: true, md: true, lg: true, xl: true, px24: 24, spin32: 32, font24: 24},
        async () => {
            const same = s => near(rect(svgOf('i-' + s)).width, rect(host('b-' + s).querySelector('.aui-button__svg')).width);
            return {xs: same('xs'), sm: same('sm'), md: same('md'), lg: same('lg'), xl: same('xl'),
                px24: Math.round(rect(svgOf('i-24')).width), spin32: Math.round(rect(host('i-spin-32')).width),
                font24: Math.round(rect(host('i-font-24').querySelector('i')).width)};
        });

    T('I4 colours: the intents\' (brand, neutral, success, warning, danger), without one the colour of the text around it',
        {brand: 'rgb(10, 88, 202)', neutral: 'rgb(100, 116, 139)', success: 'rgb(25, 135, 84)', warning: 'rgb(163, 74, 8)', danger: 'rgb(220, 53, 69)',
         inherit: 'rgb(120, 40, 200)'},
        async () => {
            const c = id => rgb(getComputedStyle(svgOf(id)).color);
            return {brand: c('i-brand'), neutral: c('i-neutral'), success: c('i-success'), warning: c('i-warning'), danger: c('i-danger'), inherit: c('i-inherit')};
        });

    T('I5 name, size and intent written with {{ }}: followed (a new drawing, the new size, the new colour)',
        {first: 'check', next: {paths: 'delete', size: 20, colour: 'rgb(220, 53, 69)'}, number: 30},
        async () => {
            const first = pathsOf(svgOf('i-live')) === drawing('check') ? 'check' : pathsOf(svgOf('i-live'));
            apply(s => { s.live.name = 'delete'; s.live.size = 'xl'; s.live.intent = 'danger'; });
            await sleep(20);
            const next = {paths: pathsOf(svgOf('i-live')) === drawing('delete') ? 'delete' : pathsOf(svgOf('i-live')),
                size: Math.round(rect(svgOf('i-live')).width), colour: getComputedStyle(svgOf('i-live')).color};
            apply(s => { s.live.size = '30'; });
            await sleep(20);
            const number = Math.round(rect(svgOf('i-live')).width);
            apply(s => { s.live.name = 'check'; s.live.size = 'md'; s.live.intent = ''; });
            return {first, next, number};
        });

    T('I6 draw: each time the icon is shown its line is traced (each path measured as 1, the family\'s keyframes); shown again, traced again',
        {first: {drawn: true, measured: true, keyframes: 'aui-button-draw'}, again: {newDrawing: true, drawn: true}},
        async () => {
            apply(s => { s.live.drawShown = true; });
            await sleep(20);
            const svg = svgOf('i-draw');
            const first = {drawn: svg.classList.contains('aui-icon__svg--draw'),
                measured: Array.prototype.every.call(svg.querySelectorAll('path'), p => p.getAttribute('pathLength') === '1'),
                keyframes: getComputedStyle(svg.querySelector('path')).animationName};
            apply(s => { s.live.drawShown = false; });
            await sleep(20);
            apply(s => { s.live.drawShown = true; });
            await sleep(20);
            const again = {newDrawing: svgOf('i-draw') !== svg, drawn: svgOf('i-draw').classList.contains('aui-icon__svg--draw')};
            apply(s => { s.live.drawShown = false; });
            return {first, again};
        });

    T('I7 a page\'s rules for svg and path (an element rule, one with an id) and for i do not change it: its size, its line, its colours',
        {size: true, line: {stroke: 'rgb(34, 34, 34)', width: '2px', fill: 'none'}, path: {stroke: true, fill: 'none'}, font: true},
        async () => {
            const svg = svgOf('i-hostile');
            const path = svg.querySelector('path');
            const font = host('i-hostile-font').querySelector('i');
            return {size: near(rect(svg).width, rect(svgOf('i-plain')).width) && near(rect(svg).height, rect(svgOf('i-plain')).height),
                line: {stroke: getComputedStyle(svg).stroke, width: getComputedStyle(svg).strokeWidth, fill: getComputedStyle(svg).fill},
                path: {stroke: getComputedStyle(path).stroke === getComputedStyle(svg).stroke, fill: getComputedStyle(path).fill},
                font: near(rect(font).width, rect(host('i-font').querySelector('i')).width)};
        });

    T('I8 a container\'s --aui-icon-size / --aui-icon-color reach its own icons; an icon\'s own size wins; a status\'s mark keeps its own',
        {tokens: {size: 40, colour: 'rgb(0, 128, 128)'}, own: true, statusMark: true},
        async () => {
            apply(s => { s.st.tokens = 'done'; });
            await sleep(20);
            const out = {tokens: {size: Math.round(rect(svgOf('i-tokens')).width), colour: getComputedStyle(svgOf('i-tokens')).color},
                own: near(rect(svgOf('i-tokens-own')).width, rect(svgOf('i-sm')).width),
                statusMark: near(rect(parts('s-tokens').svg).width, rect(svgOf('i-plain')).width) &&
                    getComputedStyle(parts('s-tokens').svg).color === 'rgb(25, 135, 84)'};
            apply(s => { s.st.tokens = ''; });
            return out;
        });

    T('I9 100 rows with two static icons and one status each: no watcher for the icons (no link work: the drawing is the template\'s, copied), one per status',
        {iconWatchers: 0, statusWatchers: 100, drawn: 200},
        async () => ({iconWatchers: watchersIn('many'), statusWatchers: watchersIn('statuses'),
            drawn: host('many').querySelectorAll('svg.aui-icon__svg').length}));

    // ------------------------------------------------------------------ aui-status

    T('S1 idle: an empty box (its mark and text made when it first shows a state), the room of its texts and of the mark held; a polite status, never focusable',
        {parts: 0, role: 'status', room: true, focusable: false, height: 17.5},
        async () => {
            const p = parts('s-text');
            return {parts: p.box.childNodes.length, role: host('s-text').getAttribute('role'),
                room: rect(p.box).width > 70, focusable: host('s-text').tabIndex >= 0 || !!host('s-text').querySelector('[tabindex], button, a'),
                height: Math.round(rect(p.box).height * 100) / 100};
        });

    T('S2 its states: loading the spinner and "Saving..." (not read out), done the drawn check in green and "Saved", failed a cross and "Not saved" in red; the width and the mark\'s place the same in every state',
        {loading: {spinner: true, text: 'Saving...', hidden: 'true'}, done: {icon: 'circle-check', drawn: true, text: 'Saved', hidden: null, colour: 'rgb(25, 135, 84)', textColour: 'rgb(100, 116, 139)'},
         failed: {icon: 'circle-close', drawn: false, text: 'Not saved', colour: 'rgb(220, 53, 69)'}, sameWidth: true, samePlace: true, neighbour: true},
        async () => {
            const w0 = rect(host('s-text')).width;
            const next0 = rect(host('s-after')).left;
            const widths = [];
            const places = [];
            const at = async state => {
                apply(s => { s.st.text = state; });
                await sleep(20);
                const p = parts('s-text');
                widths.push(rect(host('s-text')).width);
                places.push(rect(p.mark).left);
                return p;
            };
            let p = await at('loading');
            const loading = {spinner: p.spinner, text: p.text.textContent, hidden: p.text.getAttribute('aria-hidden')};
            p = await at('done');
            const done = {icon: p.icon, drawn: p.svg.classList.contains('aui-icon__svg--draw'), text: p.text.textContent,
                hidden: p.text.getAttribute('aria-hidden'), colour: getComputedStyle(p.svg).color, textColour: getComputedStyle(p.text).color};
            p = await at('failed');
            const failed = {icon: p.icon, drawn: p.svg.classList.contains('aui-icon__svg--draw'), text: p.text.textContent, colour: getComputedStyle(p.text).color};
            await at('');
            return {loading, done, failed, sameWidth: widths.every(w => near(w, w0)), samePlace: places.every(x => near(x, places[0])),
                neighbour: near(rect(host('s-after')).left, next0)};
        });

    T('S3 without texts: the mark alone (1.25em), the state\'s name for screen readers and as its tooltip; the size the same in every state',
        {loading: {name: 'Loading', hidden: true, title: 'Loading'}, done: {name: 'Done', title: 'Done'}, failed: {name: 'Failed', title: 'Failed'},
         square: true, idleTitle: null},
        async () => {
            const sizes = [];
            const at = async state => {
                apply(s => { s.st.alone = state; });
                await sleep(20);
                const p = parts('s-alone');
                sizes.push(rect(p.box).width);
                return {name: p.text.textContent, hidden: p.text.classList.contains('aui-status__text--hidden'), title: p.box.getAttribute('title')};
            };
            const loading = await at('loading');
            const done = await at('done');
            const failed = await at('failed');
            await at('');
            return {loading, done: {name: done.name, title: done.title}, failed: {name: failed.name, title: failed.title},
                square: sizes.every(w => near(w, 17.5)), idleTitle: parts('s-alone').box.getAttribute('title')};
        });

    T('S4 opened done: the check shown whole (no tracing on the page\'s first look); done again after another state: traced; the same state in later digests: the same drawing',
        {first: {icon: 'circle-check', drawn: false}, again: true, kept: true},
        async () => {
            const p = parts('s-first');
            const first = {icon: p.icon, drawn: p.svg.classList.contains('aui-icon__svg--draw')};
            apply(s => { s.st.first = 'loading'; });
            apply(s => { s.st.first = 'done'; });
            const svg = parts('s-first').svg;
            const again = svg.classList.contains('aui-icon__svg--draw');
            apply(() => {});
            apply(() => {});
            return {first, again, kept: parts('s-first').svg === svg};
        });

    T('S5 a text written with {{ }}: shown and its room followed; no state attribute: no watcher',
        {shown: 'Saved', longer: 'Saved to the server', grew: true, noneWatchers: 0},
        async () => {
            apply(s => { s.st.live = 'done'; });
            const shown = parts('s-live').text.textContent;
            const w = rect(host('s-live')).width;
            apply(s => { s.st.live = ''; s.st.doneText = 'Saved to the server'; });
            await sleep(30);
            apply(s => { s.st.live = 'done'; });
            const out = {shown, longer: parts('s-live').text.textContent, grew: rect(host('s-live')).width > w + 40,
                noneWatchers: (() => {
                    const child = scope().$new();
                    angular.element(document.body).injector().get('$compile')('<aui-status done-text="Saved"></aui-status>')(child);
                    const n = count(child);
                    child.$destroy();
                    return n;
                })()};
            apply(s => { s.st.live = ''; s.st.doneText = 'Saved'; });
            return out;
        });

    T('S6 sizes: the text and the mark of an aui-button of that size (13px and 16px text, 1.25em marks)',
        {sm: {font: '13px', mark: 16.25}, xl: {font: '16px', mark: 20}},
        async () => {
            apply(s => { s.st.sized = 'done'; });
            const of = id => ({font: getComputedStyle(parts(id).text).fontSize, mark: Math.round(rect(parts(id).svg).width * 100) / 100});
            const out = {sm: of('s-sm'), xl: of('s-xl')};
            apply(s => { s.st.sized = ''; });
            return out;
        });

    T('S7 a page\'s span rules do not reach its text (size, weight, colour, spacing, padding): as wide as an unstyled one',
        {font: '14px', weight: '400', colour: 'rgb(25, 135, 84)', spacing: 'normal', sameWidth: true},
        async () => {
            apply(s => { s.st.hostile = 'done'; s.st.first = 'done'; });
            const p = parts('s-hostile');
            return {font: getComputedStyle(p.text).fontSize, weight: getComputedStyle(p.text).fontWeight, colour: getComputedStyle(p.svg).color,
                spacing: getComputedStyle(p.text).letterSpacing, sameWidth: near(rect(host('s-hostile')).width, rect(host('s-first')).width)};
        });

    T('S8 a page\'s script that emptied the element: its next state brings the parts back; removed during a state: no error, nothing left behind',
        {back: {icon: 'circle-close', text: 'Failed'}, gone: true, errors: []},
        async () => {
            host('s-alone').innerHTML = '';
            apply(s => { s.st.alone = 'failed'; });
            const p = parts('s-alone');
            const back = {icon: p.icon, text: p.text.textContent};
            apply(s => { s.st.alone = ''; s.st.goneState = 'loading'; });
            apply(s => { s.st.gone = true; });
            await sleep(50);
            const gone = !host('s-gone');
            apply(s => { s.st.gone = false; s.st.goneState = ''; });
            return {back, gone, errors: window.__ngErrors.slice()};
        });

    // a status and an icon compiled into a container of the test's (removed after)
    const mount = (markup, cls) => {
        const box = document.createElement('div');
        if (cls) box.className = cls;
        box.innerHTML = markup;
        document.body.appendChild(box);
        const child = scope().$new();
        angular.element(document.body).injector().get('$compile')(box)(child);
        child.$digest();
        return {box, scope: child, done: () => { child.$destroy(); box.remove(); }};
    };

    T('S9 a text written with {{ }} changed while its state is shown: the new text shown (and with the state changed in the same digest)',
        {same: 'Saved at 10:02', together: 'Saved at 10:05', failed: 'Not saved: timeout'},
        async () => {
            const m = mount('<aui-status state="v.state" done-text="{{ v.done }}" failed-text="Not saved{{ v.why }}"></aui-status>');
            const text = () => m.box.querySelector('.aui-status__text').textContent;
            m.scope.$apply(() => { m.scope.v = {state: 'done', done: 'Saved at 10:01'}; });
            m.scope.$apply(() => { m.scope.v.done = 'Saved at 10:02'; });
            const same = text();
            m.scope.$apply(() => { m.scope.v.state = 'loading'; });
            m.scope.$apply(() => { m.scope.v.state = 'done'; m.scope.v.done = 'Saved at 10:05'; });
            const together = text();
            m.scope.$apply(() => { m.scope.v.state = 'failed'; });
            m.scope.$apply(() => { m.scope.v.why = ': timeout'; });
            const failed = text();
            m.done();
            return {same, together, failed};
        });

    T('S10 a page\'s span rules for size and place (width, height, min / max, position, inset, float, flex, display, white-space, text-align, text-indent) change nothing: its box, mark, text and an icon\'s spinner as in a plain container',
        {same: true},
        async () => {
            const style = document.createElement('style');
            style.textContent = '.span-rules span { display: inline; position: static; inset: 7px; float: left; width: 120px; height: 30px; ' +
                'min-width: 90px; max-width: 10px; min-height: 40px; max-height: 5px; flex: 1 1 300px; order: -1; box-sizing: content-box; ' +
                'white-space: normal; text-align: right; text-indent: 30px; }';
            document.head.appendChild(style);
            const markup = '<aui-status state="v" done-text="All changes saved"></aui-status> <aui-icon name="spinner"></aui-icon>';
            const plain = mount(markup);
            const page = mount(markup, 'span-rules');
            // each container the offset parent: offsets inside it, not two page offsets rounded apart (a container
            // starting at a fraction of a pixel moved a box by 1 in another font)
            [plain, page].forEach(m => { m.box.style.position = 'relative'; m.scope.$apply(() => { m.scope.v = 'done'; }); });
            // the boxes as laid out (offsets: the spinner turns, its drawn rectangle with it), against the container
            const geometry = m => Array.prototype.map.call(m.box.querySelectorAll('.aui-status__box, .aui-status__mark, .aui-status__text, .aui-icon__spinner'), el => {
                const inside = el.offsetParent !== m.box.offsetParent;
                return [el.offsetLeft - (inside ? 0 : m.box.offsetLeft), el.offsetTop - (inside ? 0 : m.box.offsetTop), el.offsetWidth, el.offsetHeight].join(',') +
                    ' ' + getComputedStyle(el).textIndent + ' ' + getComputedStyle(el).whiteSpace + ' ' + getComputedStyle(el).textAlign;
            });
            const a = geometry(plain);
            const b = geometry(page);
            plain.done();
            page.done();
            style.remove();
            return {same: JSON.stringify(a) === JSON.stringify(b) || {plain: a, page: b}};
        });

    T('I10 name="Spinner" (capitals): the spinner; the hidden attribute hides an icon and a status',
        {spinner: true, hidden: [0, 0], shown: [true, true]},
        async () => {
            const m = mount('<aui-icon name="Spinner"></aui-icon><aui-icon name="check" hidden></aui-icon>' +
                '<aui-status state="v" done-text="Saved" hidden></aui-status>');
            m.scope.$apply(() => { m.scope.v = 'done'; });
            const spinner = !!m.box.querySelector('aui-icon .aui-icon__spinner');
            const els = [m.box.children[1], m.box.children[2]];
            const hidden = els.map(el => el.getBoundingClientRect().width);
            els.forEach(el => el.removeAttribute('hidden'));
            const shown = els.map(el => el.getBoundingClientRect().width > 10);
            m.done();
            return {spinner, hidden, shown};
        });

    T('S11 state written with {{ }}: followed as an expression is (opened idle, then done: traced; opened done: whole); the same markup compiled a second time: one status',
        {live: ['done', true, 'loading', 'done', true], openedDone: ['done', false], boxes: 1, text: 'Saved'},
        async () => {
            const m = mount('<aui-status state="{{ v }}" done-text="Saved"></aui-status>');
            const state = () => (m.box.querySelector('.aui-status__box').getAttribute('data-state') || '');
            const traced = () => !!m.box.querySelector('.aui-icon__svg--draw');
            m.scope.$apply(() => { m.scope.v = 'done'; });
            const live = [state(), traced()];
            m.scope.$apply(() => { m.scope.v = 'loading'; });
            live.push(state());
            m.scope.$apply(() => { m.scope.v = 'done'; });
            live.push(state(), traced());
            m.done();
            const opened = mount('<aui-status state="{{ \'done\' }}" done-text="Saved"></aui-status>');
            const openedDone = [opened.box.querySelector('.aui-status__box').getAttribute('data-state'), !!opened.box.querySelector('.aui-icon__svg--draw')];
            opened.done();
            const twice = mount('<aui-status state="v" done-text="Saved"></aui-status>');
            angular.element(document.body).injector().get('$compile')(twice.box.firstChild)(twice.scope);
            twice.scope.$apply(() => { twice.scope.v = 'done'; });
            const out = {live, openedDone, boxes: twice.box.querySelectorAll('.aui-status__box').length, text: twice.box.textContent};
            twice.done();
            return out;
        });

    T('S12 its text\'s clip a quarter line taller above and below (a tall font\'s letters kept whole), the line centred on the mark as before; a static text\'s room is the template\'s (copied with a row, no work per row)',
        {taller: true, centred: true, roomInTemplate: true},
        async () => {
            const m = mount('<aui-status state="v" done-text="Saving gjpqy" size="xl"></aui-status>');
            m.scope.$apply(() => { m.scope.v = 'done'; });
            const box = rect(m.box.querySelector('.aui-status__box'));
            const text = m.box.querySelector('.aui-status__text');
            const clip = rect(text);
            const range = document.createRange();
            range.selectNodeContents(text);
            const line = range.getBoundingClientRect();
            const em = parseFloat(getComputedStyle(text).fontSize);
            const out = {taller: clip.top <= box.top - 0.24 * em && clip.bottom >= box.bottom + 0.24 * em,
                centred: near((line.top + line.bottom) / 2, (box.top + box.bottom) / 2, 0.75)};
            m.done();
            // the compiled template of a repeated status: its room is already there before any row is linked
            const tpl = angular.element('<div><aui-status state="r" done-text="Saved" failed-text="Not saved"></aui-status></div>');
            angular.element(document.body).injector().get('$compile')(tpl);
            out.roomInTemplate = tpl[0].querySelector('.aui-status__box').getAttribute('data-room') === 'Saved\nNot saved';
            return out;
        });

    T('I11 size in px written with its unit (24px) as without (24); a contrast theme keeps the spinner\'s open quarter (a rule of the stylesheet: the runner cannot switch the theme)',
        {sizes: [24, 24], forcedRule: true},
        async () => {
            const m = mount('<aui-icon name="check" size="24px"></aui-icon><aui-icon name="check" size="24"></aui-icon>');
            const sizes = Array.prototype.map.call(m.box.querySelectorAll('svg'), svg => Math.round(rect(svg).width));
            m.done();
            let forcedRule = false;
            Array.prototype.forEach.call(document.styleSheets, sheet => {
                let rules;
                try { rules = sheet.cssRules; } catch (e) { return; }
                Array.prototype.forEach.call(rules, rule => {
                    if (!rule.media || rule.media.mediaText.indexOf('forced-colors') < 0) return;
                    Array.prototype.forEach.call(rule.cssRules, one => {
                        if (/aui-icon__spinner/.test(one.selectorText) && one.style.borderTopColor === 'transparent' && one.style.forcedColorAdjust === 'none') forcedRule = true;
                    });
                });
            });
            return {sizes, forcedRule};
        });

    // AuiStatus.track
    const tracker = () => angular.element(document.body).injector().get('AuiStatus');
    const $qOf = () => angular.element(document.body).injector().get('$q');

    T('H1 AuiStatus.track: loading at once, done when the work resolves, back to idle after doneFor; its promise gives the work\'s value; doneFor 0: done stays',
        {steps: ['loading', 'done', ''], value: 'r7', kept: 'done'},
        async () => {
            const row = {};
            const q = $qOf().defer();
            let value = null;
            apply(() => { tracker().track(row, 'state', q.promise, {doneFor: 80}).then(v => { value = v; }); });
            const steps = [row.state];
            apply(() => { q.resolve('r7'); });
            steps.push(row.state);
            await sleep(200);
            steps.push(row.state);
            const other = {};
            apply(() => { tracker().track(other, 'state', 'now', {doneFor: 0}); });
            await sleep(100);
            return {steps, value, kept: other.state};
        });

    T('H2 failed stays; only the latest work of a row shows: an older save answering late (after or before the newer) changes nothing',
        {failed: 'failed', lateOld: ['loading', 'done', 'done'], earlyNew: ['done', 'done']},
        async () => {
            const $q = $qOf();
            const row = {};
            apply(() => { tracker().track(row, 'state', $q.reject('x')); });
            const failed = row.state;
            const a = $q.defer();
            const b = $q.defer();
            apply(() => { tracker().track(row, 'state', a.promise, {doneFor: 0}); tracker().track(row, 'state', b.promise, {doneFor: 0}); });
            const lateOld = [row.state];
            apply(() => { b.resolve(); });
            lateOld.push(row.state);
            apply(() => { a.reject(); });
            lateOld.push(row.state);
            const c = $q.defer();
            const d = $q.defer();
            const row2 = {};
            apply(() => { tracker().track(row2, 'state', c.promise, {doneFor: 0}); tracker().track(row2, 'state', d.promise, {doneFor: 0}); });
            apply(() => { d.resolve(); });
            const earlyNew = [row2.state];
            apply(() => { c.reject(); });
            earlyNew.push(row2.state);
            return {failed, lateOld, earlyNew};
        });

    T('H3 300 rows done together go back to idle together (one digest); a row the page changed meanwhile keeps the page\'s value; a shorter doneFor added later is not held by a longer one',
        {idle: 299, pageKept: 'failed', digests: 1, shortFirst: ['', 'done']},
        async () => {
            const rows = Array.from({length: 300}, () => ({}));
            const q = $qOf().defer();
            apply(() => { rows.forEach(r => tracker().track(r, 'state', q.promise, {doneFor: 120})); });
            apply(() => { q.resolve(); });
            apply(() => { rows[0].state = 'failed'; });
            let digests = 0;
            const off = scope().$root.$watch(() => { digests++; });
            await sleep(30);
            digests = 0;
            await sleep(250);
            off();
            const longRow = {};
            const shortRow = {};
            apply(() => { tracker().track(longRow, 'state', 'x', {doneFor: 600}); });
            apply(() => { tracker().track(shortRow, 'state', 'x', {doneFor: 60}); });
            await sleep(200);
            return {idle: rows.filter(r => r.state === '').length, pageKept: rows[0].state, digests: Math.min(digests, 1) === 1 && digests <= 3 ? 1 : digests,
                shortFirst: [shortRow.state, longRow.state]};
        });

    T('S13 stretched by a flex row or a grid (beside a 40px item: the row\'s default stretch): its line in the middle of the row, as an icon\'s',
        {flex: true, grid: true, icon: true},
        async () => {
            const tall = '<i style="display:block;width:10px;height:40px"></i>';
            const m = mount('<div style="display:flex">' + tall + '<aui-status state="v" done-text="Saved"></aui-status><aui-icon name="info"></aui-icon></div>' +
                '<div style="display:grid;grid-template-columns:auto auto">' + tall + '<aui-status state="v" done-text="Saved"></aui-status></div>');
            m.scope.$apply(() => { m.scope.v = 'done'; });
            const rows = m.box.children;
            const mid = r => (r.top + r.bottom) / 2;
            const centred = (row, el) => near(mid(rect(el)), mid(rect(row)), 1);
            const out = {flex: centred(rows[0], rows[0].querySelector('.aui-status__box')), grid: centred(rows[1], rows[1].querySelector('.aui-status__box')),
                icon: centred(rows[0], rows[0].querySelector('aui-icon > .aui-icon__svg'))};
            m.done();
            return out;
        });

    T('H4 work given as a function: run once, at once, its answer followed (loading, then done, its value); one that throws: failed, the error reported to the page, the promise rejected with it',
        {called: 1, steps: ['loading', 'done'], value: 'v9', thrown: {state: 'failed', reported: 1, reason: 'boom'}},
        async () => {
            const $q = $qOf();
            const row = {};
            const q = $q.defer();
            let called = 0;
            let value = null;
            apply(() => { tracker().track(row, 'state', () => { called++; return q.promise; }, {doneFor: 0}).then(v => { value = v; }); });
            const steps = [row.state];
            apply(() => { q.resolve('v9'); });
            steps.push(row.state);
            const bad = {};
            let reason = null;
            const before = window.__ngErrors.length;
            apply(() => { tracker().track(bad, 'state', () => { throw new Error('boom'); }).catch(e => { reason = e.message; }); });
            // the error reported to the page's $exceptionHandler (this suite's fixture keeps them): expected here, taken
            // out so that the run counts no stray error
            const mine = window.__ngErrors.splice(before).filter(m => m === 'boom');
            return {called, steps, value, thrown: {state: bad.state, reported: mine.length, reason}};
        });

    AuiTest.run('aui-* family: aui-icon and aui-status', tests);
})();
