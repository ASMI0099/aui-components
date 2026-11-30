// Fixture of the tag suite: aui-tag as pages use it - plain and repeated tags, interpolated looks, icons and colours,
// long labels, removable tags (at once, and through a promise the page settles), toggles, the class on a page's own
// a / button, a page's span rules, a clickable row. Every handler of the page writes to its log.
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
    .controller('TagCtrl', ['$scope', '$q', function ($scope, $q) {
        $scope.log = [];
        $scope.many = new Array(100);
        $scope.look = {intent: 'success', icon: 'check', color: '#7c3aed'};
        $scope.filters = ['Red', 'Green', 'Blue'];
        $scope.remove = function (name, $event) {
            $scope.log.push('close ' + name + ' ' + ($event && $event.type));
            $scope.filters = $scope.filters.filter(f => f !== name);
        };
        // a removal the server answers later: the check settles it (resolve or reject)
        $scope.pending = null;
        $scope.removeLater = function () {
            $scope.log.push('close later');
            $scope.pending = $q.defer();
            return $scope.pending.promise;
        };
        $scope.onlyNote = function (what) { $scope.log.push(what); };
        $scope.picked = {a: true, b: false};
        $scope.off = true;
        $scope.rowClicks = 0;
        $scope.word = 'news';
        // a tag group: six filters, three shown; the page removes them (one, or all with Clear all)
        $scope.groupTags = ['Alpha', 'Bravo', 'Delta', 'Echo', 'Kilo', 'Lima'];
        $scope.dropGroup = name => { $scope.groupTags = $scope.groupTags.filter(f => f !== name); };
        $scope.clearGroup = $event => { $scope.log.push('clear ' + ($event && $event.type)); $scope.groupTags = []; };
    }]);
