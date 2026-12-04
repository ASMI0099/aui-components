// Unit tests of the stylesheet's boost (scripts/lib/css-boost.js): which selectors rise by two ids, how, and that the
// built stylesheet keeps every rule. The boost against a page's rules in a browser: test/shared/css-guard.
//   node --test test/unit/            (npm run test:unit)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const boost = require('../../scripts/lib/css-boost');
const bundle = require('../../scripts/lib/bundle');

const NOT = ':not(#aui):not(#aui)';
const raised = sel => { let up = false; boost.selector(sel, (s, isUp) => { up = isUp; }); return up; };

test('a part rises in two forms of the same strength: without the id, and with it', () => {
    assert.equal(boost.selector('.aui-select__option'), '.aui-select__option' + NOT + ', .aui-select__option#aui#aui');
    assert.equal(boost.selector('.aui-select__option:hover'), '.aui-select__option:hover' + NOT + ', .aui-select__option:hover#aui#aui');
    assert.equal(boost.selector('.aui-a > .aui-b'), '.aui-a > .aui-b' + NOT + ', .aui-a > .aui-b#aui#aui');
});

test('a pseudo-element stays last, the old one-colon names too', () => {
    assert.equal(boost.selector('.aui-x::before'), '.aui-x' + NOT + '::before, .aui-x#aui#aui::before');
    assert.equal(boost.selector('.aui-x:after'), '.aui-x' + NOT + ':after, .aui-x#aui#aui:after');
    assert.equal(boost.selector('.aui-x::-webkit-scrollbar-thumb:hover'),
        '.aui-x' + NOT + '::-webkit-scrollbar-thumb:hover, .aui-x#aui#aui::-webkit-scrollbar-thumb:hover');
    assert.equal(boost.selector('.aui-x:first-letter'), '.aui-x' + NOT + ':first-letter, .aui-x#aui#aui:first-letter');
    // a pseudo-class that only begins as one is not taken for it
    assert.equal(boost.selector('.aui-x:after-y'), '.aui-x:after-y' + NOT + ', .aui-x:after-y#aui#aui');
});

test('each selector of a list on its own; commas, colons and spaces inside (), [] and strings are no boundary', () => {
    assert.equal(boost.selector('.aui-a, aui-b'), '.aui-a' + NOT + ', .aui-a#aui#aui, aui-b');
    assert.equal(boost.selector('.aui-a:not(.x, .y)'), '.aui-a:not(.x, .y)' + NOT + ', .aui-a:not(.x, .y)#aui#aui');
    assert.equal(boost.selector('.aui-a[data-x="a, b > c::d"]'), '.aui-a[data-x="a, b > c::d"]' + NOT + ', .aui-a[data-x="a, b > c::d"]#aui#aui');
    assert.equal(boost.selector('.aui-a:is(.b .c)'), '.aui-a:is(.b .c)' + NOT + ', .aui-a:is(.b .c)#aui#aui');
});

test('the page\'s elements stay as written: the field elements, the elements with a page class of the library\'s, their children', () => {
    ['aui-input', 'aui-tag[role="button"]:hover', 'aui-field-group > aui-select.aui-field-group__multiple', 'aui-checkbox.aui-checkbox-host--bare',
        '.aui-tag', 'a.aui-tag:focus-visible', ':is(aui-tag, .aui-tag)[size="sm"]', 'aui-tag-group[size="sm"] :is(aui-tag, .aui-tag):not([size])',
        '.aui-field-item', '.aui-field-item > *', 'aui-field-group > .aui-field-group__text', 'aui-tag-group > [hidden]',
        '.aui-tag-group__items > [data-aui-over]', '.aui-button-host--block', '.aui-checkbox-host--block',
        'aui-field-group > aui-button.aui-field-group__sized'].forEach(sel => assert.equal(raised(sel), false, sel));
    // a part inside a field element with such a class rises
    assert.equal(raised('aui-field-group > aui-button.aui-field-group__sized .aui-button'), true);
    // the tag's own parts are the library's
    assert.equal(raised('.aui-tag__label'), true);
    assert.equal(raised(':is(aui-tag, .aui-tag)[size="sm"] .aui-tag__remove'), true);
});

