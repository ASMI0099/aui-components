/**
 * Makes the built stylesheet hold against a page's own rules. A page's rule such as `#main li { padding: 6px }` or
 * `table th { width: 9rem }` outranks a library rule of one class (`.aui-select__option`) by its id or its extra
 * element, and then reaches into the components' inner parts: options lose their padding, a calendar its columns.
 *
 * At build time every selector of the library's inner parts gets the strength of two ids more, written two ways that
 * match the same elements with the same strength:
 *
 *   .aui-select__option:not(#aui):not(#aui), .aui-select__option#aui#aui
 *
 * The first matches every element without the id `aui`, the second the element with it, so no id on a page can take
 * a rule away. Both are CSS of the oldest kind every browser reads. A pseudo-element stays last
 * (`.aui-x:not(#aui):not(#aui)::before`). The library's rules keep their order among themselves (all rise alike), and
 * the styles the components set from script (inline) still win over any of them.
 *
 * Left as written:
 *  - custom properties (`--aui-*`): the page's own values for them are the theming API, so a rule that sets them
 *    with other properties is split in two (the custom properties keep the selector as written);
 *  - selectors of no strength (`:where(...)` only): defaults the page is meant to override;
 *  - selectors whose last part (the element styled) is not one the library draws: the field elements on the page
 *    (`aui-select`, `aui-tag`...), the page's elements with a class of the library's (PAGE_OWNED), the page's own
 *    content inside a part (a modal's or a popover's content, a message's HTML) and the theme element are the
 *    page's to place, size and hide, as before. A part is named by a class beginning `aui-`; an element styled by
 *    its name alone is a part inside the parts listed in OWN_CONTAINERS; `*` inside a part rises (the part's own
 *    elements are among those it styles). aui-input's part classes that pages also
 *    write in markup of their own (SHARED) keep their rules as written for that markup and rise inside a field;
 *  - at-rules without selectors (@keyframes, @property, @font-face...).
 *
 *   const boost = require('./css-boost');
 *   boost(css)            // -> the stylesheet with its parts raised
 *   boost.selector(text)  // -> one selector list raised (or as it was), for tests
 */
'use strict';

const ID = 'aui';
const NOT = ':not(#' + ID + '):not(#' + ID + ')';
const ONLY = '#' + ID + '#' + ID;

// Elements the page owns although they carry an aui- class: a tag is the page's own element (<a class="aui-tag">,
// <aui-tag>; the group's "+N" is drawn as one), a field group's text and a form layout's item are the page's spans
// and boxes. Their rules stay as written, as those of the field elements (aui-select...): the page places, sizes
// and hides them. So are the classes the components set on a field element itself (aui-button's block, a field
// group's sized or multiple part). With them the parts the docs give the page to restyle by a rule of its own: the
// modal's header and footer (docs/components/modal.md).
const PAGE_OWNED = new RegExp('\\.(' + [
    'aui-tag', 'aui-tag-group__more', 'aui-field-group__text', 'aui-field-item', 'aui-field-item--auto',
    'aui-button-host--block', 'aui-checkbox-host--bare', 'aui-checkbox-host--block', 'aui-field-group__multiple',
    'aui-field-group__sized',
    'aui-modal__header', 'aui-modal__footer'
].join('|') + ')(?![\\w-])');

// aui-input's own parts whose classes a page also writes in markup of its own, outside any field (a hand-made copy of
// the field: <div class="aui-input-container"><input class="aui-input-field"><label class="aui-input-label">...).
// Their rules that name no field root reach such markup: they stay as written for it, and rise for the field's own
// parts under :where(.aui-input) (no strength: the same as rising in place), in a rule of their own: a browser
// without :where() drops that rule only and keeps them as written.
const SHARED = /\.(aui-input-container|aui-input-field|aui-input-label|aui-input-highlight)(--[\w-]+)?(?![\w-])/;
const FIELD_ROOT = /\.aui-input(--[\w-]+)?(?![\w-])/;

// Parts whose every element the library draws: inside them an element styled by its name alone (a span, an svg's
// path, the calendar's cells, the input of a field) is raised too. Inside other parts such an element may be the
// page's (a modal's or a popover's content, the HTML of a message), and stays as written.
const OWN_CONTAINERS = new RegExp('\\.(' + [
    'aui-input', 'aui-select', 'aui-pagination',
    'aui-button__svg', 'aui-button__icon', 'aui-button__room',
    'aui-popover__icon', 'aui-popover__footer',
    'aui-date-picker__panel', 'aui-date-picker__grid', 'aui-date-picker__day'
].join('|') + ')(--[\\w-]+)?(?![\\w-])');

// at-rules whose block holds style rules (raised inside); every other at-rule is copied as it is
const NESTING = /^@(media|supports|container|layer|document|-moz-document)\b/i;

