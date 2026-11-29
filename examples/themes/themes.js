// Themes example: the components in the light, dark, black and auto themes (the site's theme: exTheme, the switch in
// the top bar); the notices, message boxes and dialogs follow.
(function () {
    'use strict';
    window.angular.module('auiExamples').controller('ThemesCtrl', ['$q', '$timeout', 'AuiMessage', 'AuiMessageBox', 'exTheme',
        function ($q, $timeout, AuiMessage, AuiMessageBox, exTheme) {
            const vm = this;
            vm.themes = exTheme.themes;
            vm.theme = exTheme;
            vm.page = 5;
            vm.f = {name: 'Spring batch 12', status: 2, tags: [1, 3], category: 'veg', date: '', code: 'A1234', urgent: true, gift: false};
            vm.statuses = [{id: 1, label: 'Draft'}, {id: 2, label: 'Active'}, {id: 3, label: 'Archived'}];
            vm.categories = [{id: 'food', label: 'Groceries', children: [{id: 'fruit', label: 'Fruit'}, {id: 'veg', label: 'Vegetables'}]},
                {id: 'home', label: 'Household'}];
            vm.edit = function () { vm.editing = true; };
            vm.save = function () { return $timeout(angular.noop, 800); };
            vm.notify = function () { AuiMessage.success('The order was saved'); };
            // a confirm that runs its work: it fails once, then goes through
            vm.remove = function () {
                let tries = 0;
                AuiMessageBox.confirm('Delete the selected order?', {
                    title: 'Delete the order', confirmText: 'Delete', dangerConfirm: true, confirmLoadingText: 'Deleting…', doneText: 'Deleted',
                    onConfirm: function () {
                        tries += 1;
                        return $timeout(angular.noop, 900).then(function () {
                            return tries === 1 ? $q.reject(new Error('The server did not answer')) : 'deleted';
                        });
                    }
                });
            };
        }]);
})();
