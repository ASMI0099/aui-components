/**
 * aui-tag: a small label - a status, a category, a filter.
 */
angular.module('aui')
    /**
     * aui-tag: its look is CSS from its attributes (intent, variant, size, shape; written with {{ }} too: Angular's own
     * interpolation updates the attribute, the CSS follows), so a page may show thousands at the cost of a span. The
     * directive has no template, no scope and no watcher; it wraps the content in a label (cut with an ellipsis, its
     * whole text as a tooltip while cut; marked by what its letters reach, for centring them) and adds what an attribute
     * asks for:
     *
     *   icon         a family icon by name (auiIcons) or an icon font's classes, before the label
     *   color        any CSS colour: tint, border, text and fill drawn from it (a colour CSS cannot read is ignored)
     *   max-width    the label cut past this width (a number: px)
     *   closable     a remove button (named "Remove {label}", a 24px target); on-close="fn($event)" is called, and a
     *                promise it returns shows the tag busy until it settles. The tag never removes itself: the page's
     *                data does (ng-if, ng-repeat), and the focus then moves to the next tag (else the previous one)
     *   checkable    with ng-model (true / false): a toggle (role button, aria-pressed); a click, Enter or Space flips it
     *   disabled     (or ng-disabled): no remove, no toggle
     *
     * When a tag is removed while the focus is in it, the focus moves to the next tag's remove button (else the
     * previous one's) - in an aui-tag-group, when none is left, to the group.
     *
     * A tag that links or acts is the page's own element with the tag's class: <a class="aui-tag" href>,
     * <button type="button" class="aui-tag" ng-click>.
     */
    .directive('auiTag', ['$parse', '$q', 'auiControlKit', 'auiIcons', 'auiTexts', function ($parse, $q, kit, icons, texts) {
        let uid = 0;
        let tipsOn = false;

        // one listener for every tag: a cut label shows its whole text as a tooltip, a whole one none
        function showWholeLabel(event) {
            const label = event.target && event.target.closest ? event.target.closest('.aui-tag__label') : null;
            if (!label) return;
            const text = kit.isCutOff(label) ? label.textContent.trim() : '';
            if (text) label.setAttribute('title', text);
            else label.removeAttribute('title');
        }

        const isOn = value => value !== undefined && value !== null && value !== false && value !== 'false';

        const listOf = tag => tag.closest('aui-tag-group, ul, ol, [role="list"]') || tag.parentNode;
        const focusTimers = new WeakMap();

        function handOffFocus(host, remove) {
            const list = listOf(host);
            if (!list) return;

            // Remember the order before ng-repeat removes or moves siblings. Wait for the whole batch
            // and the group's child observer (max may reveal the next tag) before moving focus.
            const buttons = Array.from(list.querySelectorAll('aui-tag > .aui-tag__remove'));
            const group = host.closest('aui-tag-group');
            clearTimeout(focusTimers.get(list));   // the page may have focused and removed another tag
            const timer = setTimeout(() => {
                focusTimers.delete(list);
                const active = document.activeElement;
                if (!list.isConnected || (active && active !== document.body)) return;
                const at = buttons.indexOf(remove);
                if (at < 0) return;

                function find(start, step) {
                    for (let i = start; i >= 0 && i < buttons.length; i += step) {
                        const button = buttons[i];
                        if (!list.contains(button) || listOf(button.parentElement) !== list) continue;
                        if (button.matches(':disabled') || isOn(button.parentElement.getAttribute('disabled'))) continue;
                        if (button.closest('[inert]')) continue;
                        if (button.getClientRects().length && getComputedStyle(button).visibility === 'visible') return button;
                    }
                }
                const target = find(at + 1, 1) || find(at - 1, -1) || group;
                if (target) target.focus();
            }, 0);
            focusTimers.set(list, timer);
        }

        // What its letters reach, for centring them down (tag.css): short letters only ("success": no capital, digit,
        // tall letter or other mark) are centred by the lowercase height; a tail below the line (g, p, y) is counted.
        const TALL = /[^acegmnopqrsuvwxyz\s.,:;_~=+<>-]/;
        const TAIL = /[gjpqy()[\]{}|]/;
        function fitLetters(label) {
            const text = label.textContent;
            label.classList.toggle('aui-tag__label--short', /\S/.test(text) && !TALL.test(text));
            label.classList.toggle('aui-tag__label--tail', TAIL.test(text));
        }
        // one observer for every label: Angular writes a {{ }} text after the link, and a page may change it later
        let letters = null;
        function followLetters(label) {
            fitLetters(label);
            if (!window.MutationObserver) return;
            letters = letters || new MutationObserver(records => records.forEach(record => {
                const node = record.target.nodeType === 1 ? record.target : record.target.parentNode;
                const changed = node && node.closest('.aui-tag__label');
                if (changed) fitLetters(changed);
            }));
            letters.observe(label, {childList: true, characterData: true, subtree: true});
        }

        return {
            restrict: 'E',
            require: '?ngModel',
            link: function (scope, element, attrs, ngModel) {
                const host = element[0];
                if (!tipsOn) {
                    tipsOn = true;
                    document.addEventListener('pointerover', showWholeLabel, {passive: true});
                }

                const label = document.createElement('span');
                label.className = 'aui-tag__label';
                while (host.firstChild) label.appendChild(host.firstChild);
                host.appendChild(label);
                followLetters(label);

                const disabled = () => isOn(attrs.disabled);
                if (attrs.icon !== undefined) followIcon();
                if (attrs.color !== undefined) followColor();
                if (attrs.maxWidth !== undefined) {
                    // within its room still (tag.css: the smaller of the two)
                    attrs.$observe('maxWidth', value => {
                        const width = /^\d+(\.\d+)?$/.test(value || '') ? value + 'px' : (value || '');
                        if (width) host.style.setProperty('--aui-tag-max-width', width);
                        else host.style.removeProperty('--aui-tag-max-width');
                    });
                }
                if (isOn(attrs.checkable) && ngModel) makeToggle();
                else if (isOn(attrs.closable)) addRemove();

                function followIcon() {
                    let drawn = null;
                    attrs.$observe('icon', name => {
                        const word = (name || '').trim();
                        let next = null;
                        if (icons.has(word)) {
                            next = icons.draw(word, 'aui-tag__icon');
                        } else if (word) {
                            next = document.createElement('i');
                            next.className = 'aui-tag__icon ' + word;
                            next.setAttribute('aria-hidden', 'true');
                        }
                        if (drawn) drawn.remove();
                        drawn = next;
                        if (next) host.insertBefore(next, label);
                    });
                }

                function followColor() {
                    attrs.$observe('color', value => {
                        const color = (value || '').trim();
                        const usable = color !== '' && window.CSS && CSS.supports('color', color);
                        if (usable) host.style.setProperty('--aui-tag-custom', color);
                        else host.style.removeProperty('--aui-tag-custom');
                        host.toggleAttribute('data-color', !!usable);
                    });
                }

                function addRemove() {
                    const onClose = attrs.onClose ? $parse(attrs.onClose) : null;
                    const remove = document.createElement('button');
                    remove.type = 'button';
                    remove.className = 'aui-tag__remove';
                    label.id = 'aui-tag-' + (uid += 1);
                    remove.id = label.id + '-remove';
                    // its name: "Remove {label}" in the language's order, the label read from the tag itself
                    const [before, after] = texts.tag.remove.split('{label}');
                    const word = document.createElement('span');
                    word.className = 'aui-tag__remove-word';
                    word.textContent = (before + (after || '')).trim();
                    remove.appendChild(word);
                    remove.appendChild(icons.draw('close', 'aui-tag__remove-icon'));
                    remove.setAttribute('aria-labelledby', before.trim() ? remove.id + ' ' + label.id : label.id + ' ' + remove.id);
                    host.appendChild(remove);
                    // a disabled tag's button is disabled too: out of the tab order, not offered as a button that acts
                    const syncRemove = () => { remove.disabled = disabled(); };
                    syncRemove();
                    attrs.$observe('disabled', syncRemove);

                    remove.addEventListener('click', event => {
                        event.stopPropagation();   // a row or a card behind the tag does not take the click
                        if (disabled() || host.getAttribute('aria-busy') === 'true' || !onClose) return;
                        let result;
                        scope.$apply(() => { result = onClose(scope, {$event: event}); });
                        if (!result || typeof result.then !== 'function') return;
                        host.setAttribute('aria-busy', 'true');
                        $q.when(result).finally(() => host.removeAttribute('aria-busy'));
                    });

                    element.on('$destroy', () => {
                        if (host.contains(document.activeElement)) handOffFocus(host, remove);
                    });
                }

                function makeToggle() {
                    host.setAttribute('role', 'button');
                    const flip = () => {
                        if (disabled()) return;
                        scope.$apply(() => ngModel.$setViewValue(!ngModel.$viewValue));
                        ngModel.$render();
                    };
                    ngModel.$render = () => host.setAttribute('aria-pressed', ngModel.$viewValue ? 'true' : 'false');
                    // (an observer is not called for an attribute the tag does not have: the first state set here)
                    const syncDisabled = () => {
                        host.tabIndex = disabled() ? -1 : 0;
                        host.setAttribute('aria-disabled', disabled() ? 'true' : 'false');
                    };
                    syncDisabled();
                    attrs.$observe('disabled', syncDisabled);
                    host.addEventListener('click', flip);
                    host.addEventListener('keydown', event => {
                        if (event.key !== 'Enter' && event.key !== ' ') return;
                        event.preventDefault();   // Space would scroll the page
                        if (!event.repeat) flip();
                    });
                }
            }
        };
    }])
    /**
     * aui-tag-group: tags in a row that wraps - active filters and the like. Its tags are the page's (ng-repeat inside
     * it); the group never removes one, the page's data does.
     *
     *   max        tags shown; the rest behind "+N more", a button that shows them all (then "Show less")
     *   on-clear   a "Clear all" link after them (aui-button), called with $event; a promise keeps it loading
     *   size       its tags' size (a tag's own size wins) and its buttons'
     *
     * role="group" (name it with aria-label). When its last tag goes, or "Clear all" empties it, while the keyboard's
     * focus is in it, the focus moves to the group itself. No watcher follows its tags: one observer of its children.
     */
    .directive('auiTagGroup', ['auiTexts', function (texts) {
        return {
            restrict: 'E',
            transclude: true,
            scope: {onClear: '&?', size: '@?'},
            template:
                '<div class="aui-tag-group__items" ng-transclude></div>' +
                '<button type="button" class="aui-tag aui-tag-group__more" aria-expanded="false" hidden><span class="aui-tag__label"></span></button>' +
                '<aui-button class="aui-tag-group__clear" variant="link" size="{{ size || \'xs\' }}" on-click="clear($event)" hidden>{{ ::clearText }}</aui-button>',
            link: function (scope, element, attrs) {
                const host = element[0];
                const items = host.querySelector('.aui-tag-group__items');
                const more = host.querySelector('.aui-tag-group__more');
                const clear = host.querySelector('.aui-tag-group__clear');
                let open = false;
                scope.clearText = texts.tag.clear;
                scope.clear = $event => scope.onClear({$event});
                host.setAttribute('role', 'group');
                host.tabIndex = -1;   // where the focus goes when the group empties

                function update() {
                    const list = Array.from(items.children);
                    const max = parseInt(attrs.max, 10);
                    const over = max >= 0 && list.length > max;
                    if (!over) open = false;
                    const focused = document.activeElement !== host && host.contains(document.activeElement) ? document.activeElement : null;
                    list.forEach((item, i) => { item.toggleAttribute('data-aui-over', over && !open && i >= max); });
                    more.hidden = !over;
                    if (over) {
                        more.firstChild.textContent = open ? texts.tag.less : texts.tag.more.replace('{n}', list.length - max);
                        more.setAttribute('aria-expanded', open ? 'true' : 'false');
                    }
                    clear.hidden = attrs.onClear === undefined || !list.length;
                    // its focused part was hidden ("Clear all" emptied it): to the group
                    if (focused && focused.closest('[hidden], [data-aui-over]')) host.focus();
                }

                more.addEventListener('click', () => { open = !open; update(); });
                const watch = new MutationObserver(update);
                watch.observe(items, {childList: true});
                element.on('$destroy', () => watch.disconnect());
                attrs.$observe('max', update);
                update();
            }
        };
    }]);
