// Shared helpers for the unicorn rule-example probes (see audit/unicorn/probes/README.md).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { Linter } from 'eslint';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const PROBE_DIR = path.join(ROOT, 'audit/unicorn/probes');
export const RECORDS_FILE = path.join(PROBE_DIR, 'records.json');

// ES3 serializer, evaluated as source both in Node and in SSJS so both engines print
// values the same way. Avoids JSON (absent before Core loading) and the no-argument
// Array#sort (throws in SSJS) and regex literals with escaped backslashes (a CloudPage rejects
// the whole page with HTTP 422).
export const SERIALIZER = String.raw`function __ser(v, depth) {
    if (depth === undefined) { depth = 0; }
    var t = typeof v;
    if (v === null) { return 'null'; }
    if (t === 'undefined') { return 'undefined'; }
    if (t === 'number') {
        if (v !== v) { return 'NaN'; }
        if (v === 0 && 1 / v < 0) { return '-0'; }
        return String(v);
    }
    if (t === 'string') {
        var s = '';
        for (var c = 0; c < v.length; c++) {
            var ch = v.charAt(c);
            s += ch === '\\' ? '\\\\' : ch === '"' ? '\\"' : ch === '\n' ? '\\n' : ch === '\r' ? '\\r' : ch;
        }
        return '"' + s + '"';
    }
    if (t === 'boolean') { return String(v); }
    if (t === 'function') { return 'function'; }
    if (depth > 3) { return '...'; }
    var cls = Object.prototype.toString.call(v);
    if (cls === '[object Date]') { return 'Date(' + v.getTime() + ')'; }
    if (cls === '[object RegExp]') { return String(v); }
    var parts = [];
    if (cls === '[object Array]') {
        for (var i = 0; i < v.length; i++) { parts.push(__ser(v[i], depth + 1)); }
        return '[' + parts.join(',') + ']';
    }
    var keys = [];
    for (var k in v) {
        if (Object.prototype.hasOwnProperty.call(v, k)) { keys.push(k); }
    }
    keys.sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
    for (var j = 0; j < keys.length; j++) { parts.push(keys[j] + ':' + __ser(v[keys[j]], depth + 1)); }
    return '{' + parts.join(',') + '}';
}`;

// Runs one snippet: seeds are declared in a fresh function scope, the snippet runs through
// direct eval (so a syntax error stays inside this snippet), and the values of the
// snippet's own top-level names and of the seeds are read in the same eval scope.
// Returns ES3 source for a function expression returning "ok|<value>" or "threw|<name>:<message>".
//
// The eval runs inside a one-pass loop: in SSJS a `break` in a `switch` leaves the switch and
// ends the nearest enclosing loop, even across function boundaries. The loop takes that break,
// so it cannot end the page's loop; the sample is then reported as "BreakLeak".
export function runnerSource(code, seeds, names) {
    const reads = names.map((n) => `typeof ${n} === 'undefined' ? undefined : ${n}`).join(', ');
    // The try/catch sits inside the evaluated source: SSJS reports an error thrown inside
    // eval to an outer catch only as an opaque "JsException". Its fields are read one by one
    // because String() of an object created in that catch throws in SSJS.
    const source =
        `try {\n${code}\n;[${reads}]\n} catch (__x) { ({ __threw: String(__x && __x.message !== undefined ? __x.message : __x), ` +
        `__name: String(__x && __x.name ? __x.name : '') }) }`;
    return (
        `function () {\n` +
        Object.entries(seeds)
            .map(([n, v]) => `    var ${n} = ${v};\n`)
            .join('') +
        `    try {\n` +
        `        var __v = '__unset';\n` +
        `        for (var __once = 0; __once < 1; __once++) { __v = eval(${JSON.stringify(source)}); }\n` +
        `        if (__v === '__unset') { return 'threw|BreakLeak:a break left its switch and ended the enclosing loop'; }\n` +
        `        if (__v && __v.__threw !== undefined) { return 'threw|' + __v.__name + ':' + __v.__threw; }\n` +
        `        return 'ok|' + __ser(__v);\n` +
        `    } catch (__e) { return 'threw|' + (__e && __e.name ? __e.name : '') + ':' + String(__e && __e.message !== undefined ? __e.message : __e); }\n` +
        `}`
    );
}

