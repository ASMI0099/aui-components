// aui-tag examples: intents and variants, every size beside aui-button's, shapes, icons and custom colours, long labels, removable tags
// (one that waits for the server), a tag group of active filters, filter toggles, a table of 10,000 rows with a tag each.
(function () {
    'use strict';
    window.angular.module('auiExamples').controller('TagCtrl', ['$q', '$timeout', function ($q, $timeout) {
        const vm = this;
        vm.intents = ['neutral', 'brand', 'success', 'warning', 'danger'];
        vm.variants = ['soft', 'solid', 'outline', 'dot'];
        // every size, with the button of the same size (2xs has none: the buttons start at xs)
        vm.sizes = [
            {name: '2xs', px: 20}, {name: 'xs', px: 26, note: 'default', button: true}, {name: 'sm', px: 30, button: true},
            {name: 'md', px: 34, button: true}, {name: 'lg', px: 40, button: true}, {name: 'xl', px: 48, button: true}
        ];
        vm.colors = ['#7c3aed', '#0891b2', '#db2777', '#65a30d', '#facc15', '#334155'];
        vm.lines = [];
        vm.note = line => vm.lines.unshift(new Date().toTimeString().slice(0, 8) + '  ' + line);

        vm.filters = [{id: 1, name: 'In stock'}, {id: 2, name: 'On sale'}, {id: 3, name: 'New'}, {id: 4, name: 'Free shipping'}];
        vm.remove = filter => {
            vm.filters = vm.filters.filter(f => f !== filter);
            vm.note('removed ' + filter.name);
        };
        // the server takes a moment; Archived is refused
        vm.labels = ['Urgent', 'Wholesale', 'Archived', 'Gift'];
        vm.removeLater = label => $timeout(() => {
            if (label === 'Archived') {
                vm.note('the server refused to remove ' + label);
                return $q.reject();
            }
            vm.labels = vm.labels.filter(l => l !== label);
            vm.note('removed ' + label + ' on the server');
        }, 900);

        // a tag group of active filters; Clear all waits for the server
        const ACTIVE = ['In stock', 'On sale', 'Free shipping', 'Rated 4+', 'Under $50', 'Ships today', 'Gift wrap'];
        vm.active = ACTIVE.slice();
        vm.dropActive = name => {
            vm.active = vm.active.filter(f => f !== name);
            vm.note('removed ' + name);
        };
        vm.clearActive = () => $timeout(() => {
            vm.active = [];
            vm.note('cleared every filter');
        }, 600);
        vm.resetActive = () => { vm.active = ACTIVE.slice(); };

        vm.picked = {paid: true, unpaid: false, refunded: false};
        vm.pickedText = () => Object.keys(vm.picked).filter(k => vm.picked[k]).join(', ') || 'none';

        const STATUSES = [{text: 'Paid', intent: 'success'}, {text: 'Pending', intent: 'warning'}, {text: 'Refunded', intent: 'neutral'},
            {text: 'Failed', intent: 'danger'}, {text: 'Shipped', intent: 'brand'}];
        vm.orders = [];
        vm.showOrders = () => {
            const started = performance.now();
            vm.orders = Array.from({length: 10000}, (_, i) => ({no: 100001 + i, status: STATUSES[i % STATUSES.length]}));
            $timeout(() => { vm.drawn = Math.round(performance.now() - started) + ' ms'; });
        };
    }]);
})();