/** Index just past the comment, string or escape starting at i, or i when none starts there. */
function skip(text, i) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
        const end = text.indexOf('*/', i + 2);
        if (end === -1) throw new Error('css-boost: unclosed comment at ' + i);
        return end + 2;
    }
    if (c === '"' || c === "'") {
        let j = i + 1;
        while (j < text.length && text[j] !== c) {
            if (text[j] === '\\') j++;
            if (text[j] === '\n') throw new Error('css-boost: unclosed string at ' + i);
            j++;
        }
        if (j >= text.length) throw new Error('css-boost: unclosed string at ' + i);
        return j + 1;
    }
    if (c === '\\') return i + 2;
    return i;
}

/** The text split at each `sep` that is outside comments, strings, (), [] and {}. */
function splitTop(text, sep) {
    const parts = [];
    let depth = 0;
    let start = 0;
    let i = 0;
    while (i < text.length) {
        const next = skip(text, i);
        if (next !== i) { i = next; continue; }
        const c = text[i];
        if (c === '(' || c === '[' || c === '{') depth++;
        else if (c === ')' || c === ']' || c === '}') depth--;
        else if (c === sep && depth === 0) {
            parts.push(text.slice(start, i));
            start = i + 1;
        }
        i++;
    }
    parts.push(text.slice(start));
    return parts;
}

/** The text without its comments. */
function uncomment(text) {
    let out = '';
    let i = 0;
    while (i < text.length) {
        const next = skip(text, i);
        if (next !== i) {
            if (text[i] !== '/') out += text.slice(i, next);
            i = next;
            continue;
        }
        out += text[i++];
    }
    return out;
}

/** Start index of the subject (the last compound) of a complex selector without comments. */
function subjectStart(sel) {
    let depth = 0;
    let start = 0;
    let i = 0;
    while (i < sel.length) {
        const next = skip(sel, i);
        if (next !== i) { i = next; continue; }
        const c = sel[i];
        if (c === '(' || c === '[') depth++;
        else if (c === ')' || c === ']') depth--;
        else if (depth === 0 && (c === '>' || c === '+' || c === '~' || /\s/.test(c))) start = i + 1;
        i++;
    }
    return start;
}

/** Index of the first pseudo-element in the compound sel[from..], or sel.length. */
function pseudoElementAt(sel, from) {
    let depth = 0;
    let i = from;
    while (i < sel.length) {
        const next = skip(sel, i);
        if (next !== i) { i = next; continue; }
        const c = sel[i];
        if (c === '(' || c === '[') depth++;
        else if (c === ')' || c === ']') depth--;
        else if (depth === 0 && c === ':') {
            if (sel[i + 1] === ':') return i;
            if (/^:(before|after|first-line|first-letter)(?![\w-])/i.test(sel.slice(i))) return i;
        }
        i++;
    }
    return sel.length;
}