export const sha = (text) => createHash('sha256').update(text).digest('hex');
export const normalize = (code) => code.replaceAll('\r\n', '\n').trim();
export const idOf = (code) => sha(normalize(code));

// The level a rule is probed with. Unicorn lists its non-recommended rules as `off`; at
// that level the rule does not run and no fix is recorded.
export const probeLevel = (level) =>
    [undefined, 0, 'off'].includes(Array.isArray(level) ? level[0] : level) ? 'error' : level;

export function readJson(file, fallback) {
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback;
}

// Writes JSON with object keys sorted at the top level of `records`, for stable diffs.
export function writeJson(file, value) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(value, undefined, 4) + '\n');
}

const linter = new Linter({ configType: 'flat' });

// Parses `code`; returns { ok, scope } where scope has the free and declared top-level names.
export function analyze(code, ecmaVersion) {
    let captured;
    const capture = {
        create(context) {
            return {
                'Program:exit'(node) {
                    const global = context.sourceCode.scopeManager.acquire(node) ?? undefined;
                    captured = global;
                },
            };
        },
    };
    const messages = linter.verify(code, {
        files: ['**/*.js'],
        languageOptions: { ecmaVersion, sourceType: 'script', globals: {} },
        plugins: { probe: { rules: { capture } } },
        rules: { 'probe/capture': 'error' },
    });
    const fatal = messages.find((m) => m.fatal);
    if (fatal || !captured) {
        return { ok: false, error: fatal?.message ?? 'no scope' };
    }
    // Only names the sample declares itself (ESLint also lists configured globals here).
    const declared = captured.variables.filter((v) => v.defs.length > 0).map((v) => v.name);
    const free = [...new Set(captured.through.map((r) => r.identifier.name))];
    // How each free name is used: called directly, or with members read / called on it.
    const usage = {};
    for (const { identifier } of captured.through) {
        const use = (usage[identifier.name] ??= { called: false, calls: [], props: [] });
        const parent = identifier.parent;
        if (
            (parent?.type === 'CallExpression' || parent?.type === 'NewExpression') &&
            parent.callee === identifier
        ) {
            use.called = true;
        } else if (
            parent?.type === 'MemberExpression' &&
            parent.object === identifier &&
            !parent.computed &&
            parent.property.type === 'Identifier'
        ) {
            const list =
                parent.parent?.type === 'CallExpression' && parent.parent.callee === parent
                    ? use.calls
                    : use.props;
            if (!list.includes(parent.property.name)) {
                list.push(parent.property.name);
            }
        }
    }
    return { ok: true, declared, free, usage };
}

export const parsesEs5 = (code) => analyze(code, 5).ok;

