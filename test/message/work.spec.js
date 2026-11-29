// Work suite (page: work.html, fixture: work.fixture.js): dialogs whose confirm runs work.
// - AuiMessageBox onConfirm: the box stays while the work runs (Confirm loading, Cancel disabled, aria-busy), Escape and
//   a second press change nothing (Escape says to wait); resolved, the box answers true and closes (after doneText's
//   check); false keeps it ready; rejected or thrown, it stays with a failure line (failText, configure) and tries again
//   with the same key; cancelable work is aborted by Cancel; progress and "Still working"; a box asked for during the
//   work shows above it; nothing moves; leaving the page asks first while it works.
// - aui-modal on-confirm ($task, busy rules, confirm-fail-text) and AuiModal.open onConfirm (task, busy, failText).
(function () {
    const {sleep, until} = AuiTest;
    const svc = name => angular.element(document.body).injector().get(name);
    const root = () => svc('$rootScope');
    const scope = () => angular.element(document.body).scope();
    const apply = fn => { const s = scope(); s.$apply(() => fn(s)); };
    const MB = () => svc('AuiMessageBox');
    const boxDialogs = () => Array.from(document.querySelectorAll('aui-message-box-host dialog')).filter(d => d.open);
    const topBox = () => { const d = boxDialogs(); return d[d.length - 1]; };
    const buttons = d => Array.from(d.querySelectorAll('.aui-message-box__actions aui-button button'));
    const confirmOf = d => buttons(d).pop();
    const cancelOf = d => buttons(d).length > 1 ? buttons(d)[0] : null;
    const statusOf = d => {
        const s = d.querySelector('.aui-message-box__status [role="status"]');
        const a = d.querySelector('.aui-message-box__status [role="alert"]');
        return {status: s ? s.textContent.trim() : null, alert: a ? a.textContent.trim() : null};
    };
    const escape = () => {
        const target = document.activeElement || document.body;
        target.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true}));
    };
    const leaveAsks = () => {
        const event = new Event('beforeunload', {cancelable: true});
        window.dispatchEvent(event);
        return event.defaultPrevented;
    };
    const settle = async () => { await until(() => boxDialogs().length === 0, 4000); await sleep(250); };
    const takeErrors = () => window.__ngErrors.splice(0);
    const FAILED = 'Something went wrong. Please try again.';
    const tests = [];
    const T = (name, expect, fn) => tests.push({name, expect, fn});

    /** A confirm with work; its calls and the deferred of the last one */
    function workBox(options, message) {
        const box = {calls: [], deferred: null, answer: null};
        const opts = angular.extend({
            onConfirm: function (task) {
                box.calls.push(task);
                box.deferred = svc('$q').defer();
                return box.deferred.promise;
            }
        }, options || {});
        MB().confirm(message || 'Delete the item?', opts).then(v => { box.answer = v; });
        return box;
    }
    const shown = async () => { await until(() => topBox(), 2000); await sleep(450); return topBox(); };

    T('WK1 a box with work: Confirm runs it while the box stays (loading, Cancel disabled, aria-busy); Escape and a second press change nothing (Escape says to wait); resolved, it closes and answers true once',
        {called: 1, key: true, attempt: 1, loading: true, cancelDisabled: true, busy: 'true', afterEscape: {open: true, status: 'Please wait until it finishes.'},
            again: 1, answer: true, callbacks: 1, closed: true},
        async () => {
            let callbacks = 0;
            const box = workBox({confirmCallback: () => { callbacks += 1; }});
            const d = await shown();
            confirmOf(d).click();
            await sleep(60);
            const called = box.calls.length;
            const loading = confirmOf(d).getAttribute('aria-busy') === 'true';
            const cancelDisabled = cancelOf(d).disabled;
            const busy = d.getAttribute('aria-busy');
            confirmOf(d).focus();
            escape();
            await sleep(100);
            const afterEscape = {open: d.open, status: statusOf(d).status};
            confirmOf(d).click();
            await sleep(60);
            const again = box.calls.length;
            root().$apply(() => box.deferred.resolve('ok'));
            await settle();
            return {called, key: typeof box.calls[0].key === 'string' && box.calls[0].key.length >= 32, attempt: box.calls[0].attempt,
                loading, cancelDisabled, busy, afterEscape, again, answer: box.answer, callbacks, closed: boxDialogs().length === 0};
        });

    T('WK2 failed: the box stays with the failure line (role alert), Confirm ready, the answer still open; Confirm again: the same key, try 2, the line cleared; resolved: true',
        {open: true, alert: FAILED, ready: true, pending: true, retry: {attempt: 2, sameKey: true, cleared: ''}, answer: true},
        async () => {
            const box = workBox();
            const d = await shown();
            confirmOf(d).click();
            await sleep(40);
            root().$apply(() => box.deferred.reject(new Error('500')));
            await sleep(80);
            const open = d.open;
            const alert = statusOf(d).alert;
            const ready = confirmOf(d).getAttribute('aria-busy') !== 'true' && !cancelOf(d).disabled;
            const pending = box.answer === null;
            confirmOf(d).click();
            await sleep(40);
            const retry = {attempt: box.calls[1].attempt, sameKey: box.calls[1].key === box.calls[0].key, cleared: statusOf(d).alert};
            root().$apply(() => box.deferred.resolve());
            await settle();
            return {open, alert, ready, pending, retry, answer: box.answer};
        });

    async function failWith(options, reason) {
        const box = workBox(options);
        const d = await shown();
        confirmOf(d).click();
        await sleep(40);
        root().$apply(() => box.deferred.reject(reason));
        await sleep(60);
        const text = statusOf(d).alert;
        cancelOf(d).click();
        await settle();
        return text;
    }

    T('WK3 failText: a text; a function of the reason; a function that throws (reported, the built-in text); false: no line; configure({failText: false}) for every box after',
        {own: 'Not deleted.', fromReason: 'Server said: busy', thrown: {text: FAILED, reported: true}, none: '', configured: '', reset: FAILED},
        async () => {
            const own = await failWith({failText: 'Not deleted.'}, 'x');
            const fromReason = await failWith({failText: r => 'Server said: ' + r.message}, new Error('busy'));
            const thrownText = await failWith({failText: () => { throw new Error('bad text'); }}, 'x');
            const reported = takeErrors().some(e => /bad text/.test(e));
            const none = await failWith({failText: false}, 'x');
            MB().configure({failText: false});
            const configured = await failWith({}, 'x');
            MB().configure({failText: true});
            const reset = await failWith({}, 'x');
            return {own, fromReason, thrown: {text: thrownText, reported}, none, configured, reset};
        });

    T('WK4 onConfirm false at once: no loading, the box stays ready; a promise resolved to false: the box stays ready, no failure line',
        {syncLoading: false, syncOpen: true, asyncOpen: true, asyncAlert: '', asyncReady: true},
        async () => {
            let call = 0;
            let deferred = null;
            MB().confirm('Check first?', {onConfirm: () => {
                call += 1;
                if (call === 1) return false;
                deferred = svc('$q').defer();
                return deferred.promise;
            }});
            const d = await shown();
            confirmOf(d).click();
            await sleep(40);
            const syncLoading = confirmOf(d).getAttribute('aria-busy') === 'true';
            const syncOpen = d.open;
            confirmOf(d).click();
            await sleep(40);
            root().$apply(() => deferred.resolve(false));
            await sleep(60);
            const r = {syncLoading, syncOpen, asyncOpen: d.open, asyncAlert: statusOf(d).alert,
                asyncReady: confirmOf(d).getAttribute('aria-busy') !== 'true'};
            cancelOf(d).click();
            await settle();
            return r;
        });

    T('WK5 onConfirm throws (a bug of the page): reported to $exceptionHandler, the box stays with the failure line',
        {reported: true, open: true, alert: FAILED},
        async () => {
            MB().confirm('Run it?', {onConfirm: () => { throw new Error('page bug'); }});
            const d = await shown();
            confirmOf(d).click();
            await sleep(60);
            const r = {reported: takeErrors().some(e => /page bug/.test(e)), open: d.open, alert: statusOf(d).alert};
            cancelOf(d).click();
            await settle();
            return r;
        });

    T('WK6 a promise of the browser\'s own (fetch, async functions): its answer shows without any other digest',
        {failedShown: FAILED, closed: true, answer: true},
        async () => {
            let fail = true;
            let answer = null;
            MB().confirm('Native?', {onConfirm: async () => {
                await new Promise(r => setTimeout(r, 30));
                if (fail) throw new Error('network');
                return 'ok';
            }}).then(v => { answer = v; });
            const d = await shown();
            confirmOf(d).click();
            await sleep(150);
            const failedShown = statusOf(d).alert;
            takeErrors();
            fail = false;
            confirmOf(d).click();
            await settle();
            return {failedShown, closed: boxDialogs().length === 0, answer};
        });

    T('WK7 doneText: after the work, Confirm shows its check and the text for a moment, the page has its answer meanwhile, then the box closes',
        {answeredWhileShown: true, buttonText: true, openMeanwhile: true, closedAfter: true},
        async () => {
            const box = workBox({doneText: 'Deleted'});
            const d = await shown();
            confirmOf(d).click();
            await sleep(40);
            root().$apply(() => box.deferred.resolve());
            await sleep(150);
            const r = {answeredWhileShown: box.answer === true, buttonText: /Deleted/.test(confirmOf(d).textContent), openMeanwhile: d.open};
            await sleep(1100);
            r.closedAfter = boxDialogs().length === 0;
            await settle();
            return r;
        });

    T('WK8 cancelable work: Cancel stays usable; pressed, the box closes (false), the work is told (task.cancelled, task.signal); its late answer changes nothing',
        {cancelEnabled: true, closed: true, answer: false, cancelledHeard: true, aborted: true, lateCallback: 0},
        async () => {
            let callbacks = 0;
            let cancelledHeard = false;
            const box = workBox({cancelable: true, confirmCallback: () => { callbacks += 1; }});
            const d = await shown();
            confirmOf(d).click();
            await sleep(40);
            box.calls[0].cancelled.then(() => { cancelledHeard = true; });
            const cancelEnabled = !cancelOf(d).disabled;
            cancelOf(d).click();
            await settle();
            root().$apply(() => box.deferred.resolve('late'));
            await sleep(60);
            return {cancelEnabled, closed: boxDialogs().length === 0, answer: box.answer, cancelledHeard,
                aborted: !box.calls[0].signal || box.calls[0].signal.aborted === true, lateCallback: callbacks};
        });

    T('WK9 progress: task.status() shows a line of progress (role status); without one, "Still working…" after 8 s',
        {progress: '3 of 10', slow: 'Still working…'},
        async () => {
            const a = workBox();
            let d = await shown();
            confirmOf(d).click();
            await sleep(40);
            root().$apply(() => a.calls[0].status('3 of 10'));
            await sleep(40);
            const progress = statusOf(d).status;
            root().$apply(() => a.deferred.resolve());
            await settle();
            const b = workBox();
            d = await shown();
            confirmOf(d).click();
            await sleep(8300);
            const slow = statusOf(d).status;
            root().$apply(() => b.deferred.resolve());
            await settle();
            return {progress, slow};
        });

    T('WK10 a box asked for during the work shows above it at once (the page\'s own error box); one asked for before the work waits its turn',
        {during: {count: 2, top: 'Server error', stacked: true}, afterOk: {count: 1, working: true}, before: {count: 1, then: 'Later'}},
        async () => {
            const a = workBox();
            let d = await shown();
            confirmOf(d).click();
            await sleep(40);
            MB().error('Server error');
            await sleep(500);
            const top = topBox();
            const during = {count: boxDialogs().length, top: top.querySelector('.aui-message-box__content').textContent.trim(),
                stacked: top.classList.contains('aui-modal--stacked')};
            confirmOf(top).click();
            await sleep(500);
            const afterOk = {count: boxDialogs().length, working: confirmOf(d).getAttribute('aria-busy') === 'true'};
            root().$apply(() => a.deferred.resolve());
            await settle();
            workBox();
            d = await shown();
            MB().alert('Later');
            await sleep(300);
            const countBefore = boxDialogs().length;
            cancelOf(d).click();
            await until(() => topBox() && /Later/.test(topBox().textContent), 2000);
            const then = topBox().querySelector('.aui-message-box__content').textContent.trim();
            confirmOf(topBox()).click();
            await settle();
            return {during, afterOk, before: {count: countBefore, then}};
        });

    T('WK11 nothing moves: the box and its buttons stay where they are from the question through the work to the failure line',
        {working: true, failed: true},
        async () => {
            const box = workBox({confirmText: 'Delete', confirmLoadingText: 'Deleting the orders…'});
            const d = await shown();
            const at = () => [d, confirmOf(d), cancelOf(d)].map(el => {
                const r = el.getBoundingClientRect();
                return [r.left, r.top, r.width, r.height].map(v => Math.round(v * 2) / 2).join(',');
            }).join(' | ');
            const asked = at();
            confirmOf(d).click();
            await sleep(60);
            const working = at() === asked;
            root().$apply(() => box.deferred.reject('x'));
            await sleep(80);
            const failed = at() === asked;
            cancelOf(d).click();
            await settle();
            return {working, failed};
        });

    T('WK12 leaveGuard: leaving the page while the work runs asks first, not during the done moment (the page may go on from its answer), nor after; without it nothing asks',
        {plain: false, during: true, doneMoment: false, after: false},
        async () => {
            const a = workBox();
            let d = await shown();
            confirmOf(d).click();
            await sleep(40);
            const plain = leaveAsks();
            root().$apply(() => a.deferred.resolve());
            await settle();
            const b = workBox({leaveGuard: true, doneText: 'Done'});
            d = await shown();
            confirmOf(d).click();
            await sleep(40);
            const during = leaveAsks();
            root().$apply(() => b.deferred.resolve());
            await sleep(100);
            const doneMoment = leaveAsks();
            await settle();
            return {plain, during, doneMoment, after: leaveAsks()};
        });

    T('WK13 aui-modal on-confirm: $task (key, try); while it saves the user cannot close it (Close disabled, Escape blocked: on-close-blocked), aria-busy, leaving the page not asked; failed: confirm-fail-text\'s line, ready; again: same key, try 2, line gone; a new opening: a new key; an own text; no line without the attribute',
        {task: {key: true, attempt: 1}, closeDisabled: true, busy: 'true', leave: false, escape: {open: true, blocked: true},
            failed: {open: true, line: FAILED, ready: true}, retry: {attempt: 2, sameKey: true, lineGone: true}, closed: true,
            newKey: true, ownText: 'The order was not saved.', quiet: false},
        async () => {
            window.__works.length = 0;
            const dialog = id => document.querySelector('#' + id + ' dialog');
            const footer = id => Array.from(dialog(id).querySelectorAll('.aui-modal__footer aui-button button'));
            apply(s => { s.open.save = true; });
            await sleep(500);
            footer('m-save')[1].click();
            await sleep(60);
            const t0 = window.__works[0].task;
            const closeDisabled = footer('m-save')[0].disabled;
            const busy = dialog('m-save').getAttribute('aria-busy');
            const leave = leaveAsks();
            footer('m-save')[1].focus();
            escape();
            await sleep(100);
            const escapeR = {open: dialog('m-save').open, blocked: scope().log.indexOf('blocked escape') >= 0};
            root().$apply(() => window.__works[0].deferred.reject('x'));
            await sleep(80);
            const lineEl = () => dialog('m-save').querySelector('.aui-modal__status');
            const failed = {open: dialog('m-save').open, line: lineEl() ? lineEl().textContent.trim() : null,
                ready: footer('m-save')[1].getAttribute('aria-busy') !== 'true'};
            footer('m-save')[1].click();
            await sleep(60);
            const t1 = window.__works[1].task;
            const retry = {attempt: t1.attempt, sameKey: t1.key === t0.key, lineGone: !lineEl()};
            root().$apply(() => window.__works[1].deferred.resolve());
            await sleep(700);
            const closed = !dialog('m-save').open && scope().open.save === false;
            apply(s => { s.open.save = true; });
            await sleep(500);
            footer('m-save')[1].click();
            await sleep(60);
            const newKey = window.__works[2].task.key !== t0.key;
            root().$apply(() => window.__works[2].deferred.resolve());
            await sleep(700);
            apply(s => { s.open.ownText = true; });
            await sleep(500);
            footer('m-own-text')[1].click();
            await sleep(60);
            root().$apply(() => window.__works[3].deferred.reject('x'));
            await sleep(80);
            const own = dialog('m-own-text').querySelector('.aui-modal__status');
            const ownText = own ? own.textContent.trim() : null;
            apply(s => { s.open.ownText = false; });
            await sleep(500);
            apply(s => { s.open.quiet = true; });
            await sleep(500);
            footer('m-quiet')[1].click();
            await sleep(60);
            root().$apply(() => window.__works[4].deferred.reject('x'));
            await sleep(80);
            const quiet = !!dialog('m-quiet').querySelector('.aui-modal__status');
            apply(s => { s.open.quiet = false; });
            await sleep(500);
            return {task: {key: typeof t0.key === 'string' && t0.key.length >= 32, attempt: t0.attempt}, closeDisabled, busy, leave,
                escape: escapeR, failed, retry, closed, newKey, ownText, quiet};
        });

    T('WK14 AuiModal.open onConfirm: a task (key, try); while it works the cross is disabled and Escape does not close it; failed with failText: the line; again: try 2; without failText: no line (as before); a throw is reported',
        {task: {key: true, attempt: 1}, crossDisabled: true, escapeOpen: true, line: FAILED, retry: 2, closed: true, noLine: true, thrown: {reported: true, line: FAILED}},
        async () => {
            const AuiModal = svc('AuiModal');
            const calls = [];
            let deferred = null;
            const openOne = (extra) => AuiModal.open(angular.extend({title: 'Delete', content: 'Delete it?', showConfirm: true,
                onConfirm: t => { calls.push(t); deferred = svc('$q').defer(); return deferred.promise; }}, extra || {}));
            const host = () => document.querySelector('aui-modal-host dialog');
            const confirm = () => Array.from(host().querySelectorAll('.aui-imperative-modal__footer aui-button button')).pop();
            const line = () => { const el = host().querySelector('.aui-modal__status'); return el ? el.textContent.trim() : null; };
            let h = openOne({failText: true});
            await until(() => host() && host().open, 2000);
            await sleep(450);
            confirm().click();
            await sleep(60);
            const crossDisabled = host().querySelector('.aui-imperative-modal__close').disabled;
            confirm().focus();
            escape();
            await sleep(100);
            const escapeOpen = host().open;
            root().$apply(() => deferred.reject('x'));
            await sleep(80);
            const failedLine = line();
            confirm().click();
            await sleep(60);
            const retry = calls[1].attempt;
            root().$apply(() => deferred.resolve());
            await until(() => !host() || !host().open, 2000);
            await sleep(300);
            const closed = !host() || !host().open;
            h = openOne();
            await until(() => host() && host().open, 2000);
            await sleep(450);
            confirm().click();
            await sleep(60);
            root().$apply(() => deferred.reject('x'));
            await sleep(80);
            const noLine = line() === null;
            h.close();
            await sleep(600);
            h = AuiModal.open({title: 'Bug', content: 'x', showConfirm: true, failText: true, onConfirm: () => { throw new Error('modal bug'); }});
            await until(() => host() && host().open, 2000);
            await sleep(450);
            confirm().click();
            await sleep(80);
            const thrown = {reported: takeErrors().some(e => /modal bug/.test(e)), line: line()};
            h.close();
            await sleep(600);
            return {task: {key: typeof calls[0].key === 'string' && calls[0].key.length >= 32, attempt: calls[0].attempt}, crossDisabled,
                escapeOpen, line: failedLine, retry, closed, noLine, thrown};
        });

    T('WK15 no other Angular errors on the page',
        {errors: []},
        async () => ({errors: AuiTest.angularErrors()}));

    AuiTest.run('aui-* family: dialogs that run work', tests);
})();
