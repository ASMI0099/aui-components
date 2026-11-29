// Fixture of the work suite: dialogs whose confirm runs work. The page's saves wait for the checks (window.__works: each
// call's task and its deferred, settled by the checks); errors told to $exceptionHandler are kept (window.__ngErrors).
window.__ngErrors = [];
window.__works = [];
angular.module('auiTest', ['aui'])
    .config(['$provide', function ($provide) {
        $provide.decorator('$exceptionHandler', ['$delegate', function ($delegate) {
            return function (exception, cause) {
                window.__ngErrors.push(String(exception && exception.message || exception));
                $delegate(exception, cause);
            };
        }]);
    }])
    .controller('WorkCtrl', ['$scope', '$q', function ($scope, $q) {
        $scope.log = [];
        $scope.open = {save: false, ownText: false, quiet: false};
        $scope.note = function (what) { $scope.log.push(what); };
        // the save of the page's modals: its task kept, answered by the checks
        $scope.save = function (task) {
            const deferred = $q.defer();
            window.__works.push({task: task, deferred: deferred});
            return deferred.promise;
        };
    }]);