// ── Fixture values for free identifiers ─────────────────────────────────────────────────
// Chosen by name, then shaped by use: a name that is called becomes a function; an object
// seed gets the members the sample reads or calls. Seeds are ES3 source, used unchanged in
// Node and in SSJS.
const SEED_RULES = [
    [/^console$/, '{ log: function () {}, error: function () {}, warn: function () {} }'],
    [
        /^(fn|func|callback|cb|handler|predicate|iteratee|mapper|transform|getter|compare\w*)$|(Callback|Fn|Function|Handler)$/,
        'function (x) { return x; }',
    ],
    [/^(error|err|exception)$/i, 'new Error("boom")'],
    [/date/i, 'new Date(1234567890123)'],
    [/^(regex|regexp|re|pattern)$/i, '/a/g'],
    [/^(is|has|should|can)[A-Z]|^(condition|bool|flag|test|ok)$/, 'true'],
    [
        /^(i|j|k|n|x|y|z|index|count|length|num|number|offset|start|end|size|max|min|position|integer|amount|total|limit|width|height|depth)$/i,
        '2',
    ],
    [
        /^(string|str|text|name|char|character|message|path|url|prefix|suffix|word|line|key|label|title|separator|delimiter|char\w*|\w*string|\w*Name|\w*Text)$/i,
        '"Hello World"',
    ],
    [/^(foo|bar|baz|qux|array|arr|list|items|elements|values|numbers|collection|\w+s)$/i, 'ARRAY'],
];
// Host globals that SSJS lacks but samples use only incidentally: seeded in both engines.
const ALWAYS_SEED = new Set(['console']);
const ARRAY_SEED = '[3, 1, 2]';
const OBJECT_KEYS = ['a: 1', 'b: 2', 'c: 3'];
const MEMBER_CALL = 'function () { return [3, 1, 2]; }';
// A change of the serializer or the seeds changes what a run prints, so it clears the live
// results. The runner is versioned separately (`runnerVersion`): its changes only contain
// failures and leave the printed values of completed samples unchanged.
export const runnerVersion = sha(runnerSource('x', { y: '1' }, ['x'])).slice(0, 12);
export const fixturesVersion = sha(
    SERIALIZER +
        JSON.stringify(SEED_RULES.map(([re, v]) => [String(re), v])) +
        ARRAY_SEED +
        [...ALWAYS_SEED].join(',') +
        OBJECT_KEYS.join(',') +
        MEMBER_CALL,
).slice(0, 12);

const vmGlobals = new Set(
    // Globals of a bare context plus the host's web APIs (URL, …): never seeded.
    Object.getOwnPropertyNames(globalThis),
);

function seedFor(name, use) {
    if (use.called) {
        return 'function (x) { return x; }';
    }
    const rule = SEED_RULES.find(([re]) => re.test(name))?.[1];
    if (rule === 'ARRAY') {
        return ARRAY_SEED;
    }
    if (rule) {
        return rule;
    }
    const members = [
        ...OBJECT_KEYS.filter((k) => !use.calls.includes(k[0]) && !use.props.includes(k[0])),
        ...use.calls.map((m) => `${JSON.stringify(m)}: ${MEMBER_CALL}`),
        ...use.props.map((m) => `${JSON.stringify(m)}: [3, 1, 2]`),
    ];
    return `{ ${members.join(', ')} }`;
}

// The code each live variant runs: hand-written fixtures (if any) followed by the sample
// as written (`a`) and, when that is not ES5, the sample with const/let → var (`d`).
//
// @param record
export function variantsOf(record) {
    const prefix = record.fixtures ? `${record.fixtures}\n` : '';
    const variants = { a: prefix + record.code };
    if (record.downlevel) {
        variants.d = prefix + record.downlevel;
    }
    return variants;
}

function byCodeUnit(a, b) {
    if (a === b) {
        return 0;
    }
    return a < b ? -1 : 1;
}

// Free names to seed and the names whose values are read after the run.
export function plan(code) {
    const scope = analyze(code, 'latest');
    if (!scope.ok) {
        return { seeds: {}, names: [] };
    }
    const seeds = Object.fromEntries(
        scope.free
            .filter((n) => !vmGlobals.has(n) || ALWAYS_SEED.has(n))
            .map((n) => [n, seedFor(n, scope.usage[n])]),
    );
    // Code-unit order, as the default sort: the order of the printed values depends on it.
    const names = [...new Set([...scope.declared, ...Object.keys(seeds)])].toSorted(byCodeUnit);
    return { seeds, names };
}

