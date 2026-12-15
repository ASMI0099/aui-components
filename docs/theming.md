# Theming

The looks of the components come from CSS custom properties (design tokens). A page sets them on `:root` (every
component), on a container (the components inside it) or on one component (`style="..."`). The values below are the
defaults.

```css
:root {
    --aui-control-accent-color: #6f42c1;     /* focus ring, open fields, checked boxes, primary buttons */
    --aui-control-radius: 6px;               /* the corners of the fields */
    --aui-font-scale: 0.93;                  /* every text one step smaller */
}

.dense-form {
    --aui-control-height: 30px;
}
```

## Colours

Each colour token is registered with `@property` as a `<color>`: a value that is not a colour (a typo) gives the
default, never an unreadable field.

| Token | Default | Used for |
|---|---|---|
| `--aui-control-accent-color` | `#0d6efd` | the focus and open look (border and 2px ring), the open chevron, the picked option, the checkboxes, links and spinners of the lists, the primary button |
| `--aui-control-value-color` | `#1f2328` | the value: in the field, typed, in the rows of a list and its search box |
| `--aui-control-label-color` | `#64748b` | the label in the box, and the hint under the field |
| `--aui-control-top-label-color` | `#475569` | the label above the box (`label-position="top"`) unless `label-emphasis` is set: a step darker than the hint under it (7.6:1) |
| `--aui-control-placeholder-color` | `#abb6c4` | the placeholders of the fields and of their search boxes, and a date picker's preview in its box: a light hint |
| `--aui-checkbox-border-color` | `#8792a2` | the unchecked checkbox's border (3:1 on white) |
| `--aui-checkbox-mark-color` | `#ffffff` | the check and the mixed bar on the accent: with a light accent (on a dark surface) a dark colour that keeps 3:1 against it |
| `--aui-calendar-muted-color` | `#9aa8b8` | the date picker's days and units outside the month or page shown, its edge cells and week numbers (not set: this value) |
| `--aui-control-muted-color` | `#64748b` | second texts: counts, readonly values, empty and loading texts of a list, the password eye |
| `--aui-control-disabled-color` | `#a8abb2` | the text of a disabled field or option |
| `--aui-control-border-color` | `#c5cdd9` | the border of a field: a light outline (1.6:1 on white); a page that needs the 3:1 outline of WCAG 1.4.11 sets `#8590a0` (and `#737f90` for the hover) |
| `--aui-control-border-hover-color` | `#adb7c5` | the border under the pointer |
| `--aui-control-divider-color` | `#d6dce5` | the line between a label in the box and the value |
| `--aui-control-invalid-color` | `#dc3545` | an invalid field (border, halo, ring), a count over its limit, the error text |
| `--aui-control-background-color` | `#ffffff` | the field, and its panel unless `--aui-panel-background` is set |
| `--aui-control-readonly-background-color` | `#f8fafc` | a readonly or disabled field |

The shades the components need (hover, pressed, tints of the accent and of the invalid colour) are mixed from these
two colours with `color-mix()`, so changing `--aui-control-accent-color` or `--aui-control-invalid-color` recolours
everything. A browser without `color-mix()` draws the default shades.

Keep the text colours readable. On white the defaults meet WCAG AA for the value, the labels and the second texts
(4.5:1) and the focus ring (3:1). The field border is a light outline (1.6:1) and the placeholder a light hint (2.05:1),
so that a dense form stays calm and a hint never reads as a value. A page that must meet WCAG AA for these too sets
`--aui-control-border-color: #8590a0` with `--aui-control-border-hover-color: #737f90` (3:1 outline) and
`--aui-control-placeholder-color: #64748b` (4.76:1).
A primary button draws white text on the accent colour, so an accent lighter than about `#0d6efd` loses contrast.

## Dark themes

```html
<html data-aui-theme="dark">     <!-- or "black", "auto"; "light" is the default -->
```

