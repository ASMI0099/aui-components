/**
 * aui-modal and the message services: a dialog in the template whose save waits for a promise, dialogs and boxes
 * opened from code, several dialogs open at once (side by side, and one inside another), and notices.
 */
(function () {
    'use strict';

    angular.module('auiExamples').controller('ModalExampleCtrl', ['$q', '$timeout', 'AuiModal', 'AuiMessageBox', 'AuiMessage',
        function ($q, $timeout, AuiModal, AuiMessageBox, AuiMessage) {
            const vm = this;

            // ---------------------------------------------------------------- a dialog in the template
            vm.statuses = [{id: 'open', name: 'Open'}, {id: 'progress', name: 'In progress'}, {id: 'done', name: 'Done'}];
            vm.item = {name: 'Quarterly report', status: 'open', due: ''};
            vm.edit = function () {
                vm.draft = angular.copy(vm.item);
                vm.editing = true;
            };
            /** Confirm: false keeps the dialog open; the promise keeps it open (Saving...) until the save is done. */
            vm.save = function () {
                if (vm.editForm && vm.editForm.$invalid) {
                    vm.editForm.$setSubmitted();
                    angular.forEach(vm.editForm, function (field, name) {
                        if (name.charAt(0) !== '$' && field && field.$setTouched) field.$setTouched();
                    });
                    return false;
                }
                const fail = vm.failNext;
                vm.failNext = false;
                return $timeout(function () {
                    if (fail) {
                        AuiMessage.error('The item could not be saved. Try again.');
                        return $q.reject(new Error('not saved'));
                    }
                    vm.item = angular.copy(vm.draft);
                    AuiMessage.success('Saved');
                }, 900);
            };

            // ---------------------------------------------------------------- dialogs from code
            vm.results = [];
            function record(what, result) {
                vm.results.unshift(what + ': ' + JSON.stringify(result));
                vm.results.length = Math.min(vm.results.length, 6);
            }
            vm.openFromCode = function () {
                AuiModal.open({
                    title: 'Export the list',
                    content: 'The list is exported with its current filters. This takes a few seconds.',
                    showConfirm: true,
                    confirmText: 'Export',
                    onConfirm: function () { return $timeout(angular.noop, 800); }
                }).then(function (result) { record('AuiModal.open', result); });
            };
            vm.confirmDelete = function () {
                AuiMessageBox.confirm('Delete the draft? This cannot be undone.', {title: 'Delete the draft', confirmText: 'Delete', dangerConfirm: true})
                    .then(function (confirmed) {
                        record('AuiMessageBox.confirm', confirmed);
                        if (confirmed) AuiMessage.success('The draft was deleted');
                    });
            };
            vm.alert = function () {
                AuiMessageBox.alert('The export has started. You will find the file in your downloads.')
                    .then(function (result) { record('AuiMessageBox.alert', result); });
            };
            // a confirm that runs the work (the request faked with $timeout here)
            vm.deleteWithWork = function (failOnce) {
                let tries = 0;
                AuiMessageBox.confirm('Delete the 3 selected orders? This cannot be undone.', {
                    title: 'Delete orders', confirmText: 'Delete', dangerConfirm: true,
                    confirmLoadingText: 'Deleting…', doneText: 'Deleted',
                    onConfirm: function (task) {
                        tries += 1;
                        // a real page: $http.post(url, data, {headers: {'Idempotency-Key': task.key}})
                        return $timeout(function () {
                            return failOnce && tries === 1 ? $q.reject(new Error('The server did not answer')) : 'deleted';
                        }, 1200);
                    }
                }).then(function (confirmed) { record('delete with work', confirmed); });
            };
            // progress, and work the user may stop (cancelable): a real page passes task.cancelled as $http's timeout
            vm.exportWithProgress = function () {
                AuiMessageBox.confirm('Export the 40 selected orders?', {
                    title: 'Export', confirmText: 'Export', confirmLoadingText: 'Exporting…', cancelable: true,
                    onConfirm: function (task) {
                        let done = 0;
                        let stopped = false;
                        task.cancelled.then(function () { stopped = true; });
                        const step = function () {
                            if (stopped) return $q.reject('cancelled');
                            done += 8;
                            task.status(done + ' of 40 exported');
                            return done >= 40 ? 'exported' : $timeout(step, 600);
                        };
                        return $timeout(step, 600);
                    }
                }).then(function (confirmed) { record('export with progress', confirmed); });
            };
            vm.queue = function () {
                [1, 2, 3].forEach(function (n) {
                    AuiMessageBox.info('Message ' + n + ' of 3').then(function (result) { record('message ' + n, result); });
                });
            };

            // ---------------------------------------------------------------- several dialogs
            // the dialog this page runs: the browser's own, or the fallback (?fallback takes showModal away)
            vm.mode = typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function'
                ? 'native' : 'fallback';
            vm.sib = {a: false, b: false, c: false};
            vm.nest = {a: false, b: false, c: false};
            vm.siblingEvents = [];
            vm.nestedEvents = [];
            vm.event = function (list, text) {
                list.unshift(text);
                list.length = Math.min(list.length, 8);
            };
            // one after another (the page behind an open dialog cannot be used, so the page opens them in turn)
            vm.openInTurn = function (target, names) {
                names.forEach(function (name, i) {
                    $timeout(function () { target[name] = true; }, i * 600);
                });
            };
            // in one digest: they stack in the template's order
            vm.openTogether = function (target, names) {
                names.forEach(function (name) { target[name] = true; });
            };
            vm.closeAll = function (target) {
                target.a = false;
                target.b = false;
                target.c = false;
            };

            // ---------------------------------------------------------------- notices
            const TEXTS = {success: 'The changes were saved', info: 'A new version of the list is available',
                warning: 'Two rows have no due date', error: 'The file could not be uploaded'};
            vm.notify = function (type) {
                AuiMessage[type](TEXTS[type]);
            };
            vm.upload = function () {
                const notice = AuiMessage.loading('Uploading the file...');
                $timeout(function () {
                    notice.update({type: 'success', message: 'The file was uploaded', duration: 2500});
                }, 1800);
            };
            vm.clearAll = function () {
                AuiMessage.clearAll();
            };
        }]);
})();
