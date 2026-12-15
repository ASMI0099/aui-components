# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `label-emphasis` on aui-input, aui-select, aui-tree-select and aui-date-picker, for a label above the box
  (`label-position="top"`; a label in the box stays as it is): `high` - the label in the value's colour; `bold` - and
  bold.
- `aui-field-group`: two or more parts shown as one control (a condition and its value, a value and its unit, a field
  and its button): the family's fields and buttons and plain text, each keeping its model, keys, checks, message and
  list; one border between parts, square corners where they meet, one height (`size` small / large given to its fields
  without one), the hovered, invalid or focused part over its neighbours, a list opening over the page as anywhere else.
  CSS and a compile step, no watcher.
- `aui-tag`: a small label - a status, a category, a filter. Its look is CSS from its attributes (`intent`, `variant`
  soft / solid / outline / dot, `size` 2xs / xs / sm / md / lg / xl, `shape` pill), so thousands cost no watcher; the
  default has aui-select's tag colours and aui-button's xs size, every size is aui-button's (as high as the button of
  the size), the intents aui-button's colours, in every theme; its text centred in any font, down by what its letters
  reach. `icon`, `color` (any CSS colour: tint, border, fill, and a readable
  text drawn from it, a dot 3:1 or more in every theme), `max-width` (the label cut with an ellipsis, its whole text a tooltip while cut), `closable`
  with `on-close` (a promise: busy until it settles; the tag never removes itself, the page's data does, and the focus
  moves to the next tag), `checkable` with `ng-model` (a toggle, aria-pressed), `disabled`. The class on a page's own
  `<a>` or `<button>` gives the same look. `aui-tag-group`: tags in a wrapping row with `max` ("+N more" / "Show less"),
  `on-clear` ("Clear all") and `size`; the focus moves to the group when it empties. Texts: `auiTexts.tag.remove`,
  `more`, `less`, `clear`.
- Themes: `data-aui-theme="dark"` (charcoal: `#252525` panels and dialogs, `#1f1f1f` fields, light text, the family
  blue), `"black"` (the same on a pure black page, for OLED screens and night use), `"auto"` (dark while the system is)
  and `"light"` (light again inside a dark part), on `<html>` or a container; Bootstrap's `data-bs-theme="dark"` counts
  as dark. A theme only sets tokens on its element, so a light part inside a dark page, and the reverse, are each
  right, and a page overrides any colour with the same tokens. Every component, its panels, dialogs, notices and message
  boxes follow; the accent's lines and tints are a calmer blue in dark, its solid fills keep the family blue; WCAG AA
  contrast (values 13.3:1, labels 5.6:1, the accent's text 7.4:1). The light look is unchanged. See theming, and the
  Themes example.
- `AuiMessageBox`: `onConfirm`, a confirm that runs the work it asks about. The box stays while it runs (the confirm
  button loading, Cancel disabled, Escape asks to wait; `leaveGuard`: leaving the page asks first), answers `true` and closes when it
  succeeds (`doneText` for a moment), and stays with a failure line when it fails (`failText`; the confirm tries again).
  The work gets a task: a key for idempotent retries, the try, `status(text)` for progress, and `cancelled` / `signal`
  to stop it (`cancelable: true`). "Still working…" after 8 seconds; a box asked for during the work shows above it;
  `AuiMessageBox.configure({failText})`. Nothing in the box moves through its states.
- `aui-modal`: `busy` and `on-close-blocked`; while `on-confirm`'s promise runs the user cannot close the dialog (Escape,
  `aui-modal-close`, its Close) and it is `aria-busy`; `on-confirm` gets `$task` (key, attempt); `confirm-fail-text`
  shows a line when it fails. `AuiModal.open`: the same rules, its `onConfirm` gets the task, an optional failure line
  (`failText`, `AuiModal.configure`), and an error its `onConfirm` throws is reported.

