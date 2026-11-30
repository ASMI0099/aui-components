# aui-tag

A small label: a status, a category, a filter. Its look is CSS from its attributes, so a page can show thousands of
tags at the cost of a span: the directive has no template, no scope and no watcher. The default looks like
aui-select's tags in colour (24px, 12px text) with aui-button's corners; the intents take aui-button's colours, in
every theme. Its text is centred across, and its capitals' height down (as design tools centre text), in any font.

```html
<aui-tag intent="success">Paid</aui-tag>
<aui-tag intent="{{ ::order.statusIntent }}" variant="dot">{{ ::order.statusText }}</aui-tag>
<aui-tag icon="check" color="#7c3aed">Reviewed</aui-tag>
<aui-tag ng-repeat="f in vm.filters track by f.id" closable on-close="vm.remove(f)">{{ f.name }}</aui-tag>
<aui-tag checkable ng-model="vm.only.paid">Paid</aui-tag>
```

| Attribute | |
|---|---|
| `intent` | `neutral` (default), `brand` (the accent), `success`, `warning`, `danger`: aui-button's tints, borders, texts and fills. |
| `variant` | `soft` (default: a tint), `solid` (a fill), `outline` (a border), `dot` (a neutral tag with the intent's dot before its text: a status that does not rely on colour alone). |
| `size` | `sm` (20px), `md` (24px, default), `lg` (28px, 13px text). |
| `shape` | `pill` (round ends). Default: aui-button's corners (4px; 3px small, 5px large). |
| `icon` | A family icon by name (the names of aui-button's `icon`), or an icon font's classes (`icon="fa fa-tag"`), before the label. |
| `color` | Any CSS colour (`#7c3aed`, `rgb(...)`, a variable's value written in): its tint, border and fill, and a text drawn toward the theme's text colour (dark on light pages, light on dark ones; 4.5:1 or more). On its fill the text is white or black, whichever reads (white in a browser without relative colours). A colour CSS cannot read is ignored: the intent's look stays. |
| `max-width` | The label is cut past this width (a number: px; or any CSS length). |
| `closable` | A remove button at the end, named "Remove {label}" (`auiTexts.tag.remove`), its target 24px. |
| `on-close` | Called with `$event` when the remove button is clicked; the click goes no further (a row behind does not get it). A promise it returns shows the tag busy (a spinner in the button's place, `aria-busy`) until it settles: no second call meanwhile. |
| `checkable` | With `ng-model` (true / false): a toggle (`role="button"`, `aria-pressed`) in the tab order; a click, Enter or Space flips the model. Off: an outline; on: its tint and border (brand unless an intent or a colour is given). Only colours change: its width stays. |
| `disabled` | Also `ng-disabled`. Dimmed; a closable tag's button and a toggle do nothing, a toggle leaves the tab order (`aria-disabled`). |

Any text inside is its label: static, `{{ }}`, `ng-bind`. Attributes written with `{{ }}` are followed (Angular's own
interpolation updates them; one-time `::` costs nothing afterwards). The label is cut with an ellipsis past the tag's
room or `max-width`, and shows its whole text as a tooltip while it is cut (none while it shows whole). A page's span
rules (padding, size, weight, colour) do not reach it.

## Removing a tag

The tag never removes itself: the page's data does (`ng-repeat`, `ng-if`). So a removal the server refuses leaves the
tag where it was, and the screen and the data never disagree.

```html
<aui-tag ng-repeat="label in vm.labels track by label" closable on-close="vm.removeLabel(label)">{{ label }}</aui-tag>
```

```js
vm.removeLabel = label => api.remove(label).then(() => {
    vm.labels = vm.labels.filter(l => l !== label);   // the tag goes when the data lets it go
});
```

When a tag is removed while the keyboard focus is in it, the focus moves to the next tag's remove button (else the
previous one's), among the tags of the same list (`ul`, `ol`, `role="list"`, or the same parent).

## A tag that links or acts

The class on a page's own element gives the same look, with the element's own behaviour:

```html
<a class="aui-tag" intent="brand" href="/help/shipping">Shipping</a>
<button type="button" class="aui-tag" ng-click="vm.filterBy('new')">New</button>
```

Their hover deepens the tint at once, and the keyboard's focus shows aui-button's ring. A long text there is cut
when it is wrapped in `<span class="aui-tag__label">`.

## Many tags

A tag costs no watcher, and its setup (wrapping the label, reading its attributes) about 10 to 20 µs: a table of 10,000
rows with a tag in each draws in the time of the rows themselves plus that. For the fewest watchers, write the
attributes and the label one-time (`{{ ::x }}`). Hover and focus change colours at once (a colour that fades repaints
the page each frame).