test('the parts the docs give the page to restyle stay as written: the modal\'s header and footer (what is in them rises)', () => {
    assert.equal(raised('.aui-modal__header'), false);
    assert.equal(raised('.aui-modal--auto > .aui-modal__container > .aui-modal__footer'), false);
    assert.equal(raised('.aui-modal__header > .aui-modal__close'), true);
});

test('the page\'s content inside a part stays as written; an element named alone is a part only inside a part the library draws whole', () => {
    ['.aui-modal .aui-modal__content content', '.aui-popover__content > popover-content', '.aui-message__content pre',
        '.aui-field-item > *'].forEach(sel => assert.equal(raised(sel), false, sel));
    ['.aui-input :where(div, span, label)', '.aui-select :where(li)', '.aui-input input[type="number"]', '.aui-date-picker__grid td',
        '.aui-date-picker__panel :where(button)', '.aui-date-picker__day--today > span', '.aui-button__svg path', 'nav.aui-pagination [hidden]']
        .forEach(sel => assert.equal(raised(sel), true, sel));
    // every element inside a part (its own inner elements among them) rises with the rules of those: left as written,
    // `.aui-modal--content-fill.aui-scroll * { scrollbar-gutter: auto !important }` lost to the raised .aui-modal__content
    ['.aui-scroll *::-webkit-scrollbar', '.aui-select .aui-select__trigger *', '.aui-modal--content-fill.aui-scroll *']
        .forEach(sel => assert.equal(raised(sel), true, sel));
});

test('aui-input\'s part classes a page also writes in its own markup: as written for that markup, raised inside a field', () => {
    // the raised copy in a rule of its own: a browser without :where() drops a whole selector list it cannot read,
    // and must keep the rule as written
    assert.equal(boost('.aui-input-highlight { width: 0; }'),
        '.aui-input-highlight { width: 0; }\n:where(.aui-input) .aui-input-highlight' + NOT + ', :where(.aui-input) .aui-input-highlight#aui#aui { width: 0; }');
    assert.equal(boost('.aui-input-container::before, .aui-x { --a: 1; color: red; }'),
        '.aui-input-container::before, .aui-x { --a: 1; }\n.aui-input-container::before,' + ' .aui-x' + NOT + ', .aui-x#aui#aui { color: red; }\n' +
        ':where(.aui-input) .aui-input-container' + NOT + '::before, :where(.aui-input) .aui-input-container#aui#aui::before { color: red; }');
    // under the field's root: only inside a field, raised in place
    assert.equal(boost.selector('.aui-input .aui-input-label'), '.aui-input .aui-input-label' + NOT + ', .aui-input .aui-input-label#aui#aui');
    assert.equal(boost.selector('.aui-input--disabled .aui-input-container::before'),
        '.aui-input--disabled .aui-input-container' + NOT + '::before, .aui-input--disabled .aui-input-container#aui#aui::before');
});

test('a class that :not() or :has() only tests does not make the element a part', () => {
    assert.equal(raised('.aui-modal__content :not(.aui-user-block)'), false);
    assert.equal(raised('.aui-message__content :has(.aui-x)'), false);
    // a part named outside the :not() still is one; inside a part the library draws whole, any element is
    assert.equal(raised('.aui-select__option:not(.aui-select__option--disabled)'), true);
    assert.equal(raised('.aui-button__icon > :not(.aui-button__spinner)'), true);
});

test('defaults of no strength and the theme element stay as written', () => {
    [':where(:root)', ':root', ':where(.aui-popover__content > popover-content > * + *)', '[data-aui-theme="dark"]',
        '[data-bs-theme="dark"]:not([data-aui-theme])'].forEach(sel => assert.equal(raised(sel), false, sel));
});

