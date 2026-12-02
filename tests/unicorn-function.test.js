import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ESLint } from 'eslint';
import unicorn from 'eslint-plugin-unicorn';
import sfmc from '../src/index.js';

// sfmc.unicornSsjs(unicorn): turns every unicorn rule off for SSJS except the ones an
// audit marked safe; those keep whatever the user's own unicorn config sets.
const directory = new URL('../audit/unicorn/', import.meta.url);
const audits = readdirSync(directory)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(readFileSync(new URL(name, directory), 'utf8')))
    .filter((audit) => audit.supported);
const offInAnyAudit = new Set(
    audits.flatMap((audit) =>
        audit.rules.filter((row) => row.verdict === 'off').map((row) => row.rule),
    ),
);
// Only the newest audit counts: a rule only an older audit covered was not checked in the
// newest version (e.g. require-frontmatter-fields, which supports JavaScript only in 76).
const newestAudit = audits
    .toSorted((a, b) =>
        a.unicornVersion.localeCompare(b.unicornVersion, undefined, { numeric: true }),
    )
    .at(-1);
const auditedActive = new Set(
    newestAudit.rules
        .filter((row) => row.verdict === 'active' && !offInAnyAudit.has(row.rule))
        .map((row) => row.rule),
);
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const sample = [
    'var d = new Date();',
    'var copy = new Date(d.getTime());',
    'var el = {};',
    "var has = el.hasAttribute('data-x');",
    'var x = null;',
    String.raw`var text = "a" + "b\x1b";`,
].join('\n');

async function lint(config) {
    const eslint = new ESLint({ overrideConfigFile: true, fix: true, overrideConfig: config });
    const [result] = await eslint.lintText(sample, { filePath: 'x.ssjs' });
    return result;
}