// Rewrites `const` / `let` declarations to `var` (token based, so strings and comments are
// untouched). Returns undefined when there is nothing to rewrite.
//
// @param code
export function downlevel(code) {
    const source = linter.verify(code, {
        files: ['**/*.js'],
        languageOptions: { ecmaVersion: 'latest', sourceType: 'script' },
    });
    if (source.some((m) => m.fatal)) {
        return;
    }
    const sourceCode = linter.getSourceCode();
    const edits = sourceCode.ast.tokens.filter(
        (t, index, all) =>
            (t.type === 'Keyword' && t.value === 'const') ||
            (t.type === 'Identifier' &&
                t.value === 'let' &&
                (all[index + 1]?.type === 'Identifier' ||
                    (all[index + 1]?.type === 'Punctuator' &&
                        ['{', '['].includes(all[index + 1].value)))),
    );
    if (edits.length === 0) {
        return;
    }
    let out = code;
    for (const t of edits.toReversed()) {
        out = out.slice(0, t.range[0]) + 'var' + out.slice(t.range[1]);
    }
    return out;
}

// Samples may reject promises; those rejections are not part of the synchronous result.
process.on('unhandledRejection', () => {});

// Web APIs Node has but a bare vm context lacks (URL, URLSearchParams, …). No process, fetch or timers.
const bare = new Set(vm.runInNewContext('Object.getOwnPropertyNames(globalThis)'));
const hostWebGlobals = () =>
    Object.fromEntries(
        Object.getOwnPropertyNames(globalThis)
            .filter(
                (n) =>
                    !bare.has(n) &&
                    (/^[A-Z]/.test(n) || ['structuredClone', 'atob', 'btoa'].includes(n)),
            )
            .map((n) => [n, globalThis[n]]),
    );

// Runs a sample in Node (the reference engine) with the same seeds and serializer as SSJS.
export function runNode(code) {
    const { seeds, names } = plan(code);
    try {
        const out = vm.runInNewContext(
            `${SERIALIZER}\n(${runnerSource(code, seeds, names)})()`,
            hostWebGlobals(),
            { timeout: 1000, microtaskMode: 'afterEvaluate' },
        );
        const [status, ...rest] = out.split('|');
        const value = rest.join('|');
        return status === 'ok' ? { threw: false, value } : { threw: true, message: value };
    } catch (ex) {
        return {
            threw: true,
            message: `harness:${ex.message}`,
            timeout: /timed out/.test(ex.message),
        };
    }
}

// Identity of one live run: the code it evaluates plus its seeds and read names. A result
// is valid only for the run hash it was produced with.
export function runHash(code) {
    const { seeds, names } = plan(code);
    return sha(JSON.stringify([code, seeds, names])).slice(0, 12);
}

export const VARIANT_NAMES = { a: 'asWritten', d: 'downlevel' };
export const CONTEXT_NAMES = ['preCore', 'core115'];

// Compares one variant's SSJS result in one context with Node's.
function compare(node, ssjs, code) {
    if (!ssjs) {
        return 'not-run';
    }
    if (node.threw && ssjs.threw) {
        return 'both-throw';
    }
    if (node.threw) {
        return 'ssjs-only';
    }
    if (ssjs.threw) {
        return analyze(code, 5).ok ? 'throws' : 'syntax';
    }
    return ssjs.value === node.value ? 'same' : 'differs';
}

// Recomputes record.verdict from record.node and record.ssjs for every variant it has.
export function setVerdicts(record) {
    record.verdict = {};
    const variants = Object.entries(variantsOf(record));
    for (const [key, source] of variants) {
        const name = VARIANT_NAMES[key];
        const node = record.node?.[name];
        if (!node) {
            continue;
        }
        if (node.timeout) {
            record.verdict[name] = 'not-run';
            continue;
        }
        const [pre, core] = CONTEXT_NAMES.map((context) =>
            compare(node, record.ssjs?.[key]?.[context], source),
        );
        record.verdict[name] = pre === core ? pre : `preCore:${pre},core115:${core}`;
    }
}
