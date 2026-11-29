// Theme suite (page: theme.html, fixture: theme.fixture.js): the themes are tokens on the theme's own element.
// - light by default: no theme token is set; dark, black: the fields' and panels' colours; light inside dark and dark
//   inside light: each part its own (the accent's shades too); Bootstrap's data-bs-theme="dark" counts as dark unless
//   data-aui-theme says light; auto follows the system;
// - in dark: an open list and a dialog (and its colour scheme), a message box on a dark page;
// - the contrast of the dark theme's texts and lines, as the theming guide gives them.
(function () {
    const {sleep, until} = AuiTest;
    const scope = () => angular.element(document.body).scope();
    const apply = fn => { const s = scope(); s.$apply(() => fn(s)); };
    const svc = name => angular.element(document.body).injector().get(name);
    const tests = [];
    const T = (name, expect, fn) => tests.push({name, expect, fn});

    const box = id => document.querySelector('#' + id + ' .aui-input__form-trigger');
    const look = id => {
        const field = box(id);
        const input = document.querySelector('#' + id + ' input');
        const label = document.querySelector('#' + id + ' .aui-control-label');
        return {background: getComputedStyle(field).backgroundColor, value: getComputedStyle(input).color,
            label: label ? getComputedStyle(label).color : null};
    };
    // a token's colour where an element is (resolved by a probe inside it)
    const tokenColor = (el, token) => {
        const probe = document.createElement('span');
        probe.style.color = 'var(' + token + ')';
        el.appendChild(probe);
        const c = getComputedStyle(probe).color;
        probe.remove();
        return c;
    };
    // rgb(), or color(srgb r g b) as the browser writes a color-mix() result: channels 0-255
    const rgb = c => {
        const n = (c.match(/[\d.]+/g) || []).map(Number);
        return /^color\(srgb/.test(c) ? n.slice(0, 3).map(v => Math.round(v * 255)) : n.slice(0, 3);
    };
    const css = c => 'rgb(' + rgb(c).join(', ') + ')';
    const lum = c => {
        const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 10) / 10; };

    const WHITE = 'rgb(255, 255, 255)';
    const DARK_FIELD = 'rgb(31, 31, 31)';

    T('TH1 light by default: no theme token set, the field white; the same page part in dark: its colours',
        {tokenSet: false, light: {background: WHITE, value: 'rgb(31, 35, 40)', label: 'rgb(100, 116, 139)'},
            dark: {background: DARK_FIELD, value: 'rgb(239, 239, 239)', label: 'rgb(156, 156, 156)'}},
        async () => ({tokenSet: getComputedStyle(document.documentElement).getPropertyValue('--aui-panel-background').trim() !== '',
            light: look('f-default'), dark: look('f-dark')}));

    T('TH2 black: its own field; light inside dark and dark inside light: each its own, the accent\'s text shade too',
        {black: 'rgb(10, 10, 10)', island: {background: WHITE, accentText: 'rgb(10, 88, 202)'},
            darkInLight: {background: DARK_FIELD, accentText: 'rgb(110, 168, 254)'}},
        async () => ({
            black: look('f-black').background,
            island: {background: look('f-island').background, accentText: css(tokenColor(document.getElementById('f-island').querySelector('.aui-input'), '--aui-control-accent-text'))},
            darkInLight: {background: look('f-dark-in-light').background,
                accentText: css(tokenColor(document.getElementById('f-dark-in-light').querySelector('.aui-input'), '--aui-control-accent-text'))}
        }));

    T('TH3 Bootstrap\'s data-bs-theme="dark" counts as dark, unless data-aui-theme="light" on the same element; auto follows the system',
        {bs: DARK_FIELD, bsLight: WHITE, auto: true},
        async () => {
            const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            return {bs: look('f-bs').background, bsLight: look('f-bs-light').background,
                auto: look('f-auto').background === (systemDark ? DARK_FIELD : WHITE)};
        });

    T('TH4 in dark: the open list and the dialog on the raised surface, the dialog in the dark colour scheme; a message box on a dark page (its message under a title: the second text colour)',
        {panel: 'rgb(37, 37, 37)', dialog: 'rgb(37, 37, 37)', scheme: 'dark', box: {background: 'rgb(37, 37, 37)', text: 'rgb(168, 168, 168)'}},
        async () => {
            const trigger = document.querySelector('#s-dark .aui-select__trigger');
            trigger.dispatchEvent(new MouseEvent('mousedown', {bubbles: true, cancelable: true, button: 0}));
            trigger.click();
            await sleep(400);
            const panelEl = document.querySelector('#s-dark .aui-select__panel') || document.querySelector('.aui-select__panel--open');
            const panel = getComputedStyle(panelEl).backgroundColor;
            document.body.click();
            await sleep(300);
            apply(s => { s.open.dark = true; });
            await sleep(500);
            const d = document.querySelector('#m-dark dialog');
            const r = {panel, dialog: getComputedStyle(d).backgroundColor, scheme: getComputedStyle(d).colorScheme};
            apply(s => { s.open.dark = false; });
            await sleep(500);
            document.documentElement.setAttribute('data-aui-theme', 'dark');
            svc('AuiMessageBox').alert('A message on a dark page');
            await until(() => document.querySelector('aui-message-box-host dialog[open]'), 2000);
            await sleep(400);
            const bd = document.querySelector('aui-message-box-host dialog');
            r.box = {background: getComputedStyle(bd).backgroundColor, text: getComputedStyle(bd.querySelector('.aui-message-box__content')).color};
            apply(() => { svc('AuiMessageBox')._cancelCurrent(); });
            await sleep(600);
            document.documentElement.removeAttribute('data-aui-theme');
            return r;
        });

    T('TH5 the dark theme\'s contrast: value 13:1 or more on the field and the panel, labels and the accent\'s text 4.5:1 or more, the failure text 4.5:1 or more, the field outline 2:1 or more',
        {value: true, label: true, accentText: true, failure: true, outline: true},
        async () => {
            const dark = document.getElementById('c-dark');
            const field = look('f-dark');
            const panel = 'rgb(37, 37, 37)';
            const c = {
                value: Math.min(ratio(field.value, field.background), ratio(field.value, panel)),
                label: Math.min(ratio(field.label, field.background), ratio(field.label, panel)),
                accentText: ratio(tokenColor(dark.querySelector('.aui-input'), '--aui-control-accent-text'), panel),
                failure: ratio(tokenColor(dark, '--aui-danger-text-color'), panel),
                outline: ratio(getComputedStyle(box('f-dark')).borderTopColor, field.background)
            };
            window.__contrast = c;
            return {value: c.value >= 13, label: c.label >= 4.5, accentText: c.accentText >= 4.5, failure: c.failure >= 4.5, outline: c.outline >= 2};
        });

    T('TH6 no Angular errors',
        {errors: []},
        async () => ({errors: AuiTest.angularErrors()}));

    AuiTest.run('aui-* family: themes', tests, {summary: () => window.__contrast ? 'dark contrast ' + JSON.stringify(window.__contrast) : ''});
})();
