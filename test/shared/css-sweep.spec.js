// css-sweep suite (page: css-sweep.html): every CSS property the browser knows, one at a time, set by a page rule in
// the two scenes (test/perf/page-css.html with its panels open, test/perf/page-css-more.html with a dialog, a message
// box and notices), in four ways:
//   direct    on every element the library draws (`:not(<the page's own>) { p: odd }`): a page's rule for its elements;
//   initial   the same with `initial`: a page's reset;
//   inherit   on the page's own elements around the fields (body, the layout boxes, the field elements): what the
//             parts take by inheritance (inherited properties only);
//   pseudo    on the ::before and ::after of every element the library draws.
// Each part is read before and with the rule: its box (from its field element, or its panel, dialog or notice) and
// the property. A property that moves or resizes a part, or changes it (but for the properties that draw nothing,
// NO_LOOK, but on an svg's shapes their paint: SVG_PAINT), is a leak: the library sets that property on that part.
// ALLOWED and IN_DIALOGS list the leaks kept by design.
// The odd value is the browser's: the first of ODD it takes for the property that changes an element.
(function () {
    const {until, frames, sleep} = AuiTest;
    const FRAME_IDS = ['main', 'more'];
    const frame = id => document.getElementById(id).contentWindow;

    // the page's own elements: its layout boxes, the field elements it places, its content inside a part
    // (its head, scripts and styles too: `display: block` on them shows their text, the page's own)
    const PAGE = 'html, head, head *, script, style, template, body, form, .gallery, .gallery > div, .open-area, .open-area > div, .scene, .scene > div, ' +
        // aui-textarea is the page's; the aui-input its directive puts inside (with the attributes, data-probe too) is not
        '[data-probe]:not(aui-textarea > *), aui-textarea, ' +
        // a tag is the page's own element (its look the page may change: css-boost PAGE_OWNED), the group's "+N" is drawn as one
        'aui-tag, .aui-tag, .aui-tag-group__more, ' +
        'aui-field-group > *, .aui-tag-group__items > *, [data-copy], [data-copy] *, popover-content, popover-content *, ' +
        // a dialog's content: the page's in a dialog it writes; in one a service opens, the library's (its slots have a
        // class) around the page's text or markup
        // a popover's trigger of the page's own, and the boxes around it, which its text sizes
        'popover-trigger, popover-trigger *, [data-page-trigger] .aui-popover, [data-page-trigger] .aui-popover__trigger, ' +
        'popover-title, popover-title *, content:not([class*="-slot"]), content:not([class*="-slot"]) *, .aui-imperative-modal__content *, ' +
        '.aui-message-box__content *, table, tbody, tr, td';
    // where a part's box is read from: its panel, dialog or notice, else its field element
    const ANCHOR = '.aui-select__panel, .aui-popover__panel, dialog, .aui-modal--fallback, .aui-message';
    // what the library puts in the body
    const OVERLAYS = '.aui-select__panel, .aui-popover__panel, dialog, .aui-modal--fallback, aui-message-host, aui-message-box-host, aui-modal-host';
    // around the fields: what a page's inherited property reaches the parts through (the page's boxes around the field
    // elements; a rule on a field element itself is the page's own on an element it places, and the tag's element is
    // the tag)
    const AROUND = 'html, body, form, .gallery, .gallery > div, .open-area, .open-area > div, .scene, .scene > div';
    // the sweep's own constant rule: no transition runs (a value read on its way would hide a change); stronger than
    // any rule of the library's (three ids)
    const STILL = ':not(#s1):not(#s2):not(#s3), :not(#s1):not(#s2):not(#s3)::before, :not(#s1):not(#s2):not(#s3)::after ' +
        '{ transition: none !important; }';

    // properties that draw nothing and change no behaviour a user meets: timing, scrolling, paging, counters, hints
    const NO_LOOK = /^(transition|animation|will-change|counter-|scroll-|overscroll-|orphans|widows|page|break-|speak|contain-intrinsic|view-transition|timeline-scope|view-timeline|scroll-timeline|animation-timeline|animation-range|transition-behavior|interpolate-size|anchor-|position-anchor|position-try|position-visibility|text-size-adjust|-webkit-locale|math-|ruby-|quotes|caret-animation|reading-flow|reading-order|interactivity|dynamic-range-limit|-webkit-highlight|-webkit-tap-highlight-color|-webkit-user-drag|font-optical-sizing|hyphenate-|-webkit-rtl-ordering|-webkit-print-color-adjust|print-color-adjust|shape-|offset-|-webkit-mask-box|buffered-rendering|color-interpolation|color-rendering|dominant-baseline|baseline-shift|marker|mask-type|paint-order|r$|rx$|ry$|cx$|cy$|x$|y$|d$|vector-effect|stop-|flood-|lighting-color|clip-rule|fill-rule|fill-opacity|stroke-|text-anchor|alignment-baseline)/;

    // by design (styles/parts.css): the fields take the page's font family; a page's section that it hides, disables or
    // marks (visibility, pointer-events, cursor, user-select) and its direction pass into them
    const ALLOWED = ['inherit font-family', 'inherit visibility', 'inherit pointer-events', 'inherit cursor', 'inherit user-select',
        'inherit -webkit-user-select', 'inherit direction',
        // a page in vertical writing lays the field element itself out across, as one written right to left (neither is
        // supported); the parts keep horizontal text inside
        'inherit writing-mode', 'inherit -webkit-writing-mode', 'inherit text-orientation', 'inherit -webkit-text-orientation',
        // drawn on the template's whitespace inside the page's own field element: a mark on a line of its own
        'inherit -webkit-text-security',
        // an icon's geometry is its shapes' attributes (d, r, cx...: Safari takes no `d` from a stylesheet, so it cannot
        // be the stylesheet's); a page's rule that sets geometry on every shape, or resets it, reaches them. Page
        // resets leave svg shapes out for that reason.
        ...['d', 'r', 'rx', 'ry', 'cx', 'cy', 'x', 'y'].reduce((all, p) => all.concat(['direct ' + p, 'initial ' + p]), [])];

    // by design in a dialog: its body is the page's content (a dialog opened from code too, its text the page's), in the
    // page's text size, as in the page's font family; the dialog's parts move with the body it holds
    const IN_DIALOGS = ['inherit font-size', 'inherit line-height'];

    // what draws on an svg's shapes though nothing else (NO_LOOK elsewhere): checked on svg elements
    const SVG_PAINT = /^(fill-|stroke-|paint-order|marker|vector-effect|shape-rendering)/;

    // not swept: column-height on every element makes the browser lay the whole page out as rows of columns, minutes of
    // layout per rule; no part is a multi-column box
    const SKIPPED = ['column-height'];

    // candidate odd values, most visible first; per property the first the browser takes that changes an element
    const ODD = ['rgb(255, 0, 255)', 'blur(2px)', 'rotate(7deg)', 'translate(5px, 5px)', 'scale(1.2)', '0.4', '17px', '9px 13px',
        '3px dashed rgb(255, 0, 255)', 'inset(3px)', 'circle(30%)', 'help', 'italic', '900', 'uppercase', 'small-caps', 'line-through',
        'wavy', 'pre', 'nowrap', 'break-all', 'anywhere', 'rtl', 'vertical-rl', 'upright', 'right', 'center', 'justify', 'end', 'bottom',
        'middle', 'super', 'hidden', 'scroll', 'clip', 'collapse', 'absolute', 'fixed', 'block', 'inline-block', 'flex', 'grid', 'table',
        'contents', 'none', 'column', 'row-reverse', 'wrap', 'space-between', 'stretch', 'baseline', 'multiply', 'difference', 'isolate',
        'content-box', 'border-box', 'padding-box', 'both', 'horizontal', 'crosshair', 'all', 'auto', '3', '2', '0', '1', '5s', 'ease-in',
        'paused', 'square', 'decimal', 'inside', '"x"', 'cover', 'contain', 'repeat-x', 'local', 'smooth', 'manipulation', 'textfield',
        'button', 'dense', 'span 2', '1fr 2fr', '10%', 'thin', 'thick', 'double', 'groove', 'outset', 'avoid', 'always', 'manual', 'loose',
        'strict', 'keep-all', 'balance', 'optimizeSpeed', 'geometricPrecision', 'pixelated', 'dark', 'only light', 'fill', 'stroke',
        'subtract', 'luminance', 'alpha', 'under', 'from-font', 'off', 'on', 'small', 'large', 'larger', 'smaller', 'xx-large', 'condensed',
        'expanded', '"liga" 0', '"wght" 300', 'oblique 10deg', 'normal', 'unset'];

    function label(el) {
        const host = el.closest('[data-probe]');
        const cls = typeof el.className === 'string' ? (el.className.split(/\s+/).find(c => /^aui-/.test(c)) || el.className.split(/\s+/)[0]) : '';
        const where = host ? host.getAttribute('data-probe') : (el.closest(OVERLAYS) || el).tagName.toLowerCase();
        return where + ' / ' + (cls ? '.' + cls : el.tagName.toLowerCase());
    }

    // the elements the library draws in a scene, each with the element its box is read from; of the elements alike in
    // one field, panel, dialog or notice (the same element, classes and place: a calendar's 42 days, a list's rows) the
    // first stands for the rest
    function parts(w) {
        const d = w.document;
        const roots = [...d.querySelectorAll('[data-probe]')].concat([...d.querySelectorAll(OVERLAYS)]);
        const seen = new Set();
        const alike = new Map();
        const out = [];
        roots.forEach(root => {
            [root].concat([...root.querySelectorAll('*')]).forEach(el => {
                if (seen.has(el) || el.matches(PAGE) || /^(SCRIPT|STYLE|TEMPLATE)$/.test(el.tagName)) return;
                seen.add(el);
                // (aui-textarea's: the page's aui-textarea, not the aui-input in it, which is a part)
                const anchor = el.closest(ANCHOR) || el.closest('[data-probe]:not(aui-textarea > *), aui-textarea') || el;
                const parent = el.parentElement;
                const kind = label(el) + '|' + el.className + '|' + (parent ? parent.tagName + '.' + parent.className : '') + '|' +
                    [...el.attributes].map(a => a.name).sort().join(',');
                const key = anchor;
                if (!alike.has(key)) alike.set(key, new Map());
                const kinds = alike.get(key);
                const n = (kinds.get(kind) || 0) + 1;
                kinds.set(kind, n);
                if (n > 1) return;
                out.push({el, anchor, label: label(el)});
            });
        });
        return out;
    }

    function boxes(list) {
        const round = n => Math.round(n * 2) / 2;
        return list.map(p => {
            const r = p.el.getBoundingClientRect(), a = p.anchor.getBoundingClientRect();
            return [r.left - a.left, r.top - a.top, r.width, r.height].map(round).join(' ') +
                (p.anchor === p.el ? ' @' + [r.left, r.top].map(round).join(' ') : '');
        });
    }
    // What a part draws, read to tell a change a user sees from a value that changes nothing on that part (a wrapper's
    // font size, a div's border-collapse): what every box draws and how it behaves; the text look of a part that draws
    // text; the paint of an icon's shapes; the layout of a table's parts.
    const SIG_BOX = ['display', 'visibility', 'opacity', 'filter', 'backdrop-filter', 'transform', 'translate', 'rotate', 'scale', 'clip-path',
        'mask-image', 'mix-blend-mode', 'z-index', 'cursor', 'pointer-events', 'user-select', 'background-color', 'background-image',
        'background-size', 'background-position', 'background-repeat', 'background-clip', 'border-top-color', 'border-right-color',
        'border-bottom-color', 'border-left-color', 'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
        'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius', 'border-image-source',
        'box-shadow', 'outline-style', 'outline-color', 'outline-width', 'outline-offset', 'appearance', 'overflow-x', 'overflow-y',
        'content-visibility', 'color-scheme', 'accent-color', 'scrollbar-color', 'scrollbar-width', 'resize', 'object-fit', 'image-rendering',
        'list-style-type', 'list-style-position', 'list-style-image'];
    const SIG_TEXT = ['color', 'caret-color', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'font-variant-caps',
        'font-variant-ligatures', 'font-variant-numeric', 'font-variant-east-asian', 'font-variant-position', 'font-variant-alternates',
        'font-feature-settings', 'font-variation-settings', 'font-kerning', 'font-size-adjust', 'font-synthesis-weight', 'font-synthesis-style',
        'font-synthesis-small-caps', 'font-palette', 'font-language-override', 'font-optical-sizing', 'letter-spacing', 'word-spacing',
        'line-height', 'text-transform', 'text-indent', 'text-align', 'text-align-last', 'text-justify', 'text-decoration-line',
        'text-decoration-color', 'text-decoration-style', 'text-decoration-thickness', 'text-decoration-skip-ink', 'text-underline-offset',
        'text-underline-position', 'text-shadow', 'text-emphasis-style', 'text-emphasis-color', 'text-emphasis-position', 'white-space-collapse',
        'text-wrap-mode', 'text-wrap-style', 'word-break', 'overflow-wrap', 'line-break', 'hyphens', 'tab-size', 'text-rendering',
        '-webkit-font-smoothing', '-webkit-text-stroke-width', '-webkit-text-stroke-color', '-webkit-text-fill-color', '-webkit-text-security',
        'writing-mode', 'text-orientation', 'text-combine-upright', 'direction', 'unicode-bidi', 'text-autospace', 'text-overflow'];
    const SIG_SVG = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset',
        'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'paint-order', 'vector-effect', 'shape-rendering', 'marker-start', 'marker-mid',
        'marker-end'];
    const SIG_TABLE = ['border-collapse', 'border-spacing', 'caption-side', 'empty-cells', 'table-layout', 'vertical-align'];
    function signatureOf(el, pseudoText) {
        const text = pseudoText || /^(INPUT|TEXTAREA)$/.test(el.tagName) ||
            [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim());
        const svg = el.namespaceURI === 'http://www.w3.org/2000/svg';
        const table = /^(TABLE|THEAD|TBODY|TR|TD|TH)$/.test(el.tagName);
        return SIG_BOX.concat(text ? SIG_TEXT : [], svg ? SIG_SVG : [], table ? SIG_TABLE : []);
    }

    // a scene's live computed styles: each part's, and each ::before / ::after a part draws (content set), each with
    // what it draws (its signature)
    function styles(w, list) {
        const own = list.map(p => w.getComputedStyle(p.el));
        const sig = list.map(p => signatureOf(p.el, false));
        const pseudo = [];
        list.forEach((p, i) => ['::before', '::after'].forEach(ps => {
            const s = w.getComputedStyle(p.el, ps);
            if (s.content !== 'none' && s.content !== 'normal') {
                pseudo.push({i, ps, s, label: p.label + ps, sig: signatureOf(p.el, /^["']/.test(s.content)).concat(['content', 'width', 'height', 'left', 'top', 'right', 'bottom', 'position', 'margin-top', 'margin-left'])});
            }
        }));
        return {own, sig, pseudo};
    }

    // the odd value of a property, and whether it is inherited (read on a probe in this page, outside the scenes)
    function oddOf(w, prop) {
        const d = w.document;
        const outer = d.createElement('div');
        const inner = d.createElement('div');
        // out of the flow: a width it does not take from its parent is not taken for inherited
        inner.style.position = 'absolute';
        outer.appendChild(inner);
        d.body.appendChild(outer);
        const base = w.getComputedStyle(inner).getPropertyValue(prop);
        let odd = null;
        for (const v of ODD) {
            if (!w.CSS.supports(prop, v)) continue;
            inner.style.setProperty(prop, v);
            const now = w.getComputedStyle(inner).getPropertyValue(prop);
            inner.style.removeProperty(prop);
            if (now !== base) { odd = v; break; }
        }
        let inherited = false;
        if (odd !== null) {
            outer.style.setProperty(prop, odd);
            inherited = w.getComputedStyle(inner).getPropertyValue(prop) === w.getComputedStyle(outer).getPropertyValue(prop) &&
                w.getComputedStyle(inner).getPropertyValue(prop) !== base;
        }
        outer.remove();
        return {odd, inherited};
    }

    const RULES = {
        direct: (p, v) => `:not(${PAGE}) { ${p}: ${v}; }`,
        initial: p => `:not(${PAGE}) { ${p}: initial; }`,
        inherit: (p, v) => `${AROUND} { ${p}: ${v}; }`,
        pseudo: (p, v) => `:not(${PAGE})::before, :not(${PAGE})::after { ${p}: ${v}; }`
    };

    let isReady = false;
    async function ready() {
        if (isReady) return;
        await Promise.all(FRAME_IDS.map(id => until(() => frame(id).angular && frame(id).document.querySelector('[data-probe] *'), 15000)));
        await until(() => frame('more').__overlays && frame('more').document.querySelector('dialog[open]'), 10000);
        const s = frame('main').angular.element(frame('main').document.body).scope();
        s.apiS.open(); s.apiT.open(); s.apiD.open(); s.apiP.open(); s.$apply();
        await until(() => frame('main').document.querySelectorAll('.aui-select__panel--open').length >= 3 &&
            frame('main').document.querySelector('.aui-popover__panel--in'), 5000);
        await sleep(900);
        FRAME_IDS.forEach(id => {
            const w = frame(id);
            if (w.document.activeElement && w.document.activeElement.blur) w.document.activeElement.blur();
            const still = w.document.createElement('style');
            still.textContent = STILL;
            w.document.head.appendChild(still);
            const rule = w.document.createElement('style');
            rule.id = 'sweep-rule';
            w.document.head.appendChild(rule);
        });
        await frames(3);
        FRAME_IDS.forEach(id => frame(id).document.getAnimations().forEach(a => {
            const t = a.effect && a.effect.getComputedTiming();
            if (t && t.endTime === Infinity) { a.pause(); a.currentTime = 0; } else { try { a.finish(); } catch (e) { /* none */ } }
        }));
        await frames(2);
        isReady = true;
    }

    // every property's value without a rule, read once: per part and per ::before / ::after a part draws
    function baseline(sc, props) {
        sc.base = boxes(sc.list);
        const read = (s, names) => { const o = {}; names.forEach(p => { o[p] = s.getPropertyValue(p); }); return o; };
        sc.was = sc.st.own.map((s, i) => read(s, props.concat(sc.st.sig[i])));
        sc.wasPseudo = sc.st.pseudo.map(x => read(x.s, props.concat(x.sig)));
    }

    // whether a property paints anything on this box (before or with the rule): a border's colour where that border is
    // drawn, an outline's colour where there is an outline, a background's size where there is an image...
    function paints(p, el, get) {
        const both = q => [get(q, 0), get(q, 1)];
        const any = (q, test) => both(q).some(test);
        let m = /^border-(top|right|bottom|left)-color$/.exec(p);
        if (m) return any('border-' + m[1] + '-style', v => v !== 'none' && v !== 'hidden') && any('border-' + m[1] + '-width', v => v !== '0px');
        if (/^outline-(color|offset)$/.test(p)) return any('outline-style', v => v !== 'none');
        if (/^background-(size|position|repeat|clip)$/.test(p)) return any('background-image', v => v !== 'none');
        if (/^text-decoration-(color|style|thickness|skip-ink)$|^text-underline-/.test(p)) return any('text-decoration-line', v => v !== 'none');
        if (/^text-emphasis-(color|position)$/.test(p)) return any('text-emphasis-style', v => v !== 'none');
        if (p === 'caret-color') return /^(INPUT|TEXTAREA)$/.test(el.tagName) || el.isContentEditable;
        if (p === 'accent-color') return el.tagName === 'INPUT' && /^(checkbox|radio|range)$/.test(el.type) || el.tagName === 'PROGRESS';
        if (/^(color-scheme|scrollbar-color|scrollbar-width)$/.test(p)) {
            return /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName) || any('overflow-y', v => v === 'auto' || v === 'scroll') ||
                any('overflow-x', v => v === 'auto' || v === 'scroll');
        }
        if (/^list-style-/.test(p)) return any('display', v => v === 'list-item');
        if (p === 'resize') return any('overflow-x', v => v !== 'visible');
        if (/^(object-fit|image-rendering)$/.test(p)) return /^(IMG|VIDEO|CANVAS|svg)$/i.test(el.tagName) || any('background-image', v => v !== 'none');
        const shape = el.namespaceURI === 'http://www.w3.org/2000/svg' && el.tagName !== 'svg';
        // an svg's shapes have no box to clip
        if (/^overflow/.test(p)) return !shape;
        if (/^stroke-|^paint-order$/.test(p)) return any('stroke', v => v !== 'none');
        if (/^fill-/.test(p)) return any('fill', v => v !== 'none');
        if (/^marker/.test(p)) return shape && any(p, v => v !== 'none');
        return true;
    }

    // what changed in what a part draws, where the property changed on it; nothing on a box that is not drawn
    function drawn(el, s, was, sig) {
        const get = (q, now) => now ? s.getPropertyValue(q) : was[q];
        if (get('display', 0) === 'none' && get('display', 1) === 'none') return '';
        const changed = sig.filter(p => s.getPropertyValue(p) !== was[p] && paints(p, el, get));
        return changed.length ? changed.slice(0, 4).map(p => p + ' ' + was[p] + ' -> ' + s.getPropertyValue(p)).join(', ') : '';
    }

    // one property in one way, in both scenes: what it changes that a user sees, by part (one style pass and one layout
    // per scene; what a part draws is read only where the property changed on it)
    function sweepOne(scenes, prop, mode, odd) {
        const text = RULES[mode](prop, odd);
        const look = !NO_LOOK.test(prop);
        // on an svg's elements only (their paint)
        const svgLook = !look && SVG_PAINT.test(prop);
        const hits = [];
        scenes.forEach(sc => {
            sc.rule.textContent = text;
            const what = new Map();
            const add = (i, s) => { if (!what.has(i)) what.set(i, []); what.get(i).push(s); };
            if (look || svgLook) {
                if (mode === 'pseudo') {
                    // (no svg draws a ::before)
                    sc.st.pseudo.forEach((x, k) => {
                        if (svgLook || x.s.getPropertyValue(prop) === sc.wasPseudo[k][prop]) return;
                        const seen = drawn(sc.list[x.i].el, x.s, sc.wasPseudo[k], x.sig);
                        if (seen) add(x.i, x.ps + ' ' + seen);
                    });
                    // a ::before / ::after the part did not draw, which the page's rule gives it (whether or not it
                    // moves a box: one placed absolutely moves none). Not where none can show: an svg's, a form
                    // control's or an image's (replaced elements draw no ::before), a part not drawn or hidden
                    if (prop === 'content') {
                        const had = new Set(sc.st.pseudo.map(x => x.i + x.ps));
                        sc.list.forEach((p, i) => {
                            if (p.el.namespaceURI === 'http://www.w3.org/2000/svg' || /^(INPUT|TEXTAREA|SELECT|IMG|VIDEO|CANVAS|IFRAME|OBJECT|EMBED)$/.test(p.el.tagName)) return;
                            if (!p.el.getClientRects().length || /^(hidden|collapse)$/.test(sc.st.own[i].visibility)) return;
                            ['::before', '::after'].forEach(ps => {
                                if (had.has(i + ps)) return;
                                const c = sc.w.getComputedStyle(p.el, ps).content;
                                if (c !== 'none' && c !== 'normal') add(i, ps + ' content appears: ' + c);
                            });
                        });
                    }
                } else {
                    sc.st.own.forEach((s, i) => {
                        if (svgLook && sc.list[i].el.namespaceURI !== 'http://www.w3.org/2000/svg') return;
                        if (s.getPropertyValue(prop) === sc.was[i][prop]) return;
                        const seen = drawn(sc.list[i].el, s, sc.was[i], sc.st.sig[i]);
                        if (seen) add(i, seen);
                    });
                }
            }
            const moved = boxes(sc.list);
            sc.rule.textContent = '';
            // a box of no size before and with the rule (an empty wrapper) shows nothing wherever it is
            const empty = b => / 0 0( @|$)/.test(b) || /^\S+ \S+ 0 /.test(b) || /^\S+ \S+ \S+ 0( |$)/.test(b);
            moved.forEach((b, i) => { if (b !== sc.base[i] && !(empty(b) && empty(sc.base[i]))) add(i, 'box ' + sc.base[i] + ' -> ' + b); });
            what.forEach((list, i) => hits.push(sc.list[i].label + ': ' + list.join('; ')));
        });
        return hits;
    }

    const tests = [];
    const T = (name, expect, fn) => tests.push({name, expect, fn});

    // the scenes' stylesheet: the guarded build (every drawn element reset) or the default one
    async function useCss(which) {
        await ready();
        const href = '../../dist/aui-components' + (which === 'guarded' ? '.guarded' : '') + '.css';
        await Promise.all(FRAME_IDS.map(id => {
            const link = frame(id).document.getElementById('aui-css');
            if (link.getAttribute('href') === href) return null;
            return new Promise(resolve => { link.onload = resolve; link.onerror = resolve; link.setAttribute('href', href); });
        }));
        await frames(3);
        // the spinners the new sheet starts: held still
        FRAME_IDS.forEach(id => frame(id).document.getAnimations().forEach(a => {
            const t = a.effect && a.effect.getComputedTiming();
            if (t && t.endTime === Infinity) { a.pause(); a.currentTime = 0; } else { try { a.finish(); } catch (e) { /* none */ } }
        }));
        await frames(2);
    }

    // one sweep of the properties (?from=<n>&count=<n>: a slice of them, ?props=<p>,<p>: those, to look into one) in
    // the modes that `modesOf(prop, odd, inherited)` gives
    async function sweepAll(modesOf) {
            await ready();
            const q = new URLSearchParams(location.search);
            const all = Array.from(getComputedStyle(document.documentElement)).filter(p => !/^--/.test(p) && SKIPPED.indexOf(p) < 0);
            const from = Number(q.get('from') || 0);
            const named = (q.get('props') || '').split(',').filter(Boolean);
            const props = named.length ? all.filter(p => named.indexOf(p) >= 0) : all.slice(from, from + Number(q.get('count') || all.length));
            const times = [];
            // the odd values first, on a probe in this page (a small one: no scene is restyled by it)
            const plan = props.map(prop => Object.assign({prop}, oddOf(window, prop)));
            const scenes = FRAME_IDS.map(id => {
                const w = frame(id);
                const list = parts(w);
                const sc = {w, list, rule: w.document.getElementById('sweep-rule'), st: styles(w, list)};
                baseline(sc, props);
                return sc;
            });
            const leaks = [];
            let rounds = 0;
            let paused = Date.now();
            const started = Date.now();
            window.__sweepProgress = {props: props.length, parts: scenes.map(s => s.list.length), pseudo: scenes.map(s => s.st.pseudo.length), done: 0};
            for (const {prop, odd, inherited} of plan) {
                window.__sweepProgress.done++;
                window.__sweepProgress.prop = prop;
                const t0 = performance.now();
                for (const mode of modesOf(prop, odd, inherited)) {
                    const hits = sweepOne(scenes, prop, mode, odd)
                        .filter(h => !(IN_DIALOGS.indexOf(mode + ' ' + prop) >= 0 && /^dialog \//.test(h)));
                    rounds++;
                    if (hits.length && ALLOWED.indexOf(mode + ' ' + prop) < 0) {
                        // ?detail=<mode prop>,...: every part it reaches, with what changed
                        const full = (q.get('detail') || '').split(',').indexOf(mode + ' ' + prop) >= 0;
                        leaks.push(mode + ' ' + prop + (mode === 'initial' ? '' : ': ' + odd) + ' -> ' + hits.length + ' part(s): ' +
                            (full ? '\n    ' + hits.join('\n    ') : [...new Set(hits.map(h => h.split(':')[0]))].slice(0, 6).join(', ') + ' | e.g. ' + hits[0].slice(0, 160)));
                    }
                }
                times.push([prop, Math.round(performance.now() - t0)]);
                // the runner reads the page now and then; a scene's script may answer a change a frame later (sizes
                // observed): then the boxes are read again
                if (Date.now() - paused > 200) {
                    await frames(1);
                    scenes.forEach(sc => { sc.base = boxes(sc.list); });
                    paused = Date.now();
                }
            }
            window.__sweep = {props: props.length, rounds, parts: scenes.map(s => s.list.length), seconds: Math.round((Date.now() - started) / 1000), leaks,
                slowest: times.sort((a, b) => b[1] - a[1]).slice(0, 15)};
            (window.__sweeps = window.__sweeps || []).push(window.__sweep);
            return {leaks};
    }

    T('CS1 the guarded build: every CSS property, set by a page rule on the parts, on the page around them, as a reset and on ::before / ::after: none moves, resizes or changes a part (ALLOWED: by design)',
        {leaks: []}, async () => {
            await useCss('guarded');
            return sweepAll((prop, odd, inherited) => (odd !== null ? ['direct', 'pseudo'] : []).concat(['initial'], inherited ? ['inherit'] : []));
        });

    // the default build resets only what is cheap (lib/css-boost.js partsReset): the page around passes nothing in,
    // and no page rule for svg or path reaches an icon's paint
    T('CS2 the default build: every inherited property set around the fields, and the paint of the icons set by a page rule or a reset: none changes a part',
        {leaks: []}, async () => {
            await useCss('default');
            const paint = /^(fill|stroke)$|^(fill-|stroke-|paint-order|marker|vector-effect|shape-rendering)/;
            return sweepAll((prop, odd, inherited) => (inherited ? ['inherit'] : []).concat(paint.test(prop) ? (odd !== null ? ['direct', 'initial'] : ['initial']) : []));
        });

    // what the components keep of the browser's and of each other while they start their text at a plain page's
    // (styles/parts.css): the browser's own text spacing (Chrome starts text-autospace at no-autospace, `normal` spaced
    // Latin letters and figures off ideographic text), a button's centred text, the pagination's figures and one line in its
    // page size and page fields
    T('CS3 the default build keeps the browser\'s text spacing, a button\'s centred text and the pagination\'s figures in its fields',
        {spacing: [], buttons: [], pagination: []}, async () => {
            await useCss('default');
            const spacing = [], buttons = [], pagination = [];
            FRAME_IDS.forEach(id => {
                const w = frame(id);
                const own = w.getComputedStyle(w.document.documentElement).getPropertyValue('text-autospace');
                w.document.querySelectorAll('[class*="aui-"]').forEach(el => {
                    const v = w.getComputedStyle(el).getPropertyValue('text-autospace');
                    if (v !== own && spacing.length < 5) spacing.push(id + ' ' + el.className + ': ' + v + ' (page ' + own + ')');
                });
                w.document.querySelectorAll('.aui-button').forEach(el => {
                    const v = w.getComputedStyle(el).textAlign;
                    if (v !== 'center' && buttons.length < 5) buttons.push(id + ' ' + el.textContent.trim() + ': ' + v);
                });
                // as the pagination's part around the field element
                w.document.querySelectorAll('.aui-pagination :is(.aui-select, .aui-input)').forEach(el => {
                    const s = w.getComputedStyle(el);
                    const around = w.getComputedStyle(el.closest('aui-select, aui-input').parentElement);
                    const of = x => x.fontVariantNumeric + ' / ' + x.getPropertyValue('text-wrap-mode');
                    if (of(s) !== of(around)) pagination.push(id + ' ' + el.className.split(' ')[0] + ': ' + of(s) + ' (around ' + of(around) + ')');
                });
            });
            return {spacing, buttons, pagination};
        });

    // a popover trigger of the page's own is the page's inline content (docs/components/popover.md, slots): a section of
    // the page in bold, capitals and spaced letters reaches it; the popover's own trigger and its card (a surface of its
    // own, as a dialog) start plain
    T('CS4 a popover trigger of the page\'s own takes the page\'s text around it; the popover\'s own trigger and its card do not',
        {pageTrigger: '700 uppercase 3px', pageContent: '400 none normal', ownTrigger: '400 none normal'}, async () => {
            await useCss('default');
            const w = frame('more'), d = w.document;
            const look = el => { if (!el) return 'missing'; const s = w.getComputedStyle(el); return s.fontWeight + ' ' + s.textTransform + ' ' + s.letterSpacing; };
            // the card's content is there while it is open
            const trigger = d.querySelector('.page-trigger').closest('.aui-popover__trigger');
            trigger.click();
            await until(() => d.querySelector('.page-text'), 3000).catch(() => null);
            const r = {pageTrigger: look(d.querySelector('.page-trigger')), pageContent: look(d.querySelector('.page-text')),
                ownTrigger: look(d.querySelector('.page-typo .aui-popover__trigger-text'))};
            trigger.click();
            await sleep(300);
            return r;
        });

    // a page's animation would win over every value the icons are given (an animation's values come before the rules');
    // the icons' own animations are their classes'. (Transitions: the sweep's own rule holds every one still here.)
    T('CS5 a page\'s animation for every svg and shape does not reach the components\' icons, in either build',
        {default: [], guarded: []}, async () => {
            const out = {};
            for (const which of ['default', 'guarded']) {
                await useCss(which);
                const found = [];
                FRAME_IDS.forEach(id => {
                    const w = frame(id), d = w.document;
                    const page = d.createElement('style');
                    page.textContent = '@keyframes aui-sweep-page-fade { from, to { opacity: 0.04; } } ' +
                        'svg, svg * { animation: aui-sweep-page-fade 1s linear infinite; }';
                    d.head.appendChild(page);
                    d.querySelectorAll('svg[class*="aui-"], [class*="aui-"] svg').forEach(svg => [svg].concat([...svg.querySelectorAll('*')]).forEach(el => {
                        const name = w.getComputedStyle(el).animationName;
                        if (name.indexOf('aui-sweep-page-fade') >= 0 && found.length < 5) found.push(id + ' ' + (el.getAttribute('class') || el.tagName) + ': ' + name);
                    }));
                    page.remove();
                });
                out[which] = found;
            }
            await useCss('default');
            return out;
        });

    T('E1 no Angular errors in either scene', {main: 0, more: 0},
        async () => ({main: frame('main').__ngErrors.length, more: frame('more').__ngErrors.length}));

    AuiTest.run('aui-* family: every CSS property of a page against the drawn parts', tests, {delay: 0});
})();
