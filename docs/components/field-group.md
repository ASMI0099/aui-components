# aui-field-group

Two or more parts shown as one control: a condition and its value, a value and its unit, a field and its button. Its
parts are the family's own fields and buttons, and plain text; each keeps its model, keys, checks, message and list. The
group only joins their looks: one border between two parts, square corners where they meet, one height. It has no
watcher.

```html
<span id="price-label">Price</span>
<aui-field-group aria-labelledby="price-label">
    <aui-select group-width="30%" ng-model="vm.op" options="vm.ops" aria-label="Condition"></aui-select>
    <aui-input ng-model="vm.price" input-type="number" placeholder="Price"></aui-input>
</aui-field-group>

<aui-field-group aria-label="Find goods">
    <aui-select group-width="30%" ng-model="vm.field" options="vm.fields" aria-label="Search in"></aui-select>
    <aui-input ng-model="vm.keyword" placeholder="Keyword" clearable></aui-input>
    <aui-button intent="brand" on-click="vm.search()">Search</aui-button>
</aui-field-group>

<aui-field-group aria-label="Price range">
    <aui-select group-width="30%" ng-model="vm.op" options="vm.ops" aria-label="Condition"></aui-select>
    <aui-input ng-model="vm.from" input-type="number" placeholder="From"></aui-input>
    <span class="aui-field-group__text" ng-if="vm.op === 'between'">–</span>
    <aui-input ng-if="vm.op === 'between'" ng-model="vm.to" input-type="number" placeholder="To"></aui-input>
</aui-field-group>
```

| | |
|---|---|
| Parts | `aui-select`, `aui-input`, `aui-tree-select`, `aui-date-picker`, `aui-button`, and `<span class="aui-field-group__text">` (a dash, a unit, a word), directly inside the group. |
| `size` | `small` (28px) or `large` (40px); unset: 34px. Its fields that have no size of their own take it (a field's own `size` wins), and its buttons and texts: by CSS from the group's own attribute, so they always match it however it is written (fixed, `{{ }}`, `{{ :: }}`, `ng-attr-size`). |
| `group-width` | On a part: `30%` (that part of the group), `150px`, or a share (`2`: twice a field without one; `1` / `2` / `1` is 25% / 50% / 25%); `{{ }}` is followed. Unset: the fields share the row equally, a button or a text takes its own (natural) width. A width never grows, and gives way when the row is too narrow. Anything else (`80vw`, `abc`, `-5`) is ignored: the part keeps the flex it had (its own inline one, else the default). `data-group-width` works the same, and so does a part put into a group after it was compiled. The page's own inline flex is never rewritten: a width wins over it, except one the page marked `!important`. In a group a part's width is the group's: an `aui-input`'s own `width` and a `block` button's whole row are set aside; a button with a `group-width` fills its part. |
| Least widths | No width given goes under a part's least width: a select, tree-select or date picker 100px (a `multiple` one 124px: its "+N" up to "+9999" whole beside its clear button and arrow), an input five characters (70px at 14px text: a few digits beside its clear button), a button or a text its content. So `1%` or `2px` gives a small part that still works, and `120%` or `2000px` the room the others leave them. A chosen value never changes a part's width. The parts' least widths together are the group's: in a narrower place it cannot fit. |
| Given by the group | Each only when the page has not set it (in any of its forms: `name`, `data-name`, `x-name`, `ng-attr-name`): an `aui-input` the boxed style (`input-style-type="form"`: the default style has no box to join); a `multiple` select or tree-select one line of tags (`max-tag-count="'responsive'"`, the string). A count of the page's own (`max-tag-count="2"`) is kept: when its tags do not fit the part they take a second line (the group is then taller) rather than hide the "+N". |
| Name | `role="group"`: name it with `aria-label` or `aria-labelledby` (a label of the page above it), and give each part its own name (`aria-label="Condition"`, a placeholder or label). |

The hovered and the invalid part, and the focused or open one above them, are drawn over their neighbours, so their
border and focus ring show whole. Only the parts' frames are raised: the group and its parts make no layer of their own,
so a select's list opens over the page as anywhere else, over a group right under it too.

A part's message (its hint, or why it is invalid) shows under that part; the parts stay level and a message never
stretches a neighbour. A part that comes and goes is written with `ng-if` (not `ng-show`): the group's first and last
part keep the round outer corners. A disabled part (a value that a condition such as "is empty" does not need) keeps its
width: nothing moves.

Buttons side by side make a button group (`Save | Save and new`, `Day | Week | Month`): solid and soft buttons get a
faint line where they meet, in their own text colour; outline, dashed and elevated buttons show their own borders.
Ghost and link buttons have no box to join: not for a group. Each button is as wide as its own text; for equal segments
give each the same share (`group-width="1"`): they split the group, never narrower than their text.

Two common widths: a condition before its value `<aui-select group-width="30%">`, a unit after it
`<aui-select group-width="90px">`.

Not for a group: a part wrapped in another element (the parts go directly inside it), `label-position="top"` or a
textarea (the parts could not stay level), and pages written right to left (as the family).
