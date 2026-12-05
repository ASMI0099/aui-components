/**
 * AuiMessageBox: alert and confirm dialogs, and confirms that run the work they ask about (onConfirm).
 */
angular.module('aui')
    .factory('AuiMessageBox', ['$rootScope', '$timeout', '$exceptionHandler', 'AuiSafeHtml', '$q', 'auiTexts', 'auiModalRegistry',
        function ($rootScope, $timeout, $exceptionHandler, AuiSafeHtml, $q, texts, registry) {

            // current: the box shown; over: a box asked for while the current one's work runs (or failed), shown above
            // it rather than behind it (the page's own error box, a notice: it would wait for a box that waits for the
            // user); next: the box whose turn comes once the closed one's element is gone (a box asked for meanwhile
            // waits behind it); queue: the boxes after them, in the order they were asked for
            const state = {current: null, over: null, next: null, queue: []};

            // the work's moments: "Still working..." after SLOW_MS; a success's check shown DONE_MS before the box closes
            const SLOW_MS = 8000;
            const DONE_MS = 800;

            // configure(): the page's defaults for every box (failText: false where its request layer reports failures)
            const pageDefaults = {failText: true};

            function kickDigest() {
                $rootScope.$evalAsync(angular.noop);
            }

            const DEFAULT_TITLE_BY_TYPE = texts.modal.titles;

            const DEFAULTS = {
                type: 'info',
                title: undefined,
                message: '',
                useHtml: false,
                confirmText: texts.modal.ok,
                cancelText: texts.modal.cancel,
                showCancel: false,
                showConfirm: true,
                closeOnEsc: true,
                dangerConfirm: false,
                confirmCallback: null,
                cancelCallback: null,
                closeCallback: null,
                onConfirm: null,
                confirmLoadingText: '',
                doneText: '',
                failText: undefined,
                cancelable: false,
                leaveGuard: false
            };

            function coerce(input) {
                if (input == null) return {};
                return typeof input === 'string' ? {message: input} : input;
            }

            function asFn(v) {
                return typeof v === 'function' ? v : null;
            }

            // title: unset, the type's own ("Error"); empty, null or only spaces, none (the box is named by its type then)
            function resolveTitle(cfg) {
                if (cfg.title === undefined) return DEFAULT_TITLE_BY_TYPE[cfg.type] || null;
                if (cfg.title === null) return null;
                const text = String(cfg.title);
                return text.trim() === '' ? null : text;
            }

            // a button's caption: an empty or blank one (a translation missing) is the default's, never a nameless button
            function caption(value, fallback) {
                return value == null || String(value).trim() === '' ? fallback : String(value);
            }

            function plain(value) {
                return value == null ? '' : String(value).trim();
            }

            // the page's own function failed: told to the application's $exceptionHandler (its error reporting), and
            // the box goes on (its answer is the user's)
            function report(error) {
                try {
                    $exceptionHandler(error);
                } catch (e) { /* a handler that throws itself: nothing more to tell */ }
            }

            function buildItem(input) {
                const cfg = angular.extend({}, DEFAULTS, coerce(input));
                const deferred = $q.defer();
                const item = {
                    isOpen: true,
                    type: cfg.type,
                    title: resolveTitle(cfg),
                    message: cfg.message,
                    useHtml: !!cfg.useHtml,
                    _trustedMessage: null,
                    confirmText: caption(cfg.confirmText, texts.modal.ok),
                    cancelText: caption(cfg.cancelText, texts.modal.cancel),
                    showCancel: !!cfg.showCancel,
                    // a box always has a way out: with neither button its OK shows (no button and no Escape: it stayed,
                    // and every box after it waited for good)
                    showConfirm: cfg.showConfirm !== false || !cfg.showCancel,
                    closeOnEsc: cfg.closeOnEsc !== false,
                    dangerConfirm: !!cfg.dangerConfirm,
                    // onConfirm: the work the box asks about, run by its Confirm (see startWork)
                    work: asFn(cfg.onConfirm),
                    confirmLoadingText: plain(cfg.confirmLoadingText),
                    doneText: plain(cfg.doneText),
                    cancelable: cfg.cancelable === true,
                    leaveGuard: cfg.leaveGuard === true,
                    phase: 'ask',            // ask, working, failed, done
                    status: '',              // the status line: progress, "Still working...", "Please wait...", the failure
                    statusKind: '',          // progress, slow, wait, failed
                    key: registry.work.key(),
                    attempt: 0,
                    _failText: cfg.failText !== undefined ? cfg.failText : pageDefaults.failText,
                    _run: null,              // the run of the work now (startWork): its cancel, its abort, its timer
                    _askedDuring: null,      // the box whose work ran when this one was asked for (see show)
                    _onConfirm: asFn(cfg.confirmCallback),
                    _onCancel: asFn(cfg.cancelCallback),
                    _onClose: asFn(cfg.closeCallback),
                    _resolved: false,
                    _resolve: function (value) {
                        if (item._resolved) return;
                        item._resolved = true;
                        deferred.resolve(value);
                        const cb = value ? item._onConfirm : item._onCancel;
                        if (cb) {
                            try {
                                cb();
                            } catch (e) {
                                report(e);
                            }
                        }
                    },
                    _promise: deferred.promise
                };
                return item;
            }

            // the box's work runs, or ran and failed (the box waits for a retry or a cancel)
            function inWork(item) {
                return !!(item && item.work && (item.phase === 'working' || item.phase === 'failed'));
            }

            function topItem() {
                return state.over || state.current;
            }

            // The box shown now: its formatted message made only now (a long queue of rich messages is not formatted
            // all at once, while one box at a time can show), and a digest of the page to draw it
            function becomeCurrent(item) {
                if (item.useHtml && item._trustedMessage === null) item._trustedMessage = AuiSafeHtml.trust(item.message);
                state.current = item;
                kickDigest();
            }

            function becomeOver(item) {
                if (item.useHtml && item._trustedMessage === null) item._trustedMessage = AuiSafeHtml.trust(item.message);
                state.over = item;
                kickDigest();
            }

            // A box asked for while another shows, or while the next one's turn is kept, waits in the queue: the page
            // shows nothing new, so no digest of it. Asked for while the box shown runs its work (or its work failed): it
            // shows above that box at once - an error box of the page's own (its request layer's, for the very failure)
            // would otherwise wait for a box that waits for the user.
            function show(input) {
                const item = buildItem(input);
                if (inWork(state.current)) item._askedDuring = state.current;
                if (!state.current && !state.next && !state.over) becomeCurrent(item);
                else if (item._askedDuring && !state.over && !state.next) becomeOver(item);
                else state.queue.push(item);
                return item._promise;
            }

            function setStatus(item, text, kind) {
                item.status = text || '';
                item.statusKind = text ? kind : '';
            }

            // the run is still the box's live one (a later run, a cancel or a close ends it: its answer changes nothing)
            function live(item, run) {
                return item._run === run && item.isOpen && !item._resolved;
            }

            function endRun(item, run) {
                if (run.slow) $timeout.cancel(run.slow);
                run.slow = null;
                registry.leave.release(item.key);
                if (item._run === run) item._run = null;
            }

            // the user stopped cancelable work: the page's request is told (task.cancelled, task.signal)
            function abortRun(item) {
                const run = item._run;
                if (!run) return;
                endRun(item, run);
                run.cancelled.resolve();
                if (run.controller) {
                    try {
                        run.controller.abort();
                    } catch (e) { /* nothing to abort */ }
                }
            }

            /**
             * Confirm of a box with work (onConfirm): the work runs while the box stays. Returned to the Confirm button
             * (aui-button on-click): it loads meanwhile (its width kept, the focus on it, no second press), and shows
             * doneText's check after a success. onConfirm(task):
             *  - task.key: one per box, the same for each try (an Idempotency-Key for the request); task.attempt: the try;
             *  - task.cancelled (a promise: $http's timeout) and task.signal (fetch's AbortSignal): the user cancelled
             *    (cancelable: true) or the box went away;
             *  - task.status(text): a line of progress under the message ("12 of 40 deleted"), read to screen readers.
             * It returns false (the page's own check said no: the box stays, ready), a promise (the box waits for it), or
             * anything else (done). Resolved (not to false): the box answers true (then(true), confirmCallback) and
             * closes - after doneText's check for a moment. Rejected, or thrown (reported to $exceptionHandler): the box
             * stays, its failure line says so (failText), Confirm tries again. After SLOW_MS without an answer: "Still
             * working...". An answer of a run that is over (cancelled, the box gone) changes nothing. leaveGuard: leaving the
             * page while it runs asks first.
             */
            function startWork(item) {
                if (!item || !item.work || !item.isOpen || item._resolved) return $q.reject('closed');
                if (item.phase === 'working' || item.phase === 'done') return $q.reject('busy');
                item.attempt += 1;
                item.phase = 'working';
                setStatus(item, '', '');
                const cancelled = $q.defer();
                const controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
                const run = {cancelled: cancelled, controller: controller, slow: null};
                item._run = run;
                // leaveGuard: leaving the page while the work runs asks first (only while it runs: the page's own move
                // to another page after the answer is never asked)
                if (item.leaveGuard) registry.leave.hold(item.key);
                const task = {
                    key: item.key,
                    attempt: item.attempt,
                    cancelled: cancelled.promise,
                    signal: controller ? controller.signal : undefined,
                    status: function (text) {
                        if (!live(item, run) || item.phase !== 'working') return;
                        setStatus(item, plain(text), 'progress');
                        kickDigest();
                    }
                };
                run.slow = $timeout(function () {
                    run.slow = null;
                    if (live(item, run) && item.phase === 'working' && !item.statusKind) setStatus(item, texts.modal.stillWorking, 'slow');
                }, SLOW_MS);
                let outcome;
                try {
                    outcome = item.work(task);
                } catch (error) {
                    report(error);
                    outcome = $q.reject(error);
                }
                if (outcome === false) {
                    endRun(item, run);
                    item.phase = 'ask';
                    return $q.reject(false);
                }
                return $q.when(outcome).then(function (value) {
                    if (!live(item, run)) return $q.reject('over');
                    endRun(item, run);
                    if (value === false) {
                        item.phase = 'ask';
                        return $q.reject(false);
                    }
                    succeed(item);
                    return value;
                }, function (reason) {
                    if (!live(item, run)) return $q.reject('over');
                    endRun(item, run);
                    item.phase = 'failed';
                    setStatus(item, registry.work.failText(item._failText, reason, report), 'failed');
                    return $q.reject(reason);
                });
            }

            // The work went through: the page hears it now (it reloads while the box shows its check), the box closes
            function succeed(item) {
                item.phase = 'done';
                setStatus(item, '', '');
                item._resolve(true);
                if (item.doneText) {
                    $timeout(function () {
                        item.isOpen = false;
                    }, DONE_MS);
                } else {
                    item.isOpen = false;
                }
            }

            // A close the user asked for while the box may not close (its work runs): told why, the box stays
            function blocked(item) {
                if (item && item.phase === 'working') setStatus(item, texts.modal.waitForWork, 'wait');
            }

            function confirmCurrent(item) {
                const cur = item || topItem();
                if (!cur) return undefined;
                if (cur.work) return startWork(cur);
                cur._resolve(true);
                cur.isOpen = false;
                return undefined;
            }

            function cancelCurrent(item) {
                const cur = item || topItem();
                if (!cur || cur.phase === 'done') return;
                if (cur.phase === 'working') {
                    if (!cur.cancelable) {
                        blocked(cur);
                        return;
                    }
                    abortRun(cur);
                }
                cur._resolve(false);
                cur.isOpen = false;
            }

            function onAfterClose(item) {
                const cur = item || state.current;
                if (!cur) return;
                // closed while its work runs (the host went, the page closed it): cancelable work is told; any answer of it
                // changes nothing now
                if (cur._run) {
                    if (cur.cancelable) abortRun(cur);
                    else endRun(cur, cur._run);
                }
                cur._resolve(false);
                if (cur._onClose) {
                    try {
                        cur._onClose();
                    } catch (e) {
                        report(e);
                    }
                }
                // The box is gone now, in the digest that ends its close (no digest of the page only for that); a queued
                // box follows on the next turn, once this one's element is gone
                if (state.over === cur) {
                    state.over = null;
                } else if (state.current === cur) {
                    state.current = null;
                } else {
                    return;
                }
                kickDigest();
                handOver();
            }

            // The next box of the queue gets its turn on the next turn of the browser, and keeps it meanwhile: a box
            // asked for in between (by the answer of the one that closed: Escape settles it a step later than its
            // buttons) waits behind it, in the order they were asked for. While a box shows above another, the queue
            // waits for it; a box asked for during the work of the box below shows above it, the others once it is gone.
            function handOver() {
                if (state.next || state.over || state.queue.length === 0) return;
                const head = state.queue[0];
                const asOver = !!state.current && inWork(state.current) && head._askedDuring === state.current;
                if (state.current && !asOver) return;
                state.queue.shift();
                state.next = head;
                $timeout(function () {
                    if (state.next !== head) return;
                    state.next = null;
                    if (!state.current && !state.over) becomeCurrent(head);
                    else if (state.current && !state.over && inWork(state.current) && head._askedDuring === state.current) becomeOver(head);
                    else state.queue.unshift(head);
                }, 0);
            }

            // The host went (its application, or a page that removed it): the boxes it showed cannot be answered any
            // more - they answer false (on-close runs), and the boxes after them wait for a host
            function hostGone() {
                [state.over, state.current].forEach(function (cur) {
                    if (!cur) return;
                    cur.isOpen = false;
                    onAfterClose(cur);
                });
            }

            /** The page's defaults for every box asked for after: failText (false: no failure line; a text; a function). */
            function configure(options) {
                if (options && options.failText !== undefined) pageDefaults.failText = options.failText;
            }

            function shortcut(type, presetShowCancel) {
                return function (m, o = {}) {
                    if (m && typeof m === 'object' && !Array.isArray(m)) {
                        return show(angular.extend(
                            {type: type, showCancel: !!presetShowCancel},
                            m
                        ));
                    }
                    return show(angular.extend(
                        {type: type, showCancel: !!presetShowCancel},
                        o,
                        {message: m}
                    ));
                };
            }

            return {
                state: state,
                show: show,
                configure: configure,
                alert: shortcut('info', false),
                confirm: shortcut('question', true),
                success: shortcut('success', false),
                info: shortcut('info', false),
                warning: shortcut('warning', false),
                error: shortcut('error', false),
                question: shortcut('question', true),
                _confirmCurrent: confirmCurrent,
                _cancelCurrent: cancelCurrent,
                _onAfterClose: onAfterClose,
                _blocked: blocked,
                _hostGone: hostGone
            };
        }])

    /**
     * aui-scroll-focus="expression": a message that scrolls (more text than its room) can be reached from the keyboard:
     * while it scrolls it has a place in the Tab order (tabindex 0), so that Shift+Tab from the box's buttons goes back to
     * it and the arrow and page keys scroll it (the fallback's focus round skipped it). A message that fits takes none.
     * Checked after the message is drawn (the expression changes) and when the window is resized.
     */
    .directive('auiScrollFocus', function () {
        return {
            restrict: 'A',
            link: function (scope, element, attrs) {
                const el = element[0];
                let frame = 0;
                function check() {
                    frame = 0;
                    if (el.scrollHeight > el.clientHeight + 1) el.setAttribute('tabindex', '0');
                    else el.removeAttribute('tabindex');
                }
                function later() {
                    if (!frame) frame = window.requestAnimationFrame(check);
                }
                scope.$watch(attrs.auiScrollFocus, later);
                window.addEventListener('resize', later);
                scope.$on('$destroy', function () {
                    window.removeEventListener('resize', later);
                    if (frame) window.cancelAnimationFrame(frame);
                });
            }
        };
    })

    .component('auiMessageBoxHost', {
        controller: ['$scope', 'AuiMessageBox', 'auiTexts', function ($scope, AuiMessageBox, texts) {
            const $ctrl = this;
            $ctrl.t = texts.modal;
            $ctrl.svc = AuiMessageBox;
            // the box's message describes it: a screen reader says the question with the box's name, not only "Confirm"
            $ctrl.messageId = 'aui-message-box-text-' + $scope.$id;
            $ctrl.overId = 'aui-message-box-over-text-' + $scope.$id;
            $ctrl.handleConfirm    = function (box) { AuiMessageBox._confirmCurrent(box); };
            $ctrl.handleWork       = function (box) { return AuiMessageBox._confirmCurrent(box); };
            $ctrl.handleCancel     = function (box) { AuiMessageBox._cancelCurrent(box); };
            $ctrl.handleAfterClose = function (box) { AuiMessageBox._onAfterClose(box); };
            $ctrl.handleBlocked    = function (box) { AuiMessageBox._blocked(box); };
            // while its work runs (cancelable work aside) and while it shows its check, the box does not close
            $ctrl.busy = function (box) {
                return !!box && (box.phase === 'done' || (box.phase === 'working' && !box.cancelable));
            };
            // the box's name: its title, else its type's ("Error", "Confirm"): a box shown without a heading still says
            // what kind of box it is (it said "Notice" for every type)
            $ctrl.label = function (box) {
                if (!box) return $ctrl.t.titles.info;
                return box.title || $ctrl.t.titles[box.type] || $ctrl.t.titles.info;
            };
            $ctrl.$onDestroy = function () { AuiMessageBox._hostGone(); };
        }],
        // the box shown (state.current) and, while its work runs, a box above it (state.over): the same markup
        template: [function () {
            const box = function (B, ID) {
                return `
            <aui-modal aui-modal-mount="${B}"
                       is-open="${B}.isOpen"
                       on-close="$ctrl.handleAfterClose(${B})"
                       show-header="false"
                       show-footer="false"
                       auto-size="true"
                       content-layout="fill"
                       busy="$ctrl.busy(${B})"
                       on-close-blocked="$ctrl.handleBlocked(${B})"
                       aria-label="{{ $ctrl.label(${B}) }}"
                       aria-describedby="{{ ${ID} }}"
                       close-on-esc="{{ ${B}.closeOnEsc ? 'true' : 'false' }}">
                <content class="aui-message-box__content-slot">
                    <div class="aui-message-box aui-message-box--{{${B}.type}}"
                         ng-class="{ 'aui-message-box--with-title': !!${B}.title, 'aui-message-box--work': !!${B}.work }">
                        <div class="aui-message-box__body">
                            <span class="aui-message-box__icon" aria-hidden="true"></span>
                            <h3 class="aui-message-box__title"
                                ng-if="${B}.title"
                                ng-bind="${B}.title"></h3>
                            <div class="aui-message-box__content" id="{{ ::${ID} }}"
                                 ng-if="!${B}.useHtml"
                                 aui-scroll-focus="${B}.message"
                                 ng-bind="${B}.message"></div>
                            <div class="aui-message-box__content" id="{{ ::${ID} }}"
                                 ng-if="${B}.useHtml"
                                 aui-scroll-focus="${B}._trustedMessage"
                                 ng-bind-html="${B}._trustedMessage"></div>
                        </div>
                        <div class="aui-message-box__status" ng-if="${B}.work"
                             ng-class="'aui-message-box__status--' + (${B}.statusKind || 'none')">
                            <span role="status" ng-bind="${B}.statusKind === 'failed' ? '' : ${B}.status"></span>
                            <span role="alert" ng-bind="${B}.statusKind === 'failed' ? ${B}.status : ''"></span>
                        </div>
                        <footer class="aui-message-box__actions">
                            <aui-button variant="outline" intent="neutral"
                                        ng-if="${B}.showCancel"
                                        disabled="$ctrl.busy(${B})"
                                        aui-modal-close="$ctrl.handleCancel(${B})">{{ ${B}.cancelText }}</aui-button>
                            <aui-button intent="{{ ${B}.dangerConfirm ? 'danger' : 'brand' }}"
                                        ng-if="${B}.showConfirm && !${B}.work"
                                        aui-modal-close="$ctrl.handleConfirm(${B})">{{ ${B}.confirmText }}</aui-button>
                            <aui-button intent="{{ ${B}.dangerConfirm ? 'danger' : 'brand' }}"
                                        ng-if="${B}.showConfirm && ${B}.work"
                                        loading="${B}.phase === 'working'"
                                        loading-text="{{ ${B}.confirmLoadingText }}"
                                        ng-attr-done-text="{{ ${B}.doneText || undefined }}"
                                        on-click="$ctrl.handleWork(${B})">{{ ${B}.confirmText }}</aui-button>
                        </footer>
                    </div>
                </content>
            </aui-modal>`;
            };
            return box('$ctrl.svc.state.current', '$ctrl.messageId') + box('$ctrl.svc.state.over', '$ctrl.overId');
        }]
    });
