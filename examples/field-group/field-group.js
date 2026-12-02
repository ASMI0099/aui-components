// aui-field-group examples: a condition and its value (and "between"), a field to search in and its button, a value and
// its unit, which date and the date, a category, the sizes, a required value, a filter bar.
(function () {
    'use strict';
    window.angular.module('auiExamples').controller('FieldGroupCtrl', [function () {
        const vm = this;
        vm.ops = [
            {value: 'gt', label: 'Greater than'}, {value: 'lt', label: 'Less than'}, {value: 'eq', label: 'Equal to'},
            {value: 'between', label: 'Between'}, {value: 'empty', label: 'Is empty'}
        ];
        vm.fields = [{value: 'sku', label: 'SKU'}, {value: 'name', label: 'Name'}, {value: 'barcode', label: 'Barcode'}];
        vm.units = [{value: 'kg', label: 'kg'}, {value: 'g', label: 'g'}];
        vm.dates = [{value: 'created', label: 'Created'}, {value: 'updated', label: 'Updated'}];
        vm.tree = [
            {id: 'hooks', name: 'Hooks', children: [{id: 'compact', name: 'Compact hooks'}, {id: 'large', name: 'Large hooks'}]},
            {id: 'stands', name: 'Stands'}, {id: 'trays', name: 'Trays'}
        ];

        vm.price = {op: 'gt', value: 100};
        vm.range = {op: 'between', from: 100, to: 500};
        vm.find = {field: 'sku', text: ''};
        vm.weight = {value: 2.5, unit: 'kg'};
        vm.date = {kind: 'created', day: null};
        vm.category = null;
        vm.req = {op: 'gt', value: null};

        vm.lines = [];
        const note = line => vm.lines.unshift(new Date().toTimeString().slice(0, 8) + '  ' + line);
        vm.note = note;
        const opLabel = value => (vm.ops.find(o => o.value === value) || {}).label || '';
        vm.describe = f => (f.op === 'empty' ? 'Price is empty' : 'Price ' + opLabel(f.op).toLowerCase() + ' ' + (f.value === null || f.value === undefined || f.value === '' ? '...' : f.value));
        vm.search = () => note('search ' + vm.find.field + ' for "' + (vm.find.text || '') + '"');
        vm.reset = () => {
            vm.price = {op: 'gt', value: null};
            note('reset');
        };
    }]);
})();