describe('sfmc.unicornSsjs(unicorn)', () => {
    it('returns one config for standalone and embedded SSJS that registers the given plugin', () => {
        const configs = sfmc.unicornSsjs(unicorn);
        assert.equal(configs.length, 1);
        assert.deepEqual(configs[0].files, ['**/*.ssjs', '**/*.html/*.js']);
        assert.equal(configs[0].plugins.unicorn, unicorn);
    });

    it('turns off every rule no audit marked safe and leaves the audited rules alone', () => {
        const { rules } = sfmc.unicornSsjs(unicorn)[0];
        const expected = Object.keys(unicorn.rules)
            .filter((name) => !auditedActive.has(name))
            .map((name) => `unicorn/${name}`)
            .toSorted((a, b) => a.localeCompare(b));
        assert.deepEqual(
            Object.keys(rules).toSorted((a, b) => a.localeCompare(b)),
            expected,
        );
        assert.ok(Object.values(rules).every((level) => level === 'off'));
    });

    it('keeps the source allowlist equal to the newest audit', () => {
        assert.equal(auditedActive.size, 276, 'unicorn 80: 252 recommended + 24 other rules');
        assert.ok(auditedActive.has('no-null'));
        assert.ok(!auditedActive.has('dom-node-dataset'));
        for (const rule of [
            'no-useless-concat',
            'better-dom-traversing',
            'no-invalid-dom-token',
            'no-invalid-style-set-property',
            'prefer-keyboard-event-key',
        ]) {
            assert.ok(!auditedActive.has(rule), rule);
        }
        assert.ok(auditedActive.has('no-async-promise-finally'));
        assert.ok(auditedActive.has('try-complexity'));
        assert.ok(!auditedActive.has('prefer-temporal'));
        assert.ok(!auditedActive.has('string-content'));
        assert.ok(!auditedActive.has('require-frontmatter-fields'));
        // A stub plugin that has every audited rule: only the audited-active ones may stay out.
        const names = [...auditedActive, ...offInAnyAudit, 'not-yet-audited'];
        const stub = { rules: Object.fromEntries(names.map((name) => [name, {}])) };
        const emitted = new Set(Object.keys(sfmc.unicornSsjs(stub)[0].rules));
        const kept = names.filter((name) => !emitted.has(`unicorn/${name}`));
        assert.deepEqual(
            kept.toSorted((a, b) => a.localeCompare(b)),
            [...auditedActive].toSorted((a, b) => a.localeCompare(b)),
        );
    });

    it('blocks the unsafe autofixes and keeps the safe rules reporting', async () => {
        const result = await lint([
            { ...unicorn.configs.recommended, files: ['**/*.ssjs'] },
            ...sfmc.unicornSsjs(unicorn),
        ]);
        const output = result.output ?? sample;
        assert.ok(output.includes('new Date(d.getTime())'), 'consistent-date-clone stays off');
        assert.ok(output.includes("hasAttribute('data-x')"), 'dom-node-dataset stays off');
        assert.ok(!output.includes('Object.hasOwn'));
        assert.ok(!output.includes(String.raw`\u{`), 'no-useless-concat stays off');
        assert.ok(result.messages.some((message) => message.ruleId === 'unicorn/no-null'));
    });

    it('handles rules outside the recommended set by their audit verdict', async () => {
        const code = [
            'var now = new Date();',
            'var isError = now instanceof Error;',
            'items.forEach(function (item) { use(item); });',
            'worker.postMessage(now);',
            String.raw`var color = "foo\x1b[0m";`,
            'try { if (isError) { use(now); } } catch (ex) { use(ex); }',
        ].join('\n');
        const unsafe = {
            'unicorn/consistent-function-style': ['error', { callbacks: 'arrow-function' }],
            'unicorn/prefer-error-is-error': 'error',
            'unicorn/prefer-temporal': 'error',
            'unicorn/require-post-message-target-origin': 'error',
            'unicorn/string-content': ['error', { patterns: { foo: 'bar' } }],
        };
        const user = {
            files: ['**/*.ssjs'],
            plugins: { unicorn },
            rules: { ...unsafe, 'unicorn/try-complexity': 'error' },
        };
        const run = async (config) => {
            const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: config });
            const [result] = await eslint.lintText(code, { filePath: 'x.ssjs' });
            assert.equal(result.fatalErrorCount, 0);
            return new Set(result.messages.map((message) => message.ruleId));
        };
        assert.deepEqual(
            await run([user]),
            new Set([...Object.keys(unsafe), 'unicorn/try-complexity']),
        );
        // ESLint rejects unicorn/indent on JavaScript files unless it is turned off again.
        const invalid = { files: ['**/*.ssjs'], rules: { 'unicorn/indent': 'error' } };
        await assert.rejects(run([user, invalid]), /unicorn\/indent/);
        assert.deepEqual(
            await run([user, invalid, ...sfmc.unicornSsjs(unicorn)]),
            new Set(['unicorn/try-complexity']),
        );
    });

    it('documents every audited rule outside the recommended set', () => {
        const document = readFileSync(
            new URL('../docs/unicorn-compatibility.md', import.meta.url),
            'utf8',
        );
        const section = document
            .split('<!-- BEGIN NON-RECOMMENDED -->', 2)[1]
            .split('<!-- END NON-RECOMMENDED -->', 1)[0];
        const documented = Array.from(
            section.matchAll(/^\| \[`([^`]+)`\]\([^)]+\) \| ([a-z-]+) \| ([a-z-]+) \|/gm),
            (match) => match.slice(1),
        );
        const verdictIn = (version, rule) =>
            audits
                .find((audit) => audit.unicornVersion === version)
                .rules.find((row) => row.rule === rule)?.verdict ?? 'absent';
        const names = new Set(
            audits.flatMap((audit) =>
                audit.rules.filter((row) => row.recommended === false).map((row) => row.rule),
            ),
        );
        assert.equal(documented.length, names.size);
        assert.deepEqual(new Set(documented.map(([rule]) => rule)), names);
        for (const [rule, in80, in76] of documented) {
            assert.equal(in80, verdictIn('80.0.0', rule), `${rule} in 80`);
            assert.equal(in76, verdictIn('76.0.0', rule), `${rule} in 76`);
        }
    });

    it('does not turn an audited rule back on that the user turned off', async () => {
        const result = await lint([
            {
                ...unicorn.configs.recommended,
                files: ['**/*.ssjs'],
                rules: { ...unicorn.configs.recommended.rules, 'unicorn/no-null': 'off' },
            },
            ...sfmc.unicornSsjs(unicorn),
        ]);
        assert.ok(result.messages.every((message) => message.ruleId !== 'unicorn/no-null'));
    });

    it('turns off a recommended rule no audit knows and works without the audited rules', async () => {
        const plugin = {
            meta: { name: 'eslint-plugin-unicorn' },
            rules: {
                'not-yet-audited': {
                    meta: { type: 'problem', schema: [] },
                    create: (context) => ({
                        Program(node) {
                            context.report({ node, message: 'unaudited' });
                        },
                    }),
                },
            },
        };
        const result = await lint([
            {
                files: ['**/*.ssjs'],
                plugins: { unicorn: plugin },
                rules: { 'unicorn/not-yet-audited': 'error' },
            },
            ...sfmc.unicornSsjs(plugin),
        ]);
        assert.equal(result.fatalErrorCount, 0);
        assert.deepEqual(result.messages, []);
    });

    it('rejects anything that is not the unicorn plugin', () => {
        assert.throws(() => sfmc.unicornSsjs(), TypeError);
        assert.throws(() => sfmc.unicornSsjs({}), TypeError);
    });
});

describe('Unicorn peer dependency', () => {
    it('is optional and capped at exactly the newest audited version', () => {
        const newest = audits
            .map((audit) => audit.unicornVersion)
            .toSorted((a, b) => a.localeCompare(b, undefined, { numeric: true }))
            .at(-1);
        assert.equal(manifest.peerDependencies['eslint-plugin-unicorn'], `>=57.0.0 <=${newest}`);
        assert.deepEqual(manifest.peerDependenciesMeta['eslint-plugin-unicorn'], {
            optional: true,
        });
        assert.equal(unicorn.meta.version, newest, 'the installed unicorn is the audited one');
    });
});
