/**
 * Rule: no-unavailable-method
 *
 * Flags calls to ECMAScript built-in methods that are either missing or broken
 * in SFMC's legacy engine (Jint/ECMAScript 3).
 *
 * Two catalogs from ssjs-data feed this rule:
 *
 * 1. POLYFILLABLE_METHODS — a shipped ES3-safe polyfill exists. The report
 *    carries a suggestion that inserts the polyfill at the top of the file.
 * 2. KNOWN_UNSUPPORTED — no verified polyfill is bundled. The report has no fix; the
 *    message carries the ssjs-data `suggestion` (e.g. use Platform.Function.X).
 *
 * - category 'unavailable': method does not exist; calling it throws a runtime error.
 * - category 'broken': method exists natively but returns incorrect results.
 *
 * No auto-fix is applied because prototype assignments are not hoisted —
 * the suggestion inserts the polyfill at the top of the file (after a leading
 * `/* global *\/` directive when present), and users should verify placement
 * before the first call (or load via Content Block).
 */

import {
    polyfillByPrototypeName,
    polyfillByStaticName,
    knownUnsupportedByPrototypeName,
    knownUnsupportedByStaticName,
} from 'ssjs-data';
import { getDefinitions } from '../../file-definitions.js';

// SFMC-specific top-level objects whose methods must never be flagged even
// when their method names collide with Array.prototype (e.g. Platform.find).
const SFMC_RECEIVERS = new Set([
    'Platform',
    'HTTP',
    'WSProxy',
    'Variable',
    'Request',
    'Response',
    'Automation',
    'DataExtension',
    'Subscriber',
    'Email',
    'List',
    'Query',
]);

/**
 * Name of a member access, for both `obj.name` and `obj['name']`.
 *
 * @param {object} node - AST node
 * @returns {string | undefined} the name, or undefined when it is not a static member access
 */
function memberName(node) {
    if (node.type !== 'MemberExpression') {
        return;
    }
    if (!node.computed) {
        return node.property.name;
    }
    return typeof node.property.value === 'string' ? node.property.value : undefined;
}

/**
 * Only the delete form splice(start, deleteCount) works natively; the one-argument
 * form throws and the insert form overwrites elements from the left.
 *
 * @param {object} node - CallExpression
 * @returns {boolean} true for the delete form
 */
function isWorkingSplice(node) {
    return (
        node.arguments.length === 2 &&
        node.arguments.every((argument) => argument.type !== 'SpreadElement')
    );
}

