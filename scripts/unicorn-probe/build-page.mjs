// Writes SSJS probe pages for every record run that has no live result yet.
// Usage: node scripts/unicorn-probe/build-page.mjs <outputDirectory> [--size 120] [--limit N]
// Output: <outputDirectory>/batch-<n>-<context>.ssjs and <outputDirectory>/batches.json (run keys per batch).
import path from 'node:path';
import {
    RECORDS_FILE,
    SERIALIZER,
    plan,
    readJson,
    runHash,
    runnerSource,
    variantsOf,
    writeJson,
} from './library.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

const [outputDirectory, ...flags] = process.argv.slice(2);
const flag = (name, fallback) => {
    const index = flags.indexOf(`--${name}`);
    return index === -1 ? fallback : Number(flags[index + 1]);
};
const size = flag('size', 120);
const limit = flag('limit', Infinity);
const CONTEXTS = {
    preCore: '',
    core115: 'Platform.Load("core", "1.1.5");\n',
};
// Samples that change built-ins run last in a page, so they cannot affect other samples.
const MUTATES =
    /\b(Array|Object|String|Number|Function|Date|RegExp|Math|Error|Boolean)\.prototype\.\w+\s*=|Object\.(defineProperty|assign|setPrototypeOf)\(\s*(Array|Object|String|Number|Function|Math|Date|RegExp)\b|\b(Array|Object|String|Number|Math|JSON|Date|RegExp)\.\w+\s*=[^=]/;

const { records } = readJson(RECORDS_FILE);
const runs = [];
for (const record of Object.values(records)) {
    const variants = Object.entries(variantsOf(record));
    for (const [variant, code] of variants) {
        const node = variant === 'a' ? record.node?.asWritten : record.node?.downlevel;
        if (node?.timeout) {
            continue;
        }
        for (const context of Object.keys(CONTEXTS)) {
            if (record.ssjs?.[variant]?.[context] === undefined) {
                runs.push({
                    key: `${record.id.slice(0, 16)}:${variant}:${runHash(code)}`,
                    code,
                    context,
                    mutates: MUTATES.test(code),
                });
            }
        }
    }
}

const MIN_RUNS = 80;
const probed = Object.values(records).filter(
    (r) => r.es5 && !r.fixtures && r.ssjs?.a?.preCore && r.ssjs?.a?.core115,
);
function padFor(count) {
    return probed
        .slice(0, Math.max(0, MIN_RUNS - count))
        .map((r, index) => ({ key: `pad-${index}`, code: r.code }));
}

mkdirSync(outputDirectory, { recursive: true });
const batches = [];
for (const [context, prefix] of Object.entries(CONTEXTS)) {
    const pending = runs
        .filter((r) => r.context === context)
        .slice(0, limit)
        .toSorted((a, b) => Number(a.mutates) - Number(b.mutates));
    // Keep mutating samples apart: each gets the end of its own batch.
    const safe = pending.filter((r) => !r.mutates);
    const mutating = pending.filter((r) => r.mutates);
    const groups = [];
    for (let index = 0; index < safe.length; index += size) {
        groups.push(safe.slice(index, index + size));
    }
    if (mutating.length > 0 && groups.length === 0) {
        groups.push([]);
    }
    for (const [index, r] of mutating.entries()) {
        groups[index % groups.length].push(r);
    }
    for (const [index, group] of groups.entries()) {
        const label = `batch-${String(index + 1).padStart(2, '0')}-${context}`;
        // A probe page with only a few samples was rejected with HTTP 422 (2026-11-29, cause
        // unknown; pages with 75+ samples passed). Small batches are padded with ES5 samples
        // that already have a result; ingest.mjs ignores their `pad-<n>` keys.
        const padding = padFor(group.length);
        const body = [...group, ...padding]
            .map((r) => {
                const { seeds, names } = plan(r.code);
                return `    [${JSON.stringify(r.key)}, ${runnerSource(r.code, seeds, names).replaceAll('\n', '\n    ')}]`;
            })
            .join(',\n');
        const page =
            `/* unicorn rule-example probe ${label} */\n${prefix}(function () {\n` +
            `function w(s) { Platform.Response.Write(s + "\\n"); }\n${SERIALIZER}\n` +
            `w("START|${label}");\nvar __runs = [\n${body}\n];\n` +
            // The key is read before the run and the runner is called as a plain function:
            // in SSJS `Array(n)` without `new` writes into `this`, which would otherwise be
            // the [key, runner] pair.
            `for (var __i = 0; __i < __runs.length; __i++) {\n` +
            `    var __k = __runs[__i][0], __f = __runs[__i][1], __r;\n` +
            `    try { __r = __f(); } catch (__e) { __r = 'threw|harness:' + __e.message; }\n` +
            `    w('R|' + __k + '|' + __r);\n}\n` +
            `w("DONE|${label}");\n})();\n`;
        writeFileSync(path.join(outputDirectory, `${label}.ssjs`), page);
        batches.push({ label, context, keys: group.map((r) => r.key) });
    }
}
writeJson(path.join(outputDirectory, 'batches.json'), batches);
process.stdout.write(
    `${JSON.stringify({
        runs: runs.length,
        batches: batches.length,
        sizes: batches.map((b) => b.keys.length),
    })}\n`,
);
