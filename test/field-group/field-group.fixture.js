// Fixture of the field-group suite: groups as pages use them - a condition and its value, a field and its button, a
// value and its unit, "between" with a text part, the three sizes, a required value, one group right under another
// (its select's list over it), a part shown by ng-if, a page's own size and style kept.
window.__ngErrors = [];
angular.module('auiTest', ['aui'])
    .config(['$provide', function ($provide) {
        $provide.decorator('$exceptionHandler', ['$delegate', function ($delegate) {
            return function (exception, cause) {
                window.__ngErrors.push(String(exception && exception.message || exception));
                $delegate(exception, cause);
            };
        }]);
    }])
    .controller('GroupCtrl', ['$scope', function ($scope) {
        $scope.ops = [
            {value: 'gt', label: 'Greater than'}, {value: 'lt', label: 'Less than'},
            {value: 'ge', label: 'Greater than or equal to'}, {value: 'between', label: 'Between'}
        ];
        $scope.units = [{value: 'kg', label: 'kg'}, {value: 'g', label: 'g'}];
        $scope.m = {op: 'gt', price: 100, q: '', w: 2.5, unit: 'kg', from: 100, to: 500, req: null, low: 'gt', lowPrice: 1};
        $scope.showTo = true;
        $scope.w = {sel: '', inp: '', btn: ''};
        $scope.gsize = '';
        $scope.responsive = true;   // a page variable named like the group's tag mode: the group's must not read it
        $scope.onceSize = 'small';
        $scope.showOnce = true;
        $scope.attrSize = '';
        $scope.m.lock = [1, 2];
        $scope.w.txt = '';
        $scope.manyOptions = [];
        for (let i = 1; i <= 12; i++) $scope.manyOptions.push({value: i, label: 'Option number ' + i});
        $scope.m.many = [1, 2, 3, 4, 5, 6, 7, 8];
        $scope.m.two = [1, 2, 3, 4, 5];
        $scope.searches = 0;
        $scope.w.important = '';
        // many picked in a narrow group: the "+N" whole (125 and 1250 picked)
        $scope.lotsOptions = [];
        for (let i = 1; i <= 1300; i++) $scope.lotsOptions.push({value: i, label: 'Value ' + i});
        $scope.m.lots125 = $scope.lotsOptions.slice(0, 125).map(o => o.value);
        $scope.m.lots1250 = $scope.lotsOptions.slice(0, 1250).map(o => o.value);
    }]);
