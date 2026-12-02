// Builds the probe records for the installed eslint-plugin-unicorn version.
// Usage: node scripts/unicorn-probe/prepare.mjs <unicorn-repo-checkout-at-the-installed-tag>
//
// - extracts the ✅ (docs-pass) and ❌ examples from docs/rules/<rule>.md;
// - applies the installed rule's fix and suggestions to every ❌ example that is ES5
//   (as written or after const/let → var) and keeps the outputs;
// - runs every sample in Node (reference) through the shared ES3 serializer;
// - writes audit/unicorn/probes/records.json and manifest-<version>.json. A record whose id
//   already exists keeps its live results; only `seenIn` grows.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { Linter } from 'eslint';
import unicorn from 'eslint-plugin-unicorn';
import sfmc from '../../src/index.js';
import {
    PROBE_DIR,
    RECORDS_FILE,
    ROOT,
    SERIALIZER,
    analyze,
    fixturesVersion,
    runHash,
    runNode,
    runnerVersion,
    setVerdicts,
    variantsOf,
    downlevel,
    idOf,
    normalize,
    probeLevel,
    readJson,
    sha,
    writeJson,
} from './library.mjs';

const version = readJson(
    path.join(ROOT, 'node_modules/eslint-plugin-unicorn/package.json'),
).version;
const repository = process.argv[2];
if (!repository) {
    throw new Error('usage: prepare.mjs <unicorn checkout>');
}
const audit = readJson(path.join(ROOT, `audit/unicorn/${version}.json`));
if (!audit) {
    throw new Error(`audit/unicorn/${version}.json is missing — audit the version first`);
}

// ── Docs samples ────────────────────────────────────────────────────────────────────────
const MARK = /^\s*\/\/\s*(✅|❌)/u;
function samples(markdown) {
    const out = [];
    let section = '';
    const lines = markdown.replaceAll('\r\n', '\n').split('\n');
    for (let index = 0; index < lines.length; index++) {
        const heading = /^#{2,}\s+(.*)$/.exec(lines[index]);
        if (heading) {
            section = heading[1].trim();
        }
        const fence = /^```(js|javascript)\s*$/.exec(lines[index]);
        if (!fence) {
            continue;
        }
        const body = [];
        for (index++; index < lines.length && !/^```\s*$/.test(lines[index]); index++) {
            body.push(lines[index]);
        }
        let current;
        for (const line of body) {
            const mark = MARK.exec(line);
            if (mark) {
                current = { pass: mark[1] === '✅', lines: [], section };
                out.push(current);
            } else if (current) {
                current.lines.push(line);
            }
        }
    }
    return out
        .map((s) => ({ pass: s.pass, section: s.section, code: normalize(s.lines.join('\n')) }))
        .filter((s) => s.code);
}

// ── Fix outputs ─────────────────────────────────────────────────────────────────────────
const linter = new Linter({ configType: 'flat' });
const recommended = unicorn.configs.recommended.rules;
const configFor = (rule) => [
    {
        files: ['**/*.js'],
        plugins: { unicorn },
        languageOptions: sfmc.configs.ssjs.languageOptions,
        rules: { [`unicorn/${rule}`]: probeLevel(recommended[`unicorn/${rule}`]) },
    },
];
const applyFix = (code, fix) => code.slice(0, fix.range[0]) + fix.text + code.slice(fix.range[1]);

function fixOutputs(rule, input) {
    const outputs = [];
    const fixed = linter.verifyAndFix(input, configFor(rule), { filename: 'x.js' });
    if (fixed.fixed && fixed.output !== input) {
        outputs.push({ kind: 'fix-output', code: normalize(fixed.output) });
    }
    const messages = linter.verify(input, configFor(rule), { filename: 'x.js' });
    for (const message of messages) {
        const suggestions = message.suggestions ?? [];
        for (const suggestion of suggestions) {
            outputs.push({
                kind: 'suggestion-output',
                code: normalize(applyFix(input, suggestion.fix)),
            });
        }
    }
    return outputs;
}

// ── Build ───────────────────────────────────────────────────────────────────────────────
const store = readJson(RECORDS_FILE, { records: {} });
const adaptations = readJson(path.join(PROBE_DIR, 'adaptations.json'), {});
const records = store.records;
const touch = (code, kind, rule, extra = {}) => {
    const id = idOf(code);
    const record = (records[id] ??= {
        id,
        code,
        kinds: [],
        rules: [],
        sourceVersion: version,
        seenIn: [],
    });
    for (const [key, value] of [
        ['kinds', kind],
        ['rules', rule],
        ['seenIn', version],
    ]) {
        if (record[key].includes(value)) {
            continue;
        }

        record[key].push(value);
        record[key].sort((a, b) => a.localeCompare(b));
    }
    if (extra.fixOf && !(record.fixOf ?? []).includes(extra.fixOf)) {
        record.fixOf = [...(record.fixOf ?? []), extra.fixOf].toSorted((a, b) =>
            a.localeCompare(b),
        );
    }
    if (kind === 'docs-pass' && extra.section) {
        record.sections = [...new Set([...(record.sections ?? []), extra.section])].toSorted(
            (a, b) => a.localeCompare(b),
        );
    }
    return id;
};