test('custom properties keep the selector as written (the page\'s values for them win as before); the others rise', () => {
    const out = boost('.aui-x {\n    --aui-x-gap: 4px;\n    color: red;\n    --aui-x-pad: 2px;\n    padding: 1px\n}\n');
    assert.equal(out, '.aui-x {\n    --aui-x-gap: 4px;\n    --aui-x-pad: 2px;\n}\n.aui-x' + NOT + ', .aui-x#aui#aui {\n    color: red;\n    padding: 1px;\n}\n');
    assert.equal(boost('.aui-x { --a: 1; }'), '.aui-x { --a: 1; }');
    assert.equal(boost('.aui-x { color: red; }'), '.aui-x' + NOT + ', .aui-x#aui#aui { color: red; }');
});

test('inside @media and @supports the rules rise; @keyframes, @property and comments stay as they are', () => {
    const css = '/* a; b { c } */\n@media (min-width: 1px) { .aui-a { color: red; } }\n@supports (color: oklch(0 0 0)) { .aui-b { color: red; } }\n' +
        '@keyframes aui-spin { from { opacity: 0; } to { opacity: 1; } }\n@property --aui-c { syntax: "<color>"; inherits: true; initial-value: red; }\n' +
        '.aui-d { content: "} { ;"; }\n';
    assert.equal(boost(css), '/* a; b { c } */\n@media (min-width: 1px) { .aui-a' + NOT + ', .aui-a#aui#aui { color: red; } }\n' +
        '@supports (color: oklch(0 0 0)) { .aui-b' + NOT + ', .aui-b#aui#aui { color: red; } }\n' +
        '@keyframes aui-spin { from { opacity: 0; } to { opacity: 1; } }\n@property --aui-c { syntax: "<color>"; inherits: true; initial-value: red; }\n' +
        '.aui-d' + NOT + ', .aui-d#aui#aui { content: "} { ;"; }\n');
});

test('the built stylesheet: every rule of the sources, each raised selector in its two forms, valid CSS a minifier keeps', () => {
    const raw = bundle.css({raw: true});
    const built = bundle.css();
    let up = 0;
    let kept = 0;
    let shared = 0;
    boost(raw, {report: (sel, isUp, isShared) => { if (isUp) up++; else kept++; if (isShared) shared++; }});
    assert.ok(up > 900, 'raised: ' + up);
    assert.ok(shared > 0 && shared < 40, 'shared: ' + shared);
    assert.equal((built.match(/:not\(#aui\):not\(#aui\)/g) || []).length, up);
    assert.equal((built.match(/#aui#aui/g) || []).length, up);
    // every selector of the sources is in the built file: a raised one twice (a shared one as written too), a kept one
    // once, and a rule that sets custom properties and others once more for its custom properties
    let seen = 0;
    boost(built, {report: () => { seen++; }});
    assert.equal(seen, up * 2 + shared + kept + countSplit(raw), 'selectors in the built file');
    // every raised :where() copy in a rule of its own (a browser without :where() drops only that rule)
    const mixed = (built.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]*:where\(\.aui-input\) [^{}]*\{/g) || [])
        .map(prelude => prelude.replace(/\{$/, '').trim())
        .filter(prelude => prelude.split(/,(?![^(]*\))/).some(one => one.trim().indexOf(':where(.aui-input) ') !== 0));
    assert.deepEqual(mixed, []);
    const esbuild = require('esbuild');
    const min = esbuild.transformSync(built, {loader: 'css', minify: true, logLevel: 'silent'});
    assert.equal(min.warnings.length, 0);
    assert.equal((min.code.match(/:not\(#aui\):not\(#aui\)/g) || []).length > 0, true);
    assert.equal(/:not\(#aui\)(?!:not\(#aui\))/.test(min.code.replace(/:not\(#aui\):not\(#aui\)/g, '')), false, 'a pair the minifier made one');
});

// the selectors of rules that set custom properties and others too: those rules are written twice
function countSplit(css) {
    let n = 0;
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const re = /([^{}@;]+)\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(plain))) {
        const decls = m[2].split(';').map(d => d.trim()).filter(Boolean);
        const custom = decls.some(d => /^--/.test(d));
        const other = decls.some(d => !/^--/.test(d));
        if (custom && other && raised(m[1].trim())) n += m[1].split(',').filter(s => s.trim()).length;
    }
    return n;
}
