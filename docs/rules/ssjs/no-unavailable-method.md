# `sfmc/ssjs-no-unavailable-method`

> Flag Array methods that are unavailable or broken in SFMC SSJS and suggest inserting a polyfill.

|                      |                                                       |
| -------------------- | ----------------------------------------------------- |
| **Type**             | `problem`                                             |
| **Default severity** | `error` in `recommended` and `strict`                 |
| **Fixable**          | **Suggestion** only (lightbulb / `Ctrl+.` in VS Code) |

## Why This Rule Exists

SFMC Server-Side JavaScript runs on an old ECMAScript 3/5 engine (Jint). Many modern
`Array` methods that developers expect to work either throw a runtime error or silently
return wrong results:

- **Unavailable** — the method does not exist on the object at all. Calling it throws
  `expecting object: <methodName>` at runtime.
- **Broken** — the method exists natively but its implementation is incorrect:
  - `splice` works only with exactly two arguments, `splice(start, deleteCount)`. With one
    argument it throws, and with elements to insert it overwrites the array from the left.
  - `lastIndexOf` always returns `-1`.

This rule detects both categories and offers a lightbulb suggestion to insert a polyfill
at the top of the file (after a leading `/* global … */` directive when present), matching
the language-server quick-fix so both tools place polyfills consistently.

## Covered methods

| Method                        | Category    | Notes                                                           |
| ----------------------------- | ----------- | --------------------------------------------------------------- |
| `Array.prototype.copyWithin`  | unavailable |                                                                 |
| `Array.prototype.entries`     | unavailable | Returns a minimal iterator; `for...of` is also unsupported      |
| `Array.prototype.fill`        | unavailable |                                                                 |
| `Array.prototype.filter`      | unavailable |                                                                 |
| `Array.prototype.find`        | unavailable |                                                                 |
| `Array.prototype.findIndex`   | unavailable |                                                                 |
| `Array.prototype.forEach`     | unavailable |                                                                 |
| `Array.prototype.includes`    | unavailable |                                                                 |
| `Array.prototype.indexOf`     | unavailable | Only flagged on array literals; string `.indexOf()` still works |
| `Array.prototype.lastIndexOf` | broken      | Natively always returns `-1`                                    |
| `Array.prototype.map`         | unavailable |                                                                 |
| `Array.prototype.reduce`      | unavailable |                                                                 |
| `Array.prototype.reduceRight` | unavailable |                                                                 |
| `Array.prototype.some`        | unavailable |                                                                 |
| `Array.prototype.splice`      | broken      | Not flagged with exactly two arguments, which works natively    |
| `Array.isArray`               | unavailable |                                                                 |
| `Array.of`                    | unavailable |                                                                 |

## Catalog entries without bundled polyfills

The rule also reads `KNOWN_UNSUPPORTED` from `ssjs-data`. These reports carry the
catalog's guidance but no automatic fix or polyfill insertion suggestion. Absence
of a bundled verified polyfill does not mean a polyfill is impossible.

With `ssjs-data` 2.1.0, this includes `Object.fromEntries`, `Object.groupBy`,
`Array.prototype.toReversed`, `toSorted`, `toSpliced`, `findLastIndex`, and
`String.prototype.replaceAll` and `matchAll`. Their absence was checked in
Engagement CloudPages before Core loading and with Core 1.1.1 and 1.1.5; email and
other contexts were not tested. The catalog also records global `structuredClone`,
but this rule examines member calls, not bare global calls, so it does not report
`structuredClone()`.

## Settings

| Setting  | Values                            | Default  |
| -------- | --------------------------------- | -------- |
| severity | `"error"` \| `"warn"` \| `"off"`  | `"error"` |
| `ignore` | Array of method names to suppress | `[]`     |

The rule is silent for methods that your file defines itself, for example with
`Array.prototype.map = …`, `Object.keys = …` or `var JSON = { parse: … }`. In an HTML file
this includes definitions in an earlier `<script runat="server">` block. Methods of your own
objects, such as `var util = { find: … }`, are not reported either.

`Function.prototype.bind` is the exception: `Function.prototype` is sealed in SFMC, so
assigning to it has no effect. Use the standalone `bindFn` helper that the rule suggests.

The rule cannot see polyfills in other files, or ones that are assigned through an alias such
as `var proto = Array.prototype`. If you load them from a Content Block or Code
Resource that runs before your script, list those methods in `ignore`.

```js
// eslint.config.js
rules: {
    'sfmc/ssjs-no-unavailable-method': ['error', { ignore: ['map', 'filter', 'forEach'] }]
}
```

## Examples

### Not allowed (without polyfill)

```js
var nums = [1, 2, 3];
var doubled = nums.map(function (n) {
  return n * 2;
}); // unavailable

var pos = nums.lastIndexOf(2); // broken — always returns -1 natively

var found = Array.isArray(nums); // unavailable
```

### Allowed

```js
// Polyfill defined in the same file — rule is suppressed
Array.prototype.map = function (callback) {
  /* ... */
};

var doubled = nums.map(function (n) {
  return n * 2;
}); // ok

// Native methods that work correctly are never flagged
nums.push(4);
nums.reverse();
nums.join(', ');
nums.slice(0, 2);
```

### With `ignore`

```js
// eslint.config.js
rules: {
    'sfmc/ssjs-no-unavailable-method': ['error', { ignore: ['map', 'filter'] }]
}
```

```js
// Not reported — 'map' and 'filter' are in the ignore list
var doubled = nums.map(function (n) {
  return n * 2;
});
var evens = nums.filter(function (n) {
  return n % 2 === 0;
});
```

## Suggestion (lightbulb)

When a bundled verified polyfill exists, a suggestion is available to insert it
at the **top of the file**, after a leading global directive if present. Apply it via:

- Click the **lightbulb** or press `Ctrl+.` in VS Code (requires the ESLint extension)
- `eslint --fix` does **not** apply suggestions

> **Important:** `Array.prototype.X = function () {}` is an assignment expression —
> it is **not** hoisted like a function declaration. You must ensure the polyfill
> executes before the first call to the method. If you apply the suggestion and the
> method is called earlier in the file, move the polyfill above the first usage, or
> load it from an external Content Block / Code Resource that runs first.

## When to Disable

```js
// eslint.config.js
rules: { 'sfmc/ssjs-no-unavailable-method': 'off' }
```

Or suppress per-line for a single call you know is safe:

```js
// eslint-disable-next-line sfmc/ssjs-no-unavailable-method
var result = myArr.map(transform);
```