/** The text with every :where(...) taken out (its arguments count for nothing). */
function withoutWhere(sel) {
    return without(sel, /:where\(/i);
}

/**
 * The text with every pseudo-class the pattern finds taken out with its arguments. Ownership is read without
 * :where(), :not() and :has(): `.aui-modal__content :not(.aui-x)` styles page content, whatever class it excludes.
 */
function without(sel, pattern) {
    let out = sel;
    let at;
    while ((at = out.search(pattern)) !== -1) {
        let depth = 0;
        let i = out.indexOf('(', at) + 1;
        for (; i < out.length; i++) {
            const next = skip(out, i);
            if (next !== i) { i = next - 1; continue; }
            if (out[i] === '(') depth++;
            else if (out[i] === ')') {
                if (depth === 0) break;
                depth--;
            }
        }
        out = out.slice(0, at) + out.slice(i + 1);
    }
    return out;
}

/** Whether a complex selector (no comments) styles one of the library's own parts. */
function stylesPart(sel) {
    if (!withoutWhere(sel).replace(/[\s>+~*]/g, '')) return false; // no strength: a default meant to give way
    const start = subjectStart(sel);
    const subject = sel.slice(start);
    // what names the elements: not the classes a :not() or :has() only tests
    const owned = s => without(s, /:(where|not|has)\(/i);
    const before = owned(sel.slice(0, start)).replace(/[\s>+~]+$/, '');
    if (/^aui-[a-z]/i.test(subject)) return false; // a field element on the page
    if (PAGE_OWNED.test(owned(subject))) return false;
    if (/\.aui-[\w-]/.test(owned(subject))) return true;
    // an element without a class of the library's: the library's own only inside a part it draws entirely
    if (/^(content|popover-content)(?![\w-])/i.test(subject)) return false;
    if (/(^|[\s>+~])aui-[\w-]+([.[:][^\s>+~]*)?$/i.test(before)) return false; // a child the page put in a field
    // every element inside a part (a scroll area's scrollbars and gutters): the library's own inner elements are among
    // them, so it rises with their rules (left as written, it lost to them where it had won); not inside the page's
    // own boxes (aui-field-item)
    if (/^\*/.test(subject)) return /\.aui-[\w-]/.test(before) && !PAGE_OWNED.test(before);
    return OWN_CONTAINERS.test(before);
}

/** A selector in its two raised forms. */
function twoForms(sel) {
    const at = pseudoElementAt(sel, subjectStart(sel));
    const head = sel.slice(0, at);
    const tail = sel.slice(at);
    return head + NOT + tail + ', ' + head + ONLY + tail;
}

/**
 * One complex selector raised, or as it was; report(selector, raised, shared) hears each. A shared one stays as it is
 * and its raised copy (under :where(.aui-input)) goes to extras: a rule of its own after this one, so that a browser
 * without :where(), which drops a whole selector list it cannot read, drops the copy only.
 */
function raiseOne(raw, report, extras) {
    const sel = uncomment(raw).trim();
    const raised = !!sel && stylesPart(sel);
    const shared = raised && SHARED.test(sel.slice(subjectStart(sel))) && !FIELD_ROOT.test(sel);
    if (report && sel) report(sel, raised, shared);
    if (!raised) return raw;
    if (shared) {
        if (extras) extras.push(twoForms(':where(.aui-input) ' + sel));
        return raw;
    }
    return raw.match(/^\s*/)[0] + twoForms(sel) + raw.match(/\s*$/)[0];
}

/** A selector list with each selector that styles a part raised (extras: the shared ones' copies, see raiseOne). */
function selector(list, report, extras) {
    return splitTop(list, ',').map(function (one) { return raiseOne(one, report, extras); }).join(',');
}

/** The declarations of a rule's block: [custom-property text, other text] (either may be ''). */
function splitDeclarations(body) {
    const pieces = splitTop(body, ';');
    let end = pieces.pop();
    // a last declaration without its `;`: the `;` after it, the space before the `}` kept
    if (uncomment(end).trim()) {
        const space = end.match(/\s*$/)[0];
        pieces.push(end.slice(0, end.length - space.length));
        end = space;
    }
    const custom = [];
    const other = [];
    pieces.forEach(function (piece) {
        (/^--/.test(uncomment(piece).trim()) ? custom : other).push(piece + ';');
    });
    return [custom.length ? custom.join('') + end : '', other.length ? other.join('') + end : ''];
}

/** Index of the `}` closing the block opened at text[open]. */
function blockEnd(text, open) {
    let depth = 0;
    let i = open;
    while (i < text.length) {
        const next = skip(text, i);
        if (next !== i) { i = next; continue; }
        if (text[i] === '{') depth++;
        else if (text[i] === '}') {
            depth--;
            if (depth === 0) return i;
        }
        i++;
    }
    throw new Error('css-boost: unclosed block at ' + open);
}

/**
 * A run of rules (a stylesheet, or the inside of @media / @supports) with its parts raised. options.report(selector,
 * raised, shared) hears every selector of every style rule (for the checks and tests).
 */
function boost(css, options) {
    const report = options && options.report;
    let out = '';
    let i = 0;
    while (i < css.length) {
        // the next `{` or `;` outside comments and strings ends this rule's prelude (or a statement such as @charset)
        let j = i;
        let depth = 0;
        while (j < css.length) {
            const next = skip(css, j);
            if (next !== j) { j = next; continue; }
            const c = css[j];
            if (c === '(' || c === '[') depth++;
            else if (c === ')' || c === ']') depth--;
            else if (depth === 0 && (c === '{' || c === ';')) break;
            else if (depth === 0 && c === '}') throw new Error('css-boost: stray } at ' + j);
            j++;
        }
        if (j >= css.length) {
            if (uncomment(css.slice(i)).trim()) throw new Error('css-boost: unfinished rule at ' + i);
            out += css.slice(i);
            break;
        }
        if (css[j] === ';') {
            out += css.slice(i, j + 1);
            i = j + 1;
            continue;
        }
        const end = blockEnd(css, j);
        const prelude = css.slice(i, j);
        const body = css.slice(j + 1, end);
        // comments and blank lines before the selector stay where they are
        const trivia = prelude.match(/^(\s|\/\*[\s\S]*?\*\/)*/)[0];
        const head = prelude.slice(trivia.length);
        out += trivia;
        if (head.charAt(0) === '@') {
            out += NESTING.test(head) ? head + '{' + boost(body, options) + '}' : head + '{' + body + '}';
        } else {
            const parts = splitDeclarations(body);
            if (parts[0] && !parts[1]) {
                // custom properties only: as written
                if (report) selector(head, function (sel) { report(sel, false); });
                out += head + '{' + body + '}';
            } else {
                const extras = [];
                const raised = selector(head, report, extras);
                if (raised === head) out += head + '{' + body + '}';
                else if (!parts[0]) out += raised + '{' + body + '}';
                else out += head + '{' + parts[0] + '}\n' + raised + '{' + parts[1] + '}';
                // the shared selectors' raised copies: a rule of their own right after (see raiseOne)
                if (extras.length) out += '\n' + extras.join(', ') + ' {' + (parts[0] ? parts[1] : body) + '}';
            }
        }
        i = end + 1;
    }
    return out;
}

module.exports = boost;
module.exports.selector = selector;
module.exports.stylesPart = stylesPart;
module.exports.ID = ID;
