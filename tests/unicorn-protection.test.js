import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ESLint } from 'eslint';
import unicorn from 'eslint-plugin-unicorn';
import sfmcPlugin from '../src/index.js';

// These execute the upstream linter, not the SFMC runtime. Runtime policy evidence
// is maintained separately in the compatibility documentation.
const witnesses = [
    {
        rule: 'no-for-loop',
        code: 'function visit(values) { for (var i = 0; i < values.length; i++) { consume(values[i]); } }',
        output: 'function visit(values) { for (const value of values) { consume(value); } }',
        kind: 'fix',
        // The visitor (v76 and v80) needs block scopes, absent with strict ES5 parsing.
        ecmaVersion: 2015,
    },
    {
        rule: 'prefer-iterator-zip',
        code: 'for (let i = 0; i < Math.min(first.length, second.length); i++) { consume(first[i], second[i]); }',
        output: 'for (const [element, element_] of Iterator.zip([first, second])) { consume(element, element_); }',
        kind: 'suggestion',
        ecmaVersion: 2015,
    },
    {
        rule: 'prefer-temporal-conversion',
        code: 'Temporal.PlainDate.from(Temporal.PlainDateTime.from(value));',
        output: 'Temporal.PlainDateTime.from(value).toPlainDate();',
        kind: 'fix',
        ecmaVersion: 2022,
    },
    {
        rule: 'prefer-default-parameters',
        code: 'function choose(value) { value = value || 1; return value; }',
        output: 'function choose(value = 1) { return value; }',
        kind: 'suggestion',
    },
    {
        rule: 'prefer-includes-over-repeated-comparisons',
        code: 'function matches(value) { return value === 1 || value === 2 || value === 3; }',
        kind: 'diagnostic',
    },
    {
        rule: 'prefer-object-define-properties',
        code: 'Object.defineProperty(target, "first", {value: 1}); Object.defineProperty(target, "second", {value: 2});',
        output: 'Object.defineProperties(target, {\n\tfirst: {value: 1},\n\tsecond: {value: 2},\n});',
        kind: 'fix',
    },
    {
        rule: 'no-new-array',
        // v76 autofixed this to Array.from({length: …}); v80 only reports it, but
        // the message still points to the unavailable Array.from().
        code: 'function allocate(value) { return new Array("abc".indexOf(value)); }',
        kind: 'diagnostic',
        message: /Array\.from\(\)/,
    },
    {
        rule: 'no-unnecessary-array-splice-count',
        code: 'function remove(values) { return values.splice(1, values.length); }',
        output: 'function remove(values) { return values.splice(1); }',
        kind: 'fix',
    },
    // CloudPage probe evidence establishes target failures; these cases only pin
    // installed upstream transformations, not native SSJS execution or equivalence.
    {
        rule: 'prefer-string-slice',
        code: '"Hello".substring();',
        output: '"Hello".slice();',
        kind: 'fix',
    },
    {
        rule: 'prefer-object-from-entries',
        // This upstream reduce branch requires modern syntax. It is not an
        // ES5-reachable source or a claim that native reduce/Object.assign work.
        code: 'pairs.reduce((object, pair) => Object.assign(object, {[pair[0]]: pair[1]}), {});',
        output: 'Object.fromEntries(pairs.map((pair) => [pair[0], pair[1]]));',
        kind: 'fix',
        ecmaVersion: 2015,
    },
    {
        rule: 'prefer-object-from-entries',
        code: 'makeObject(pairs);',
        output: 'Object.fromEntries(pairs);',
        kind: 'fix',
        options: { functions: ['makeObject'] },
    },
    {
        rule: 'no-array-reverse',
        code: 'var result = [1,2,3].reverse();',
        output: 'var result = [1,2,3].toReversed();',
        kind: 'suggestion',
    },
    {
        rule: 'no-array-sort',
        // Pin the absent-comparator branch, not native default-sort success.
        code: 'var result = [10,2,1].sort();',
        output: 'var result = [10,2,1].toSorted();',
        kind: 'suggestion',
    },
    {
        rule: 'no-array-sort',
        code: 'var result = [10,2,1].sort(function (a, b) { return a - b; });',
        output: 'var result = [10,2,1].toSorted(function (a, b) { return a - b; });',
        kind: 'suggestion',
    },
    {
        rule: 'no-array-splice',
        code: 'function update() { var values = [1,2,3]; values.splice(1,1,9); }',
        output: 'function update() { var values = [1,2,3]; values = values.toSpliced(1,1,9); }',
        kind: 'suggestion',
    },
    {
        rule: 'prefer-string-replace-all',
        code: '"aba".replace(/a/g, "x");',
        output: '"aba".replaceAll(\'a\', "x");',
        kind: 'fix',
    },
    {
        rule: 'prefer-string-replace-all',
        code: '"aba".split("a").join("x");',
        output: "\"aba\".replaceAll('a', 'x');",
        kind: 'fix',
    },
    // Unicorn 80 audit. "since 76" marks behaviour the 76 audit missed; the
    // same transformation is produced by 76 and 80.
    // New in 80: SSJS match() and exec() differ (no-match [] vs null, groups).
    {
        rule: 'prefer-regexp-exec',
        code: String.raw`var found = "2026-06-18".match(/(\d{4})-(\d{2})/);`,
        output: String.raw`var found = /(\d{4})-(\d{2})/.exec("2026-06-18");`,
        kind: 'fix',
    },
    // New in 80: unescaping closes the surrounding server-side script block.
    {
        rule: 'prefer-literal-ascii',
        code: String.raw`var tag = "\x3C/script>";`,
        output: 'var tag = "</script>";',
        kind: 'fix',
    },
    // New in 80: ES2015 code-point escape regardless of ecmaVersion.
    {
        rule: 'prefer-escaped-irregular-whitespace',
        code: 'var gap = "a\u{A0}b";',
        output: String.raw`var gap = "a\u{A0}b";`,
        kind: 'fix',
    },
    // Since 76: ES2021 logical assignment.
    {
        rule: 'logical-assignment-operators',
        code: 'function pick(value) { value = value || "none"; return value; }',
        output: 'function pick(value) { value ||= "none"; return value; }',
        kind: 'fix',
    },
    // Since 76: ES2021 numeric separators.
    {
        rule: 'numeric-separators-style',
        code: 'var limit = 1133955;',
        output: 'var limit = 1_133_955;',
        kind: 'fix',
    },
    // Since 76: ES2015 code-point escapes.
    {
        rule: 'prefer-unicode-code-point-escapes',
        code: String.raw`var accent = "\u00e9";`,
        output: String.raw`var accent = "\u{E9}";`,
        kind: 'fix',
    },
    // Since 76: ES2016 exponentiation operator.
    {
        rule: 'no-xor-as-exponentiation',
        code: 'var square = 2 ^ 2;',
        output: 'var square = 2 ** 2;',
        kind: 'suggestion',
    },
    // Since 76: ES2020 nullish coalescing (first of two suggestions).
    {
        rule: 'prefer-logical-operator-over-ternary',
        code: 'function pick(value) { return value ? value : "none"; }',
        output: 'function pick(value) { return value ?? "none"; }',
        kind: 'suggestion',
        suggestions: 2,
    },
    // Since 76: ES2021 logical assignment in the suggestion.
    {
        rule: 'no-accidental-bitwise-operator',
        code: 'var option = Platform.Request.GetQueryStringParameter("o"); option |= "";',
        output: 'var option = Platform.Request.GetQueryStringParameter("o"); option ||= "";',
        kind: 'suggestion',
    },
    // Since 76: ES2015 spread.
    {
        rule: 'no-array-sort-for-min-max',
        code: 'var lowest = [3, 1, 2].sort(function (a, b) { return a - b; })[0];',
        output: 'var lowest = Math.min(...[3, 1, 2]);',
        kind: 'suggestion',
    },
    // Since 76: ES2015 computed property key.
    {
        rule: 'no-immediate-mutation',
        code: 'var lookup = {}; lookup["a"] = 1;',
        output: 'var lookup = { ["a"]: 1,}; ',
        kind: 'fix',
    },
    // Since 76: arrow functions (first of three suggestions).
    {
        rule: 'no-array-callback-reference',
        code: 'var out = [1, 2].map(format);',
        output: 'var out = [1, 2].map((element) => format(element));',
        kind: 'suggestion',
        suggestions: 3,
    },
    {
        rule: 'no-boolean-sort-comparator',
        code: 'var sorted = [1, 2].sort(function (a, b) { return a > b; });',
        output: 'var sorted = [1, 2].sort((a, b) => a - b);',
        kind: 'suggestion',
    },
    {
        rule: 'prefer-simple-sort-comparator',
        code: 'var sorted = [1, 2].sort(function (a, b) { if (a < b) { return -1; } if (a > b) { return 1; } return 0; });',
        output: 'var sorted = [1, 2].sort((a, b) => a - b);',
        kind: 'suggestion',
    },
    // Since 76: replaceAll is unavailable (see prefer-string-replace-all).
    {
        rule: 'prefer-single-replace',
        code: 'function clean(text) { return text.replace(/a/g, "-").replace(/b/g, "-"); }',
        output: 'function clean(text) { return text.replaceAll(/[ab]/g, "-"); }',
        kind: 'fix',
    },
    // Since 76: Object.values / Object.entries are unavailable.
    {
        rule: 'prefer-object-iterable-methods',
        code: 'var source = {a: 1}; var values = Object.keys(source).map(function (key) { return source[key]; });',
        output: 'var source = {a: 1}; var values = Object.values(source).map(function (value) { return value; });',
        kind: 'fix',
    },
    // Since 76: URLSearchParams does not exist in SSJS (verified live).
    {
        rule: 'prefer-url-search-parameters',
        code: 'function parse(query) { return query.split("&").map(function (pair) { return pair.split("="); }); }',
        output: 'function parse(query) { return new URLSearchParams(query); }',
        kind: 'suggestion',
    },
    // Since 76: Object.hasOwn does not exist in SSJS (verified live).
    {
        rule: 'no-computed-property-existence-check',
        code: 'var map = {a: 1}; function has(key) { return key in map; }',
        output: 'var map = {a: 1}; function has(key) { return Object.hasOwn(map, key); }',
        kind: 'suggestion',
    },
    // Since 76: hasAttribute('data-x') becomes Object.hasOwn(el.dataset, 'x').
    {
        rule: 'dom-node-dataset',
        code: "var el = {}; var has = el.hasAttribute('data-unicorn');",
        output: "var el = {}; var has = Object.hasOwn(el.dataset, 'unicorn');",
        kind: 'fix',
    },
    // Since 76: Function#bind is unavailable (second of two suggestions).
    {
        rule: 'no-array-method-this-argument',
        code: 'var mapped = [1].map(function (x) { return x; }, this);',
        output: 'var mapped = [1].map((function (x) { return x; }).bind(this));',
        kind: 'suggestion',
        suggestions: 2,
        suggestion: 1,
    },
    // Since 76: SOAP namespace URIs are identifiers, not URLs.
    {
        rule: 'prefer-https',
        // Assembled so this repository's own prefer-https does not rewrite the input.
        code: `var namespace = "${['http', '//exacttarget.com/wsdl/partnerAPI'].join(':')}";`,
        output: 'var namespace = "https://exacttarget.com/wsdl/partnerAPI";',
        kind: 'fix',
    },
    // Since 76: drops an argument of an arity-bound platform function.
    {
        rule: 'no-useless-undefined',
        code: 'var row = Platform.Function.Lookup("de", "v", "k", undefined);',
        output: 'var row = Platform.Function.Lookup("de", "v", "k");',
        kind: 'fix',
    },
    // Since 76: ES5 Date(date) converts through a string.
    {
        rule: 'consistent-date-clone',
        code: 'var start = new Date(); var copy = new Date(start.getTime());',
        output: 'var start = new Date(); var copy = new Date(start);',
        kind: 'fix',
    },
    // Later finding (2026-12-02): ES2015 \u{…} escapes for control characters.
    {
        rule: 'no-useless-concat',
        code: String.raw`var text = "a" + "b\x1b";`,
        output: String.raw`var text = 'ab\u{1b}';`,
        kind: 'fix',
    },
    {
        rule: 'better-dom-traversing',
        code: String.raw`var el = {}; var found = el.querySelector("a\x1b").querySelector("b\x1b");`,
        output: String.raw`var el = {}; var found = el.querySelector(":scope a\u{1b} b\u{1b}");`,
        kind: 'suggestion',
    },
    {
        rule: 'no-invalid-dom-token',
        code: String.raw`var el = {}; el.classList.add("a\x1b b");`,
        output: String.raw`var el = {}; el.classList.add('a\u{1b}', 'b');`,
        kind: 'suggestion',
    },
    {
        rule: 'no-invalid-style-set-property',
        code: String.raw`var el = {}; el.style.setProperty("color", "red\x1b !important");`,
        output: String.raw`var el = {}; el.style.setProperty("color", 'red\u{1b}', 'important');`,
        kind: 'suggestion',
    },
];