| Value | |
|---|---|
| `dark` | Charcoal: dialogs and panels `#252525`, fields `#1f1f1f`, text `#efefef`, labels `#9c9c9c`, for a page of about `#191919`. The accent's lines, rings, marks and tints are a calmer, lighter blue (`#4d8dfd`, faint tints); the solid fills that carry white text (primary buttons, the chosen day, the current page) keep `#0d6efd`; text in the accent is `#8bb5fe`, and the days inside a chosen range are near-white. |
| `black` | The same on a pure black page (OLED screens, night use): fields `#0a0a0a`, panels and dialogs `#141414`, text `#e8e8e8`. Shadows do not show on black, so panels and dialogs are set apart by their borders. |
| `auto` | `dark` while the system is set to dark, light otherwise. |
| `light` | The light theme again, inside a dark part. |

Set it on `<html>` for the whole page: notices and message boxes are mounted in the body. On a container it themes the
components inside it (their lists and dialogs too); a `light` part inside a dark page, and a dark part inside a light
one, are each right. A Bootstrap page's `data-bs-theme="dark"` counts as `dark` unless `data-aui-theme` says otherwise on
the same element. The page's own background and text are the page's: the themes colour the components.

A theme only sets tokens on its element. The light theme sets none of them (each rule has its own value), so a page
overrides any colour the same way in every theme - on `:root`, under its own theme selector, or on a container:

```css
[data-aui-theme="dark"] {
    --aui-panel-background: #2b2b2b;     /* lists, the date picker, popovers */
    --aui-modal-background: #2b2b2b;     /* dialogs and message boxes */
    --aui-control-border-color: #5f5f5f; /* a firmer field outline */
}
```

The dark values meet WCAG AA: values 13.3:1 and labels 5.6:1 on fields and panels, the accent's text 7.4:1, the
failure text 6.7:1; a field's outline is 2.1:1 (as calm as the light one; a page that needs 3:1 sets
`--aui-control-border-color: #6b6b6b`). The scrollbars and native parts of dialogs follow (`color-scheme`). A browser
without `color-mix()` keeps the light shades of the accent (hover, tints).

## Sizes and shapes

| Token | Default | |
|---|---|---|
| `--aui-control-height` | `34px` | the height of the fields, from 28px to 40px (a field's `size="small"` is 28px, `size="large"` 40px) |
| `--aui-control-radius` | `3px` | the corners of the fields |
| `--aui-control-value-size` | 14px (scaled) | the size of a field's value |
| `--aui-control-label-size` | 13px (scaled) | the size of a field's label |
| `--aui-control-option-size` | the value size | the size of the rows of a list |
| `--aui-field-item-min-width` | `264px` | the smallest width of a field in a form layout |

## Text scale

`--aui-font-scale`, set on `:root`, scales every text size of the components: `1` is the design size, `0.93` turns
14px into 13px, 13px into 12px. Each size is rounded to a whole pixel. The factor counts between `0.85` and `1.25` (the
boxes keep their heights, so their text has to fit); a value that is not a number counts as `1`.

`--aui-label-font-scale` scales the labels of the fields on their own: a page that makes its text smaller can keep the
labels readable (`--aui-font-scale: 0.9; --aui-label-font-scale: 1`).

## Motion

| Token | Default | |
|---|---|---|
| `--aui-motion-duration` | `0.2s` | colour, ring and opacity changes |
| `--aui-motion-duration-shape` | `0.22s` | scale, corners and height |
| `--aui-motion-ease` | `cubic-bezier(0.16, 1, 0.3, 1)` | panels opening and closing |
| `--aui-motion-ease-color` | `cubic-bezier(0, 0, 0.58, 1)` | colour changes |

With the user's `prefers-reduced-motion: reduce`, the panels open and close without moving, and the chevrons and
carets (aui-button's expand icons, the fields' chevron, the tree's carets) point the new way at once instead of
turning (0.2s otherwise).

## High contrast

In forced-colours mode (Windows high contrast) the components drop their shadows and tints and show their focus and
states with the system colours.

## The page's own rules

A page's rules for its content - `#main li { padding: 6px }`, `table th { width: 9rem }`, `form span { display: block }`,
`button { height: 44px }` - do not reach the parts the components draw (options, tags, calendar cells, icons, panel
buttons). The built stylesheet:

- gives every rule of those parts the strength of two ids more than its source shows
  (`.aui-select__option:not(#aui):not(#aui), .aui-select__option#aui#aui`: the second form for an element that does
  have the id `aui`, so no id takes a rule away); the order of the library's own rules is unchanged. Every property
  the library sets on a part is the library's;
- gives each component's outermost element the inherited properties a plain page gives (its text alignment, letter and
  word spacing, text transform, weight...): a page's box around a field passes them in no more;
- starts the dialogs and notices the services put in the body, and the buttons and fields the library places inside
  its parts, from the browser's own values; an icon keeps its shapes and takes its paint (fill, stroke, line width and
  ends) from its own rules, never from a page's rule for `svg` or `path`.

