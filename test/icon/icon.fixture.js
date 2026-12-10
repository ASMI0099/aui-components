// Fixture of the icon suite: aui-icon in every way a page writes it (names, sizes, intents, {{ }}, draw, a page's icon
// font, a page's hostile svg / span rules, a container's tokens) and aui-status in its states, with and without texts.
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
    .controller('IconCtrl', ['$scope', function ($scope) {
        $scope.live = {name: 'check', size: 'md', intent: '', drawShown: false};
        $scope.st = {text: '', alone: '', first: 'done', live: '', doneText: 'Saved', sized: '', gone: false, goneState: '',
            hostile: '', tokens: ''};
        // 100 rows, each with two icons and one status
        $scope.rows = [];
        for (let i = 0; i < 100; i++) $scope.rows.push({id: i, state: ''});
    }]);