/**
 * Build isolated rule execution with the real HTML processor and public overrides.
 *
 * @param {object} witness - Rule witness and parser setting.
 * @param {boolean} isProtected - Whether both public protections are appended.
 * @param {boolean} [shouldFix] - Whether ESLint should apply automatic fixes.
 * @returns {ESLint} Configured linter.
 */
function createLinter(witness, isProtected, shouldFix = false) {
    return new ESLint({
        overrideConfigFile: true,
        fix: shouldFix,
        overrideConfig: [
            { plugins: { unicorn, sfmc: sfmcPlugin } },
            { files: ['**/*.html'], processor: 'sfmc/sfmc' },
            {
                files: ['**/*.{js,mjs,ssjs}'],
                languageOptions: {
                    ecmaVersion: witness.ecmaVersion ?? 5,
                    sourceType: 'script',
                },
                rules: {
                    [`unicorn/${witness.rule}`]: witness.options
                        ? ['error', witness.options]
                        : 'error',
                },
            },
            ...(isProtected
                ? [sfmcPlugin.configs['unicorn-ssjs'], sfmcPlugin.configs['unicorn-ssjs-embedded']]
                : []),
        ],
    });
}

/**
 * Assert the exact upstream fix, suggestion, or diagnostic-only contract.
 *
 * @param {object} witness - Expected report and replacement.
 * @param {object} result - ESLint result before applying fixes.
 * @param {boolean} isEmbedded - Whether processor mapping strips edits.
 * @returns {void}
 */
