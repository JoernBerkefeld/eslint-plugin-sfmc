// Merges live probe responses into audit/unicorn/probes/records.json and sets verdicts.
// Usage: node scripts/unicorn-probe/ingest.mjs <evidence-dir> <response.txt> [...]
// <evidence-dir> is stored with each result, relative to the workspace root.
// A result line is `R|<id16>:<variant>:<runHash>|ok|<value>` or `…|threw|<message>`; a line
// whose run hash does not match the record's current one is stale and is rejected.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
    CONTEXT_NAMES,
    RECORDS_FILE,
    readJson,
    setVerdicts,
    variantsOf,
    writeJson,
} from './library.mjs';

const [evidenceDirectory, ...files] = process.argv.slice(2);
const store = readJson(RECORDS_FILE);
const byPrefix = new Map();
for (const record of Object.values(store.records)) {
    const prefix = record.id.slice(0, 16);
    if (byPrefix.has(prefix)) {
        throw new Error(`ambiguous id prefix ${prefix}`);
    }
    byPrefix.set(prefix, record);
}

let merged = 0;
for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const start = /^START\|batch-\d+-(\w+)\r?$/m.exec(text);
    if (!start || !text.includes('DONE|')) {
        throw new Error(`${file}: incomplete response (no START/DONE)`);
    }
    const context = start[1];
    if (!CONTEXT_NAMES.includes(context)) {
        throw new Error(`${file}: unknown context ${context}`);
    }
    const evidence = path.posix.join(evidenceDirectory, path.basename(file));
    for (const line of text.split('\n')) {
        const match = /^R\|([\da-f]{16}):([ad]):([\da-f]{12})\|(ok|threw)\|(.*)$/.exec(
            line.trimEnd(),
        );
        if (!match) {
            continue;
        }
        const [, prefix, variant, hash, status, rest] = match;
        const record = byPrefix.get(prefix);
        if (!record) {
            throw new Error(`${file}: unknown record ${prefix}`);
        }
        if (variantsOf(record)[variant] === undefined) {
            throw new Error(`${file}: ${prefix} has no variant ${variant}`);
        }
        if (record.runHash?.[variant] !== hash) {
            throw new Error(`${file}: ${prefix}:${variant} is stale (run hash ${hash})`);
        }
        record.ssjs ??= {};
        record.ssjs[variant] ??= {};
        record.ssjs[variant][context] =
            status === 'ok'
                ? { threw: false, value: rest, evidence }
                : { threw: true, message: rest, evidence };
        merged++;
    }
}

const tally = {};
for (const record of Object.values(store.records)) {
    setVerdicts(record);
    for (const [name, verdict] of Object.entries(record.verdict)) {
        tally[`${name}:${verdict}`] = (tally[`${name}:${verdict}`] ?? 0) + 1;
    }
}
writeJson(RECORDS_FILE, store);
process.stdout.write(`${JSON.stringify({ merged, tally }, undefined, 2)}\n`);
