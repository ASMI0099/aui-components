// Fixture of the theme suite: fields, a select and a dialog in parts of the page with different themes.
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
    .controller('ThemeCtrl', ['$scope', function ($scope) {
        $scope.m = {v: 'Spring batch 12', s: 2};
        $scope.opts = [{id: 1, label: 'Draft'}, {id: 2, label: 'Active'}];
        $scope.open = {dark: false};
    }]);
