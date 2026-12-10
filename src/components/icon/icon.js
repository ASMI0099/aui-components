/**
 * aui-icon: one of the family's icons, anywhere. aui-status: the state of a piece of work (saving, saved, not saved).
 *
 * Both are made for pages that show thousands of them (a column of a long table): no scope, no watcher (aui-status: one,
 * on its state), no timer, no listener, nothing read from the page's layout. What they draw is built once, when Angular
 * compiles the markup: in a repeated row the browser copies it with the row, so a row's icon costs no script.
 */
angular.module('aui')
    /**
     * aui-icon: name="check" - a family icon (auiIcons: add, edit, delete, search, refresh, check, close, circle-check,
     * circle-close, info, help...), "spinner" (the family's spinner) or an icon font's classes ("fa fa-user").
     * - size: xs, sm, md (the default), lg, xl - the icon of an aui-button of that size (17.5px at md) - or px (24, 24px).
     * - intent: brand, neutral, success, warning, danger; without it the colour of the text around it.
     * - draw: the icon draws itself in (the line traced, as aui-button's check) each time it is shown (ng-if, ng-show).
     * - aria-label="Saved": an image named so; without it the icon is decoration, hidden from screen readers.
     * name, size and intent may be written with {{ }} (then followed); draw and aria-label's presence are read once.
     */
    .directive('auiIcon', ['$interpolate', 'auiIcons', function ($interpolate, icons) {
        // a number (24 or 24px): the size in px; anything else: the named sizes of the stylesheet
        function sizeTo(host, value) {
            const size = String(value || '').trim();
            if (/^\d+(\.\d+)?(px)?$/i.test(size)) host.style.setProperty('--aui-icon-size', parseFloat(size) + 'px');
            else host.style.removeProperty('--aui-icon-size');
        }

        return {
            restrict: 'E',
            compile: function (tElement, tAttrs) {
                const host = tElement[0];
                const drawIn = tAttrs.draw !== undefined && tAttrs.draw !== 'false';
                // named: an image; else decoration (the page's own role / aria-hidden kept)
                if (!host.hasAttribute('role') && !host.hasAttribute('aria-hidden')) {
                    if (tAttrs.ariaLabel !== undefined) host.setAttribute('role', 'img');
                    else host.setAttribute('aria-hidden', 'true');
                }
                const nameLive = !!$interpolate(tAttrs.name || '', true);
                const sizeLive = !!$interpolate(tAttrs.size || '', true);
                if (!nameLive) icons.paint(host, tAttrs.name, drawIn);
                if (!sizeLive) sizeTo(host, tAttrs.size);
                if (!nameLive && !sizeLive) return undefined;
                return function (scope, element, attrs) {
                    if (nameLive) attrs.$observe('name', function (name) { icons.paint(element[0], name, drawIn); });
                    if (sizeLive) attrs.$observe('size', function (size) { sizeTo(element[0], size); });
                };
            }
        };
    }])

    /**
     * aui-status state="row.saveState" (or state="{{ row.saveState }}"): what a piece of work the page runs is at - "loading", "done", "failed"; anything
     * else shows nothing (its room kept). An expression: a fixed state is quoted (state="'done'"; state="done" reads a
     * name of the scope). The page owns the state and how long each lasts (the work's own answer, a
     * timer of its own to go back to idle): the status shows what it is given and never changes it.
     * - loading-text, done-text, failed-text ("Saving...", "Saved", "Not saved"): the text beside the mark in that state;
     *   a state without one shows its mark alone, named by auiTexts.status (its tooltip and what screen readers read).
     *   The room of the longest text (and of the mark) is held from the start: no state moves what is around it.
     * - size: xs, sm, md (the default), lg, xl: the text and mark of an aui-button of that size.
     * - The spinner while loading; the drawn check when the work is done (each time it becomes done: not when the page
     *   opens with it done); a cross when it failed. Text and mark in the muted text colour, the check in the success
     *   green, a failure in the error red.
     * - Screen readers hear the outcome ("Saved", "Not saved"), not each "Saving...": the element is a polite status.
     * It is never a control: no focus, no click.
     */
    .directive('auiStatus', ['$interpolate', 'auiIcons', 'auiTexts', function ($interpolate, icons, texts) {
        const STATES = ['loading', 'done', 'failed'];
        const TEXTS = ['loadingText', 'doneText', 'failedText'];
        // the check traced in for at most 50 statuses done at once (more than a screen of rows): a whole table done in
        // one go (a bulk save) shows the rest whole - a thousand tracings at once cost 80 ms of style work
        let traced = 0;
        function mayTrace() {
            if (!traced) Promise.resolve().then(function () { traced = 0; });
            return ++traced <= 50;
        }

        // the room of the texts written, each with the mark's place before it (CSS)
        function holdRoom(box, attrs) {
            const lines = TEXTS.map(function (key) { return String(attrs[key] || '').trim(); }).filter(Boolean);
            if (lines.length) box.setAttribute('data-room', lines.join('\n'));
            else box.removeAttribute('data-room');
        }

        return {
            restrict: 'E',
            compile: function (tElement, tAttrs) {
                const host = tElement[0];
                // its box (built once; copied with a repeated row); its mark and text are made when it first shows a
                // state (most statuses of a long table never leave idle)
                host.innerHTML = '<span class="aui-status__box"></span>';
                if (!host.hasAttribute('role')) host.setAttribute('role', 'status');
                // the texts written with {{ }}: their room follows them; else it is the template's (copied with a row)
                const live = TEXTS.filter(function (key) { return !!$interpolate(tAttrs[key] || '', true); });
                if (!live.length) holdRoom(host.firstChild, tAttrs);
                const stateLive = !!$interpolate(tAttrs.state || '', true);
                return function (scope, element, attrs) {
                    const box = element[0].firstChild;
                    let mark = null;
                    let text = null;
                    let shown = '';
                    let seen = false;

                    // the shown state's text: the page's own, else its name (for screen readers, and the mark's tooltip)
                    function writeText() {
                        const own = shown ? String(attrs[shown + 'Text'] || '').trim() : '';
                        const name = shown && !own ? texts.status[shown] : '';
                        text.textContent = own || name;
                        text.classList.toggle('aui-status__text--hidden', !!name);
                        if (name) box.setAttribute('title', name);
                        else box.removeAttribute('title');
                    }

                    function show(value, first) {
                        const state = STATES.indexOf(value) > -1 ? value : '';
                        if (state === shown) return;
                        shown = state;
                        // a page's script that emptied the element: the parts back (not beside the box of the same
                        // markup compiled a second time)
                        if (box.parentNode !== element[0] && !element[0].firstChild) element[0].appendChild(box);
                        if (!mark) {
                            mark = box.appendChild(document.createElement('span'));
                            mark.className = 'aui-status__mark';
                            mark.setAttribute('aria-hidden', 'true');
                            text = box.appendChild(document.createElement('span'));
                            text.className = 'aui-status__text';
                        }
                        if (state) box.setAttribute('data-state', state);
                        else box.removeAttribute('data-state');
                        if (state) icons.paint(mark, state === 'loading' ? 'spinner' : state === 'done' ? 'circle-check' : 'circle-close', state === 'done' && !first && mayTrace());
                        else mark.textContent = '';
                        writeText();
                        // only the outcome is read out: "Saving..." is not
                        if (state === 'loading') text.setAttribute('aria-hidden', 'true');
                        else text.removeAttribute('aria-hidden');
                    }

                    // a text written with {{ }}: its room, and the text itself while its state is shown ("Saved at {{ time }}")
                    if (live.length) holdRoom(box, attrs);
                    live.forEach(function (key) {
                        attrs.$observe(key, function () {
                            holdRoom(box, attrs);
                            if (text && key === shown + 'Text') writeText();
                        });
                    });
                    // the state: an expression (one watcher), or written with {{ }} (Angular's own interpolation); its
                    // first value is shown as it is (no tracing: the page opened with it)
                    const onState = function (value) {
                        show(value, !seen);
                        seen = true;
                    };
                    if (stateLive) attrs.$observe('state', onState);
                    else if (attrs.state) scope.$watch(attrs.state, onState);
                };
            }
        };
    }])

    /**
     * AuiStatus.track(target, key, work, options): an aui-status's state driven by a piece of work - target[key] is
     * 'loading' at once, then 'done' when work (a promise, a value, or a function that returns one: called at once; its
     * error is the page's, and failed) resolves, 'failed' when it rejects. 'done' goes
     * back to '' after options.doneFor ms (2000, aui-button's done moment; 0: it stays); 'failed' stays until the next
     * work. Only the latest work of a target's key shows: an older one that answers late changes nothing (a row saved
     * twice shows the second save's outcome). Returns the work as $q's promise (chain on it: its value, its failure).
     *     <aui-status state="row.state"></aui-status>
     *     vm.save = row => AuiStatus.track(row, 'state', api.save(row));
     * Call it inside Angular (a click, a change: the 'loading' is drawn by that digest). Rows done together go back to
     * idle together: one timer and one digest for a whole table.
     */
    .factory('AuiStatus', ['$q', '$timeout', '$exceptionHandler', function ($q, $timeout, $exceptionHandler) {
        const runs = new WeakMap();   // a target -> {key: the number of its latest work}
        let count = 0;
        const due = [];               // the dones that go back to idle: {target, key, run, at}, in time order
        let timer = null;

        function latest(target, key, run) {
            const own = runs.get(target);
            return !!own && own[key] === run;
        }

        // one timer, for the first due; each that is due then (and still the target's latest, still done: not changed
        // by the page meanwhile) goes back to idle in that one digest
        function wake() {
            if (timer || !due.length) return;
            timer = $timeout(function () {
                timer = null;
                const now = Date.now() + 20;
                let n = 0;
                for (; n < due.length && due[n].at <= now; n++) {
                    const one = due[n];
                    if (latest(one.target, one.key, one.run) && one.target[one.key] === 'done') one.target[one.key] = '';
                }
                // taken off the list in one go (one by one, a table of 10,000 rows moved the list 10,000 times)
                due.splice(0, n);
                wake();
            }, Math.max(0, due[0].at - Date.now()));
        }

        function idleLater(target, key, run, doneFor) {
            const at = Date.now() + doneFor;
            let i = due.length;
            while (i && due[i - 1].at > at) i--;
            due.splice(i, 0, {target: target, key: key, run: run, at: at});
            // due before the one the timer waits for: the timer moves to it
            if (i === 0 && timer) {
                $timeout.cancel(timer);
                timer = null;
            }
            wake();
        }

        return {
            track: function (target, key, work, options) {
                const value = options && options.doneFor !== undefined ? Number(options.doneFor) : 2000;
                const doneFor = isFinite(value) ? Math.max(0, value) : 2000;
                const run = ++count;
                let own = runs.get(target);
                if (!own) runs.set(target, own = {});
                own[key] = run;
                target[key] = 'loading';
                // a function (() => api.save(row)): run now, its answer followed - taken as a value, it showed done at
                // once and the work never ran
                let promise;
                if (typeof work === 'function') {
                    try {
                        promise = $q.when(work());
                    } catch (e) {
                        $exceptionHandler(e);
                        promise = $q.reject(e);
                    }
                } else {
                    promise = $q.when(work);
                }
                promise.then(function () {
                    if (!latest(target, key, run)) return;
                    target[key] = 'done';
                    if (doneFor > 0) idleLater(target, key, run, doneFor);
                }, function () {
                    if (latest(target, key, run)) target[key] = 'failed';
                });
                return promise;
            }
        };
    }]);
