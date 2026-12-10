// aui-icon and aui-status examples: every icon, the sizes beside aui-button's, the colours, the drawn check, a table that
// saves as you type (a status per row and one for the page), and a long table saved all at once.
(function () {
    'use strict';
    window.angular.module('auiExamples').controller('IconCtrl', ['$q', '$timeout', 'AuiStatus', function ($q, $timeout, AuiStatus) {
        const vm = this;
        vm.names = ['add', 'edit', 'pencil', 'square-pen', 'delete', 'copy', 'check', 'close', 'circle-check', 'circle-close',
            'info', 'help', 'more', 'filter', 'settings', 'search', 'refresh', 'download', 'upload', 'expand', 'expand-double',
            'expand-caret', 'expand-plus', 'spinner'];
        vm.sizes = ['xs', 'sm', 'md', 'lg', 'xl'];
        vm.lines = [];
        vm.note = line => vm.lines.unshift(new Date().toTimeString().slice(0, 8) + '  ' + line);

        vm.drawn = true;
        vm.redraw = () => $timeout(() => { vm.drawn = true; }, 50);

        // saved as you type: AuiStatus.track drives each row's status - the spinner while its save runs, the check when it
        // went through (back to idle after 3 s), the cross when it failed; a row saved again shows its latest save only
        vm.failNext = false;
        vm.rows = ['Desk lamp', 'Notebook', 'Desk chair', 'Monitor arm', 'Cable tray'].map((name, i) => ({id: i + 1, name, price: 20 + i * 15, state: ''}));
        let saved = false;
        vm.save = row => {
            const fails = vm.failNext;
            vm.failNext = false;
            // the server's answer after 600 ms (refused when "the next save fails" is ticked)
            const answer = $timeout(() => (fails ? $q.reject('refused') : 'ok'), 600);
            AuiStatus.track(row, 'state', answer, {doneFor: 3000}).then(() => { saved = true; }, angular.noop);
        };
        // the bar: saving while any row saves; else "Not saved" while any row's latest save failed; else "All changes saved"
        // once one went through
        vm.overall = () => vm.rows.some(r => r.state === 'loading') ? 'loading'
            : vm.rows.some(r => r.state === 'failed') ? 'failed' : saved ? 'done' : '';

        // 1,000 rows saved by one request: each row's status follows it, all back to idle together (one timer, one digest)
        vm.many = [];
        for (let i = 1; i <= 1000; i++) vm.many.push({id: i, state: ''});
        vm.saveAll = () => {
            let t = 0;
            const answer = $timeout(() => { t = performance.now(); return 'ok'; }, 800);
            vm.many.forEach(row => AuiStatus.track(row, 'state', answer));
            answer.then(() => {
                // the digest that shows them, then their style and layout (forced right after it)
                setTimeout(() => {
                    void document.body.offsetHeight;
                    const ms = Math.round(performance.now() - t);
                    $timeout(() => { vm.allTime = '1,000 statuses to done: ' + ms + ' ms (script, style and layout)'; });
                }, 0);
            });
            return answer;
        };
    }]);
})();
