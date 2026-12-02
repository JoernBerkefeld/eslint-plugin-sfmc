# `eslint-plugin-unicorn` compatibility with SFMC SSJS

> **Compatibility analysis for [`eslint-plugin-unicorn@80.0.0`](https://github.com/sindresorhus/eslint-plugin-unicorn), re-audited from the v76.0.0 baseline. Both 76 and 80 are supported.**
>
> ⚠️ **Version warning:** This classification covers `eslint-plugin-unicorn` **v76.0.0** (315 enabled recommended rules and 42 others) and **v80.0.0** (340 and 39 others). Deprecated rules are not audited, and `unicornSsjs()` turns them off. `eslint-plugin-sfmc` declares the optional peer range `>=57.0.0 <=80.0.0`: the ceiling is exactly the newest audited version, because any unicorn release, patches included, can change what an autofix writes. `sfmc.unicornSsjs()` turns off every rule that is not audited, so a renamed or new rule cannot slip through; changed behaviour of an audited rule still needs a re-audit. Unicorn 77–79 are covered by the 76 → 80 comparison, and 57–75 were not audited (their rule names match the 76 audit, but their fixes were not checked). The per-version verdicts live in `audit/unicorn/<version>.json` in the repository, and the test suite fails until an installed unicorn version has its own audit file.

`eslint-plugin-unicorn` is an excellent, actively maintained plugin that we **strongly recommend** — but it targets modern JavaScript engines, not the Salesforce Marketing Cloud **SSJS** runtime. SFMC SSJS runs on a JINT-based ES3/ES5-era engine that is missing many built-ins (`Array#includes`, `String#startsWith`, `Set`, `Map`, `Math.trunc`, spread `...`, ES modules, `async`/`await`, …). CloudPage probes also found native `Object.fromEntries`, `matchAll` and `structuredClone` unavailable, both without Core and with Core 1.1.1 or 1.1.5. See the SFMC evidence pages:

- **ECMAScript built-ins support** — <https://ssjs.guide/ecmascript-builtins/>
- **Engine limitations** — <https://ssjs.guide/engine-limitations/>

Of unicorn's **340** enabled recommended rules (v80.0.0), **253** remain active (including conditional and inert cases; not a blanket runtime-safety guarantee) and **87** must be turned off. `prefer-keyboard-event-key` is also turned off, because its unicorn 76 autofix is unsafe, so **252** stay on for SSJS and **88** are turned off. Of its **39** other current rules, which run only if you turn them on, **24** are active, **8** must stay off and **7** do not support JavaScript ([Section 4](#section-4--rules-outside-the-recommended-set)). `sfmc.unicornSsjs(unicorn)` keeps only the audited rules for SSJS files and turns every other unicorn rule off; the older override configs (`unicorn-ssjs` / `unicorn-ssjs-embedded`) turn off exactly those 88. `eslint-plugin-sfmc` does **not** depend on or load unicorn — you pass in the unicorn plugin you already use. See [Section 1](#section-1--how-to-apply).

---

## Section 1 — How to apply

The base `eslint-plugin-sfmc` package requires ESLint **10.0.0+** and Node.js **22+**. Unicorn is an optional peer dependency in the range `>=57.0.0 <=80.0.0`. Unicorn 66 and later declare ESLint **10.4.0+**, and unicorn 80 additionally requires Node.js **22.13+**; this does not raise the SFMC peer minimum for projects without unicorn.

Add your unicorn config, then spread `sfmc.unicornSsjs(eslintPluginUnicorn)` **after** it:

```js
import sfmc from 'eslint-plugin-sfmc';
import eslintPluginUnicorn from 'eslint-plugin-unicorn';

export default [
    {
        ...eslintPluginUnicorn.configs.recommended,
        files: ['**/*.{js,mjs,cjs,ssjs}'],
        languageOptions: { ...eslintPluginUnicorn.configs.recommended.languageOptions, globals: {} },
    },
    ...sfmc.configs.recommended,
    ...sfmc.configs.embedded,                  // AMPscript + SSJS embedded in HTML (<script runat="server">)
    ...sfmc.unicornSsjs(eslintPluginUnicorn),  // REQUIRED: only audited unicorn rules run on SSJS
];
```

What `sfmc.unicornSsjs(unicorn)` returns: one config for `**/*.ssjs` and `**/*.html/*.js` (SSJS extracted from `<script runat="server">`) that registers the unicorn object you pass and sets every unicorn rule to `off` except the 276 audited as safe: 252 recommended rules (Section 3) and 24 others (Section 4). It never turns a rule on, so a Section 4 rule runs only if your own config enables it. These 276 rules keep whatever your own unicorn config sets, including rules you turned off or configured. Rules outside the audits are off on SSJS even when you enabled them yourself; that is deliberate, so a new or renamed rule cannot reach SSJS before it is audited. Because it only ever writes `off`, it never fails on a unicorn version that lacks a rule.

Keep the full recommended rule set, but scope it to JavaScript and SSJS (including extracted HTML JavaScript). AMPscript, Handlebars and MSO use custom ASTs that JavaScript-only Unicorn visitors cannot traverse safely. Replace Unicorn's builtin globals within this copied preset with an empty map so the language/runtime configs own globals; this does not remove globals from other matching config entries. The SFMC presets do not enable general `no-undef` checking, and separate HTML server blocks are linted independently.

### Earlier setup: the two override configs

The override configs still work. They turn off exactly the 88 rules of Section 2. They do not turn off unaudited rules or the unsafe rules of Section 4, so they protect less than `unicornSsjs()`. They are plain rules objects without a `plugins` key; insert each directly **after** your unicorn config:

| Config | Applies to |
|---|---|
| `unicorn-ssjs` | `**/*.ssjs` |
| `unicorn-ssjs-embedded` | `**/*.html/*.js` (SSJS extracted from `<script runat="server">`) |

Browser scripts extracted from the same HTML files are named `*.html/browser-script-N.mjs` / `*.html/browser-module-N.mjs`, so none of these SSJS settings reach them.

```js
export default [
    { ...eslintPluginUnicorn.configs.recommended, files: ['**/*.{js,mjs,cjs,ssjs}'] },
    ...sfmc.configs.recommended,
    ...sfmc.configs.embedded,
    sfmc.configs['unicorn-ssjs'],
    sfmc.configs['unicorn-ssjs-embedded'],
];
```

If you don't use unicorn, omit all of these — nothing else in `eslint-plugin-sfmc` references them.

All 12 public config shapes remain unchanged: six objects (`ampscript`, `ssjs`, `ampscript-next`, `ssjs-next`, `unicorn-ssjs`, `unicorn-ssjs-embedded`) and six arrays (`recommended`, `embedded`, `strict`, `recommended-next`, `embedded-next`, `strict-next`). `unicornSsjs` is a function on the plugin, not one of the configs.

Alternatively, ESLint's `defineConfig` flattens nested configuration arrays:

```js
import { defineConfig } from 'eslint/config';
import sfmc from 'eslint-plugin-sfmc';
import eslintPluginUnicorn from 'eslint-plugin-unicorn';

export default defineConfig(
    {
        ...eslintPluginUnicorn.configs.recommended,
        files: ['**/*.{js,mjs,cjs,ssjs}'],
        languageOptions: { ...eslintPluginUnicorn.configs.recommended.languageOptions, globals: {} },
    },
    sfmc.configs.recommended,
    sfmc.configs.embedded,
    sfmc.unicornSsjs(eslintPluginUnicorn),
);
```

---

## Section 2 — Rules to override for SSJS (88)

These 88 recommended rules introduce unavailable or unresolved APIs, conflict with recorded runtime semantics, pressure users toward unsafe changes through diagnostics, or introduce unsupported syntax. Some paths are conditionally inert under strict ES5 parsing. The override config sets each to `'off'` for SSJS. All 88 are enabled in unicorn v80.0.0's recommended configuration. Rows marked **(80 audit)** were added by the v80 re-audit, rows marked **(later finding)** on 2026-12-02; "since 76" means the same behaviour already existed in v76 and was missed by the v76 classification.

### Group A — API, runtime-semantic and diagnostic protections (63)

| Rule | Why it breaks SSJS | SFMC evidence |
|---|---|---|
| [`prefer-includes`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-includes.md) | Pushes `Array/String#includes()` — missing in SSJS | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-string-starts-ends-with`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-starts-ends-with.md) | Pushes `String#startsWith/endsWith` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-string-trim-start-end`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-trim-start-end.md) | Pushes `trimStart/trimEnd` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-string-slice`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-slice.md) | Zero-argument autofix changes working `"Hello".substring()` into throwing `"Hello".slice()` in CloudPage probes; explicit-index slice remains a separate supported contract | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-string-replace-all`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-replace-all.md) | Regex-replace and split/join autofixes emit native `replaceAll`, unavailable in CloudPage probes | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-string-repeat`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-repeat.md) | Pushes `String#repeat` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-string-pad-start-end`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-pad-start-end.md) | Pushes `padStart/padEnd` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-string-match-all`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-match-all.md) | Pushes native `String#matchAll`, unavailable in CloudPage probes: `typeof` was `undefined` and direct calls threw without Core and with Core 1.1.1 or 1.1.5 | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-string-raw`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-raw.md) | Pushes `String.raw` tag — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-code-point`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-code-point.md) | Editor suggestions introduce `codePointAt/fromCodePoint`; not automatic fixes, and method availability is still required | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-array-find`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-find.md) | Pushes `Array#find/findLast` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-array-some`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-some.md) | Pushes `Array#some` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-array-index-of`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-index-of.md) | Replaces find-index patterns with `indexOf`/`lastIndexOf` (not the reverse); generated branches require supported native methods or an actually supplied polyfill | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-array-flat`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-flat.md) | Pushes `Array#flat` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-array-flat-map`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-flat-map.md) | Pushes `Array#flatMap` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-array-last-methods`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-last-methods.md) | Pushes `.at()/findLast` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-array-from-async`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-from-async.md) | Pushes `Array.fromAsync` without established target-runtime support; conservative output protection, with async syntax independently unsupported | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-array-reverse`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-reverse.md) | Suggests native `Array#toReversed()`, unavailable in CloudPage probes | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-array-sort`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-sort.md) | Editor suggestion emits native `toSorted()`, unavailable in CloudPage probes; ES5 parsing does not prevent suggestions | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-array-splice`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-splice.md) | Eligible fresh-local-array suggestion reassigns using native `toSpliced()`, unavailable in CloudPage probes; escaping aliases and used return values suppress this suggestion | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-at`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-at.md) | Pushes `.at()` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-negative-index`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-negative-index.md) | Pushes `.at()` — missing; forbids the `.length - i` workaround | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-spread`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-spread.md) | Pushes spread `...` — ES6 syntax, throws on ES3 | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-date-now`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-date-now.md) | Replaces numeric timestamp expressions with `Date.now()`, which returns a Date object in recorded SSJS rather than the expected number | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-object-from-entries`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-object-from-entries.md) | Reduce/configured-function autofixes emit native `Object.fromEntries`, unavailable in CloudPage probes | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-reflect-apply`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-reflect-apply.md) | Pushes `Reflect.apply` — `Reflect` missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-number-properties`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-number-properties.md) | Pushes `Number.parseInt/parseFloat/isNaN/isFinite` statics — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-number-is-safe-integer`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-number-is-safe-integer.md) | Pushes `Number.isSafeInteger` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-number-coercion`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-number-coercion.md) | Number-static patterns unsafe on the ES3 engine | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-native-coercion-functions`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-native-coercion-functions.md) | Replacing a wrapper with native coercion changes zero-argument behavior: recorded SSJS `String()` differs from a wrapper called without its parameter | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-math-trunc`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-math-trunc.md) | Pushes `Math.trunc` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-modern-math-apis`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-modern-math-apis.md) | Pushes `Math.log10/log2/hypot` — missing; forbids `Math.log(x)/Math.LN10` and `Math.sqrt(a*a+b*b)` workarounds | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-instanceof-builtins`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-instanceof-builtins.md) | Autofixes `instanceof Array` to `Array.isArray` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-for-each`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-for-each.md) | Assumes `.forEach` — missing | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-set-has`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-set-has.md) | Pushes `Set` — ES6, unsupported | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-set-size`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-set-size.md) | Pushes `Set` — ES6, unsupported | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-set-methods`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-set-methods.md) | Pushes `Set` methods — ES2024, unsupported | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-map-from-entries`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-map-from-entries.md) | Pushes unsupported `Map`; native `Object.fromEntries` is also unavailable in CloudPage probes | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-group-by`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-group-by.md) | Pushes `Object.groupBy` without established target-runtime support; conservative output protection, with `Map.groupBy` independently requiring unsupported `Map` | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-iterator-helpers`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-iterator-helpers.md) | Pushes the iterator-helper protocol — unsupported | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-iterator-zip`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-iterator-zip.md) | Suggests `Iterator.zip()` and `for...of` for parallel-array loops; both the Iterator helper and ES6 loop syntax are unavailable | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-temporal-conversion`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-temporal-conversion.md) | Rewrites `Temporal` conversions to direct methods, but the Temporal API is unavailable in the SSJS runtime | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-structured-clone`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-structured-clone.md) | Pushes native `structuredClone`, unavailable in CloudPage probes: `typeof` was `undefined` and direct calls threw without Core and with Core 1.1.1 or 1.1.5 | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-includes-over-repeated-comparisons`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-includes-over-repeated-comparisons.md) | Diagnostic-only pressure toward unavailable `.includes()`; no fix or editor suggestion | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-object-define-properties`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-object-define-properties.md) | Autofix combines singular calls into unavailable plural `Object.defineProperties`; singular support does not establish plural support or descriptor equivalence | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-new-array`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-new-array.md) | Autofix emits `Array.from`; v76 string-method inference newly reaches `new Array("abc".indexOf(value))` with an unknown parameter | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-unnecessary-array-splice-count`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-array-splice-count.md) | Autofix omits `deleteCount`; recorded native one-argument SSJS `splice` throws | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-regexp-test`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-regexp-test.md) | Recorded no-match `match()` returns truthy `[]`, and missed `search()` returns `0`; conversion to `.test()` changes truthiness and affected inequality predicates | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-unnecessary-splice`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-splice.md) | One-argument splice throws, unlike `.length = 0`; replacement branches also change recorded insertion/overwrite semantics. The used-return `shift()` branch is diagnostic-only, not an autofix | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-redundant-comparison`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-redundant-comparison.md) | With the numeric equality gate `x === y && x > Number.MIN_VALUE && y > 0`, an editor suggestion removes `y > 0`; recorded negative `MIN_VALUE` invalidates the host-derived implication | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-impossible-length-comparison`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-impossible-length-comparison.md) | Diagnostic-only length comparison reasoning assumes the host's positive `Number.MIN_VALUE`, contrary to the recorded negative SSJS value | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-useless-coercion`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-coercion.md) | Autofix removes required coercion from `Number(Number.MIN_VALUE > 0 ? 1 : 'x')`; host evaluation selects a number, while recorded SSJS selects a string | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`consistent-date-clone`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-date-clone.md) | **(80 audit, since 76)** Autofix turns `new Date(d.getTime())` into `new Date(d)`. In SSJS `new Date(d)` drops the milliseconds (verified live: `…123` becomes `…000`), while `new Date(d.getTime())` keeps them. | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-array-method-this-argument`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-method-this-argument.md) | **(80 audit, since 76)** Its second suggestion rewrites `arr.map(fn, ctx)` to `arr.map(fn.bind(ctx))`. `Function.prototype.bind` is unavailable in SSJS (the prototype is sealed; ssjs-data offers a standalone helper instead). | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-computed-property-existence-check`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-computed-property-existence-check.md) | **(80 audit, since 76)** On plain objects (`key in map`, `map[key] !== undefined`) its suggestion is `Object.hasOwn(map, key)`, which does not exist in SSJS (verified live: `typeof` is `undefined`, the call throws). 80 skips Map/Set receivers but not plain objects. | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`dom-node-dataset`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/dom-node-dataset.md) | **(80 audit, since 76)** Autofix rewrites `el.hasAttribute('data-x')` to `Object.hasOwn(el.dataset, 'x')`, which throws in SSJS (`Object.hasOwn` does not exist; found by the live probe database). SSJS has no DOM, so the `setAttribute`/`removeAttribute` → `.dataset` fixes also bypass the methods of the user's own object. | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`no-useless-undefined`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-undefined.md) | **(80 audit, since 76)** Autofix drops trailing `undefined` arguments, e.g. `Platform.Function.Lookup("de", "v", "k", undefined)` → a 3-argument call. SFMC platform functions and Core methods are bound by argument count (see the arity catalog in ssjs-data), so removing the argument changes which overload runs or makes the call invalid. 80 narrows the variable-initializer branch but keeps the argument branch. | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-https`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-https.md) | **(80 audit, since 76)** Autofix rewrites every `http://` string, including XML namespace identifiers such as the SOAP namespace `http://exacttarget.com/wsdl/partnerAPI` used in hand-built SFMC SOAP envelopes. A namespace URI is an identifier, not a URL; changing it breaks the request (verified live: a SOAP Retrieve with the https namespace returns `OverallStatus` `Error` and no results). | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-literal-ascii`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-literal-ascii.md) | **(80 audit, new in 80)** Autofix unescapes `\x3C/script>` to `</script>` and `\x25%=…=%\x25` to `%%=…=%%`. SSJS runs inside `<script runat="server">` (CloudPages, and mcdev deploys `.ssjs` into such blocks), so the literal text closes the block early or is evaluated as AMPscript; the escapes are deliberate. | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-object-iterable-methods`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-object-iterable-methods.md) | **(80 audit, since 76)** Autofix rewrites `Object.keys(o).map(function (k) { return o[k]; })` to `Object.values(o)` (and to `Object.entries` with a destructured `[key, value]` parameter when the key is used). Both methods are unavailable in SSJS and destructuring is ES2015. | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-regexp-exec`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-regexp-exec.md) | **(80 audit, new in 80)** Autofix rewrites `str.match(re)` to `re.exec(str)`. In SSJS a no-match `match()` returns a truthy `[]` while `exec()` returns `null`, and `exec()` capture groups (`m[1]`…) are undefined — the fix changes behaviour of working code. | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-single-replace`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-single-replace.md) | **(80 audit, since 76)** Autofix merges chained single-character `.replace()` calls into native `String#replaceAll`, unavailable in CloudPage probes. 80 also fixes chains that contain comments. | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |
| [`prefer-url-search-parameters`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-url-search-parameters.md) | **(80 audit, since 76)** Fires on ordinary query-string splitting (`query.split("&")…`) and suggests `new URLSearchParams(...)`, which does not exist in SSJS (verified live: `URL` and `URLSearchParams` are `undefined`); 80 also reports the comment-containing cases. Same treatment as the diagnostic-only pressure of `prefer-includes-over-repeated-comparisons`. | [ECMAScript built-ins](https://ssjs.guide/ecmascript-builtins/) |

### Group B — introduce or require ES6+ syntax / ES-module / async constructs (25)

| Rule | Why it breaks SSJS | SFMC evidence |
|---|---|---|
| [`no-for-loop`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-for-loop.md) | Autofix introduces `for...of` and `const`. The v76 visitor is inert under strict ES5 parsing because it needs block scopes; the same ES5 source becomes reachable with ES2015 parsing | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-default-parameters`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-default-parameters.md) | Editor suggestion replaces parameter reassignment with ES6 default-parameter syntax; reachable under ES5 input parsing | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`require-array-sort-compare`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-array-sort-compare.md) | Both numeric and string comparator suggestions introduce arrow functions even under ES5 parsing | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-optional-catch-binding`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-optional-catch-binding.md) | Pushes `catch {}` (ES2019) — may not parse on ES3 | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-module`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-module.md) | Pushes ES modules — unsupported | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-node-protocol`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-node-protocol.md) | Pushes `node:` imports — no module system | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-top-level-await`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-top-level-await.md) | Pushes top-level `await` — async unsupported | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-export-from`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-export-from.md) | Pushes `export … from` — ES modules | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`logical-assignment-operators`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/logical-assignment-operators.md) | **(80 audit, since 76)** Autofix turns `x = x \|\| y` into ES2021 `x \|\|= y` (also `&&=`), which the ES5 engine cannot parse. The rule does not check ecmaVersion; `eslint --fix` writes the broken file. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-accidental-bitwise-operator`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-accidental-bitwise-operator.md) | **(80 audit, since 76)** For `x \|= ""` its suggestion is the ES2021 `\|\|=` operator, which the ES5 engine cannot parse. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-array-callback-reference`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-callback-reference.md) | **(80 audit, since 76)** Every suggestion wraps the callback in an arrow function (`.map((element) => format(element))`), ES2015 syntax, even under ES5 parsing — same pattern as `require-array-sort-compare`. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-array-sort-for-min-max`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-sort-for-min-max.md) | **(80 audit, since 76)** Editor suggestion replaces `arr.sort(...)[0]` with spread `Math.min(...arr)`, ES2015 syntax. 80 also suggests it when comments are present. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-boolean-sort-comparator`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-boolean-sort-comparator.md) | **(80 audit, since 76)** Its suggestion replaces a boolean-returning comparator with the arrow function `(a, b) => a - b`, ES2015 syntax. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-immediate-mutation`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-immediate-mutation.md) | **(80 audit, since 76)** Autofix folds `var o = {}; o["a"] = 1;` into an ES2015 computed key `{ ["a"]: 1 }`, which the ES5 engine cannot parse. 80 adds declaration+assignment merging and `checkCollections` (default on), widening the rule. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-xor-as-exponentiation`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-xor-as-exponentiation.md) | **(80 audit, since 76)** Its only suggestion replaces `^` with the ES2016 `**` operator, which the ES5 engine cannot parse; the diagnostic pushes toward that syntax. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`numeric-separators-style`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/numeric-separators-style.md) | **(80 audit, since 76)** Autofix inserts ES2021 numeric separators (`1133955` → `1_133_955`, `0xFFFFFF` → `0xFF_FF_FF`), which the ES5 engine cannot parse. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-escaped-irregular-whitespace`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-escaped-irregular-whitespace.md) | **(80 audit, new in 80)** Autofix always writes ES2015 code-point escapes (`\u{A0}`, `\u{FEFF}`) regardless of ecmaVersion; the fixed file no longer parses as ES5. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-logical-operator-over-ternary`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-logical-operator-over-ternary.md) | **(80 audit, since 76)** Editor suggestions emit ES2020 `??` (and `?.`) for plain ES5 ternaries such as `value ? value : "none"`; 80 adds more cases. Not ES5 syntax. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-simple-sort-comparator`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-simple-sort-comparator.md) | **(80 audit, since 76)** Its suggestion replaces an if/return comparator with the arrow function `(a, b) => a - b`, ES2015 syntax. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-unicode-code-point-escapes`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-unicode-code-point-escapes.md) | **(80 audit, since 76)** Autofix rewrites `\u00e9` to ES2015 code-point escape `\u{E9}` (and regex escapes with the `u` flag); not ES5 syntax. 80 skips only printable-ASCII and short escapes. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-useless-concat`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-concat.md) | **(later finding, 76 and 80)** Autofix joins string literals and writes control characters (other than short escapes such as `\n`), DEL and U+2028/U+2029 in the result as ES2015 `\u{…}` escapes, e.g. `"a" + "b\x1b"` → `'ab\u{1b}'`. The engine cannot parse them. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`better-dom-traversing`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/better-dom-traversing.md) | **(later finding, 76 and 80)** Its suggestion merges chained `querySelector` calls into one selector string and writes control characters (other than short escapes such as `\n`), DEL and U+2028/U+2029 as ES2015 `\u{…}` escapes, e.g. `el.querySelector("a\x1b").querySelector("b\x1b")` → `el.querySelector(":scope a\u{1b} b\u{1b}")`. The engine cannot parse them. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-invalid-dom-token`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-dom-token.md) | **(later finding, new in 80)** Its suggestion splits a `classList` token string into separate string arguments and writes control characters (other than short escapes such as `\n`), DEL and U+2028/U+2029 as ES2015 `\u{…}` escapes, e.g. `el.classList.add("a\x1b b")` → `el.classList.add('a\u{1b}', 'b')`. The engine cannot parse them. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`no-invalid-style-set-property`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-style-set-property.md) | **(later finding, new in 80)** Its suggestion moves `!important` out of a `style.setProperty` value into a third argument and writes control characters (other than short escapes such as `\n`), DEL and U+2028/U+2029 as ES2015 `\u{…}` escapes, e.g. `"red\x1b !important"` → `'red\u{1b}', 'important'`. The engine cannot parse them. | [Engine limitations](https://ssjs.guide/engine-limitations/) |
| [`prefer-keyboard-event-key`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-keyboard-event-key.md) | **(later finding, 76 only)** In unicorn 76 its autofix turns key codes of control characters into `key` comparisons written as ES2015 `\u{…}` escapes, e.g. `e.keyCode === 127` → `e.key === '\u{7f}'`. Unicorn 80 wrote none for key codes 0–255, but the override protects both versions. | [Engine limitations](https://ssjs.guide/engine-limitations/) |

> **Regex caution:** Availability of `RegExp#test` does not establish equivalence with `.match()` or `.search()`. Recorded SSJS no-match arrays, zero-result search behavior and conflicting global-regex state evidence must be checked against the actual transformation predicate.

---

## Unicorn 76 → 80 audit (2026-11-29)

Every rule in v80's recommended set was compared with v76: the rule source and the shared helpers it imports, its meta (fixable, suggestions, schema, defaults), and the release notes for 77.0.0–80.0.0. A differential lint harness then ran v76 and v80 over ES5 SSJS — the plugin's fixtures, the ssjs.guide examples, mcdev-ssjs-validation scripts and targeted inputs for every fix and suggestion branch reachable from ES5 — and re-parsed every fix and suggestion result as ES5. Built-in availability was taken from ssjs-data, not from general JavaScript knowledge.

| Classification | Rules | Verdict |
|---|---|---|
| Unchanged for JavaScript (refactor, non-JS languages, TypeScript or ES2015+-gated paths) | 123 | active |
| Changed, still safe (ES5-reachable output stays ES5, no new built-ins) | 111 | active |
| Changed for the worse — the unsafe output existed in 76 and 80 reaches more code | 4 | **off** |
| Unchanged but unsafe — already emitted the same unsafe output in 76 (missed by the 76 audit) | 16 | **off** |
| New in 80's recommended set | 26 | 3 off, 23 active |
| Already off since 76 | 60 | off |
| Removed from the recommended set | 1 (`no-async-promise-finally`) | — |

These counts are from 2026-11-29. On 2026-12-02 five of the rules counted active here were turned off for SSJS because their fixes or suggestions write `\u{…}` escapes (Section 2): from "Changed, still safe" `no-useless-concat`, `better-dom-traversing` and `prefer-keyboard-event-key`, and from "New in 80" `no-invalid-dom-token` and `no-invalid-style-set-property`. The 80 verdict of `prefer-keyboard-event-key` stays active; it is off because of its 76 autofix.

- **Changed for the worse:** `no-array-sort-for-min-max`, `no-immediate-mutation`, `prefer-single-replace`, `prefer-url-search-parameters`. Their v76 fixes or suggestions already emitted `replaceAll`, spread, computed keys or `URLSearchParams`; v80 now also reports and fixes code that contains comments, and `no-immediate-mutation` merges declarations with the following assignment.
- **Unsafe since 76:** `consistent-date-clone`, `dom-node-dataset`, `logical-assignment-operators`, `no-accidental-bitwise-operator`, `no-array-callback-reference`, `no-array-method-this-argument`, `no-boolean-sort-comparator`, `no-computed-property-existence-check`, `no-useless-undefined`, `no-xor-as-exponentiation`, `numeric-separators-style`, `prefer-https`, `prefer-logical-operator-over-ternary`, `prefer-object-iterable-methods`, `prefer-simple-sort-comparator`, `prefer-unicode-code-point-escapes`. Several are autofixes, so `eslint --fix` on a `.ssjs` file wrote code such as `value ||= "none"` or `1_133_955` that the engine cannot parse — also with unicorn 76.
- **New and off:** `prefer-escaped-irregular-whitespace`, `prefer-literal-ascii`, `prefer-regexp-exec`.
- **New and active:** most new rules target browser, DOM, Fetch, Intl, Temporal, URL or Promise APIs that SSJS does not have, or need ES2015+ input. `no-leading-empty-lines` does not fire on blocks extracted from HTML. `no-asterisk-prefix-in-documentation-comments` only reformats JSDoc; turn it off yourself if you keep starred JSDoc.
- **Changed and still active, worth knowing:** since v79, type-aware rules trust JSDoc `@type`/`@param`/`@returns`, so `no-unnecessary-boolean-comparison` autofixes `ok === true` to `ok` when `ok` is annotated as boolean — annotate Platform results that are the strings `"true"`/`"false"` as strings. `text-encoding-identifier-case` suggests `"utf8"` for `"UTF-8"`; do not accept that for SFMC charset arguments.
- **`no-new-array`** became safer in v80 (diagnostic only for the inferred-length case) but stays off: v76 still autofixes to `Array.from` and the v80 message points to it.

---

## Section 3 — Active rules, including conditional cases (252)

These recommended rules are **not** disabled by the override config. Active is a policy classification, not proof that every transformation is safe in SFMC. Modern-syntax-gated paths may be inert under strict ES5 parsing; DOM, Node.js, TypeScript and custom/polyfilled-object paths require their own environment contracts. Each links to its official Unicorn documentation. See the evidence qualifications below before accepting generated changes.

<!-- BEGIN ACTIVE-LIST -->
- [catch-error-name](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/catch-error-name.md)
- [class-reference-in-static-methods](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/class-reference-in-static-methods.md)
- [consistent-assert](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-assert.md)
- [consistent-boolean-name](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-boolean-name.md)
- [consistent-class-member-order](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-class-member-order.md)
- [consistent-compound-words](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-compound-words.md)
- [consistent-conditional-object-spread](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-conditional-object-spread.md)
- [consistent-empty-array-spread](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-empty-array-spread.md)
- [consistent-existence-index-check](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-existence-index-check.md)
- [consistent-export-decorator-position](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-export-decorator-position.md)
- [consistent-function-scoping](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-function-scoping.md)
- [consistent-json-file-read](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-json-file-read.md)
- [consistent-optional-chaining](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-optional-chaining.md)
- [consistent-template-literal-escape](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-template-literal-escape.md)
- [consistent-tuple-labels](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-tuple-labels.md)
- [default-export-style](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/default-export-style.md)
- [empty-brace-spaces](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/empty-brace-spaces.md)
- [error-message](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/error-message.md)
- [escape-case](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/escape-case.md)
- [expiring-todo-comments](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/expiring-todo-comments.md)
- [explicit-length-check](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/explicit-length-check.md)
- [explicit-timer-delay](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/explicit-timer-delay.md)
- [filename-case](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/filename-case.md)
- [import-style](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/import-style.md)
- [isolated-functions](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/isolated-functions.md)
- [max-nested-calls](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/max-nested-calls.md)
- [name-replacements](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/name-replacements.md)
- [new-for-builtins](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/new-for-builtins.md)
- [no-abusive-eslint-disable](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-abusive-eslint-disable.md)
- [no-accessor-recursion](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-accessor-recursion.md)
- [no-anonymous-default-export](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-anonymous-default-export.md)
- [no-array-concat-in-loop](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-concat-in-loop.md)
- [no-array-fill-with-reference-type](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-fill-with-reference-type.md)
- [no-array-from-fill](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-from-fill.md)
- [no-array-reduce](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-reduce.md)
- [no-asterisk-prefix-in-documentation-comments](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-asterisk-prefix-in-documentation-comments.md)
- [no-async-iterator-callback](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-async-iterator-callback.md)
- [no-await-expression-member](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-await-expression-member.md)
- [no-await-in-promise-methods](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-await-in-promise-methods.md)
- [no-blob-to-file](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-blob-to-file.md)
- [no-break-in-nested-loop](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-break-in-nested-loop.md)
- [no-canvas-to-image](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-canvas-to-image.md)
- [no-chained-comparison](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-chained-comparison.md)
- [no-collection-bracket-access](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-collection-bracket-access.md)
- [no-conflicting-constraints](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-conflicting-constraints.md)
- [no-confusing-array-splice](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-confusing-array-splice.md)
- [no-confusing-array-with](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-confusing-array-with.md)
- [no-console-spaces](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-console-spaces.md)
- [no-constant-zero-expression](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-constant-zero-expression.md)
- [no-declarations-before-early-exit](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-declarations-before-early-exit.md)
- [no-document-cookie](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-document-cookie.md)
- [no-double-comparison](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-double-comparison.md)
- [no-duplicate-if-branches](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-duplicate-if-branches.md)
- [no-duplicate-logical-operands](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-duplicate-logical-operands.md)
- [no-duplicate-loops](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-duplicate-loops.md)
- [no-duplicate-set-values](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-duplicate-set-values.md)
- [no-empty-file](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-empty-file.md)
- [no-error-property-assignment](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-error-property-assignment.md)
- [no-exports-in-scripts](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-exports-in-scripts.md)
- [no-global-object-property-assignment](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-global-object-property-assignment.md)
- [no-incomplete-accessor-override](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-incomplete-accessor-override.md)
- [no-incorrect-query-selector](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-incorrect-query-selector.md)
- [no-incorrect-template-string-interpolation](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-incorrect-template-string-interpolation.md)
- [no-ineffective-csp-directives](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-ineffective-csp-directives.md)
- [no-invalid-argument-count](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-argument-count.md)
- [no-invalid-boolean-attribute-value](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-boolean-attribute-value.md)
- [no-invalid-character-comparison](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-character-comparison.md)
- [no-invalid-fetch-options](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-fetch-options.md)
- [no-invalid-integrity](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-integrity.md)
- [no-invalid-intl-options](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-intl-options.md)
- [no-invalid-property-descriptor](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-property-descriptor.md)
- [no-invalid-remove-event-listener](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-remove-event-listener.md)
- [no-invalid-response-options](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-response-options.md)
- [no-invalid-temporal-arithmetic](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-temporal-arithmetic.md)
- [no-invalid-url-protocol-comparison](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-url-protocol-comparison.md)
- [no-invalid-well-known-symbol-methods](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-well-known-symbol-methods.md)
- [no-late-current-target-access](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-late-current-target-access.md)
- [no-late-event-control](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-late-event-control.md)
- [no-leading-empty-lines](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-leading-empty-lines.md)
- [no-lonely-if](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-lonely-if.md)
- [no-loop-iterable-mutation](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-loop-iterable-mutation.md)
- [no-magic-array-flat-depth](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-magic-array-flat-depth.md)
- [no-mismatched-map-key](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-mismatched-map-key.md)
- [no-misrefactored-assignment](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-misrefactored-assignment.md)
- [no-multiple-promise-resolver-calls](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-multiple-promise-resolver-calls.md)
- [no-named-default](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-named-default.md)
- [no-negated-array-predicate](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-negated-array-predicate.md)
- [no-negated-comparison](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-negated-comparison.md)
- [no-negated-condition](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-negated-condition.md)
- [no-negation-in-equality-check](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-negation-in-equality-check.md)
- [no-nested-ternary](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-nested-ternary.md)
- [no-new-buffer](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-new-buffer.md)
- [no-non-function-verb-prefix](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-non-function-verb-prefix.md)
- [no-nonstandard-builtin-properties](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-nonstandard-builtin-properties.md)
- [no-null](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-null.md)
- [no-object-as-default-parameter](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-object-as-default-parameter.md)
- [no-object-methods-with-collections](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-object-methods-with-collections.md)
- [no-optional-chaining-on-undeclared-variable](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-optional-chaining-on-undeclared-variable.md)
- [no-prevent-default-in-passive-listener](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-prevent-default-in-passive-listener.md)
- [no-process-exit](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-process-exit.md)
- [no-return-array-push](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-return-array-push.md)
- [no-selector-as-dom-name](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-selector-as-dom-name.md)
- [no-shorthand-property-overrides](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-shorthand-property-overrides.md)
- [no-single-promise-in-promise-methods](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-single-promise-in-promise-methods.md)
- [no-static-only-class](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-static-only-class.md)
- [no-subtraction-comparison](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-subtraction-comparison.md)
- [no-thenable](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-thenable.md)
- [no-this-assignment](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-this-assignment.md)
- [no-this-outside-of-class](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-this-outside-of-class.md)
- [no-top-level-assignment-in-function](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-top-level-assignment-in-function.md)
- [no-top-level-side-effects](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-top-level-side-effects.md)
- [no-transition-all](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-transition-all.md)
- [no-typeof-undefined](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-typeof-undefined.md)
- [no-uncalled-method](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-uncalled-method.md)
- [no-undeclared-class-members](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-undeclared-class-members.md)
- [no-unnecessary-array-flat-depth](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-array-flat-depth.md)
- [no-unnecessary-array-flat-map](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-array-flat-map.md)
- [no-unnecessary-await](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-await.md)
- [no-unnecessary-boolean-comparison](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-boolean-comparison.md)
- [no-unnecessary-fetch-options](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-fetch-options.md)
- [no-unnecessary-global-this](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-global-this.md)
- [no-unnecessary-nested-ternary](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-nested-ternary.md)
- [no-unnecessary-parameters](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-parameters.md)
- [no-unnecessary-polyfills](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-polyfills.md)
- [no-unnecessary-slice-end](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-slice-end.md)
- [no-unnecessary-string-trim](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-string-trim.md)
- [no-unreadable-array-destructuring](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unreadable-array-destructuring.md)
- [no-unreadable-for-of-expression](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unreadable-for-of-expression.md)
- [no-unreadable-iife](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unreadable-iife.md)
- [no-unreadable-object-destructuring](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unreadable-object-destructuring.md)
- [no-unsafe-buffer-conversion](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unsafe-buffer-conversion.md)
- [no-unsafe-json-serialization](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unsafe-json-serialization.md)
- [no-unsafe-promise-all-settled-values](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unsafe-promise-all-settled-values.md)
- [no-unsafe-property-key](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unsafe-property-key.md)
- [no-unsafe-sqlite-interpolation](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unsafe-sqlite-interpolation.md)
- [no-unsafe-string-replacement](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unsafe-string-replacement.md)
- [no-unused-builtin-method-return](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unused-builtin-method-return.md)
- [no-unused-iterator-helper](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unused-iterator-helper.md)
- [no-url-in-search-params](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-url-in-search-params.md)
- [no-useless-boolean-cast](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-boolean-cast.md)
- [no-useless-collection-argument](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-collection-argument.md)
- [no-useless-compound-assignment](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-compound-assignment.md)
- [no-useless-continue](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-continue.md)
- [no-useless-delete-check](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-delete-check.md)
- [no-useless-else](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-else.md)
- [no-useless-error-capture-stack-trace](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-error-capture-stack-trace.md)
- [no-useless-fallback-in-spread](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-fallback-in-spread.md)
- [no-useless-iterator-to-array](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-iterator-to-array.md)
- [no-useless-length-check](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-length-check.md)
- [no-useless-logical-operand](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-logical-operand.md)
- [no-useless-override](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-override.md)
- [no-useless-promise-resolve-reject](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-promise-resolve-reject.md)
- [no-useless-re-export](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-re-export.md)
- [no-useless-recursion](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-recursion.md)
- [no-useless-set-construction](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-set-construction.md)
- [no-useless-spread](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-spread.md)
- [no-useless-switch-case](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-switch-case.md)
- [no-useless-template-literals](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-template-literals.md)
- [no-using-resource-escape](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-using-resource-escape.md)
- [no-zero-fractions](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-zero-fractions.md)
- [number-literal-case](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/number-literal-case.md)
- [operator-assignment](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/operator-assignment.md)
- [prefer-abort-signal-any](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-abort-signal-any.md)
- [prefer-abort-signal-timeout](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-abort-signal-timeout.md)
- [prefer-add-event-listener](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-add-event-listener.md)
- [prefer-add-event-listener-options](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-add-event-listener-options.md)
- [prefer-aggregate-error](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-aggregate-error.md)
- [prefer-array-from-map](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-from-map.md)
- [prefer-array-from-range](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-from-range.md)
- [prefer-array-iterable-methods](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-iterable-methods.md)
- [prefer-array-slice](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-slice.md)
- [prefer-await](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-await.md)
- [prefer-bigint-literals](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-bigint-literals.md)
- [prefer-blob-reading-methods](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-blob-reading-methods.md)
- [prefer-block-statement-over-iife](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-block-statement-over-iife.md)
- [prefer-boolean-return](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-boolean-return.md)
- [prefer-class-fields](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-class-fields.md)
- [prefer-classlist-toggle](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-classlist-toggle.md)
- [prefer-combined-guards](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-combined-guards.md)
- [prefer-continue](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-continue.md)
- [prefer-direct-iteration](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-direct-iteration.md)
- [prefer-dom-node-append](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-dom-node-append.md)
- [prefer-dom-node-html-methods](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-dom-node-html-methods.md)
- [prefer-dom-node-remove](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-dom-node-remove.md)
- [prefer-dom-node-replace-children](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-dom-node-replace-children.md)
- [prefer-dom-node-text-content](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-dom-node-text-content.md)
- [prefer-early-return](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-early-return.md)
- [prefer-else-if](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-else-if.md)
- [prefer-event-target](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-event-target.md)
- [prefer-flat-math-min-max](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-flat-math-min-max.md)
- [prefer-get-or-insert-computed](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-get-or-insert-computed.md)
- [prefer-global-number-constants](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-global-number-constants.md)
- [prefer-global-this](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-global-this.md)
- [prefer-has-check](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-has-check.md)
- [prefer-hoisting-branch-code](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-hoisting-branch-code.md)
- [prefer-identifier-import-export-specifiers](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-identifier-import-export-specifiers.md)
- [prefer-iterable-in-constructor](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-iterable-in-constructor.md)
- [prefer-iterator-to-array](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-iterator-to-array.md)
- [prefer-iterator-to-array-at-end](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-iterator-to-array-at-end.md)
- [prefer-location-assign](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-location-assign.md)
- [prefer-math-abs](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-math-abs.md)
- [prefer-math-constants](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-math-constants.md)
- [prefer-math-min-max](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-math-min-max.md)
- [prefer-minimal-ternary](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-minimal-ternary.md)
- [prefer-modern-dom-apis](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-modern-dom-apis.md)
- [prefer-object-destructuring-defaults](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-object-destructuring-defaults.md)
- [prefer-observer-apis](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-observer-apis.md)
- [prefer-options-parameter](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-options-parameter.md)
- [prefer-path2d](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-path2d.md)
- [prefer-private-class-fields](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-private-class-fields.md)
- [prefer-promise-static-methods](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-promise-static-methods.md)
- [prefer-promise-try](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-promise-try.md)
- [prefer-promise-with-resolvers](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-promise-with-resolvers.md)
- [prefer-prototype-methods](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-prototype-methods.md)
- [prefer-query-selector](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-query-selector.md)
- [prefer-queue-microtask](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-queue-microtask.md)
- [prefer-response-static-json](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-response-static-json.md)
- [prefer-scoped-selector](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-scoped-selector.md)
- [prefer-short-escape-sequences](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-short-escape-sequences.md)
- [prefer-simple-condition-first](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-simple-condition-first.md)
- [prefer-simplified-conditions](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-simplified-conditions.md)
- [prefer-single-array-predicate](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-single-array-predicate.md)
- [prefer-single-call](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-single-call.md)
- [prefer-single-object-destructuring](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-single-object-destructuring.md)
- [prefer-smaller-scope](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-smaller-scope.md)
- [prefer-split-limit](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-split-limit.md)
- [prefer-switch](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-switch.md)
- [prefer-ternary](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-ternary.md)
- [prefer-then-catch](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-then-catch.md)
- [prefer-toggle-attribute](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-toggle-attribute.md)
- [prefer-type-error](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-type-error.md)
- [prefer-type-literal-last](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-type-literal-last.md)
- [prefer-unary-minus](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-unary-minus.md)
- [prefer-url-can-parse](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-url-can-parse.md)
- [prefer-url-href](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-url-href.md)
- [prefer-while-loop-condition](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-while-loop-condition.md)
- [relative-url-style](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/relative-url-style.md)
- [require-array-join-separator](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-array-join-separator.md)
- [require-css-escape](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-css-escape.md)
- [require-module-attributes](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-module-attributes.md)
- [require-module-specifiers](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-module-specifiers.md)
- [require-number-to-fixed-digits-argument](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-number-to-fixed-digits-argument.md)
- [require-passive-events](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-passive-events.md)
- [require-proxy-trap-boolean-return](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-proxy-trap-boolean-return.md)
- [require-spread-parentheses](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-spread-parentheses.md)
- [require-text-decoder-streaming](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-text-decoder-streaming.md)
- [single-line-block-comment-style](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/single-line-block-comment-style.md)
- [switch-case-braces](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/switch-case-braces.md)
- [switch-case-break-position](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/switch-case-break-position.md)
- [template-indent](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/template-indent.md)
- [text-encoding-identifier-case](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/text-encoding-identifier-case.md)
- [throw-new-error](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/throw-new-error.md)
<!-- END ACTIVE-LIST -->

**Reactivated, with bounded evidence:** `require-array-join-separator` adds an explicit comma separator, which recorded SSJS supports. `prefer-global-number-constants` replaces Number properties with globals: positive-infinity and NaN fixes have focused coverage, including shadowing guards. Its negative-infinity property branch is diagnostic-only; recorded sign differences mean accepting that diagnostic remains conditional, not a blanket constant-equivalence clearance.

The HTML processor has `supportsAutofix: false`: diagnostics remain, while fixes and editor suggestions are stripped. Standalone upstream tests establish the generated outputs; suppression tests cover both public overrides and ordinary `.js`/`.mjs` non-leakage.

---

## Section 4 — Rules outside the recommended set

Unicorn's recommended preset does not enable these rules, so they run only if you turn them on yourself. They were audited on 2026-12-01. `sfmc.unicornSsjs(unicorn)` keeps your setting for the 24 non-recommended rules of unicorn 80 marked `active` and turns off the rules marked `off` or `not-applicable`. The older override configs do not cover this section: if you use them, do not enable a rule marked `off` for SSJS files.

- **active:** no fix, suggestion or report was found that leads ES5 code to something SSJS cannot run. Many of these rules are inert on ES5 code.
- **off:** a fix, suggestion or report leads to code SSJS cannot run. This includes rules that only do so with certain options, because `unicornSsjs()` does not look at your options.
- **not-applicable:** the rule does not support JavaScript in that version. ESLint rejects a config that enables it for a JavaScript file.
- **absent:** that version does not have the rule.

Where the unicorn 80 rule documentation has usable samples, those samples and the fixes and suggestions the rules write for them were run live on an Engagement CloudPage, before Core loading and with Core 1.1.5. Every rule that supports JavaScript was also checked in its source and with ES5 snippets, in both versions. Unicorn 76 had no separate live run. For `comment-content`, the replacement text can come from your own options and is not checked.

<!-- BEGIN NON-RECOMMENDED -->
| Rule | unicorn 80 | unicorn 76 | Why |
|---|---|---|---|
| [`comma-spacing`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/comma-spacing.md) | not-applicable | absent | Does not support JavaScript (languages: json, soml). |
| [`comment-content`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/comment-content.md) | active | active | Only rewrites comment text. The replacement text comes from its defaults or your own options. |
| [`consistent-arrow-return-style`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/consistent-arrow-return-style.md) | active | active | Inert on ES5 code: it only checks arrow functions. |
| [`consistent-destructuring`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/consistent-destructuring.md) | active | active | Inert on ES5 code: it only acts when the object was already destructured. |
| [`consistent-function-style`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/consistent-function-style.md) | off | off | Reports nothing by default. With an option such as `{callbacks: "arrow-function"}` it suggests `(x) => {…}` for an ES5 callback, and the `arrow-function` and `method` styles ask for syntax the engine cannot parse. |
| [`custom-error-definition`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/custom-error-definition.md) | active | active | Inert on ES5 code: it only checks classes. |
| [`id-match`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/id-match.md) | active | active | Report-only check of identifier names against your own pattern. |
| [`indent`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/indent.md) | not-applicable | absent | Does not support JavaScript (languages: css, json). |
| [`iteration-fallback-style`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/iteration-fallback-style.md) | active | active | On ES5 code it only reports `for…in` loops. Both styles, an `if` guard and an `\|\| {}` fallback, are ES3. Its documentation pairs truthiness guards with `\|\|` and `source != null` guards with `??`; `??` is ES2020, so use `\|\|` or an `if` guard. Its autofix is limited to `for…of`, which ES5 code cannot contain. |
| [`key-name-casing`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/key-name-casing.md) | not-applicable | absent | Does not support JavaScript (languages: json, soml, yml, toml). |
| [`no-array-front-mutation`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-array-front-mutation.md) | active | active | Report-only. `shift()` and `unshift()` work in SSJS, and an index cursor, one of the documented alternatives, is ES3. The documentation also shows `for…of` and an imported queue, which SSJS cannot run; the rule never writes them. |
| [`no-asterisk-prefix-in-documentation-comments`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-asterisk-prefix-in-documentation-comments.md) | active | active | Only changes whitespace and asterisks inside documentation comments. Recommended in 80 (see Section 3). |
| [`no-async-promise-finally`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-async-promise-finally.md) | active | active | Inert on ES5 code: it only reports async callbacks. The `promise.finally(…)` line in its documentation is a syntax error in SSJS, but the rule never writes it. Recommended in 76. |
| [`no-barrel-files`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-barrel-files.md) | active | active | Inert on ES5 code: it only checks ES module exports. |
| [`no-deprecated-css-features`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/no-deprecated-css-features.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`no-duplicate-css-selectors`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/no-duplicate-css-selectors.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`no-duplicate-font-family-names`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/no-duplicate-font-family-names.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`no-empty-link-text`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-empty-link-text.md) | not-applicable | absent | Does not support JavaScript (languages: markdown). |
| [`no-invalid-file-input-accept`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-invalid-file-input-accept.md) | active | active | Inert on ES5 code: in JavaScript it only checks JSX. |
| [`no-invalid-media-features`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/no-invalid-media-features.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`no-javascript-url`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-javascript-url.md) | not-applicable | absent | Does not support JavaScript (languages: markdown). |
| [`no-keyword-prefix`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-keyword-prefix.md) | active | active | Report-only naming check; renaming an identifier is ES3. |
| [`no-loss-of-precision`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-loss-of-precision.md) | not-applicable | absent | Does not support JavaScript (languages: css, json, toml, soml). |
| [`no-manually-wrapped-comments`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-manually-wrapped-comments.md) | active | active | Only joins lines of comments. |
| [`no-missing-local-resource`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-missing-local-resource.md) | active | active | Inert on ES5 code: in 80, its only JavaScript check is for `new URL(…, import.meta.url)`; 76 has no JavaScript check. |
| [`no-nesting-with-mixed-specificity`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/no-nesting-with-mixed-specificity.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`no-redundant-nested-style-rules`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/no-redundant-nested-style-rules.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`no-repeated-call-wrappers`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-repeated-call-wrappers.md) | active | absent | Report-only. Moving the wrapper into the function adds no new syntax or built-in. |
| [`no-unknown-css-annotations`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/no-unknown-css-annotations.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`no-unknown-pseudo-selectors`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/no-unknown-pseudo-selectors.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`no-unnecessary-default-arguments`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-unnecessary-default-arguments.md) | active | absent | Inert on ES5 code: it needs parameter or destructuring defaults. |
| [`no-unreadable-new-expression`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-unreadable-new-expression.md) | active | active | Report-only. Splitting the expression into separate statements is ES3. |
| [`no-unsafe-dom-html`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-unsafe-dom-html.md) | active | active | Report-only check of browser DOM calls such as `innerHTML` and never writes code. As with the other DOM rules, it has nothing useful to check in SSJS; its advice, such as `setHTML()`, is for browsers. |
| [`no-unscoped-css-nesting-selector`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/no-unscoped-css-nesting-selector.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`no-unused-properties`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/no-unused-properties.md) | active | active | Report-only. Removing an unused property adds no new syntax or built-in. |
| [`prefer-dispose`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-dispose.md) | active | active | Inert on ES5 code: it only acts on resources declared with `const` or `let`. |
| [`prefer-error-is-error`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-error-is-error.md) | off | off | Autofix turns `x instanceof Error` and the `Object.prototype.toString` check into `Error.isError(x)`, which does not exist in SSJS. |
| [`prefer-explicit-viewport-units`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/prefer-explicit-viewport-units.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`prefer-import-meta-properties`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-import-meta-properties.md) | active | active | Inert on ES5 code: it only checks code that uses `import.meta`. |
| [`prefer-iterator-concat`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-iterator-concat.md) | active | active | Inert on ES5 code: it only checks arrays built from spread elements. |
| [`prefer-json-import`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-json-import.md) | active | active | Inert on ES5 code: it only runs on ES modules, and SSJS is linted as a script. |
| [`prefer-media-feature-range-syntax`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v76.0.0/docs/rules/prefer-media-feature-range-syntax.md) | absent | not-applicable | Does not support JavaScript (languages: css). |
| [`prefer-regexp-escape`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-regexp-escape.md) | off | off | Replaces a hand-written regular expression escape with `RegExp.escape(string)`, which does not exist in SSJS. |
| [`prefer-short-arrow-method`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-short-arrow-method.md) | active | active | Inert on ES5 code: it only checks shorthand methods. |
| [`prefer-temporal`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-temporal.md) | off | off | Suggests `Temporal.Now.*` for `new Date()`, autofixes `Date.now()` when `checkDateNow` is set, and asks for Temporal in place of other `Date` calls. `Temporal` does not exist in SSJS. |
| [`prefer-uint8array-base64`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-uint8array-base64.md) | off | off | Fixes and suggestions use `Uint8Array.fromBase64()` and `toBase64()`, which do not exist in SSJS. |
| [`prefer-uint8array-hex`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/prefer-uint8array-hex.md) | off | off | Fixes and suggestions use `Uint8Array.fromHex()` and `toHex()`, which do not exist in SSJS. The probe of `buffer.toHex()` ran only because its generated fixture supplies `toHex`. |
| [`require-frontmatter-fields`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/require-frontmatter-fields.md) | not-applicable | active | Does not support JavaScript in 80. In 76 it does, but it only checks YAML frontmatter. |
| [`require-post-message-target-origin`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/require-post-message-target-origin.md) | off | off | For any one-argument `x.postMessage(data)` call it suggests adding `self.location.origin`, `x.location.origin` or `"*"`. SSJS has no browser `self` or `window`, and the method is not the browser one, so the extra argument changes its call. The probe samples ran only because their fixtures supply those objects. |
| [`string-content`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/string-content.md) | off | off | Reports nothing without options. With `patterns`, its fix or suggestion rewrites the whole string literal and writes control characters (other than short escapes such as `\n`), DEL, U+2028/U+2029 and lone surrogates as ES2015 `\u{…}` escapes, even when the replacement text is plain. The engine cannot parse them. |
| [`try-complexity`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/v80.0.0/docs/rules/try-complexity.md) | active | active | Report-only limit on decisions inside a `try` block. Moving code out of the block adds no new syntax or built-in. |
<!-- END NON-RECOMMENDED -->