A property the library leaves to the browser on a part (a filter, a transform, a `::before` with content) is still
reached by a page's rule for every element of its kind (`li::before { content: "•" }`, `span { filter: blur(1px) }`).
`dist/aui-components.guarded.css` closes that too: the same stylesheet, which also starts every element a component
draws from the browser's own values (`all: revert`, written first; their boxes in `border-box`, as on a page with a
box-sizing reset). It is about twice the style work of the
components (a page of 36 fields: 46 -> 85 ms on load), so it is a choice; a page links it in place of
`aui-components.css`:

```html
<link rel="stylesheet" href="dist/aui-components.guarded.min.css">
```

The test suite `test/shared/css-sweep` checks both with every CSS property the browser knows: the guarded build set by
a page's rule on the parts, around them, as a reset and on their `::before` / `::after`; the default one around them
and on the icons.

What stays the page's, as before:

- the tokens above, on any element;
- the field elements themselves (`aui-select`, `aui-input`, `aui-tag`...), a page's own `<a class="aui-tag">`, a field
  group's `aui-field-group__text`, the `aui-field-item` layout box: the page places, sizes and hides them with rules of
  any strength;
- the page's content inside a part (a modal's or a popover's content and the markup in its header and footer, a
  message's HTML) and the icons drawn with the page's icon classes (`prefix-icon="fa fa-search"`, a button's or a
  tag's icon font); a popover trigger of the page's own also takes the look of the text around it (a dialog's or a
  popover card's content does not: the card, as a dialog, starts plain);
- around the fields: the font family (the fields take the page's font), and a section the page hides, disables or
  marks (`visibility`, `pointer-events`, `cursor`, `user-select`), and its writing direction; a dialog's text size
  and line height (its body is the page's content, in a dialog opened from code too);
- markup of the page's own written with the basic field's part classes outside a field (`aui-input-container`,
  `aui-input-field`, `aui-input-label`, `aui-input-highlight`): the page's rules for it apply as before;
- the styles the components set from their scripts (a panel's place and width), which a stylesheet does not outrank.

A page does not restyle a drawn part from outside (`.orders .aui-select__option { padding: 4px 8px }` gives way, by
design): it tells the component what it wants through the component's attributes and the tokens above, and the
component draws itself. What the boost does not change in the cascade:

- a page's `!important` rule of any strength (`#main li { padding: 6px !important }` too) wins over a part's property
  the library sets without `!important`; over one it sets with `!important` (a few that pages often force, such as a
  focus ring) only with a selector at least as strong as the library's: more than two ids, two ids and more classes,
  or exactly as strong where it comes after the library's stylesheet;
- a page's rule stronger than the library's in the same way (`#app #main #list li`) wins as before; one exactly as
  strong (two ids and the library's classes, `#app #main .aui-select__option`) wins where it comes after the library's
  stylesheet, as any tie does;
- a page that loads the stylesheet into a cascade layer (`@import url(aui-components.css) layer(lib)`) puts every rule
  of its own outside a layer above it, but for `!important`, where layers count in reverse: the library's own
  `!important` declarations (a focus ring) then win over the page's;
- with the guarded build, a page's rule naming two ids and more classes than the library's reaches a property the
  library leaves to the browser (the start from the browser's values has the strength of two ids);
- an icon's shapes have their geometry in their attributes (`d`, `r`, `cx`...; Safari reads no `d` from a
  stylesheet): a page's rule that sets geometry on every `path` or `circle` still reaches them.