function assertUpstreamReport(witness, result, isEmbedded) {
    assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
    assert.equal(result.messages.length, 1, JSON.stringify(result.messages));
    const [diagnostic] = result.messages;
    assert.equal(diagnostic.ruleId, `unicorn/${witness.rule}`);
    if (isEmbedded) {
        // supportsAutofix:false removes fixes AND suggestions, not diagnostics.
        assert.equal(diagnostic.fix, undefined);
        assert.equal(diagnostic.suggestions, undefined);
        return;
    }
    if (witness.kind === 'diagnostic') {
        assert.match(diagnostic.message, witness.message ?? /\.includes\(\)/);
        assert.equal(diagnostic.fix, undefined);
        assert.equal(diagnostic.suggestions, undefined);
        return;
    }
    let edit;
    if (witness.kind === 'suggestion') {
        assert.equal(diagnostic.fix, undefined);
        assert.equal(diagnostic.suggestions.length, witness.suggestions ?? 1);
        edit = diagnostic.suggestions[witness.suggestion ?? 0].fix;
    } else {
        assert.ok(diagnostic.fix);
        assert.equal(diagnostic.suggestions, undefined);
        edit = diagnostic.fix;
    }
    assert.equal(
        witness.code.slice(0, edit.range[0]) + edit.text + witness.code.slice(edit.range[1]),
        witness.output,
    );
}

