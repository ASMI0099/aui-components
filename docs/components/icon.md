# aui-icon and aui-status

`aui-icon` shows one of the family's icons anywhere: in a table cell, beside a title, in running text.
`aui-status` shows how a piece of work is going: saving, saved, or not saved. For example, a row that saves itself
as you type.

Both are built for pages that show thousands of them:
- They have no scope, no timer and no listener, and they never read the page's layout.
- What they draw is built once, when Angular compiles the markup. In a repeated row the browser copies it with the
  row, so a row's icon costs no script.
- An `aui-status` has one watcher, on its state.

```html
<aui-icon name="info" intent="brand"></aui-icon>
<aui-icon name="settings" size="lg"></aui-icon>
<aui-icon name="circle-check" intent="success" draw aria-label="Saved"></aui-icon>
<aui-icon name="fa fa-user" size="24"></aui-icon>

<aui-status state="row.saveState"></aui-status>
<aui-status state="vm.saveState" loading-text="Saving..." done-text="All changes saved" failed-text="Not saved"></aui-status>
```

## aui-icon

| Attribute | |
|---|---|
| `name` | A family icon: `add`, `edit`, `pencil`, `square-pen`, `delete`, `copy`, `check`, `close`, `circle-check`, `circle-close`, `info`, `help`, `more`, `filter`, `settings`, `search`, `refresh`, `download`, `upload`, `expand`, `expand-double`, `expand-caret`, `expand-plus` (the names of aui-button's `icon`). `spinner` gives the family's spinner. An icon font's classes are also accepted (`name="fa fa-user"`). |
| `size` | `xs`, `sm`, `md` (the default), `lg`, `xl`: the icon of an aui-button of that size, from 15px at xs to 20px at xl (17.5px at md), following the family's font scale. A number gives px (`size="24"` or `size="24px"`). |
| `intent` | `brand`, `neutral` (muted), `success`, `warning`, `danger`: the family's colours in every theme. Without it, the icon takes the colour of the text around it. |
| `draw` | The icon draws its line in (like aui-button's check) each time it is shown (`ng-if`, `ng-show`). Off with reduced motion. |
| `aria-label` | Names the icon as an image (`role="img"`). Without it the icon is decoration and hidden from screen readers. |

`name`, `size` and `intent` can be written with `{{ }}`, and they then follow the value (each `{{ }}` is one Angular
watcher; `{{ ::row.icon }}` costs nothing once set). `draw` and whether there is an `aria-label` are read once. An
unknown name draws an empty box of the icon's size. The `hidden` attribute and `ng-show` / `ng-hide` hide it.

An icon is never a control. For a clickable icon use aui-button: `<aui-button variant="ghost" icon="delete"
aria-label="Delete">` is focusable, works with the keyboard and is named for screen readers. Inside an aui-button,
use its `icon` attribute rather than an `aui-icon` in its label: the label's content is text to the button, so an
`aui-icon` alone there gives a wide button with no name.

Tokens for a container: `--aui-icon-color` (any CSS colour) and `--aui-icon-size` (a length). They reach the icons
inside that have no `intent` or `size` of their own.

## aui-status

| Attribute | |
|---|---|
| `state` | An expression whose value is `loading`, `done` or `failed` (`state="row.state"`; `state="{{ row.state }}"` works too). A fixed state is a string in quotes, `state="'done'"`: a bare word (`state="done"`) is read as a name on the scope and shows nothing. Any other value (`''`, `null`) shows nothing, but the status keeps its room. |
| `loading-text`, `done-text`, `failed-text` | The text shown beside the mark in that state. A state without a text shows its mark alone; the mark then gets its name as a tooltip, and that name is also what screen readers read (`auiTexts.status`: "Loading", "Done", "Failed"). `{{ }}` is followed. |
| `size` | `xs`, `sm`, `md` (the default), `lg`, `xl`: the text and icon of an aui-button of that size. |

What each state shows:
- `loading`: the spinner.
- `done`: the check, drawn in each time the status becomes done. It is not drawn in if the page opens with the
  status already done.
- `failed`: a cross.

The text and the mark use the muted text colour. The check is success green, and a failure is error red.

The status never moves what is around it. From the start it holds the room of its longest text, plus the mark, so
every state has the same width. A text longer than the room it is given is cut with an ellipsis.

It is a polite live region (`role="status"`). Screen readers hear the outcome ("Saved", "Not saved"), not each
"Saving...". It is never a control: it takes no focus and no clicks.

In a table, keep the row statuses quiet with `aria-live="off"` and let one status for the page speak ("All changes
saved"). Otherwise a bulk save of 1,000 rows queues 1,000 "Done" announcements, and a single row's "Done" does not
say which row it was.

### Driving it: AuiStatus.track

The status shows the state it is given and never changes it. `AuiStatus.track(target, key, work, options)` sets that
state through a piece of work:
- `target[key]` becomes `'loading'` at once;
- then `'done'` when `work` (a promise, or a value) resolves, or `'failed'` when it rejects. `work` may also be a
  function that returns the promise (`() => api.save(row)`): it is called at once, and an error it throws marks the
  row failed and is reported like any error of the page;
- `'done'` goes back to `''` after `options.doneFor` ms (2000, as long as aui-button shows its check; `0` keeps it);
  `'failed'` stays until the next work.

Only the latest work of a row shows: if a row is saved twice and the first save answers last, the second save's
outcome stays. It returns the work as a `$q` promise, so the page can chain on its value or its failure. Call it
inside Angular (a click, a change), so the same digest draws the spinner.

```html
<tr ng-repeat="row in vm.rows track by row.id">
    <td><aui-input ng-model="row.price" input-type="number" on-change="vm.save(row)"></aui-input></td>
    <td><aui-status state="row.state" size="sm" aria-live="off"></aui-status></td>
</tr>
```

```js
vm.save = row => AuiStatus.track(row, 'state', api.savePrice(row), {doneFor: 3000});

// a bulk save: one request, every row's status follows it
vm.saveAll = () => {
    const request = api.saveAll(vm.rows);
    vm.rows.forEach(row => AuiStatus.track(row, 'state', request));
    return request;
};
```

Rows that finish together go back to idle together, with one timer and one digest for the whole table. A row whose
state the page changed in the meantime keeps the page's value.

When a whole table becomes done at once (a bulk save), only the first 50 checks are drawn in; the rest show whole. A
thousand line animations at once would hold the page for about 80 ms. An `aui-icon` with `draw` has no such limit (it
runs no script): in a long list, show a row's outcome with `aui-status` rather than `<aui-icon draw ng-if="...">`.

### Which one for a Save button?

A button that saves should use aui-button's own states: `on-click` returns the save's promise, `done-text` shows the
check, and `on-done` acts after it (closing a dialog, for example). See [aui-button: Save buttons](button.md#save-buttons).
Use `aui-status` for work that has no button of its own: autosave, a row saved from a cell, a background sync.

## Protection

A page's own rules on `svg`, `path`, `span` or `i` (sizes, colours, fills, spacing, animations) do not reach what
these components draw. If a page script empties an `aui-status`, the status puts its parts back the next time its
state changes. The elements themselves belong to the page: their margin, their place, and whether they are shown.

## Cost

These figures were measured in headless Chrome. Each row has two `aui-icon` and one `aui-status`; plain markup means
two inline `svg` and a `span` with `{{ }}`. Both have one watcher per row: the status's, or the plain span's `{{ }}`;
the icons have none.

| | 1,000 rows | 10,000 rows |
|---|---|---|
| Mount (compile, link, first digest, style and layout) | ~100 ms (plain: ~85 ms) | ~1.1 s (plain: ~0.65 s) |
| An idle digest | ~0.15 ms | ~1.2 ms |
| Every row to `done` at once | ~60 ms | ~0.65 s |
