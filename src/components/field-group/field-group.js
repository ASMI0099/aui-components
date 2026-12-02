/**
 * aui-field-group: two or more parts shown as one control.
 */
angular.module('aui')
    /**
     * aui-field-group: a condition and its value, a value and its unit, a field and its button, shown as one control.
     * Its parts are the family's own (aui-select, aui-input, aui-tree-select, aui-date-picker, aui-button) and plain text
     * (<span class="aui-field-group__text">-</span>); each keeps its model, keys, checks, message and panel. The group
     * only joins their looks (field-group.css) and has no watcher.
     *
     *   size   small | large (unset: 34px): its fields without a size of their own take it, and its buttons and texts
     *          (CSS, from the group's own attribute: fixed, {{ }} or ng-attr-size alike)
     *
     * Before its parts are compiled, the group gives them what being one row needs, each only when the page has not set
     * it (in any of the attribute's forms: name, data-name, x-name, ng-attr-name): an aui-input the boxed style
     * (input-style-type="form": the default style has no box to join); a multiple select or tree-select one line of tags
     * (max-tag-count, the string 'responsive': written as a word it would be read as the page's variable), and always
     * the class aui-field-group__multiple: a least width that holds its "+N" (field-group.css). Attributes and a class
     * only, set once: nothing runs afterwards. role="group": name it with aria-label or aria-labelledby. A part's width:
     * group-width (below).
     */
    .directive('auiFieldGroup', function () {
        const has = (part, name) => ['', 'data-', 'x-', 'ng-attr-'].some(prefix => part.hasAttribute(prefix + name));
        const give = (part, name, value) => { if (!has(part, name)) part.setAttribute(name, value); };
        return {
            restrict: 'E',
            compile: function (tElement) {
                const group = tElement[0];
                Array.prototype.forEach.call(group.children, part => {
                    if (part.tagName === 'AUI-INPUT') give(part, 'input-style-type', 'form');
                    if ((part.tagName === 'AUI-SELECT' || part.tagName === 'AUI-TREE-SELECT') && has(part, 'multiple')) {
                        give(part, 'max-tag-count', "'responsive'");
                        part.classList.add('aui-field-group__multiple');
                    }
                });
                if (!group.hasAttribute('role')) group.setAttribute('role', 'group');
            }
        };
    })

    /**
     * group-width on a part of an aui-field-group: "30%" of the group, "150px", or a share ("2": twice a part without
     * one; the fields share the row, 1 each). A width is what the part takes while the row has room: it never grows past
     * it, and gives way when the row is too narrow. Whatever the value, the part keeps its least width (field-group.css):
     * so "1%" or "2px" gives a small part that still works, and "120%" or "2000px" the room the others leave. Anything
     * else ("80vw", "abc", "-5") is ignored: the part keeps the flex it had (the page's own, else the shared row).
     * Followed when it changes ({{ }}), on the part itself, so a part that ng-if brings back has it too.
     * The part's own flex is never written: the width is kept on the part (--aui-group-flex, and the class
     * aui-field-group__sized while it is one) and field-group.css applies it whenever the part is in a group - also a
     * part put into one after it was compiled. Elsewhere nothing changes. Over the page's own inline flex a width wins,
     * except one the page marked !important; an ignored value leaves the page's flex as it wrote it.
     */
    .directive('groupWidth', function () {
        function flexOf(width) {
            const value = String(width || '').trim();
            if (/^\d+(\.\d+)?$/.test(value) && Number(value) > 0) return value + ' 1 0%';
            if (/^\d+(\.\d+)?(%|px)$/.test(value)) return '0 1 ' + value;
            return '';
        }
        return {
            restrict: 'A',
            link: function (scope, element, attrs) {
                const part = element[0];
                attrs.$observe('groupWidth', value => {
                    const flex = flexOf(value);
                    if (flex) part.style.setProperty('--aui-group-flex', flex);
                    else part.style.removeProperty('--aui-group-flex');
                    part.classList.toggle('aui-field-group__sized', !!flex);
                });
            }
        };
    });
