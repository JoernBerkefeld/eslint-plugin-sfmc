# eslint-plugin-sfmc

<img src="https://raw.githubusercontent.com/JoernBerkefeld/eslint-plugin-sfmc/main/images/eslint-plugin-sfmc-256.png" alt="eslint-plugin-sfmc logo" width="128" height="128">

Unified ESLint plugin for **Salesforce Marketing Cloud** — linting rules for both **AMPscript** and **Server-Side JavaScript (SSJS)**.

## Installation

```bash
npm install eslint-plugin-sfmc --save-dev
```

Requires ESLint **10.0.0+** (flat config) and Node.js **22+**. The ESLint minimum is a breaking requirement change; all 12 public configuration shapes remain unchanged (six objects and six multi-config arrays). Optional composition with `eslint-plugin-unicorn@76` or `@80` requires ESLint **10.4.0+**, matching their upstream peer range (unicorn 80 also needs Node.js **22.13+**); the base SFMC plugin and its non-Unicorn configs remain supported from ESLint 10.0.0.

## Quick Start

```js
// eslint.config.js
import sfmc from 'eslint-plugin-sfmc';

export default [
  // Lint standalone .ampscript/.amp and .ssjs files
  ...sfmc.configs.recommended,

  // Lint AMPscript + SSJS embedded in .html files
  ...sfmc.configs.embedded,
];
```

## Run it on every pull request

Your Git server can run `npx eslint .` for every pull request and block the merge if it finds an error. These guides explain it step by step, including the access rights you need and what to ask your administrator for:

- [Start here: prepare the project](https://github.com/JoernBerkefeld/eslint-plugin-mcdev/blob/main/docs/ci/README.md)
- [GitHub](https://github.com/JoernBerkefeld/eslint-plugin-mcdev/blob/main/docs/ci/github.md)
- [GitLab](https://github.com/JoernBerkefeld/eslint-plugin-mcdev/blob/main/docs/ci/gitlab.md)
- [Bitbucket](https://github.com/JoernBerkefeld/eslint-plugin-mcdev/blob/main/docs/ci/bitbucket.md)
- [Jenkins, Azure Pipelines and other CI servers](https://github.com/JoernBerkefeld/eslint-plugin-mcdev/blob/main/docs/ci/jenkins.md)

They set up this plugin together with [`eslint-plugin-mcdev`](https://www.npmjs.com/package/eslint-plugin-mcdev), which checks the metadata of [mcdev](https://github.com/Accenture/sfmc-devtools) projects. Without mcdev, follow [this short section](https://github.com/JoernBerkefeld/eslint-plugin-mcdev/blob/main/docs/ci/README.md#only-ampscript-and-ssjs-without-mcdev).

## VS Code Setup

To see `eslint(sfmc/...)` diagnostics in VS Code for `.amp`, `.ssjs`, and `.html` files you need the [VS Code ESLint extension](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) to validate the custom SFMC language IDs.

**Option A — Install `vscode-sfmc-language`** (recommended)

The [SFMC Language Service extension](https://marketplace.visualstudio.com/items?itemName=joernberkefeld.sfmc-language) contributes the SFMC language IDs **and** automatically configures `eslint.validate` for you. No manual settings required.

**Option B — Manual configuration**

Add the following to your `.vscode/settings.json`:

```json
{
  "eslint.validate": [
    "javascript",
    "javascriptreact",
    "typescript",
    "typescriptreact",
    "html",
    "vue",
    "markdown",
    "ampscript",
    "ssjs",
    "sfmc",
    "handlebars"
  ]
}
```

> **Why `eslint.validate` and not `eslint.probe`?** `eslint.probe` silently skips files for language IDs that the ESLint extension does not natively recognise. `eslint.validate` forces the extension to process those files regardless of language ID.

## Diagnostic documentation links

SFMC rule metadata links to the owning plugin version's documentation under `blob/v<package-version>/docs/rules/`. These links also work with custom plugin namespaces. Local development uses the package version deterministically; links for a prospective release may not resolve until that version and its documentation are tagged and published. ESLint parser failures (`ruleId: null`) have no rule metadata link. Core and third-party rules retain their own documentation metadata.

### 5.2.0 release notes

- Added `sfmc/amp-prefer-boolean-literal` at `warn` severity in the recommended configs. It recognizes all eight accepted boolean-like forms and recommends bare `true` or `false`.
- Added safe autofixes and editor quick fixes for numeric and quoted boolean alternatives while leaving invalid values to `sfmc/amp-arg-types`.
- Updated `ampscript-data` to `^4.1.0` and `ssjs-data` to `^2.1.1`, including the complete boolean-like parameter metadata used by both AMPscript rules.
- No existing rule IDs, public configuration shapes, or supported inputs were removed or changed incompatibly.

Version **5.3.0** exports 54 SFMC rules. Every rule retains version-pinned documentation metadata, and release checks verify the tagged documentation and packed npm artifact. New in this version: `sfmc/amp-no-ambiguous-personalization-delimiter`, and `sfmc/ssjs-require-platform-load` now also covers `HTTP.Get` / `HTTP.Post`. The AMPscript parser adapter exposes ESLint-compatible comment tokens, allowing core comment rules such as `spaced-comment` to validate and autofix comments without changing the canonical AMPscript AST.

## Configs

### Marketing Cloud Engagement (default)

| Config                     | Files                        | What it does                                                                  |
| -------------------------- | ---------------------------- | ----------------------------------------------------------------------------- |
| `sfmc.configs.ampscript`   | `**/*.ampscript`, `**/*.amp` | AMPscript rules only (recommended severity)                                   |
| `sfmc.configs.ssjs`        | `**/*.ssjs`                  | SSJS rules only (recommended severity)                                        |
| `sfmc.configs.recommended` | Both of the above            | All rules at recommended severity for standalone files                        |
| `sfmc.configs.embedded`    | `**/*.html`                  | Combined processor extracts both languages (and browser JavaScript) from HTML |
| `sfmc.configs.strict`      | All of the above + HTML      | All rules at `error` severity for standalone and embedded                     |

`recommended`, `embedded`, and `strict` are arrays — spread them with `...`.

### Marketing Cloud Next

Use the `-next` config variants when targeting **Marketing Cloud Next (MCN)**. MCN supports only a subset of AMPscript functions and does **not** support SSJS at all. Handlebars is MCN's templating language, so the `-next` configs also lint the `{{...}}` helpers and `{!$...}` bindings extracted from HTML **and** standalone `.hbs` files (see [Handlebars Rules](#handlebars-rules-hbs-)).

| Config                             | Files                                | What it does                                                                                |
| ---------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------- |
| `sfmc.configs['ampscript-next']`   | `**/*.ampscript`, `**/*.amp`         | AMPscript rules + flags functions unsupported in MCN (single config object)                 |
| `sfmc.configs['ssjs-next']`        | `**/*.ssjs`                          | Flags all SSJS API calls as MCN-unsupported; all other SSJS quality rules disabled          |
| `sfmc.configs['recommended-next']` | Both of the above + `**/*.hbs`       | AMPscript MCN-aware + SSJS flagged + Handlebars rules for standalone `.hbs` files           |
| `sfmc.configs['embedded-next']`    | `**/*.html`, `**/*.hbs`              | AMPscript MCN-aware + SSJS flagged + Handlebars rules for HTML-embedded code and `.hbs`     |
| `sfmc.configs['strict-next']`      | All of the above + HTML + `**/*.hbs` | All AMPscript rules at `error` severity + MCN flag; SSJS fully flagged; Handlebars rules on |

Standalone `.hbs` files (VS Code's built-in **Handlebars** language) are treated as MCN by default — Handlebars only runs on Marketing Cloud Next, so a `.hbs` file is always linted with the full Handlebars rule set. This is deliberately wired **only** into the `-next` configs; the classic `recommended` / `strict` (Engagement) configs never lint `.hbs`.

`recommended-next`, `embedded-next`, and `strict-next` are arrays — spread them with `...`.

```js
// eslint.config.js — targeting Marketing Cloud Next
import sfmc from 'eslint-plugin-sfmc';

export default [...sfmc.configs['recommended-next'], ...sfmc.configs['embedded-next']];
```

## AMPscript Rules (`amp-*`)

| Rule                                                                                                          | Default                  | Description                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`sfmc/amp-no-unknown-function`](docs/rules/amp/no-unknown-function.md)                                       | `error`                  | Disallow calls to unknown AMPscript functions                                                                                                                                                                                              |
| [`sfmc/amp-no-mcn-unsupported`](docs/rules/amp/no-mcn-unsupported.md)                                         | off (`error` in `-next`) | Flag AMPscript functions unavailable in the targeted MCN API version (`apiVersion`)                                                                                                                                                        |
| [`sfmc/amp-function-arity`](docs/rules/amp/function-arity.md)                                                 | `error`                  | Enforce correct argument counts                                                                                                                                                                                                            |
| [`sfmc/amp-arg-types`](docs/rules/amp/arg-types.md)                                                           | `error`                  | Check that literal arguments match expected parameter types and allowed values                                                                                                                                                             |
| [`sfmc/amp-prefer-boolean-literal`](docs/rules/amp/prefer-boolean-literal.md)                                 | `warn`                   | All catalogued boolean-like parameters accept exactly eight forms: bare `true`/`false`, numeric `1`/`0`, or quoted `"true"`/`"false"`/`"1"`/`"0"` (either quote style; words case-insensitive); recommends and auto-fixes to bare booleans |
| [`sfmc/amp-set-requires-target`](docs/rules/amp/set-requires-target.md)                                       | `error`                  | Require `set` to have a target variable                                                                                                                                                                                                    |
| [`sfmc/amp-no-smart-quotes`](docs/rules/amp/no-smart-quotes.md)                                               | `error`                  | Disallow smart/curly quotes in strings                                                                                                                                                                                                     |
| [`sfmc/amp-no-var-redeclaration`](docs/rules/amp/no-var-redeclaration.md)                                     | `warn`                   | Disallow re-declaring a variable with `var`                                                                                                                                                                                                |
| [`sfmc/amp-no-empty-block`](docs/rules/amp/no-empty-block.md)                                                 | `warn`                   | Disallow empty `%%[ ]%%` blocks                                                                                                                                                                                                            |
| [`sfmc/amp-no-loop-counter-assign`](docs/rules/amp/no-loop-counter-assign.md)                                 | `warn`                   | Disallow assigning to the `for` loop counter                                                                                                                                                                                               |
| [`sfmc/amp-no-inline-statement`](docs/rules/amp/no-inline-statement.md)                                       | `warn`                   | Disallow statements inside inline expressions                                                                                                                                                                                              |
| [`sfmc/amp-no-deprecated-function`](docs/rules/amp/no-deprecated-function.md)                                 | `warn`                   | Flag deprecated functions and suggest replacements                                                                                                                                                                                         |
| [`sfmc/amp-no-nonfunctional-function`](docs/rules/amp/no-nonfunctional-function.md)                           | `error`                  | Flag functions that resolve but have no working runtime invocation                                                                                                                                                                         |
| [`sfmc/amp-naming-convention`](docs/rules/amp/naming-convention.md)                                           | `warn`                   | Enforce variable naming convention                                                                                                                                                                                                         |
| [`sfmc/amp-no-empty-then`](docs/rules/amp/no-empty-then.md)                                                   | `warn`                   | Disallow IF with empty THEN branch                                                                                                                                                                                                         |
| [`sfmc/amp-require-rowcount-check`](docs/rules/amp/require-rowcount-check.md)                                 | `warn`                   | Require RowCount check before FOR on LookupRows                                                                                                                                                                                            |
| [`sfmc/amp-no-html-comment`](docs/rules/amp/no-html-comment.md)                                               | `warn`                   | Disallow HTML comments inside AMPscript blocks                                                                                                                                                                                             |
| [`sfmc/amp-no-js-line-comment`](docs/rules/amp/no-js-line-comment.md)                                         | `warn`                   | Disallow JS-style `//` line comments in AMPscript                                                                                                                                                                                          |
| [`sfmc/amp-no-nested-script-tag`](docs/rules/amp/no-nested-script-tag.md)                                     | `error`                  | Disallow `<script>` tags nested inside AMPscript script tags                                                                                                                                                                               |
| [`sfmc/amp-no-nested-ampscript-delimiter`](docs/rules/amp/no-nested-ampscript-delimiter.md)                   | `error`                  | Disallow AMPscript delimiters nested inside AMPscript blocks                                                                                                                                                                               |
| [`sfmc/amp-no-ambiguous-personalization-delimiter`](docs/rules/amp/no-ambiguous-personalization-delimiter.md) | `warn`                   | Flag a personalization string directly followed by `[` or `=`, which may or may not start AMPscript                                                                                                                                        |
| [`sfmc/amp-prefer-attribute-value`](docs/rules/amp/prefer-attribute-value.md)                                 | off                      | Prefer `AttributeValue()` over bare personalization                                                                                                                                                                                        |
| [`sfmc/amp-require-variable-declaration`](docs/rules/amp/require-variable-declaration.md)                     | off                      | Require `var` before `set`                                                                                                                                                                                                                 |
| [`sfmc/amp-no-email-excluded-function`](docs/rules/amp/no-email-excluded-function.md)                         | off                      | Flag functions unavailable in email context                                                                                                                                                                                                |

## SSJS Rules (`ssjs-*`)

| Rule                                                                                        | Default                  | Description                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`sfmc/ssjs-require-platform-load`](docs/rules/ssjs/require-platform-load.md)               | `error`                  | Require `Platform.Load("core")` before Core or requiresCoreLoad globals                                                                                                        |
| [`sfmc/ssjs-no-unsupported-syntax`](docs/rules/ssjs/no-unsupported-syntax.md)               | `error`                  | Flag ES6+ syntax not supported by SFMC                                                                                                                                         |
| [`sfmc/ssjs-no-unknown-function`](docs/rules/ssjs/no-unknown-function.md)                   | `error`                  | Disallow unknown methods on Platform.\*, HTTP, Core Library, and WSProxy                                                                                                       |
| [`sfmc/ssjs-no-mcn-unsupported`](docs/rules/ssjs/no-mcn-unsupported.md)                     | off (`error` in `-next`) | Flag all SSJS API usage as unsupported in Marketing Cloud Next                                                                                                                 |
| [`sfmc/ssjs-no-deprecated-function`](docs/rules/ssjs/no-deprecated-function.md)             | `error`                  | Flag deprecated SFMC SSJS APIs (Classic Content classes, ErrorUtil); reports a stronger "undefined at runtime" message when the loaded Core version no longer provides the API |
| [`sfmc/ssjs-no-nonexistent-global`](docs/rules/ssjs/no-nonexistent-global.md)               | `error`                  | Flag documented SSJS globals that throw ReferenceError at runtime                                                                                                              |
| [`sfmc/ssjs-no-property-call`](docs/rules/ssjs/no-property-call.md)                         | `error`                  | Disallow calling Platform.Request/Response properties as functions                                                                                                             |
| [`sfmc/ssjs-no-invalid-property-access`](docs/rules/ssjs/no-invalid-property-access.md)     | `error`                  | Disallow reading write-only properties (`postData`) and assigning to read-only ones (`Platform.Request.*`)                                                                     |
| [`sfmc/ssjs-no-clr-header-access`](docs/rules/ssjs/no-clr-header-access.md)                 | `error`                  | Disallow CLR-unsafe reads of `HttpResponse.headers`; read via `for..in`                                                                                                        |
| [`sfmc/ssjs-require-string-clr-content`](docs/rules/ssjs/require-string-clr-content.md)     | `error`                  | Require wrapping `HttpResponse.content` with `String()` before use                                                                                                             |
| [`sfmc/ssjs-platform-function-arity`](docs/rules/ssjs/platform-function-arity.md)           | `error`                  | Enforce correct arity for `Platform.Function.*`                                                                                                                                |
| [`sfmc/ssjs-require-platform-load-order`](docs/rules/ssjs/require-platform-load-order.md)   | `error`                  | Require `Platform.Load()` before Core usage in order                                                                                                                           |
| [`sfmc/ssjs-no-hardcoded-credentials`](docs/rules/ssjs/no-hardcoded-credentials.md)         | `error`                  | Flag hardcoded keys in encryption calls                                                                                                                                        |
| [`sfmc/ssjs-cache-loop-length`](docs/rules/ssjs/cache-loop-length.md)                       | `warn`                   | Require caching `.length` in for-loops                                                                                                                                         |
| [`sfmc/ssjs-require-hasownproperty`](docs/rules/ssjs/require-hasownproperty.md)             | `warn`                   | Require `hasOwnProperty` guard in for-in loops                                                                                                                                 |
| [`sfmc/ssjs-prefer-platform-load-version`](docs/rules/ssjs/prefer-platform-load-version.md) | `warn`                   | Enforce a minimum `Platform.Load` version string; autofix is withheld in files using `ErrorUtil`                                                                               |
| [`sfmc/ssjs-no-unavailable-method`](docs/rules/ssjs/no-unavailable-method.md)               | `warn`                   | Flag Array/String methods unavailable or broken in SFMC's ES3 engine                                                                                                           |
| [`sfmc/ssjs-no-nonfunctional-method`](docs/rules/ssjs/no-nonfunctional-method.md)           | `warn`                   | Flag Core Library methods that never take effect at runtime                                                                                                                    |
| [`sfmc/ssjs-prefer-parsejson-safe-arg`](docs/rules/ssjs/prefer-parsejson-safe-arg.md)       | `warn`                   | Require string coercion on `ParseJSON` argument                                                                                                                                |
| [`sfmc/ssjs-no-switch-default`](docs/rules/ssjs/no-switch-default.md)                       | `warn`                   | Disallow `default` clause in `switch` statements                                                                                                                               |
| [`sfmc/ssjs-no-switch-fallthrough`](docs/rules/ssjs/no-switch-fallthrough.md)               | `warn`                   | Flag stacked labels and unterminated clauses that rely on switch fall-through                                                                                                  |
| [`sfmc/ssjs-no-treatascontent-injection`](docs/rules/ssjs/no-treatascontent-injection.md)   | `warn`                   | Flag dynamic string concatenation in `TreatAsContent` calls                                                                                                                    |
| [`sfmc/ssjs-core-method-arity`](docs/rules/ssjs/core-method-arity.md)                       | `warn`                   | Enforce correct argument counts for Core Library object methods                                                                                                                |
| [`sfmc/ssjs-arg-types`](docs/rules/ssjs/arg-types.md)                                       | `warn`                   | Check that literal arguments match expected parameter types                                                                                                                    |
| [`sfmc/ssjs-http-property-value`](docs/rules/ssjs/http-property-value.md)                   | `error`                  | Validate literal HTTP request property values                                                                                                                                  |
| [`sfmc/ssjs-no-invalid-property-access`](docs/rules/ssjs/no-invalid-property-access.md)     | `error`                  | Flag reads of write-only properties and writes to read-only properties                                                                                                         |

## Handlebars Rules (`hbs-*`)

Handlebars is the templating language for **Marketing Cloud Next (MCN)** only. These rules are enabled at `error` severity in the `-next` configs — applied both to `{{...}}` extracted from HTML and to standalone `.hbs` files — and are `off` in the classic (Engagement) configs — in classic SFMC, `{{...}}` is plain content and must not be flagged.

| Rule                                                                              | Default (`-next`) | Description                                                                          |
| --------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------ |
| [`sfmc/hbs-no-unknown-helper`](docs/rules/hbs/no-unknown-helper.md)               | `error`           | Disallow helper invocations that are not part of the MCN catalog                     |
| [`sfmc/hbs-no-unknown-binding`](docs/rules/hbs/no-unknown-binding.md)             | `error`           | Disallow unknown `{!$...}` built-in data bindings                                    |
| [`sfmc/hbs-helper-arity`](docs/rules/hbs/helper-arity.md)                         | `error`           | Enforce correct positional-argument counts for known helpers                         |
| [`sfmc/hbs-no-unsupported-construct`](docs/rules/hbs/no-unsupported-construct.md) | `error`           | Disallow constructs unsupported by the MCN engine (partials, decorators, `log`)      |
| [`sfmc/hbs-no-mcn-unsupported`](docs/rules/hbs/no-mcn-unsupported.md)             | `error`           | Flag helpers and bindings unavailable in the targeted MCN API version (`apiVersion`) |

## MSO / Outlook email checks

Email HTML for SFMC frequently contains **Outlook conditional comments** (`<!--[if mso]>…<![endif]-->`), MSO-only CSS, and VML fallbacks. These checks are provided by [`eslint-plugin-mso-email`](https://github.com/JoernBerkefeld/eslint-plugin-mso-email), which ships as a **bundled dependency** of `eslint-plugin-sfmc` — you do **not** load it separately.

The MSO rules are **auto-included** in the HTML-embedded configs: `embedded`, `strict`, `embedded-next`, and `strict-next`. When you lint an `.html` file with any of these, the combined `sfmc/sfmc` processor also extracts MSO conditional comments and the document body and runs the MSO rules on them — no extra processor or config to wire up, and no processor conflict.

| Rule (`mso/*`)                                                                                                                               | Default (embedded/strict) | Description                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------- |
| [`mso/valid-mso-condition`](https://github.com/JoernBerkefeld/eslint-plugin-mso-email/blob/main/docs/rules/valid-mso-condition.md)           | `error`                   | Validate the `[if …]` expression syntax of MSO comments     |
| [`mso/matching-mso-endif`](https://github.com/JoernBerkefeld/eslint-plugin-mso-email/blob/main/docs/rules/matching-mso-endif.md)             | `error`                   | Require every MSO opener to have a matching `<![endif]>`    |
| [`mso/matching-mso-endif-type`](https://github.com/JoernBerkefeld/eslint-plugin-mso-email/blob/main/docs/rules/matching-mso-endif-type.md)   | `warn`                    | Require the endif comment style to match its opener         |
| [`mso/no-unknown-mso-property`](https://github.com/JoernBerkefeld/eslint-plugin-mso-email/blob/main/docs/rules/no-unknown-mso-property.md)   | `warn`                    | Flag unknown `mso-*` CSS properties                         |
| [`mso/vml-requires-namespace`](https://github.com/JoernBerkefeld/eslint-plugin-mso-email/blob/main/docs/rules/vml-requires-namespace.md)     | `warn`                    | Require the `v:` VML namespace declaration when VML is used |
| [`mso/no-unknown-vml-tag`](https://github.com/JoernBerkefeld/eslint-plugin-mso-email/blob/main/docs/rules/no-unknown-vml-tag.md)             | `warn`                    | Flag unknown `v:*` VML tags                                 |
| [`mso/no-unknown-vml-attribute`](https://github.com/JoernBerkefeld/eslint-plugin-mso-email/blob/main/docs/rules/no-unknown-vml-attribute.md) | `warn`                    | Flag unknown attributes on VML tags                         |
| [`mso/table-presentation-role`](https://github.com/JoernBerkefeld/eslint-plugin-mso-email/blob/main/docs/rules/table-presentation-role.md)   | `warn`                    | Require `role="presentation"` on layout tables              |

Severities above are the same in `embedded`, `strict`, `embedded-next`, and `strict-next` (MSO markup is engine-agnostic — it behaves identically for Engagement and Next). For MSO rule details and options, see the [`eslint-plugin-mso-email` docs](https://github.com/JoernBerkefeld/eslint-plugin-mso-email).

## Browser JavaScript in HTML

The HTML configs (`embedded`, `strict`, `embedded-next`, `strict-next`) also extract browser JavaScript: every `<script>` without `runat="server"` whose type is JavaScript. Each one becomes a virtual file of its own, next to the SSJS blocks:

| `<script>`                  | Virtual file                     | Parsed as                                       |
| --------------------------- | -------------------------------- | ----------------------------------------------- |
| `runat="server"`            | `page.html/ssjs-block-N.js`      | SSJS (ES5, SSJS rules)                          |
| no `runat`, classic         | `page.html/browser-script-N.mjs` | ES2025, `sourceType: 'script'`, browser globals |
| no `runat`, `type="module"` | `page.html/browser-module-N.mjs` | ES2025, `sourceType: 'module'`, browser globals |

- ES2025 is the newest syntax that current Chrome, Edge, Firefox and Safari all run; ES2026 `using` declarations are reported as a parsing error. Only syntax is checked, not whether a browser API exists (for that, add `eslint-plugin-compat` to your own config).
- `**/*.html/*.js` matches SSJS only, so SSJS settings such as `sfmc.unicornSsjs()` never reach browser code, and browser settings never reach SSJS.
- No sfmc rules run on browser scripts: the configs only make them parse, so syntax errors are reported. Your own JavaScript rules apply when their `files` pattern matches the virtual name, for example `files: ['**/*.html/browser-*.mjs']`. A pattern such as `**/*.js` does not reach them.
- Left out: JSON, import maps, templates and other non-JavaScript types, `<script src="…">` without a body, and scripts inside HTML comments.
- AMPscript (`%%= =%%`, `%%[ ]%%`), Handlebars and `{!$…}` output inside a string, template literal or comment is blanked before parsing. When such output stands in the code itself, the script is skipped, because the JavaScript it produces is not known. A bare `%%Name%%` personalization string is not blanked.
- An HTML file with nothing to extract lints clean.

## Using `eslint-plugin-unicorn` with SFMC

[`eslint-plugin-unicorn`](https://github.com/sindresorhus/eslint-plugin-unicorn) is a high-quality, widely used plugin that we **strongly recommend** — but it is built for modern JavaScript, not SFMC's **SSJS** runtime. SFMC SSJS runs on a JINT-based ES3/ES5-era engine that lacks many built-ins (`Array#includes`, `String#startsWith`, `Set`, `Map`, `Math.trunc`, spread `...`, ES modules, `async`/`await`, …). CloudPage probes found zero-argument string `slice()` throwing after a working `"Hello".substring()` call. Native `Object.fromEntries`, `toReversed`, `toSorted`, `toSpliced`, `replaceAll`, `matchAll` and `structuredClone` were unavailable: `typeof` returned `undefined` and direct calls threw, both without Core and with Core 1.1.1 or 1.1.5.

For Unicorn **80.0.0**, **87** of its **340** enabled recommended rules must not run on SSJS: API/syntax incompatibilities, recorded runtime-semantic hazards, and diagnostic-only pressure toward unsafe changes. `prefer-keyboard-event-key` is also off, because its unicorn 76 autofix is unsafe. The other **252** were audited as safe for SSJS; this is not a blanket runtime-safety guarantee. Of its **39** other current rules, which run only if you turn them on, **24** were audited as safe, **8** stay off (for example `prefer-temporal` and `prefer-error-is-error`) and **7** do not support JavaScript. The v80 audit also found 20 rules whose fixes or suggestions were already unsafe in v76 — 16 unchanged, 4 reaching more code in v80 (for example `value ||= "none"`, `1_133_955`, `"\u{E9}"`, `replaceAll`, arrow functions); they are off for both versions. A later check found four more in v80, plus `prefer-keyboard-event-key` in v76, whose fixes or suggestions write control characters in strings as `"\u{1b}"`-style escapes (for example the `no-useless-concat` autofix); they are off too.

**Supported unicorn versions: `>=57.0.0 <=80.0.0`** (optional peer dependency). 57.0.0 is the first ESM-only, flat-config-only unicorn. The ceiling is exactly the newest audited version: every unicorn release, patches included, can change what an autofix writes, so it is audited before `eslint-plugin-sfmc` allows it. Unicorn 76 and 80 were audited rule by rule; 77–79 are covered by the 76 → 80 comparison, and 57–75 were not audited. Unicorn 66 and later require ESLint **10.4.0+**; the base SFMC plugin supports ESLint 10.0.0+.

Add your unicorn config, then spread `sfmc.unicornSsjs(eslintPluginUnicorn)` **after** it. For standalone `.ssjs` files and SSJS embedded in HTML, it turns off every unicorn rule that the audits did not mark safe — including rules a newer unicorn adds or renames, and rules you enabled yourself. The rules audited as safe keep whatever your unicorn config sets. Pass the same unicorn object your config uses.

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
  ...sfmc.configs.embedded, // AMPscript + SSJS embedded in HTML (<script runat="server">)
  ...sfmc.unicornSsjs(eslintPluginUnicorn), // REQUIRED: only audited unicorn rules run on SSJS
];
```

Scope the complete Unicorn preset to JavaScript/SSJS, not custom AMPscript, Handlebars or MSO ASTs. Clearing its builtin map prevents modern globals leaking into SSJS; other matching configs can still supply globals. The SFMC presets do not enable general `no-undef` checking, and extracted HTML server blocks are linted independently.

The earlier setup still works: `sfmc.configs['unicorn-ssjs']` (`**/*.ssjs`) and `sfmc.configs['unicorn-ssjs-embedded']` (`**/*.html/*.js`) turn off exactly the 88 recommended rules, but not unaudited rules or the 8 unsafe rules outside the recommended set. If you don't use unicorn, omit all of these. For the full rule-by-rule breakdown (with rationale and SFMC evidence links), see [docs/unicorn-compatibility.md](docs/unicorn-compatibility.md).

## Processors

| Processor        | Purpose                                                                               |
| ---------------- | ------------------------------------------------------------------------------------- |
| `sfmc/ampscript` | Extract `%%[ ]%%`, `%%= =%%`, `<script language="ampscript">`                         |
| `sfmc/ssjs`      | Extract `<script runat="server">` (non-ampscript)                                     |
| `sfmc/sfmc`      | Combined: extracts AMPscript, SSJS, browser JavaScript, Handlebars, and MSO from HTML |

## License

MIT
