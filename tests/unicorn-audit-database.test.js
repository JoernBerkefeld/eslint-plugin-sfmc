import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import unicorn from 'eslint-plugin-unicorn';
import { probeLevel } from '../scripts/unicorn-probe/library.mjs';
import sfmcPlugin from '../src/index.js';

// Per-version audit records: audit/unicorn/<version>.json, one row per current rule.
// Rows of rules outside the recommended set have `recommended: false`.
const directory = new URL('../audit/unicorn/', import.meta.url);
const audits = readdirSync(directory)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(readFileSync(new URL(name, directory), 'utf8')));
const supported = audits.filter((audit) => audit.supported);
const overridden = Object.keys(sfmcPlugin.configs['unicorn-ssjs'].rules).toSorted((a, b) =>
    a.localeCompare(b),
);

// Live probe records of the rule samples: audit/unicorn/probes/ (see its README).
const probeDirectory = new URL('probes/', directory);
const probes = JSON.parse(readFileSync(new URL('records.json', probeDirectory), 'utf8'));
function probeManifest(version) {
    try {
        return JSON.parse(
            readFileSync(new URL(`manifest-${version}.json`, probeDirectory), 'utf8'),
        );
    } catch {
        return;
    }
}

const isRecommended = (row) => row.recommended !== false;

function enabledRecommended(plugin) {
    return Object.entries(plugin.configs.recommended.rules)
        .filter(([, level]) => ![0, 'off'].includes(Array.isArray(level) ? level[0] : level))
        .map(([name]) => name.replace(/^unicorn\//, ''))
        .toSorted((a, b) => a.localeCompare(b));
}

describe('Unicorn audit records', () => {
    it('every audit file is internally consistent', () => {
        for (const audit of audits) {
            const names = audit.rules.map((row) => row.rule);
            assert.equal(new Set(names).size, names.length, audit.unicornVersion);
            const recommended = audit.rules.filter((row) => isRecommended(row));
            assert.equal(audit.recommendedCount, recommended.length, audit.unicornVersion);
            assert.equal(
                audit.notRecommendedCount,
                audit.rules.length - recommended.length,
                audit.unicornVersion,
            );
            assert.equal(
                audit.offCount,
                recommended.filter((row) => row.verdict === 'off').length,
                audit.unicornVersion,
            );
            for (const row of audit.rules) {
                const verdicts = isRecommended(row)
                    ? ['off', 'active']
                    : ['off', 'active', 'not-applicable'];
                assert.ok(verdicts.includes(row.verdict), `${row.rule}: verdict`);
                assert.ok(row.reason && row.evidence.length > 0, `${row.rule}: reason/evidence`);
            }
        }
    });

    it('the installed unicorn version is audited, rule by rule', () => {
        const audit = audits.find((entry) => entry.unicornVersion === unicorn.meta.version);
        assert.ok(
            audit,
            `audit/unicorn/${unicorn.meta.version}.json is missing — audit this version`,
        );
        assert.ok(audit.supported);
        assert.deepEqual(
            audit.rules
                .filter((row) => isRecommended(row))
                .map((row) => row.rule)
                .toSorted((a, b) => a.localeCompare(b)),
            enabledRecommended(unicorn),
        );
        assert.deepEqual(
            audit.rules.map((row) => row.rule).toSorted((a, b) => a.localeCompare(b)),
            Object.keys(unicorn.rules)
                .filter((name) => !unicorn.rules[name].meta.deprecated)
                .toSorted((a, b) => a.localeCompare(b)),
        );
    });

    it('marks exactly the non-recommended rules without JavaScript support as not applicable', () => {
        const audit = audits.find((entry) => entry.unicornVersion === unicorn.meta.version);
        for (const row of audit.rules) {
            if (isRecommended(row)) {
                continue;
            }
            const { languages } = unicorn.rules[row.rule].meta;
            const supportsJs = languages.includes('js/js') || languages.includes('*');
            assert.equal(row.verdict === 'not-applicable', !supportsJs, row.rule);
        }
    });

    it('the override list is the union of every supported version’s recommended off rows', () => {
        const union = new Set(
            supported.flatMap((audit) =>
                audit.rules
                    .filter((row) => isRecommended(row) && row.verdict === 'off')
                    .map((row) => `unicorn/${row.rule}`),
            ),
        );
        assert.deepEqual(
            overridden,
            [...union].toSorted((a, b) => a.localeCompare(b)),
        );
    });

    it('the installed version has a probe manifest covering every audited rule', () => {
        const manifest = probeManifest(unicorn.meta.version);
        assert.ok(
            manifest,
            `audit/unicorn/probes/manifest-${unicorn.meta.version}.json is missing — run scripts/unicorn-probe/prepare.mjs and probe the new samples`,
        );
        const audit = audits.find((entry) => entry.unicornVersion === unicorn.meta.version);
        assert.deepEqual(
            Object.keys(manifest.rules).toSorted((a, b) => a.localeCompare(b)),
            audit.rules.map((row) => row.rule).toSorted((a, b) => a.localeCompare(b)),
        );
    });

    it('every sample of the installed version has a live SSJS result', () => {
        const manifest = probeManifest(unicorn.meta.version);
        const ids = Object.values(manifest.rules).flatMap((entry) => [
            ...entry.docsPass,
            ...entry.fixes.flatMap((fix) => [fix.input, ...fix.outputs]),
        ]);
        const missing = [];
        const unique = new Set(ids);
        for (const id of unique) {
            const record = probes.records[id];
            assert.ok(record, `${id}: no record`);
            assert.ok(record.seenIn.includes(unicorn.meta.version), `${id}: seenIn`);
            // Expected variants come from the record itself, not from its verdicts.
            const variants = record.downlevel === undefined ? ['a'] : ['a', 'd'];
            for (const key of variants) {
                const name = key === 'a' ? 'asWritten' : 'downlevel';
                if (record.node?.[name]?.timeout) {
                    continue;
                }
                const verdict = record.verdict?.[name];
                const isProbed = ['preCore', 'core115'].every(
                    (context) => record.ssjs?.[key]?.[context],
                );
                if (!isProbed || verdict === undefined || verdict.includes('not-run')) {
                    missing.push(`${id.slice(0, 16)}:${name}`);
                }
            }
        }
        assert.deepEqual(missing, [], 'samples without a live result — run the probes');
    });

    it('probes rules unicorn lists as off, so their fixes are recorded', () => {
        for (const level of [undefined, 0, 'off', ['off', {}]]) {
            assert.equal(probeLevel(level), 'error');
        }
        assert.equal(probeLevel('warn'), 'warn');
        assert.deepEqual(probeLevel(['error', { a: 1 }]), ['error', { a: 1 }]);
        const { rules } = probeManifest(unicorn.meta.version);
        assert.ok(rules['prefer-error-is-error'].fixes.length > 0);
    });

    it('every overridden rule exists in at least one supported version', () => {
        const known = new Set(
            supported.flatMap((audit) => audit.rules.map((row) => `unicorn/${row.rule}`)),
        );
        assert.deepEqual(
            overridden.filter((name) => !known.has(name)),
            [],
        );
    });
});