export default {
    meta: {
        type: 'problem',
        hasSuggestions: true,
        docs: {
            description:
                'Flag ECMAScript built-in methods unavailable or broken in SFMC SSJS and suggest polyfills',
        },
        messages: {
            unavailable:
                "'{{owner}}.{{method}}' is not available in SFMC SSJS (ECMAScript 3). " +
                'Add a polyfill before using it.',
            broken:
                "'{{owner}}.{{method}}' exists in SFMC SSJS but produces incorrect results. " +
                'Add a polyfill to get the correct behavior.',
            addPolyfill: "Insert '{{owner}}.{{method}}' polyfill at top of file",
            unavailableNoPolyfill:
                "'{{owner}}.{{method}}' is not available in SFMC SSJS (ECMAScript 3). {{suggestion}}",
            brokenNoPolyfill:
                "'{{owner}}.{{method}}' exists in SFMC SSJS but produces incorrect results. {{suggestion}}",
        },
        schema: [
            {
                type: 'object',
                properties: {
                    ignore: {
                        type: 'array',
                        items: { type: 'string' },
                        uniqueItems: true,
                        description: 'Method names to ignore (e.g. when loaded via Content Block).',
                    },
                },
                additionalProperties: false,
            },
        ],
    },

    create(context) {
        const options = context.options[0] || {};
        const ignored = new Set(options.ignore || []);

        // Methods defined by this file, or by an earlier script block of the same page:
        // 'owner.method' for objects, '*.method' for prototypes, because the type of the
        // receiver of a prototype call is unknown.
        const defined = getDefinitions(context);

        // Defer reports until Program:exit so we can suppress ones that have
        // a polyfill definition earlier in the file.
        const pendingReports = [];

        function isAlreadyPolyfilled(owner, method) {
            return defined.has(owner.endsWith('.prototype') ? `*.${method}` : `${owner}.${method}`);
        }

        // var JSON = { parse: … }  /  util = { find: … }
        function recordObject(target, value) {
            if (target.type !== 'Identifier' || value?.type !== 'ObjectExpression') {
                return;
            }
            for (const { key, computed } of value.properties) {
                if (key && !computed) {
                    defined.add(`${target.name}.${key.name ?? key.value}`);
                }
            }
        }

        function buildSuggestFix(entry) {
            return function fix(fixer) {
                const source = context.sourceCode;
                // Insert the polyfill at the TOP of the file so it is defined
                // before any call site (SSJS does not hoist prototype
                // assignments). This mirrors the LSP quick-fix. When a leading
                // `/* global ... */` ESLint directive is the first comment,
                // insert right after it so the directive stays at the very top.
                const leadingGlobal = source
                    .getAllComments()
                    .find(
                        (c) =>
                            c.type === 'Block' && c.range[0] === 0 && /^\s*global\b/.test(c.value),
                    );
                return leadingGlobal
                    ? fixer.insertTextAfterRange(leadingGlobal.range, '\n\n' + entry.polyfill)
                    : fixer.insertTextBeforeRange([0, 0], entry.polyfill + '\n\n');
            };
        }

        return {
            // Detect polyfill assignments already present in the file:
            // Array.prototype.map = ...  /  Object.keys = ...  /  JSON = { parse: ... }
            VariableDeclarator(node) {
                recordObject(node.id, node.init);
            },

            AssignmentExpression(node) {
                recordObject(node.left, node.right);
                const method = memberName(node.left);
                if (!method) {
                    return;
                }
                const owner = node.left.object;
                if (owner.type === 'Identifier') {
                    defined.add(`${owner.name}.${method}`);
                } else if (
                    memberName(owner) === 'prototype' &&
                    // Function.prototype is sealed: the assignment silently does nothing.
                    owner.object.name !== 'Function'
                ) {
                    defined.add(`*.${method}`);
                }
            },

            CallExpression(node) {
                const callee = node.callee;
                // obj[name]() calls a method whose name is only known at runtime.
                if (callee.type !== 'MemberExpression' || callee.computed) {
                    return;
                }

                const property = callee.property;
                if (property.type !== 'Identifier') {
                    return;
                }

                const methodName = property.name;
                const receiver = callee.object;

                const lowerMethod = methodName.toLowerCase();

                // ── Static methods with a polyfill: Array.isArray(), Array.of() ─
                if (
                    receiver.type === 'Identifier' &&
                    receiver.name === 'Array' &&
                    polyfillByStaticName.has(methodName)
                ) {
                    if (ignored.has(methodName)) {
                        return;
                    }
                    const entry = polyfillByStaticName.get(methodName);
                    pendingReports.push({ node: property, entry });
                    return;
                }

                // ── Static methods with NO polyfill: JSON.parse, Object.keys, … ─
                // The owner prefix is explicit, so match owner.member precisely.
                if (
                    receiver.type === 'Identifier' &&
                    knownUnsupportedByStaticName.has(lowerMethod)
                ) {
                    const entry = knownUnsupportedByStaticName.get(lowerMethod);
                    const ownerBase = entry.owner.replace(/\.prototype$/, '');
                    if (receiver.name === ownerBase && !ignored.has(methodName)) {
                        pendingReports.push({ node: property, entry, noPolyfill: true });
                        return;
                    }
                }

                // ── Prototype methods with a polyfill ──────────────────────────
                if (polyfillByPrototypeName.has(methodName)) {
                    if (ignored.has(methodName)) {
                        return;
                    }

                    // Skip known SFMC top-level objects to avoid false positives.
                    if (receiver.type === 'Identifier' && SFMC_RECEIVERS.has(receiver.name)) {
                        return;
                    }

                    const entry = polyfillByPrototypeName.get(methodName);

                    if (methodName === 'splice' && isWorkingSplice(node)) {
                        return;
                    }

                    // For methods that also exist on String.prototype in ES3
                    // (indexOf, lastIndexOf), only flag when the receiver is
                    // a literal array or the call is chained from an array method
                    // we already know about — otherwise we'd falsely flag string usage.
                    if (entry.ambiguousWithString) {
                        const isDefinitelyArray =
                            receiver.type === 'ArrayExpression' ||
                            // arr.filter(...).indexOf(...) — left side is a CallExpression
                            // whose callee refers to another Array method
                            (receiver.type === 'CallExpression' &&
                                receiver.callee.type === 'MemberExpression' &&
                                polyfillByPrototypeName.has(receiver.callee.property.name));
                        if (!isDefinitelyArray) {
                            return;
                        }
                    }

                    pendingReports.push({ node: property, entry, receiver });
                    return;
                }

                // ── Prototype methods with NO polyfill: .trimStart(), .flat(), … ─
                if (!knownUnsupportedByPrototypeName.has(lowerMethod) || ignored.has(methodName)) {
                    return;
                }
                // Skip known SFMC top-level objects to avoid false positives.
                if (receiver.type === 'Identifier' && SFMC_RECEIVERS.has(receiver.name)) {
                    return;
                }
                const entry = knownUnsupportedByPrototypeName.get(lowerMethod);
                // Missing globals (Set, URL, Promise, …) are not methods: obj.set() or
                // obj.url() is a call on the user's own object, not on the global.
                if (entry.owner === 'Global' || entry.owner === 'GlobalValues') {
                    return;
                }
                pendingReports.push({ node: property, entry, receiver, noPolyfill: true });
            },

            'Program:exit'() {
                for (const { node, entry, receiver, noPolyfill } of pendingReports) {
                    // KNOWN_UNSUPPORTED entries use `member`; polyfillable use `method`.
                    const methodName = entry.method ?? entry.member;
                    const ownerDisplay = entry.owner.replace(/\.prototype$/, '');

                    if (
                        isAlreadyPolyfilled(entry.owner, methodName) ||
                        // A method of the user's own object, e.g. util.find()
                        defined.has(`${receiver?.name}.${methodName}`)
                    ) {
                        continue;
                    }

                    if (noPolyfill) {
                        // No verified polyfill is bundled — report with the ssjs-data suggestion
                        // and no auto-insert fix.
                        context.report({
                            node,
                            messageId:
                                entry.category === 'broken'
                                    ? 'brokenNoPolyfill'
                                    : 'unavailableNoPolyfill',
                            data: {
                                owner: ownerDisplay,
                                method: methodName,
                                suggestion: entry.suggestion,
                            },
                        });
                        continue;
                    }

                    context.report({
                        node,
                        messageId: entry.category,
                        data: { owner: entry.owner, method: methodName },
                        suggest: [
                            {
                                messageId: 'addPolyfill',
                                data: { owner: entry.owner, method: methodName },
                                fix: buildSuggestFix(entry),
                            },
                        ],
                    });
                }
            },
        };
    },
};
