# aui-tag

A small label: a status, a category, a filter. Its look is CSS from its attributes, so a page can show thousands of
tags at the cost of a span: the directive has no template, no scope and no watcher. The default has aui-select's tag
colours and aui-button's xs size (26px, 12px text, its corners); every size is aui-button's, so a tag is as high as the
button of its size; the intents take aui-button's colours, in every theme. Its text is centred across and down, in
any font: down by what its letters reach (capitals and tall letters, or short letters only like "success"; a tail
below the line, g / p / y, counted). A browser draws letters on whole screen pixels, so at some places a tag may show
up to about a pixel more on one side.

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
| `size` | aui-button's: `xs` (26px, 12px text; the default), `sm` (30px, 13px), `md` (34px, 14px), `lg` (40px, 15px), `xl` (48px, 16px), each with that button's corners and side room; and `2xs` (20px, 12px) below them, for dense tables and running text. |
| `shape` | `pill` (round ends). Default: the corners of aui-button of the size (2px at xs to 6px at xl). |
| `icon` | A family icon by name (the names of aui-button's `icon`), or an icon font's classes (`icon="fa fa-tag"`), before the label. |
| `color` | Any CSS colour (`#7c3aed`, `rgb(...)`, a variable's value written in): its tint, border and fill, and a text drawn toward the theme's text colour (dark on light pages, light on dark ones; 4.5:1 or more). On its fill the text is white or black, whichever reads better (never a grey between; white in a browser without relative colours). With `variant="dot"` its dot keeps 3:1 or more against the tag in every theme: a colour too light for a light page, or too dark for a dark one, moves only its lightness (its hue stays). A colour CSS cannot read is ignored: the intent's look stays. |
| `max-width` | The label is cut past this width (a number: px; or any CSS length), and within the tag's room still. |
| `closable` | A remove button at the end, named "Remove {label}" (`auiTexts.tag.remove`), its target 8px larger than the button (24px at the smaller sizes, past a 2xs tag's edge). |
| `on-close` | Called with `$event` when the remove button is clicked; the click goes no further (a row behind does not get it). A promise it returns shows the tag busy (a spinner in the button's place, `aria-busy`) until it settles: no second call meanwhile. |
| `checkable` | With `ng-model` (true / false): a toggle (`role="button"`, `aria-pressed`) in the tab order; a click, Enter or Space flips the model. Off: an outline; on: its tint and border (brand unless an intent or a colour is given), whatever its `variant`. Only colours change: its width stays. |
| `disabled` | Also `ng-disabled`. Dimmed; a closable tag's button is disabled (out of the tab order), a toggle does nothing and leaves the tab order (`aria-disabled`). |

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
previous one's), among the tags of the same list (an `aui-tag-group`, `ul`, `ol`, `role="list"`, or the same parent).
It moves once, when the removal is done (many tags removed together: one move, in a group to the tag it shows in their
place); a disabled or hidden tag is passed over, and a focus the page has moved elsewhere (a dialog) stays there.

## A group of tags

`<aui-tag-group>` holds tags in a row that wraps (active filters and the like): its tags are the page's, the page's
data removes them.

```html
<aui-tag-group max="3" size="sm" aria-label="Active filters" on-clear="vm.clearFilters()">
    <aui-tag ng-repeat="f in vm.filters track by f.id" closable on-close="vm.remove(f)">{{ f.name }}</aui-tag>
</aui-tag-group>
```

| Attribute | |
|---|---|
| `max` | Tags shown; the rest behind "+N more", a button that shows them all (then "Show less"; `aria-expanded`). |
| `on-clear` | A "Clear all" link after the tags (aui-button), called with `$event`; a promise it returns keeps it loading. Shown while there is a tag. |
| `size` | Its tags' size (a tag's own `size` wins), its "+N more"'s and its link's. |

It is a `role="group"` (name it with `aria-label`). When its last tag is removed, or "Clear all" empties it, while the
keyboard's focus is in it, the focus moves to the group itself (no tag is left to take it). Put the tags directly
inside it (an `ng-repeat` on the tag): the group counts its children. It follows them with one observer, no watcher.
Texts: `auiTexts.tag.more` (`{n}`), `less`, `clear`.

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