const manifest = { unicornVersion: version, fixturesVersion, rules: {} };
const documentationDirectory = path.join(repository, 'docs/rules');
const documented = new Set(readdirSync(documentationDirectory).map((f) => f.replace(/\.md$/, '')));
for (const { rule } of audit.rules) {
    const entry = { docsPass: [], fixes: [] };
    manifest.rules[rule] = entry;
    if (!documented.has(rule)) {
        entry.note = 'no-docs';
        continue;
    }
    const ruleSamples = samples(
        readFileSync(path.join(documentationDirectory, `${rule}.md`), 'utf8'),
    );
    for (const sample of ruleSamples) {
        if (sample.pass) {
            entry.docsPass.push(touch(sample.code, 'docs-pass', rule, { section: sample.section }));
            continue;
        }
        const variant = analyze(sample.code, 5).ok ? sample.code : downlevel(sample.code);
        if (!variant || !analyze(variant, 5).ok) {
            continue;
        }
        const outputs = fixOutputs(rule, variant);
        if (outputs.length === 0) {
            continue;
        }
        const input = touch(normalize(variant), 'fix-input', rule);
        entry.fixes.push({
            input,
            outputs: outputs.map((o) => touch(o.code, o.kind, rule, { fixOf: input })),
        });
    }
    if (entry.docsPass.length === 0 && entry.fixes.length === 0) {
        entry.note = 'no-example';
    }
}

// Variants, Node reference and the adaptation queue.
const needsAdaptation = [];
for (const record of Object.values(records)) {
    if (!record.seenIn.includes(version)) {
        continue;
    }
    // Hand-written fixtures go in front of the unchanged sample (see adaptations.json).
    const fixtures = adaptations[record.id]?.fixtures;
    const isChanged = (record.fixtures ?? null) !== (fixtures ?? null);
    record.adapted = Boolean(fixtures);
    const skip = adaptations[record.id]?.skip;
    if (skip) {
        record.referenceNote = skip;
    } else {
        delete record.referenceNote;
    }
    if (fixtures) {
        record.fixtures = fixtures;
    } else {
        delete record.fixtures;
    }
    delete record.runnable;
    record.es5 = analyze(record.code, 5).ok;
    const lowered = record.es5 ? undefined : downlevel(record.code);
    if (lowered && analyze(lowered, 5).ok) {
        record.downlevel = lowered;
    } else {
        delete record.downlevel;
    }
    if (isChanged || record.fixturesVersion !== fixturesVersion) {
        record.fixturesVersion = fixturesVersion;
        delete record.ssjs;
        delete record.verdict;
    }
    const variants = variantsOf(record);
    // A live result belongs to the exact code, seeds and read names it ran with. A record
    // without a run hash adopts the current one once (results probed before hashes existed).
    const hashes = Object.fromEntries(
        Object.entries(variants).map(([key, code]) => [key, runHash(code)]),
    );
    const probedKeys = Object.keys(record.ssjs ?? {});
    for (const key of probedKeys) {
        const isStale = record.runHash
            ? record.runHash[key] !== hashes[key]
            : hashes[key] === undefined;
        if (isStale) {
            delete record.ssjs[key];
        }
    }
    record.runHash = hashes;
    record.node = { asWritten: runNode(variants.a) };
    if (variants.d) {
        record.node.downlevel = runNode(variants.d);
    }
    // The Node reference was just recomputed, so the verdicts are recomputed too.
    setVerdicts(record);
    const reference = record.node.downlevel ?? record.node.asWritten;
    if (
        !skip &&
        !fixtures &&
        reference.threw &&
        (record.es5 || record.downlevel) &&
        /^(ReferenceError|TypeError):/.test(reference.message) &&
        // A sample that throws on purpose is compared as it is.
        !/\bthrow\b/.test(record.code)
    ) {
        needsAdaptation.push({
            id: record.id,
            rules: record.rules,
            kinds: record.kinds,
            code: record.downlevel ?? record.code,
            nodeError: reference.message,
        });
    }
}

store.referenceEngine = `node ${process.version}`;
store.fixturesVersion = fixturesVersion;
store.runnerVersion = runnerVersion;
store.serializer = sha(SERIALIZER).slice(0, 12);
store.records = Object.fromEntries(
    Object.entries(records).toSorted(([a], [b]) => a.localeCompare(b)),
);
writeJson(RECORDS_FILE, store);
writeJson(path.join(PROBE_DIR, `manifest-${version}.json`), manifest);

const all = Object.values(records).filter((r) => r.seenIn.includes(version));
const count = (f) => all.filter(f).length;
process.stdout.write(
    `${JSON.stringify(
        {
            version,
            fixturesVersion,
            records: all.length,
            docsPass: count((r) => r.kinds.includes('docs-pass')),
            fixOutputs: count((r) => r.kinds.some((k) => k.endsWith('-output'))),
            fixInputs: count((r) => r.kinds.includes('fix-input')),
            es5AsWritten: count((r) => r.es5),
            es5AfterDownlevel: count((r) => r.downlevel),
            nodeTimeouts: count((r) => r.node.asWritten.timeout || r.node.downlevel?.timeout),
            needsAdaptation: needsAdaptation.length,
            rulesWithoutExample: Object.values(manifest.rules).filter((r) => r.note).length,
        },
        undefined,
        2,
    )}
`,
);
if (process.env.ADAPT_OUT) {
    writeJson(process.env.ADAPT_OUT, needsAdaptation);
}