- `aui-pagination`: the pages of a list - the total, the page size (an aui-select), the pager (first and last
  always, ellipses that move 5 pages), a page to go to; `loading`, `simple`, `layout`, `size`, `disabled`; a narrow
  place makes its parts give way (fitted in the frame of the change); keyboard and screen readers (`nav`,
  `aria-current`, "Page 5 of 44" told). Nothing moves from page to page (as many pager items on every page, one
  button width). `search`: a search function called with (currentPage, pageItemSize); a returned promise is the
  loading look; `total-text` (`range` or a text of the page's); `scroll-to`; item counts thousands separated; the
  total went down: the last page chosen and told. The page-model form (`page-model`, `on-page-data-change`,
  `page-size-items`) of the earlier pagination works as before.
- `aui-checkbox`, `aui-checkbox-group` in a native form: a named box sends its `true-value`, a named group each checked
  value; `required` (and a group's `min` / `max`) hold for the browser's check of the form; a native reset leaves the
  boxes as the model is. `aria-labelledby`, `aria-describedby` and `tabindex` on the element act on the box (one Tab
  stop). Theming tokens `--aui-checkbox-border-color` and `--aui-checkbox-mark-color`.
- `aui-date-picker` in a native form: a named field's value goes with the form's own data (hidden inputs: a date, a
  range's two ends, each date); `required` is the boxes' own too (the browser's check of the form stops at an empty
  required field); a native reset shows the model's value again.
- `aui-date-picker`: the shortcuts, duration chips, Today and Now are Tab stops; the month and year lists the title
  opens take the keyboard (one Tab stop, arrows, Enter).
- `aui-modal`: `on-open`, called once per opening as the dialog opens (before its first frame); `AuiModal.open`
  takes `onOpen` (a dialog that waits its turn: when it opens). Each `on-open` is followed by one `on-close`.
- `aui-button`: `aria-describedby`, `aria-haspopup`, `aria-pressed` and `tabindex` on the element are moved onto the
  native button, where they act (also when written with `{{ }}`).
- `aui-button`: `aria-labelledby` on the element is moved onto the native button too.
- `aui-select`, `aui-tree-select`: the page's `aria-label`, `aria-labelledby` and `aria-describedby` on the field name
  and describe its trigger, the element that has the focus (as `aui-input` gives them to its box).
- `aui-select`, `aui-tree-select`: Enter in the field retries a failed load or server search (the keyboard's way to its
  "Retry"); the list's messages (nothing found, a failure, a search too short) are live statuses for screen readers.
- `aui-select`: a bound `searchable` shows or hides the search box at once; a `label-field` / `value-field` written
  with `{{ }}` and changed reads the options anew.
- `aui-tree-select`: `reveal-selected` also finds a value on a later page of its branch (up to 20 pages).

### Changed

- The label above the box (`label-position="top"`) is a step darker than the hint under it (`#475569`, dark themes
  `#c2c2c2`: the new token `--aui-control-top-label-color`; it was the hint's `--aui-control-label-color`) and of the
  regular weight (it was 500, which a font with only a regular and a bold face draws as regular, and others as
  semibold: the label looked different from font to font).
- `aui-input` costs less on pages with many fields: a key that changes nothing (a letter typed, an arrow, a refused key
  or paste) no longer runs a page digest (the input event's own digest takes the edit; Enter runs one for its actions),
  and a form or cell field with a fixed text or number type builds only the optional parts (affixes, clear button,
  eye, count, label, message line, width style, api watch) whose attributes it has. On a page with 393 editable rows:
  half the digests while typing, and 22,000 fewer watchers (111,181 to 89,180).
- `aui-button` costs less on pages with many buttons: the labels of the buttons linked in one digest are checked
  together at its end (all reads, then all writes, before the next frame) instead of each button reading the page's
  styles as it links; a label of the page's own markup, which page CSS can hide, is still checked at once. `expanded`
  follows its expression with one watch on the page's scope, so a row's disclosures change in the row's own digest.
  Loading 1,000 products (3,012 buttons): about 50 style recalculations instead of 2,900; opening 393 rows: 52 digests
  instead of 101.
- `aui-select` costs less on pages with many fields: a single select with local options (no `load-options`, `multiple`,
  `selected-items` or lookups) keeps only the watches of the options written on it (`searchable`, `disabled-values`,
  `max-tag-count` and its tag fitting, `selected-labels`, `value-options`, `api`, `auto-select-on-single-required`).
  393 open rows (440 selects): 3,016 fewer watchers (89,184 to 86,168).
- `aui-checkbox` / `aui-checkbox-group` cost less in tables: only a box beside its label text is fitted to the
  label's font (a box without a label, or in a bordered field, is centred by CSS and needs no measuring), one
  measurement per font for every box linked together, again once a loading font is in. Loading 1,000 products: no style
  reads or size observers for the rows' boxes (3,800 reads and 1,900 observers before).
- `aui-checkbox` without a label and `aui-button` icons cost less under the pointer: a box without a label stacks its
  input, square and marks in one grid cell, and an icon's box that holds only a built-in drawing is not positioned (the
  spinner, or a page's icon font, still has its anchor), so the browser has fewer positioned parts to search at every
  pointer move and scroll. The look and the 24px click target are unchanged. 2,000 products with five open editors:
  pointer hit testing 1,720 ms to 1,114 ms, scrolling 3,593 ms to 2,954 ms.
- `aui-input` costs less inside a page form: the box's own form no longer joins the page form and leaves it again
  for every field (AngularJS went through the page form's controls and every error key on each removal), the form's
  reset listener is added without a lookup among its named fields, and a valid box is not cleared of a custom error it
  does not have. 393 open rows (1,965 fields) inside a form: opening them took about 7.4 s instead of 10.5 s.
- `aui-pagination` measures its bar again only when something that sets its width changes (the parts, the sizes,
  the page count and its digits, the texts): a page turn or a load no longer reads the page's layout (on a page of
  1,000 products that read took 340-420 ms); a pager with parts given way still checks its room on each drawing.
- `aui-tree-select` costs less: a closed field builds no rows until its first opening (50 closed fields of 80 options:
  3,151 watchers instead of 7,251); only the rows in view (and the keyboard's row) are prepared for drawing (a pick in
  a list of 20,000: 26 rows prepared instead of 20,000); a page of children loaded on demand is added to the index
  instead of rebuilding it (100 pages of 200: one full build instead of 100); a held Enter, or an Enter or Space that
  does nothing, no longer digests the whole page; closing the panel stops a local search still waiting for its pause.
- `aui-date-picker` / `aui-time-picker` cost less in tables: a field whose type is written as one date or time (or not
  written) is built without the range's end box and arrow (they were hidden; 32 watchers a field instead of 46), the
  first texts of the date fields linked in one digest are measured together at its end (393 open rows: 102 layout
  passes instead of 576), one font listener serves every field (also for fonts that load later), and the api watch is
  kept only where api is written. 393 open rows: opened in 5.7 s instead of 6.9 s (6.8 s instead of 8.7 s in a form).
- A page's rules for its content no longer reach the parts the components draw, also when they name an id or a
  table: `#main li` took the options' padding and lines, `#page span` the tags' and labels' look, `button
  { height: 44px }` stretched the calendar's title and OK, a page's `button` shadow showed on every aui-button. The
  build gives every rule of those parts the strength of two ids more (`:not(#aui):not(#aui)`, and `#aui#aui` for an
  element with that id); the library's own order, the tokens, the field elements, the page's content inside a part,
  a page's own markup with the basic field's part classes and the styles set from script are as before. A page's rule that restyles a drawn part
  from outside gives way now, by design: a page configures a component through its attributes and the tokens
  (docs/theming.md, "The page's own rules"). `aui-button` sets no shadow and
  no text shadow of the page's at rest; the calendar's cells keep the panel's font size and weight, its buttons their
  own height. The built stylesheet grows from 28 to 34 KB gzipped (minified).
- A centred, bold, spaced or vertical text around a field, or a page's `svg { stroke-width: 3 }` / `path { fill: red }`,
  no longer reaches a component: each component's outermost element and a tag start the inherited text and paint
  properties at a plain page's values (font family, visibility, direction, pointer events, cursor and selection still
  pass in, by design); an icon keeps its own shapes and takes its paint from its own rules only; the services' hosts
  in the body, and the buttons and fields the library places inside its parts, start from the browser's own values. The
  dialog's header and footer are its own parts now (the page's markup in them keeps the page's rules). Corner radii and
  the scrollbars of dialogs are in px (a page's root font size no longer changes them). The popover: its own trigger
  and its card start plain (the card as a dialog); a trigger of the page's own takes the look of the text around it. A
  page's animation or transition on every `svg` or shape no longer reaches the icons.
- `dist/aui-components.guarded.css` (and `.guarded.min.css`): the same stylesheet, which also starts every element the
  components draw from the browser's own values (`all: revert`, before every other rule), so that no property a page
  sets on every element of a kind (`li::before { content: "•" }`, `span { filter: blur(1px) }`) reaches a part. About
  twice the style work of the components, so a page chooses it in place of `aui-components.css`. The test suite
  `test/shared/css-sweep` sets every CSS property the browser knows on the parts, around them, as a reset and on their
  `::before` / `::after` (the guarded build), and around them and on the icons (the default one). Minified and
  gzipped: the default stylesheet 36 KB, the guarded one 46 KB.
- aui-select and aui-tree-select, `size="small"`: a locked tag (a disabled field, a disabled value) keeps the small
  size's line; its 2px above and below made the field 32px high instead of 28px.
- aui-select and aui-tree-select, `max-tag-count="responsive"`: the room left after the tags that fit whole shows the
  next tag cut with an ellipsis (at least two letters of it), before the "+N" tag. A line no longer leaves room
  empty that could show a tag, and one more pick (a wider "+N") no longer drops a tag for a gap.

- `aui-button`: a button with `loading-text` holds that text's room from the start (as `done-text`), so it neither
  grows nor shrinks when it starts loading and the buttons beside it stay put (a longer loading text widened it).

- The package description and the README name the AngularJS version the library is made and tested for: 1.5.3
  (they said 1.5+).
- `aui-button` guide: how to give the buttons a dark surface's colours.
- `aui-modal`: `aria-describedby` describes the dialog itself; the header and footer slots take the height they need
  (they were cut at 80px and 100px).
- AuiMessageBox: a box with neither button shows its OK (it could not be closed); without a title it is named by its
  type and described by its message; blank button captions keep the defaults.
- AuiMessage: the pointer (not a tap) and the keyboard's focus hold a notice; a notice without a title says its kind to
  screen readers; the Close cross is darker (4.8:1); on a phone the two places form one column.
- AuiMessage: a notice leaves as it comes in and is seen all the way: it fades evenly over 300ms while it slides away
  (it vanished in about 180ms), and the notices after it glide up into its place (they jumped there); not with
  reduced motion.
- The message services mount one set of hosts per AngularJS application on the page, removed when it ends.
- `aui-button`: the keyboard focus is a 2px ring in the accent around a 2px gap on every variant and intent (it was a
  light ring in the intent's colour); in forced-colours mode an outline in the system's highlight colour.
- `aui-button`: the warning text on white and on its tints is a darker amber (`#a34a08`), 4.5:1 on the hover tint too.
- `aui-button`: `done-duration` is held between 300 and 10000 ms.
- `aui-modal`: `width` and `height` each work on their own (the other dimension comes from `size`) and take CSS lengths
  (`480px`, `30rem`, `calc(...)`), as documented; a number from 5 to 100 is still that share of the window.
- `aui-modal`: on a small window the preset sizes keep at least 320px × 192px (never more than the window), and the
  footer's actions wrap to a second line instead of running out of the dialog.
- `aui-modal` without `<dialog>` (older browsers): the page behind an open dialog is hidden from screen readers.
- Field borders are a step firmer (`#c5cdd9`, hover `#adb7c5`), so an empty field shows where it is while a dense form
  stays light; the line between a label in the box and the value keeps its lighter colour through
  `--aui-control-divider-color`. A page that needs the 3:1 outline of WCAG 1.4.11 sets `#8590a0` (see theming).
- `aui-input` basic style: a thin resting line under the text.
- `aui-input`: in a field too narrow for all its parts, the prefix and suffix texts and the label give way (ellipsis);
  narrower still the count, then the clear button and the password eye narrow, all inside the field's frame.
- `aui-input` basic style: with `show-label`, `label-text` and no placeholder, the caption stays above the line at rest.
- `aui-select`, `aui-tree-select`: a disabled field has no `tabindex` (it took the focus from a press or from code).
- `aui-tree-select`: a row at a deep level in a narrow panel stops indenting where it keeps 120px for its label.
- Placeholders are a step lighter (`#abb6c4`); the date picker's days outside the month, edge cells and week numbers
  keep their colour through `--aui-calendar-muted-color` (`#9aa8b8`).
- Theming guide: the colours for pages that must meet WCAG AA for the field border and placeholders too
  (`#8590a0` / `#737f90`, `#64748b`).
- `aui-modal`: `auto-size` keeps the room of the default layout (1em inside the border, 12px under the header) and
  puts 12px between the body and the footer; it had none (the header and the body touched the border, the footer the
  bottom edge). Only `content-layout="fill"` has no room. The footer's extra 5px at the bottom is gone (the footer is
  as far from the bottom as the header from the top). The header's and the footer's layout moved from inline styles
  into the stylesheet (`.aui-modal__header`, `.aui-modal__footer`): a page's rule changes them. The box's padding is
  the stylesheet's own (a page's `dialog { padding: 0 }` took it away). Pages that gave an auto-size dialog padding of
  their own drop it.
- `aui-modal`: `content-layout="fill"` with `auto-size` is content that draws its own frame (the message box uses it):
  as large as its content within the auto-size limits, scrolling as a whole where it is taller.

### Fixed

- `aui-button` (`expanded`), `aui-select`, `aui-tree-select`: the expand icons, the fields' chevron and the tree's
  carets moved a fraction of a pixel just after their turn ended (most visible on a closed button's chevron: it
  seemed to float, then settle). An icon resting turned was drawn one way on its turn's layer and another way once the
  layer went. Each now points by its drawing and rests unturned: the turn (`auiControlKit.turnIcon`) plays from the
  old way back to none, so nothing moves once it stops. A change in the middle of a turn turns back from where the
  icon is; nothing turns on the first drawing or with reduced motion.
- `aui-button` (`expanded`): now and then the closing chevron or caret (and show-more's chevrons as they opened)
  stood a pixel to the side for part of its turn and stepped back as the turn ended. Its shapes still rested turned
  inside the icon (a down drawing turned to point right or up), and turned shapes were drawn a pixel aside on the
  turn's layer. Each way is now a drawing of its own (`auiIcons.draw(name, className, way)`, `auiIcons.redraw`), so
  nothing in the icon rests turned; the looks are unchanged.
- `aui-button` (`expanded` with a loading `on-click`): on the first opening of a row whose variants load, the chevron
  coming back after its spinner could stand a pixel to the side for the end of its turn. Its fade-in (150 ms) ended
  in the middle of the turn (200 ms) and changed the turning icon's layer. A fade running as an icon starts to turn
  is now played by the turn itself (`auiControlKit.turnIcon`): both end together. A fade still waiting (the tree's
  caret on a fast load) is left as it was.
- `aui-popover`, `aui-select`, `aui-tree-select`, `aui-input`, `aui-date-picker`: an `api` object let go (the
  component ended, or the page gave it another object) lost its methods, so a late call (a timer after the field left
  the page) threw "is not a function". The methods left on it now do nothing; they hold nothing of the component, and a
  method the page put in their place stays.
- `aui-pagination`: inside a container scaling in (a dialog's opening), the page-size select was measured in its
  scaled size and set a few pixels too narrow for its widest option ("10000 / pa..."). It is measured in its own size.
- `aui-input`: a field with `width` lost its width when a `border-rounded` flag changed later (the corners were an
  interpolated style attribute, written whole). The corners are set as a property; one watch less per field.
- `aui-button`: a label with the page's markup, linked inside a digest, read its styles twice (once again at the
  end of the digest). It reads them once.
- `aui-popover`: its cleanup ran with the page's scope around it, not with its own: a popover whose own scope ended
  (the page's scope still alive) kept its listeners on the document and its nodes, and its `api` methods still reached
  it. It now ends with its own scope: listeners gone, an open or fading card hidden (no `on-close`, no write to
  `is-open`), `api.open()` / `api.close()` taken off the page's object (a method the page put there stays) and a saved
  one does nothing. A new `api` object releases the old one the same way. Removed while opening, closing, confirming or
  giving the focus back, it does no more work.
- `aui-tag`: removing many tags at once with the focus in the first one moved the focus through every removed tag (40
  tags: 40 moves, a scan of the list each time); in a group showing `max` tags it went to a previous tag instead of the
  one shown in place of the removed one. The focus now moves once, when the removal is done: to the next tag that shows
  (in a group, the one revealed), else the previous, else the group; a disabled or hidden tag is passed over, and a
  focus the page has moved elsewhere (a dialog) stays there.
- `aui-popover`: its own trigger (the edit icon, with or without its text) sat 3px higher than the text beside it in a
  row lined up by the text's baseline (`align-items: baseline`), and so higher than an `aui-button` with the same icon
  and text: it took the drawn icon's bottom edge as its baseline. It takes its text's now, as `aui-button` does;
  nothing moves in other rows, and its accessible name is unchanged.
- `aui-tree-select`: after a large branch closed (or the options were replaced) while the list was scrolled far down,
  the panel stayed empty for seconds; the keyboard's row could leave the visible list when the rows were taller than
  33px (a larger font scale) and the row height was not measured at opening; a failed older server search cancelled
  the newer one waiting for its pause; a background refresh that came while the panel was open was never shown (the
  next openings kept the old tree); a removed field kept two listeners of its hidden input, and a native form reset
  failed when a control of the form was named like a form method; replaced options kept the open state of branches
  no longer there; a node marked as a leaf kept children loaded for it before.
- Lookups (`aui-tree-select`, `aui-select`): fields of one `lookup-group` could get labels from another data set when
  one of them changed its params while a request was running (later requests of the group took that field's new
  params); further requests of a lookup still started after the field was removed or asked again.
- A field removed by the page's own focus handler during a press on it kept a document listener until the release.
- `aui-date-picker` / `aui-time-picker`: a removed field kept its listeners and could still open or focus from a
  pending callback; a native form reset failed when a control of the form was named like a form method; a width
  measured as 0 (the measuring element hidden by page CSS) was kept and reused.
- `aui-popover`: removed while the mouse was down on its trigger (or while the trigger took the focus, its on-open ran or
  the card was being shown), it kept a document listener until the mouse was released and its own listeners in place,
  and could add listeners after it had ended; they now go with it (its click stopper stays: clicks inside still stay
  inside).
- `aui-pagination`: the size select was cut when the pager started hidden (a tab) or its options changed while the
  pager was narrow (it is measured whenever the bar is fitted, once visible); a compact pager at the end of a flex
  footer brings its parts back when the footer widens, without waiting for a page change.
- `aui-checkbox` / `aui-checkbox-group`: a removed box (its scope ended) whose element the page kept still changed the
  model, called on-change and marked the field touched when that element was clicked or left; its listeners now go
  with it, and a change queued behind a page action that removes it is dropped.
- `aui-select`: `multiple` and the value changed in the same digest (a list with `multiple` turned on, one value with it
  turned off) showed nothing selected; the new selection shows, and is checked in the new mode.
- `aui-pagination`: the page size select is as wide as its widest option (measured when the options, the size or a
  font change; never narrower than before): at the small size "100 / page" was cut ("100 / pa..."), and "1000 / page"
  at every size. `max-page-size` (1000 by default, at most 100000) offers larger page sizes; sizes over 1000 were
  always left out.
- The fields' clear button: its entrance (a fade and a small growth) stops with the user's reduced-motion setting, as
  the other entrances do.
- `aui-date-picker`: the shortcuts' column is at least 116px wide with its padding on every page, as on pages with a box-sizing
  reset (Bootstrap's reboot); on a page without one it was 13px wider.
- `aui-date-picker`: a page's rules for tables reached its calendar where the field sits in a table or a styled
  area (a data grid's first-column width, header fonts and fills, cell padding and borders, zebra rows, a phone's
  stacked cells): its columns were uneven and its header took the page's look. The day grid keeps its own now.
- `aui-modal` (and the message box): on a page whose CSS reset sets `* { margin: 0 }` (most resets do) the dialog sat in
  the window's top left corner: it centres itself now (`margin: auto`), as the browser's own dialog does.
- A dropdown's panel (aui-select, aui-tree-select, aui-date-picker) showed a scrollbar over all of it when its
  content was a fraction of a pixel taller than the panel (shown as a popover, it had the browser's overflow: auto):
  the panel itself no longer scrolls, only its list (a date panel too tall for the window still scrolls).

- `aui-date-picker`: the panel shrank to the room on its side and scrolled (a scrollbar, its bottom out of sight) when
  the field neared the window's edge while it was open, though the other side had room. It is placed as a select's
  panel now: always joined to the field, never over it, whole on a side with room for all of it (it goes there also
  while open); only with room for all of it on neither side does it take the side with more room, as tall as that room,
  and scroll inside, with the lists' slim scrollbar.
- `aui-date-picker`: the "Next 3 months" / "Next 6 months" shortcuts ended a day early when the month 3 / 6 months on has
  no such date (from Nov 29: Feb 27); they end on that month's last day (Feb 28).
- `aui-select`, `aui-tree-select` (and the pagination's page-size field): a field at the bottom of a scroll box made the
  box scroll by 1px (the hidden input of the form's check hung below the field).

- `aui-select`: a page's general span rules (a margin, display: block) no longer reach the field's text (the field
  grew).
- `aui-checkbox-group`: `max` counts every value the model holds (a click could go past it with a saved value not
  shown); select-all checks only within `max` and always clears; a model changed in place is validated at once; a
  disabled group keeps its select-all mark; an option edited in place is followed; options of one value are one
  choice (one could not be cleared, select-all wrote the value twice); an invalid group shows red boxes and
  `aria-invalid` as soon as it is left.
- `aui-checkbox`: a select-all box's rows follow it at once (they came 400ms to 1s late when it was clicked soon after
  a row); the page's bindings are held back after a click only on a page whose digest is slow.
- `aui-checkbox`, `aui-checkbox-group`: `ng-model-options` `updateOn: 'blur'` commits when the box is left; `on-change`
  tells the value chosen, after a debounced commit (it gave the old value as the new one).
- `aui-checkbox`: the keyboard focus on a checked box is a ring in the accent (the halo alone was 1.39:1); in high
  contrast mode a disabled checked or mixed box keeps its mark; inside a disabled fieldset the boxes look disabled; a
  click on a compact box beside another goes to that box (it could check its neighbour); a font changed later fits
  the boxes again.
- `aui-checkbox-group`: a large group looks its values up (800 checked values made 320,400 comparisons a drawing); a
  hint's change no longer remakes every option's record.
- Checkbox example: the two tables stand one under the other on a phone (they overlapped).
- `aui-date-picker` dates and times: a date-time typed with its own offset (`Z`, `-05:00`) is that instant; an offset's
  minutes over 59 and fixed-offset values outside the years 1 to 9999 are refused; the later of a local hour that comes
  twice keeps its instant; a time skipped by a clock change is shown as the time it becomes at entry; the 24-hour
  shortcuts and hour-based range limits count hours that pass (a clock change day has 23 or 25); fixed and callback
  date-time shortcuts keep their time, a Date value works as one, and Date objects from a frame are read.
- `aui-date-picker` limits: a range over a disabled day is caught however far off (it was missed past ten years, and
  a day past a blocker over 400 days away could be picked); month, quarter and year ranges check the units inside;
  an end-only range checks its time with the end's rule; an hour or minute the time rule turns off cannot be typed;
  a time range's duration chip past midnight is off; Now never sets a time below `min`; shortcuts and time slots
  follow limits changed while open, and a pick is checked again when made; a rule that throws refuses and reports to
  `$exceptionHandler` (it allowed everything, unseen).
- `aui-date-picker` values and settings: a malformed range model (not a list, more than two ends) is a `date` error; a
  model equal to `empty-value` is empty; a page change of the value updates an open draft; `utc-offset`, `format`,
  placeholders, week start and steps changed later take effect; a disabled fieldset disables the field; a field
  disabled or made read-only while open closes without taking the draft; `ng-model-options` `updateOn: 'blur'`
  commits when the field is left; one `change` event per edit; `on-change` after a debounced commit; time slots are
  not cut at 288, and a malformed slot definition is left out; week text in ISO form is read with any week start.
- `aui-date-picker` accessibility: the keyboard's focus and the month arrows show in high contrast mode; ArrowRight
  in the time columns moves to an option that can be chosen; the month, quarter and year lists are listboxes of
  options with `aria-current` for this one; a required range's end box is required and described; a time range's
  columns are grouped by their captions; the dates grid is multi-selectable; the range preview under the pointer is
  not announced as selected; a selected day of the next or last month is readable (it was 2.07:1).
- `aui-date-picker` on small windows: under 640px a time range's two sets of columns stand one under the other and
  the panel stays inside the window (it ran up to 75px past a 320px window, OK out of reach); a panel taller than the
  room on its side scrolls (its header, the focused day or OK were off the screen).
- `aui-date-picker` work: an open range's footer no longer re-checks the whole range at each digest; each day asks the
  page's rule once per digest (it asked twice); a long list of dates is looked up (it was searched per day); an `api`
  object replaced or kept after the field is gone no longer drives it or keeps it alive.
- `aui-button`: an icon alone whose label shows nothing (an empty `{{ }}`, an empty styled span) has its icon in the
  middle (it sat 2.5 to 4.5px aside); a text hidden by the page's own CSS (a class, an inline style, a narrow-screen
  rule) leaves an icon alone, square and named by its icon (it was a wide, unnamed button), and the text shown again
  a text button.
- `aui-button`: a page rule such as `.toolbar span { display: inline-block }` no longer takes its icon and text out of
  their row.
- `aui-button`: a loading text shorter than the label keeps the button's width (in a content-sized button it shrank and
  moved its neighbours); a block button still never grows past its place.
- `aui-button` elevated: keyboard focus under the pointer keeps its focus ring, hovered and pressed.
- `aui-button`: the space between two words written in markup (`<b>Save</b> <em>draft</em>`) is kept, shown and read.
- `aui-button`: `copy-feedback="none"` holds no room for a `done-text` that never shows.
- `aui-button`: buttons that start loading together no longer lay the page out once each (96 buttons: one layout).
- `aui-button`: a disclosure does not write its unchanged `data-expand` again at each drawing.
- `aui-button`: in a row aligned by the text's baseline, a button with an icon or a spinner before its text sits on the
  line of the others (it was about 3px higher).
- `aui-select`, `aui-tree-select`: the value text sits on the same line as an input's in a form row (it could be up to
  2 device pixels apart at 125% display scaling).
- `aui-modal`: no one-row step at the end of the opening animation (seen at 125% scaling and at odd window heights).
- `aui-input` textarea: the resize grip sits at the box's corner, and in a scroll area its scrollbar no longer covers
  the text.
- Inline field labels: the divider between the label and the value is no longer cut away in some places (a field at a
  fractional position, after a dialog's scale-in); nothing moves.
- AuiModal, AuiMessageBox, AuiMessage: a second AngularJS application on the page shows its own dialogs, boxes and
  toasts (they waited for a host of the first one); a box asked for as an application starts shows at once.
- AuiModal, AuiMessageBox, AuiMessage: errors thrown by the page's callbacks (on-cancel, on-close, render, the box's
  callbacks) reach the application's `$exceptionHandler`.
- AuiModal, AuiMessageBox: a host removed with its application settles the dialog it showed.
- `aui-modal`: a save promise made in another window (an editor in a frame) keeps the dialog open while it runs.
- `aui-modal`: with `display-on-top`, a tall dialog stays inside the window; without `<dialog>`, a fixed size larger
  than the window is held to it.
- `aui-modal` without `<dialog>`: parts the page adds behind the dialog are hidden too, the page's own `aria-hidden`
  changes are kept on close, the page behind is inert where the browser knows `inert`; Tab goes round correctly past a
  disabled fieldset, hidden or inert controls, a radio group and positive `tabindex`; toasts over it take the focus.
- AuiModal: content built by `render()` and closed in its opening turn lets go of AngularJS's data on it.
- AuiMessageBox: a box asked for by the answer of one closed with Escape waits behind the box already waiting; a
  queued box costs the page no digest and is formatted when shown; on a narrow window the buttons wrap, a long title
  wraps, a short window still shows the message, and a long message can be reached with the keyboard.
- AuiMessage: a held notice given a duration later keeps waiting; an update given as a plain dictionary works; a
  duration past 24 days no longer ends at once; `clearAll()` draws once; a title-only update does not format the
  message again; a closed notice's content is let go; the notices are repeated without `track by` (a closed one is not
  kept); a leaving notice takes no clicks; a focused link keeps the focus across an update; `type: undefined` is
  `info`; a card's padding no longer widens it past a phone's screen; a long message scrolls; preformatted text
  scrolls sideways.
- Rich messages keep `scope`, `lang`, `dir` and an ordered list's `start`; a relative link resolves from the
  document's base.
- AuiMessage, AuiMessageBox: in forced colours (high contrast) the status icons show; on a page with a dark colour
  scheme the white cards and dialogs keep their links readable.
- `aui-input` with `ng-model-options` (`updateOn`, a debounce): a rule that changes while a typed text waits re-checks
  the committed value (its model follows, as Angular's `$validate` has it) and the text commits as the rules are then;
  a form submit commits it too. A text the rules refuse, typed into an empty field, keeps `required` until it commits
  and then marks the field dirty.
- `aui-input` with `ng-model-options`: a refused text saved, then corrected and saved again, saves the corrected value
  (it saved nothing while the form said valid); `form.$rollbackViewValue()` after a refused text was committed shows
  that text again with its error (the box went empty and the form valid).
- `aui-input` basic style: in a field narrower than its parts, the clear button takes no click outside the field;
  `api.blur()` also takes the focus off the field's clear button or eye.
- `aui-input`: the form's native reset leaves the field showing its model (the box, its count and its clear button);
  a field without a `name` adds nothing to the form's data.
- `aui-input`: a search still waiting runs no more once a `<fieldset>` around the field is disabled; inside a disabled
  fieldset the field looks disabled (no red hover halo).
- `aui-input`: an auto-height textarea fits its text again when its `size` or the theme's font scale changes.
- `aui-input`: `value-max-length="0"` (no limit) keeps a number field's arrow keys; `autofocus` waits for a field
  hidden by `visibility`; a late `ng-attr-aria-describedby` reaches the box.
- `aui-button`: a copy that a newer one replaced no longer writes the older text, nor shows "Copied" after a failure;
  a label of hidden or empty elements counts as no label; a `loading-text` button no longer runs out of its container.
- `aui-select`, `aui-tree-select`: lookups of one `lookup-group` with other `load-params` are separate requests; a
  lookup still running when the params change is asked again, and an answer that comes late (an earlier asking, the
  params before) is dropped; `reload()` looks the shown values up again.
- `aui-select`, `aui-tree-select`: a press on a dimmed row of the previous search (the new one still on its way)
  picks nothing and the panel stays open.
- `aui-select`, `aui-tree-select`: in a form, the browser's own check focuses the field (not its hidden input) and
  shows it invalid; a disabled field is left out of the form's data and its check, a readonly one does not stop it;
  inside a disabled `<fieldset>` the field is disabled; a native reset keeps the data sent equal to the field.
- `aui-select`, `aui-tree-select`: with `ng-model-options` `updateOn: 'blur'` a pick commits when the field is left;
  with a debounce `on-change` reports the new value once it commits.
- `aui-select`, `aui-tree-select`: `auto-select-on-single-required` turned off before its moment picks nothing; a field
  that becomes required later picks its only option.
- `aui-select`, `aui-tree-select`: switched to `max-tag-count="responsive"` after mount, the tags fit their line again.
- `aui-select`, `aui-tree-select`: with `prefers-reduced-motion: reduce` the panels fade without scaling.
- `aui-select`, `aui-tree-select`: `aria-activedescendant` names no row that is not in the page (a long list scrolled
  by hand, or loading).
- `aui-select`, `aui-tree-select`: in a short window (a high browser zoom) the selected row opens in view.
- `aui-select`, `aui-tree-select`: in forced colours (high contrast) the chevron, search and notice icons, tag remove
  marks, carets and checked boxes are drawn in system colours (they vanished); the keyboard row has an outline.
- `aui-select`: plain values as options work as documented; `value-options` at mount fill `selected-items` with the
  whole record; an option locked after it was picked keeps its lock against Clear; options set to `null` while open
  leave no rows; `api.open()` while loading or after destroy does nothing.
- `aui-tree-select`: `api.clear()` keeps locked values and does nothing while disabled, readonly or loading; a value
  locked by `disabled-values` stays locked when its node leaves the data; `api.expand()` / `collapse()` of a branch
  already so sends no `on-expand`; `comp-id` written with `{{ }}` follows; `ng-disabled` / `ng-readonly` set while
  open close the panel; load-enabled false stops a server search; options replaced by new objects of the same ids
  update `selected-items`; a value cleared and set again keeps its label when its data goes; a reveal still loading
  no longer moves the keyboard after the value changed.
- `aui-tree-select`: a field whose data is replaced again and again lets go of the old rows' ids; with thousands of
  values selected the tag paths are worked out only for tags that can be drawn.
- Performance scripts: the leak benchmark's select has its `api` and the run fails on Angular errors; the tree
  benchmark searches for labels that exist, a wait that runs out fails the run, and strict modes uncheck a checked leaf.
- Examples: the saved-path example no longer widens a phone page.

- `aui-input`: inside a disabled `<fieldset>`, the clear button, the password eye and `api.clear()` no longer act.
- `aui-input`: `required` and `precision` also hold for a form the browser checks (native submit).
- `aui-input`: with `ng-model-options` `updateOn`, typing no longer marks the field and the form dirty before the commit,
  and a rollback leaves them pristine.
- `aui-input`: `ng-trim="false"` keeps the spaces; the count counts what the check counts.
- `aui-input`: `on-focus` comes before a blur or change that follows it, with the value at the focus.
- `aui-input`: clearing an empty field reports no change; an empty or unknown `input-style-type` gives the basic style.
- `aui-input`: no hover look on a disabled field; the basic clear button has a 24px target.
- The field box takes `--aui-control-background-color` (a dark theme no longer draws white on white), and the fields
  follow a theme's `--aui-control-height` and `--aui-control-radius`.
- A cut top label shows its whole text as a tooltip, as the label in the box does.
- `aui-button`: an icon button with only a `title` is named by that title; a `{{ }}` label that becomes empty leaves
  an icon alone, named by its icon.
- `aui-button`: a promise of the browser's own returned by `on-click` (an async function, `fetch`) settles inside a
  digest, so the page shows the result at once.
- `aui-button`: a new click ends the previous done or copy feedback, and after quick repeated copies the latest
  copy's outcome shows; the button keeps its width for "Copied" and for "Copy failed", and a button with an icon keeps
  its icon's gap to the text (the room held for the feedback no longer sits between them).
- `aui-button`: `shape="square"` no longer squeezes a `link` button.
- `aui-select`, `aui-tree-select`: the chevron no longer hops a pixel as it finishes turning on open and close, at
  screen scales such as 125%.
- `aui-modal`: with a `<footer>` of its own and `show-confirm-button`, a page without jQuery no longer throws (the
  default buttons are no longer built and then replaced).
- `aui-modal`: opened again from its own `on-close`, the dialog stays open (the earlier close's event no longer closes it).
- `aui-modal`: a promise of the browser's own returned by `on-confirm` that resolves to `false` or fails leaves the
  Confirm button ready at once.
- `aui-modal`: `confirm-loading-text` shows while the save runs.
- `aui-modal`: a short dialog no longer scrolls by a few pixels on a page without a `border-box` rule.
- `aui-modal`: a dialog left alone after the one under it closed dims the page as a single dialog does.
- `AuiModal.open`: a closed dialog lets go of its content and callbacks, also while the page keeps the returned promise.
- `aui-modal` without `<dialog>` (older browsers): Shift+Tab goes round from the first control to the last; a tall
  auto-size dialog scrolls, so its footer can be reached; closing leaves no data in AngularJS's cache (pages without
  jQuery); the backdrop colour set around the modal applies; the scroll lock gives back the page's `!important` values.

## [0.1.0]

The first public release.

### Added

- `aui-select`: one or several values; static options or options from a server, page by page with server search;
  saved values looked up by id; tags with a "+N" summary; a list that draws only the rows in view.
- `aui-tree-select`: nested or flat trees; linked or independent checking with three value strategies; lazy levels
  with paging; server search as a pruned tree; saved values revealed down their path.
- `aui-input` and `aui-textarea`: text, number, password and search fields in the form, basic and cell styles;
  counts, limits, prefixes and suffixes, a password eye, an auto-growing text area.
- `aui-date-picker` and `aui-time-picker`: dates, date-times, times and their ranges; months, quarters, years, weeks
  and several dates; typed input, shortcuts, limits, time zones by offset.
- `aui-checkbox` and `aui-checkbox-group`.
- `aui-button`: seven variants, five intents, five sizes, icons, a loading state that follows a promise, copy buttons
  (`copy-text`) and a brief done state (`done-text`).
- `aui-popover`: notes, confirmations and small forms next to a trigger.
- `aui-modal` and `AuiModal`; `AuiMessage` and `AuiMessageBox`.
- Shared: design tokens, a text scale, the field label and message line, `auiTexts` with page-defined languages,
  forced-colours support.

[Unreleased]: ../../compare/v0.1.0...HEAD
[0.1.0]: ../../releases/tag/v0.1.0
