// Checks hand-written fixtures before they go into audit/unicorn/probes/adaptations.json.
// Usage: node scripts/unicorn-probe/check-fixtures.mjs <slice.json> <result.json>
// slice.json: [{ id, code, ... }] as written by prepare.mjs (ADAPT_OUT); result.json: [{ id, fixtures }]
// or [{ id, skip: '<reason>' }] when the sample cannot run in the reference engine either.
// Every fixture must parse as ES5, and the sample must then run in Node without a
// ReferenceError or TypeError. Prints one line per id and exits 1 if any fails.
import { analyze, readJson, runNode } from './library.mjs';

const [sliceFile, resultFile] = process.argv.slice(2);
const slice = new Map(readJson(sliceFile).map((entry) => [entry.id, entry]));
let failed = 0;
for (const { id, fixtures, skip } of readJson(resultFile)) {
    const entry = slice.get(id);
    let problem;
    if (!entry) {
        problem = 'unknown id';
    } else if (skip) {
        process.stdout.write(`skip ${id.slice(0, 16)} ${skip}\n`);
        continue;
    } else if (typeof fixtures === 'string' && analyze(fixtures, 5).ok) {
        const result = runNode(`${fixtures}\n${entry.code}`);
        if (result.threw && /^(ReferenceError|TypeError):/.test(result.message)) {
            problem = result.message;
        }
    } else {
        problem = 'fixtures are not ES5';
    }
    failed += problem ? 1 : 0;
    process.stdout.write(`${problem ? 'FAIL' : 'ok  '} ${id.slice(0, 16)} ${problem ?? ''}\n`);
}
process.exitCode = failed ? 1 : 0;