describe('Unicorn 80 syntax/API and measured-target protection witnesses', () => {
    it('executes the intended upstream major version', () => {
        assert.match(unicorn.meta.version, /^80\./);
    });

    for (const witness of witnesses) {
        for (const embedded of [false, true]) {
            const filePath = embedded ? 'protection.html' : 'protection.ssjs';
            const source = embedded
                ? '<script runat="server">' + witness.code + '</script>'
                : witness.code;

            it(`${witness.rule}: upstream report in ${filePath}`, async () => {
                const [result] = await createLinter(witness, false).lintText(source, { filePath });
                assertUpstreamReport(witness, result, embedded);
            });

            it(`${witness.rule}: scoped protection in ${filePath}`, async () => {
                for (const fix of [false, true]) {
                    const [result] = await createLinter(witness, true, fix).lintText(source, {
                        filePath,
                    });
                    assert.equal(result.fatalErrorCount, 0);
                    assert.deepEqual(result.messages, []);
                    assert.equal(result.output ?? source, source);
                }
            });
        }

        for (const filePath of ['browser.js', 'hook.mjs']) {
            it(`${witness.rule}: protections do not leak into ${filePath}`, async () => {
                const [result] = await createLinter(witness, true).lintText(witness.code, {
                    filePath,
                });
                assertUpstreamReport(witness, result, false);
            });
        }
    }

    // Reuse the existing splice-defect suite rather than restating native bugs.
    // These only establish the upstream's ownership/used-return suggestion guards.
    for (const code of [
        'function update() { var values = [1,2,3]; var alias = values; values.splice(1,1,9); }',
        'function update() { var values = [1,2,3]; return values.splice(1,1,9); }',
    ]) {
        for (const filePath of ['guard.ssjs', 'guard.html', 'ordinary.js']) {
            it(`no-array-splice: eligibility guard in ${filePath}: ${code}`, async () => {
                const source = filePath.endsWith('.html')
                    ? '<script runat="server">' + code + '</script>'
                    : code;
                const [result] = await createLinter({ rule: 'no-array-splice' }, false).lintText(
                    source,
                    { filePath },
                );
                assert.equal(result.fatalErrorCount, 0);
                assert.deepEqual(result.messages, []);
            });
        }
    }

    it('no-for-loop remains conditionally inert with strict ES5 block scoping', async () => {
        const witness = { ...witnesses[0], ecmaVersion: 5 };
        for (const filePath of ['strict.ssjs', 'strict.html']) {
            const source = filePath.endsWith('.html')
                ? '<script runat="server">' + witness.code + '</script>'
                : witness.code;
            const [result] = await createLinter(witness, false).lintText(source, { filePath });
            assert.equal(result.fatalErrorCount, 0);
            assert.deepEqual(result.messages, []);
        }
    });
});
