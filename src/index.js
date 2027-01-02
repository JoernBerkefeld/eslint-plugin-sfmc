/**
 * eslint-plugin-sfmc
 *
 * Unified ESLint plugin for Salesforce Marketing Cloud.
 * Provides linting rules for both AMPscript and Server-Side JavaScript (SSJS).
 *
 * Designed to complement:
 *   - prettier-plugin-sfmc (formatting)
 *   - vscode-sfmc-language (IntelliSense, diagnostics)
 */

import { createRequire } from 'node:module';
import * as ampscriptParser from './ampscript-parser.js';
import * as handlebarsParser from './handlebars-parser.js';

// ── AMPscript rules ───────────────────────────────────────────────────────────

import ampNoUnknownFunction from './rules/amp/no-unknown-function.js';
import ampNoMcnUnsupported from './rules/amp/no-mcn-unsupported.js';
import ampNoVariableRedeclaration from './rules/amp/no-variable-redeclaration.js';
import ampSetRequiresTarget from './rules/amp/set-requires-target.js';
import ampNoEmptyBlock from './rules/amp/no-empty-block.js';
import ampNoSmartQuotes from './rules/amp/no-smart-quotes.js';
import ampPreferAttributeValue from './rules/amp/prefer-attribute-value.js';
import ampNoLoopCounterAssign from './rules/amp/no-loop-counter-assign.js';
import ampNoInlineStatement from './rules/amp/no-inline-statement.js';
import ampRequireVariableDeclaration from './rules/amp/require-variable-declaration.js';
import ampFunctionArity from './rules/amp/function-arity.js';
import ampArgumentTypes from './rules/amp/argument-types.js';
import ampPreferBooleanLiteral from './rules/amp/prefer-boolean-literal.js';
import ampNoEmailExcludedFunction from './rules/amp/no-email-excluded-function.js';
import ampNoDeprecatedFunction from './rules/amp/no-deprecated-function.js';
import ampNoNonfunctionalFunction from './rules/amp/no-nonfunctional-function.js';
import ampNamingConvention from './rules/amp/naming-convention.js';
import ampNoEmptyThen from './rules/amp/no-empty-then.js';
import ampRequireRowcountCheck from './rules/amp/require-rowcount-check.js';
import ampNoHtmlComment from './rules/amp/no-html-comment.js';
import ampNoJsLineComment from './rules/amp/no-js-line-comment.js';
import ampNoNestedScriptTag from './rules/amp/no-nested-script-tag.js';
import ampNoNestedAmpscriptDelimiter from './rules/amp/no-nested-ampscript-delimiter.js';
import ampNoAmbiguousPersonalizationDelimiter from './rules/amp/no-ambiguous-personalization-delimiter.js';

// ── SSJS rules ────────────────────────────────────────────────────────────────

import ssjsRequirePlatformLoad from './rules/ssjs/require-platform-load.js';
import ssjsNoUnsupportedSyntax from './rules/ssjs/no-unsupported-syntax.js';
import ssjsNoUnknownFunction from './rules/ssjs/no-unknown-function.js';
import ssjsNoMcnUnsupported from './rules/ssjs/no-mcn-unsupported.js';
import ssjsNoDeprecatedFunction from './rules/ssjs/no-deprecated-function.js';
import ssjsNoNonexistentGlobal from './rules/ssjs/no-nonexistent-global.js';
import ssjsNoPropertyCall from './rules/ssjs/no-property-call.js';
import ssjsPlatformFunctionArity from './rules/ssjs/platform-function-arity.js';
import ssjsCacheLoopLength from './rules/ssjs/cache-loop-length.js';
import ssjsRequireHasownproperty from './rules/ssjs/require-hasownproperty.js';
import ssjsRequirePlatformLoadOrder from './rules/ssjs/require-platform-load-order.js';
import ssjsNoHardcodedCredentials from './rules/ssjs/no-hardcoded-credentials.js';
import ssjsPreferPlatformLoadVersion from './rules/ssjs/prefer-platform-load-version.js';
import ssjsNoUnavailableMethod from './rules/ssjs/no-unavailable-method.js';
import ssjsPreferParsejsonSafeArgument from './rules/ssjs/prefer-parsejson-safe-argument.js';
import ssjsNoSwitchDefault from './rules/ssjs/no-switch-default.js';
import ssjsNoSwitchFallthrough from './rules/ssjs/no-switch-fallthrough.js';
import ssjsNoTreatAsContentInjection from './rules/ssjs/no-treatascontent-injection.js';
import ssjsArgumentTypes from './rules/ssjs/ssjs-argument-types.js';
import ssjsCoreMethodArity from './rules/ssjs/ssjs-core-method-arity.js';
import ssjsNoNonfunctionalMethod from './rules/ssjs/ssjs-no-nonfunctional-method.js';
import ssjsNoClrHeaderAccess from './rules/ssjs/no-clr-header-access.js';
import ssjsRequireStringClrContent from './rules/ssjs/require-string-clr-content.js';
import ssjsHttpPropertyValue from './rules/ssjs/http-property-value.js';
import ssjsNoInvalidPropertyAccess from './rules/ssjs/no-invalid-property-access.js';

// ── Handlebars (MCN) rules ──────────────────────────────────────────────────────

import hbsNoUnknownHelper from './rules/hbs/no-unknown-helper.js';
import hbsNoMcnUnsupported from './rules/hbs/no-mcn-unsupported.js';
import hbsNoUnknownBinding from './rules/hbs/no-unknown-binding.js';
import hbsHelperArity from './rules/hbs/helper-arity.js';
import hbsNoUnsupportedConstruct from './rules/hbs/no-unsupported-construct.js';

// ── Processors ────────────────────────────────────────────────────────────────

import ampscriptProcessor from './ampscript-processor.js';
import ssjsProcessor from './ssjs-processor.js';
import combinedProcessor from './processor.js';

// ── MSO / Outlook email plugin (auto-included in embedded/strict configs) ──────

import msoPlugin from 'eslint-plugin-mso-email';
import msoEslintParser from 'eslint-plugin-mso-email/mso-parser';
import htmlEslintParser from 'eslint-plugin-mso-email/html-parser';
import {
    MSO_VIRTUAL_BASENAME,
    DOCUMENT_VIRTUAL_BASENAME,
} from 'eslint-plugin-mso-email/comment-pattern';

// ── Data imports ──────────────────────────────────────────────────────────────
import { SSJS_GLOBALS_MAP } from 'ssjs-data';
import globals from 'globals';

// ── Plugin definition ─────────────────────────────────────────────────────────

const { version } = createRequire(import.meta.url)('../package.json');

const plugin = {
    meta: {
        name: 'eslint-plugin-sfmc',
        version,
    },

    rules: {
        // AMPscript rules (amp- prefix)
        'amp-no-unknown-function': ampNoUnknownFunction,
        'amp-no-mcn-unsupported': ampNoMcnUnsupported,
        'amp-no-var-redeclaration': ampNoVariableRedeclaration,
        'amp-set-requires-target': ampSetRequiresTarget,
        'amp-no-empty-block': ampNoEmptyBlock,
        'amp-no-smart-quotes': ampNoSmartQuotes,
        'amp-prefer-attribute-value': ampPreferAttributeValue,
        'amp-no-loop-counter-assign': ampNoLoopCounterAssign,
        'amp-no-inline-statement': ampNoInlineStatement,
        'amp-require-variable-declaration': ampRequireVariableDeclaration,
        'amp-function-arity': ampFunctionArity,
        'amp-arg-types': ampArgumentTypes,
        'amp-prefer-boolean-literal': ampPreferBooleanLiteral,
        'amp-no-email-excluded-function': ampNoEmailExcludedFunction,
        'amp-no-deprecated-function': ampNoDeprecatedFunction,
        'amp-no-nonfunctional-function': ampNoNonfunctionalFunction,
        'amp-naming-convention': ampNamingConvention,
        'amp-no-empty-then': ampNoEmptyThen,
        'amp-require-rowcount-check': ampRequireRowcountCheck,
        'amp-no-html-comment': ampNoHtmlComment,
        'amp-no-js-line-comment': ampNoJsLineComment,
        'amp-no-nested-script-tag': ampNoNestedScriptTag,
        'amp-no-nested-ampscript-delimiter': ampNoNestedAmpscriptDelimiter,
        'amp-no-ambiguous-personalization-delimiter': ampNoAmbiguousPersonalizationDelimiter,

        // SSJS rules (ssjs- prefix)
        'ssjs-require-platform-load': ssjsRequirePlatformLoad,
        'ssjs-no-unsupported-syntax': ssjsNoUnsupportedSyntax,
        'ssjs-no-unknown-function': ssjsNoUnknownFunction,
        'ssjs-no-mcn-unsupported': ssjsNoMcnUnsupported,
        'ssjs-no-deprecated-function': ssjsNoDeprecatedFunction,
        'ssjs-no-nonexistent-global': ssjsNoNonexistentGlobal,
        'ssjs-no-property-call': ssjsNoPropertyCall,
        'ssjs-platform-function-arity': ssjsPlatformFunctionArity,
        'ssjs-cache-loop-length': ssjsCacheLoopLength,
        'ssjs-require-hasownproperty': ssjsRequireHasownproperty,
        'ssjs-require-platform-load-order': ssjsRequirePlatformLoadOrder,
        'ssjs-no-hardcoded-credentials': ssjsNoHardcodedCredentials,
        'ssjs-prefer-platform-load-version': ssjsPreferPlatformLoadVersion,
        'ssjs-no-unavailable-method': ssjsNoUnavailableMethod,
        'ssjs-prefer-parsejson-safe-arg': ssjsPreferParsejsonSafeArgument,
        'ssjs-no-switch-default': ssjsNoSwitchDefault,
        'ssjs-no-switch-fallthrough': ssjsNoSwitchFallthrough,
        'ssjs-no-treatascontent-injection': ssjsNoTreatAsContentInjection,
        'ssjs-arg-types': ssjsArgumentTypes,
        'ssjs-core-method-arity': ssjsCoreMethodArity,
        'ssjs-no-nonfunctional-method': ssjsNoNonfunctionalMethod,
        'ssjs-no-clr-header-access': ssjsNoClrHeaderAccess,
        'ssjs-require-string-clr-content': ssjsRequireStringClrContent,
        'ssjs-http-property-value': ssjsHttpPropertyValue,
        'ssjs-no-invalid-property-access': ssjsNoInvalidPropertyAccess,

        // Handlebars (MCN) rules (hbs- prefix)
        'hbs-no-unknown-helper': hbsNoUnknownHelper,
        'hbs-no-mcn-unsupported': hbsNoMcnUnsupported,
        'hbs-no-unknown-binding': hbsNoUnknownBinding,
        'hbs-helper-arity': hbsHelperArity,
        'hbs-no-unsupported-construct': hbsNoUnsupportedConstruct,
    },

    processors: {
        ampscript: ampscriptProcessor,
        ssjs: ssjsProcessor,
        sfmc: combinedProcessor,
    },
};

// Derive paths from public IDs, not source filenames or the configured namespace.
for (const [ruleId, rule] of Object.entries(plugin.rules)) {
    const documentationPath = ruleId.replace('-', '/');
    plugin.rules[ruleId] = {
        ...rule,
        meta: {
            ...rule.meta,
            docs: {
                ...rule.meta.docs,
                url: `https://github.com/JoernBerkefeld/eslint-plugin-sfmc/blob/v${version}/docs/rules/${documentationPath}.md`,
            },
        },
    };
}

// ── MCN SSJS rule set (all SSJS rules off except ssjs-no-unknown-function) ────

/**
 * SSJS rules for MCN targets.
 * All quality rules are disabled — only the presence of SSJS is flagged, via the
 * dedicated `ssjs-no-mcn-unsupported` rule, because SSJS as a whole must be
 * deleted when targeting Marketing Cloud Next.
 */
const ssjsMcnRules = {
    'sfmc/ssjs-no-mcn-unsupported': 'error',
    'sfmc/ssjs-no-unknown-function': 'off',
    'sfmc/ssjs-require-platform-load': 'off',
    'sfmc/ssjs-no-unsupported-syntax': 'off',
    'sfmc/ssjs-no-deprecated-function': 'off',
    'sfmc/ssjs-no-nonexistent-global': 'off',
    'sfmc/ssjs-no-property-call': 'off',
    'sfmc/ssjs-platform-function-arity': 'off',
    'sfmc/ssjs-cache-loop-length': 'off',
    'sfmc/ssjs-require-hasownproperty': 'off',
    'sfmc/ssjs-require-platform-load-order': 'off',
    'sfmc/ssjs-no-hardcoded-credentials': 'off',
    'sfmc/ssjs-prefer-platform-load-version': 'off',
    'sfmc/ssjs-no-unavailable-method': 'off',
    'sfmc/ssjs-prefer-parsejson-safe-arg': 'off',
    'sfmc/ssjs-no-switch-default': 'off',
    'sfmc/ssjs-no-switch-fallthrough': 'off',
    'sfmc/ssjs-no-treatascontent-injection': 'off',
    'sfmc/ssjs-arg-types': 'off',
    'sfmc/ssjs-core-method-arity': 'off',
    'sfmc/ssjs-no-nonfunctional-method': 'off',
    'sfmc/ssjs-no-clr-header-access': 'off',
    'sfmc/ssjs-require-string-clr-content': 'off',
    'sfmc/ssjs-http-property-value': 'off',
    'sfmc/ssjs-no-invalid-property-access': 'off',
    'no-cond-assign': 'off',
};

// ── AMPscript rule sets ───────────────────────────────────────────────────────

const ampRecommendedRules = {
    'sfmc/amp-no-unknown-function': 'error',
    'sfmc/amp-no-var-redeclaration': 'warn',
    'sfmc/amp-set-requires-target': 'error',
    'sfmc/amp-no-empty-block': 'warn',
    'sfmc/amp-no-smart-quotes': 'error',
    'sfmc/amp-no-loop-counter-assign': 'warn',
    'sfmc/amp-no-inline-statement': 'warn',
    'sfmc/amp-function-arity': 'error',
    'sfmc/amp-arg-types': 'error',
    'sfmc/amp-prefer-boolean-literal': 'warn',
    'sfmc/amp-no-deprecated-function': 'warn',
    'sfmc/amp-no-nonfunctional-function': 'error',
    'sfmc/amp-naming-convention': 'warn',
    'sfmc/amp-no-empty-then': 'warn',
    'sfmc/amp-require-rowcount-check': 'warn',
    'sfmc/amp-no-html-comment': 'warn',
    'sfmc/amp-no-js-line-comment': 'warn',
    'sfmc/amp-no-nested-script-tag': 'error',
    'sfmc/amp-no-nested-ampscript-delimiter': 'error',
    'sfmc/amp-no-ambiguous-personalization-delimiter': 'warn',
};

const ampStrictRules = {
    'sfmc/amp-no-unknown-function': 'error',
    'sfmc/amp-no-var-redeclaration': 'error',
    'sfmc/amp-set-requires-target': 'error',
    'sfmc/amp-no-empty-block': 'warn',
    'sfmc/amp-no-smart-quotes': 'error',
    'sfmc/amp-prefer-attribute-value': 'warn',
    'sfmc/amp-no-loop-counter-assign': 'error',
    'sfmc/amp-no-inline-statement': 'error',
    'sfmc/amp-require-variable-declaration': 'warn',
    'sfmc/amp-function-arity': 'error',
    'sfmc/amp-arg-types': 'error',
    'sfmc/amp-prefer-boolean-literal': 'warn',
    'sfmc/amp-no-email-excluded-function': 'off',
    'sfmc/amp-no-deprecated-function': 'warn',
    'sfmc/amp-no-nonfunctional-function': 'error',
    'sfmc/amp-naming-convention': ['error', { format: 'camelCase' }],
    'sfmc/amp-no-empty-then': 'error',
    'sfmc/amp-require-rowcount-check': 'error',
    'sfmc/amp-no-html-comment': 'error',
    'sfmc/amp-no-js-line-comment': 'error',
    'sfmc/amp-no-nested-script-tag': 'error',
    'sfmc/amp-no-nested-ampscript-delimiter': 'error',
    'sfmc/amp-no-ambiguous-personalization-delimiter': 'warn',
};

// ── SSJS rule sets ────────────────────────────────────────────────────────────

const ssjsRecommendedRules = {
    'sfmc/ssjs-require-platform-load': 'error',
    'sfmc/ssjs-no-unsupported-syntax': 'error',
    'sfmc/ssjs-no-unknown-function': 'error',
    'sfmc/ssjs-no-deprecated-function': 'error',
    'sfmc/ssjs-no-nonexistent-global': 'error',
    'sfmc/ssjs-no-property-call': 'error',
    'sfmc/ssjs-platform-function-arity': 'error',
    'sfmc/ssjs-cache-loop-length': 'warn',
    'sfmc/ssjs-require-hasownproperty': 'warn',
    'sfmc/ssjs-require-platform-load-order': 'error',
    'sfmc/ssjs-no-hardcoded-credentials': 'error',
    'sfmc/ssjs-prefer-platform-load-version': 'warn',
    'sfmc/ssjs-no-unavailable-method': 'error',
    'sfmc/ssjs-prefer-parsejson-safe-arg': 'warn',
    'sfmc/ssjs-no-switch-default': 'warn',
    'sfmc/ssjs-no-switch-fallthrough': 'warn',
    'sfmc/ssjs-no-treatascontent-injection': 'warn',
    'sfmc/ssjs-arg-types': 'warn',
    'sfmc/ssjs-core-method-arity': 'warn',
    'sfmc/ssjs-no-nonfunctional-method': 'error',
    'sfmc/ssjs-no-clr-header-access': 'error',
    'sfmc/ssjs-require-string-clr-content': 'error',
    'sfmc/ssjs-http-property-value': 'error',
    'sfmc/ssjs-no-invalid-property-access': 'error',
    'no-cond-assign': 'error',
};

const ssjsStrictRules = {
    'sfmc/ssjs-require-platform-load': 'error',
    'sfmc/ssjs-no-unsupported-syntax': 'error',
    'sfmc/ssjs-no-unknown-function': 'error',
    'sfmc/ssjs-no-deprecated-function': 'error',
    'sfmc/ssjs-no-nonexistent-global': 'error',
    'sfmc/ssjs-no-property-call': 'error',
    'sfmc/ssjs-platform-function-arity': 'error',
    'sfmc/ssjs-cache-loop-length': 'error',
    'sfmc/ssjs-require-hasownproperty': 'error',
    'sfmc/ssjs-require-platform-load-order': 'error',
    'sfmc/ssjs-no-hardcoded-credentials': 'error',
    'sfmc/ssjs-prefer-platform-load-version': 'warn',
    'sfmc/ssjs-no-unavailable-method': 'error',
    'sfmc/ssjs-prefer-parsejson-safe-arg': 'error',
    'sfmc/ssjs-no-switch-default': 'error',
    'sfmc/ssjs-no-switch-fallthrough': 'error',
    'sfmc/ssjs-no-treatascontent-injection': 'error',
    'sfmc/ssjs-arg-types': 'warn',
    'sfmc/ssjs-core-method-arity': 'error',
    'sfmc/ssjs-no-nonfunctional-method': 'error',
    'sfmc/ssjs-no-clr-header-access': 'error',
    'sfmc/ssjs-require-string-clr-content': 'error',
    'sfmc/ssjs-http-property-value': 'error',
    'sfmc/ssjs-no-invalid-property-access': 'error',
    'no-cond-assign': 'error',
};

// ── Handlebars (MCN) rule sets ────────────────────────────────────────────────

/**
 * Handlebars rules for Marketing Cloud Next targets. Handlebars only exists when
 * targeting MCN, so these are enabled only in `-next` configs and applied to the
 * virtual `.hbs` files the combined processor extracts from HTML.
 */
const hbsNextRules = {
    'sfmc/hbs-no-unknown-helper': 'error',
    'sfmc/hbs-no-unknown-binding': 'error',
    'sfmc/hbs-helper-arity': 'error',
    'sfmc/hbs-no-unsupported-construct': 'error',
    'sfmc/hbs-no-mcn-unsupported': 'error',
};

/**
 * Handlebars rules for non-MCN (classic) targets — all disabled. Classic SFMC
 * does not run Handlebars, so any `{{...}}` is plain content and must not be
 * flagged.
 */
const hbsOffRules = {
    'sfmc/hbs-no-unknown-helper': 'off',
    'sfmc/hbs-no-unknown-binding': 'off',
    'sfmc/hbs-helper-arity': 'off',
    'sfmc/hbs-no-unsupported-construct': 'off',
    'sfmc/hbs-no-mcn-unsupported': 'off',
};

/**
 * Shared languageOptions for linting virtual `.hbs` files.
 */
const hbsLanguageOptions = { parser: handlebarsParser };

/**
 * Config block(s) for **standalone** `.hbs` files (a real Handlebars file on
 * disk, opened under VS Code's built-in `handlebars` language id). Handlebars
 * only runs on Marketing Cloud Next, so a `.hbs` file is always treated as MCN
 * and the full `hbsNextRules` set applies — no processor is needed because the
 * whole file is Handlebars and is parsed directly. This is deliberately wired
 * only into the `-next` configs; `recommended`/`strict` (MCE) never lint `.hbs`.
 *
 * @param {string} configName - the owning config, used for a unique block name
 * @returns {object[]} a single-entry array with the standalone `.hbs` config
 */
function standaloneHandlebarsConfigs(configName) {
    return [
        {
            name: `sfmc/${configName}-standalone-handlebars`,
            plugins: { sfmc: plugin },
            languageOptions: { ...hbsLanguageOptions },
            files: ['**/*.hbs'],
            rules: { ...hbsNextRules },
        },
    ];
}

// ── Optional eslint-plugin-unicorn override for SSJS ──────────────────────────

/**
 * The 88 `eslint-plugin-unicorn` recommended rules (audited against unicorn
 * v76.0.0 and v80.0.0; the list is the union of both audits) that are
 * incompatible with the SFMC SSJS (JINT / ES3-ES5) engine — they either
 * fix/suggest code using a missing built-in, change recorded runtime semantics,
 * forbid a required SFMC workaround, or emit ES2015+ syntax that the engine
 * cannot run. Each is mapped to `'off'`. Per-rule verdicts: audit/unicorn/ in
 * the repository (not published).
 *
 * This is exposed via the optional `unicorn-ssjs` / `unicorn-ssjs-embedded`
 * configs. eslint-plugin-sfmc does NOT depend on or load unicorn; these configs
 * are plain rules objects (no `plugins` key) and only resolve when the user has
 * loaded their own unicorn config earlier in the flat-config array. See
 * docs/unicorn-compatibility.md for the full rationale and evidence links.
 */
const unicornSsjsOffRules = {
    // Group A — autofix to a missing built-in / forbid a documented SFMC workaround
    'unicorn/prefer-includes': 'off',
    'unicorn/prefer-string-starts-ends-with': 'off',
    'unicorn/prefer-string-trim-start-end': 'off',
    // CloudPage probes: working "Hello".substring()
    // becomes throwing slice(); explicit-index string slice is a separate contract.
    'unicorn/prefer-string-slice': 'off',
    // Same measured contexts: replaceAll is undefined and its direct call throws.
    'unicorn/prefer-string-replace-all': 'off',
    'unicorn/prefer-string-repeat': 'off',
    'unicorn/prefer-string-pad-start-end': 'off',
    'unicorn/prefer-string-match-all': 'off',
    'unicorn/prefer-string-raw': 'off',
    'unicorn/prefer-code-point': 'off',
    'unicorn/prefer-array-find': 'off',
    'unicorn/prefer-array-some': 'off',
    'unicorn/prefer-array-index-of': 'off',
    'unicorn/prefer-array-flat': 'off',
    'unicorn/prefer-array-flat-map': 'off',
    'unicorn/prefer-array-last-methods': 'off',
    'unicorn/prefer-array-from-async': 'off',
    // CloudPage probes: toReversed/toSorted/toSpliced are undefined; direct calls
    // throw. Editor suggestions can introduce these methods under ES5 parsing.
    'unicorn/no-array-reverse': 'off',
    'unicorn/no-array-sort': 'off',
    'unicorn/no-array-splice': 'off',
    'unicorn/prefer-at': 'off',
    'unicorn/prefer-negative-index': 'off',
    'unicorn/prefer-spread': 'off',
    'unicorn/prefer-date-now': 'off',
    // CloudPage probes: Object.fromEntries is undefined and pair-array calls throw.
    'unicorn/prefer-object-from-entries': 'off',
    'unicorn/prefer-reflect-apply': 'off',
    'unicorn/prefer-number-properties': 'off',
    'unicorn/prefer-number-is-safe-integer': 'off',
    'unicorn/prefer-number-coercion': 'off',
    // Host constant inference differs from recorded SFMC numeric constants.
    'unicorn/no-redundant-comparison': 'off',
    'unicorn/no-impossible-length-comparison': 'off',
    'unicorn/no-useless-coercion': 'off',
    'unicorn/prefer-native-coercion-functions': 'off',
    'unicorn/prefer-math-trunc': 'off',
    'unicorn/prefer-modern-math-apis': 'off',
    'unicorn/no-instanceof-builtins': 'off',
    'unicorn/no-for-each': 'off',
    'unicorn/prefer-set-has': 'off',
    'unicorn/prefer-set-size': 'off',
    'unicorn/prefer-set-methods': 'off',
    'unicorn/prefer-map-from-entries': 'off',
    'unicorn/prefer-group-by': 'off',
    'unicorn/prefer-iterator-helpers': 'off',
    // Unicorn 76 suggestions introduce Iterator.zip(), unavailable in SFMC SSJS.
    'unicorn/prefer-iterator-zip': 'off',
    // Temporal is unavailable, so direct Temporal conversion methods are unsafe.
    'unicorn/prefer-temporal-conversion': 'off',
    'unicorn/prefer-structured-clone': 'off',
    // Native match/search miss results and splice behavior are not standard JS.
    'unicorn/prefer-regexp-test': 'off',
    'unicorn/no-unnecessary-splice': 'off',
    'unicorn/prefer-includes-over-repeated-comparisons': 'off',
    'unicorn/prefer-object-define-properties': 'off',
    'unicorn/no-new-array': 'off',
    'unicorn/no-unnecessary-array-splice-count': 'off',
    // Unicorn 80 audit — unavailable built-ins or changed SSJS semantics.
    // New in 80: match() → exec() differs in SSJS (no-match [] vs null, broken groups).
    'unicorn/prefer-regexp-exec': 'off',
    // New in 80: unescapes \x3C/script> and %%= inside server-side script blocks.
    'unicorn/prefer-literal-ascii': 'off',
    // Everything below in this group already behaved this way in 76 (missed by the
    // 76 audit); prefer-single-replace and prefer-url-search-parameters reach more
    // code in 80. replaceAll, Object.values/entries, URLSearchParams, Object.hasOwn
    // and Function#bind are unavailable in SSJS.
    'unicorn/prefer-single-replace': 'off',
    'unicorn/prefer-object-iterable-methods': 'off',
    'unicorn/prefer-url-search-parameters': 'off',
    'unicorn/no-computed-property-existence-check': 'off',
    'unicorn/dom-node-dataset': 'off',
    'unicorn/no-array-method-this-argument': 'off',
    // Rewrites the SOAP namespace URI (exacttarget.com/wsdl/partnerAPI) to https.
    'unicorn/prefer-https': 'off',
    // Drops trailing undefined arguments of arity-bound Platform functions.
    'unicorn/no-useless-undefined': 'off',
    // new Date(d) drops the milliseconds in SSJS (verified live); new Date(d.getTime()) keeps them.
    'unicorn/consistent-date-clone': 'off',
    // Group B — forbid ES6+ syntax / ES-module / async constructs
    // Inert with strict ES5 parsing, but introduces for-of when block scopes are enabled.
    'unicorn/no-for-loop': 'off',
    'unicorn/prefer-default-parameters': 'off',
    // Both comparator suggestions use arrow functions, even when parsing ES5.
    'unicorn/require-array-sort-compare': 'off',
    'unicorn/prefer-optional-catch-binding': 'off',
    'unicorn/prefer-module': 'off',
    'unicorn/prefer-node-protocol': 'off',
    'unicorn/prefer-top-level-await': 'off',
    'unicorn/prefer-export-from': 'off',
    // Unicorn 80 audit — fixes/suggestions that emit ES2015+ syntax from ES5 input.
    // New in 80: always writes \u{A0}-style code-point escapes.
    'unicorn/prefer-escaped-irregular-whitespace': 'off',
    // Everything below already behaved this way in 76 (missed by the 76 audit);
    // no-array-sort-for-min-max and no-immediate-mutation reach more code in 80:
    // ||= / &&=, 1_000 separators, \u{…} escapes, **, ??, spread, computed keys
    // and arrow functions.
    'unicorn/logical-assignment-operators': 'off',
    'unicorn/numeric-separators-style': 'off',
    'unicorn/prefer-unicode-code-point-escapes': 'off',
    'unicorn/no-xor-as-exponentiation': 'off',
    'unicorn/prefer-logical-operator-over-ternary': 'off',
    'unicorn/no-accidental-bitwise-operator': 'off',
    'unicorn/no-array-sort-for-min-max': 'off',
    'unicorn/no-immediate-mutation': 'off',
    'unicorn/no-array-callback-reference': 'off',
    'unicorn/no-boolean-sort-comparator': 'off',
    'unicorn/prefer-simple-sort-comparator': 'off',
    // Later finding (2026-12-02): these write control characters, DEL and U+2028/U+2029
    // in string literals as ES2015 \u{…} escapes. prefer-keyboard-event-key only in 76.
    'unicorn/no-useless-concat': 'off',
    'unicorn/better-dom-traversing': 'off',
    'unicorn/no-invalid-dom-token': 'off',
    'unicorn/no-invalid-style-set-property': 'off',
    'unicorn/prefer-keyboard-event-key': 'off',
};

/**
 * Every `eslint-plugin-unicorn` rule, recommended or not, that the newest audit
 * marked safe for SSJS (verdict `active` there and not `off` in any supported
 * audit). A rule that only an older audit marked safe stays off.
 * `unicornSsjs()` leaves these to the user's own
 * unicorn config and turns every other unicorn rule off for SSJS, so renamed,
 * new or unaudited rules stay off until an audit adds them here.
 * tests/unicorn-function.test.js keeps this list equal to audit/unicorn/.
 */
const unicornSsjsActiveRules = new Set([
    'catch-error-name',
    'class-reference-in-static-methods',
    'comment-content',
    'consistent-arrow-return-style',
    'consistent-assert',
    'consistent-boolean-name',
    'consistent-class-member-order',
    'consistent-compound-words',
    'consistent-conditional-object-spread',
    'consistent-destructuring',
    'consistent-empty-array-spread',
    'consistent-existence-index-check',
    'consistent-export-decorator-position',
    'consistent-function-scoping',
    'consistent-json-file-read',
    'consistent-optional-chaining',
    'consistent-template-literal-escape',
    'consistent-tuple-labels',
    'custom-error-definition',
    'default-export-style',
    'empty-brace-spaces',
    'error-message',
    'escape-case',
    'expiring-todo-comments',
    'explicit-length-check',
    'explicit-timer-delay',
    'filename-case',
    'id-match',
    'import-style',
    'isolated-functions',
    'iteration-fallback-style',
    'max-nested-calls',
    'name-replacements',
    'new-for-builtins',
    'no-abusive-eslint-disable',
    'no-accessor-recursion',
    'no-anonymous-default-export',
    'no-array-concat-in-loop',
    'no-array-fill-with-reference-type',
    'no-array-from-fill',
    'no-array-front-mutation',
    'no-array-reduce',
    'no-asterisk-prefix-in-documentation-comments',
    'no-async-iterator-callback',
    'no-async-promise-finally',
    'no-await-expression-member',
    'no-await-in-promise-methods',
    'no-barrel-files',
    'no-blob-to-file',
    'no-break-in-nested-loop',
    'no-canvas-to-image',
    'no-chained-comparison',
    'no-collection-bracket-access',
    'no-conflicting-constraints',
    'no-confusing-array-splice',
    'no-confusing-array-with',
    'no-console-spaces',
    'no-constant-zero-expression',
    'no-declarations-before-early-exit',
    'no-document-cookie',
    'no-double-comparison',
    'no-duplicate-if-branches',
    'no-duplicate-logical-operands',
    'no-duplicate-loops',
    'no-duplicate-set-values',
    'no-empty-file',
    'no-error-property-assignment',
    'no-exports-in-scripts',
    'no-global-object-property-assignment',
    'no-incomplete-accessor-override',
    'no-incorrect-query-selector',
    'no-incorrect-template-string-interpolation',
    'no-ineffective-csp-directives',
    'no-invalid-argument-count',
    'no-invalid-boolean-attribute-value',
    'no-invalid-character-comparison',
    'no-invalid-fetch-options',
    'no-invalid-file-input-accept',
    'no-invalid-integrity',
    'no-invalid-intl-options',
    'no-invalid-property-descriptor',
    'no-invalid-remove-event-listener',
    'no-invalid-response-options',
    'no-invalid-temporal-arithmetic',
    'no-invalid-url-protocol-comparison',
    'no-invalid-well-known-symbol-methods',
    'no-keyword-prefix',
    'no-late-current-target-access',
    'no-late-event-control',
    'no-leading-empty-lines',
    'no-lonely-if',
    'no-loop-iterable-mutation',
    'no-magic-array-flat-depth',
    'no-manually-wrapped-comments',
    'no-mismatched-map-key',
    'no-misrefactored-assignment',
    'no-missing-local-resource',
    'no-multiple-promise-resolver-calls',
    'no-named-default',
    'no-negated-array-predicate',
    'no-negated-comparison',
    'no-negated-condition',
    'no-negation-in-equality-check',
    'no-nested-ternary',
    'no-new-buffer',
    'no-non-function-verb-prefix',
    'no-nonstandard-builtin-properties',
    'no-null',
    'no-object-as-default-parameter',
    'no-object-methods-with-collections',
    'no-optional-chaining-on-undeclared-variable',
    'no-prevent-default-in-passive-listener',
    'no-process-exit',
    'no-repeated-call-wrappers',
    'no-return-array-push',
    'no-selector-as-dom-name',
    'no-shorthand-property-overrides',
    'no-single-promise-in-promise-methods',
    'no-static-only-class',
    'no-subtraction-comparison',
    'no-thenable',
    'no-this-assignment',
    'no-this-outside-of-class',
    'no-top-level-assignment-in-function',
    'no-top-level-side-effects',
    'no-transition-all',
    'no-typeof-undefined',
    'no-uncalled-method',
    'no-undeclared-class-members',
    'no-unnecessary-array-flat-depth',
    'no-unnecessary-array-flat-map',
    'no-unnecessary-await',
    'no-unnecessary-boolean-comparison',
    'no-unnecessary-default-arguments',
    'no-unnecessary-fetch-options',
    'no-unnecessary-global-this',
    'no-unnecessary-nested-ternary',
    'no-unnecessary-parameters',
    'no-unnecessary-polyfills',
    'no-unnecessary-slice-end',
    'no-unnecessary-string-trim',
    'no-unreadable-array-destructuring',
    'no-unreadable-for-of-expression',
    'no-unreadable-iife',
    'no-unreadable-new-expression',
    'no-unreadable-object-destructuring',
    'no-unsafe-buffer-conversion',
    'no-unsafe-dom-html',
    'no-unsafe-json-serialization',
    'no-unsafe-promise-all-settled-values',
    'no-unsafe-property-key',
    'no-unsafe-sqlite-interpolation',
    'no-unsafe-string-replacement',
    'no-unused-builtin-method-return',
    'no-unused-iterator-helper',
    'no-unused-properties',
    'no-url-in-search-params',
    'no-useless-boolean-cast',
    'no-useless-collection-argument',
    'no-useless-compound-assignment',
    'no-useless-continue',
    'no-useless-delete-check',
    'no-useless-else',
    'no-useless-error-capture-stack-trace',
    'no-useless-fallback-in-spread',
    'no-useless-iterator-to-array',
    'no-useless-length-check',
    'no-useless-logical-operand',
    'no-useless-override',
    'no-useless-promise-resolve-reject',
    'no-useless-re-export',
    'no-useless-recursion',
    'no-useless-set-construction',
    'no-useless-spread',
    'no-useless-switch-case',
    'no-useless-template-literals',
    'no-using-resource-escape',
    'no-zero-fractions',
    'number-literal-case',
    'operator-assignment',
    'prefer-abort-signal-any',
    'prefer-abort-signal-timeout',
    'prefer-add-event-listener',
    'prefer-add-event-listener-options',
    'prefer-aggregate-error',
    'prefer-array-from-map',
    'prefer-array-from-range',
    'prefer-array-iterable-methods',
    'prefer-array-slice',
    'prefer-await',
    'prefer-bigint-literals',
    'prefer-blob-reading-methods',
    'prefer-block-statement-over-iife',
    'prefer-boolean-return',
    'prefer-class-fields',
    'prefer-classlist-toggle',
    'prefer-combined-guards',
    'prefer-continue',
    'prefer-direct-iteration',
    'prefer-dispose',
    'prefer-dom-node-append',
    'prefer-dom-node-html-methods',
    'prefer-dom-node-remove',
    'prefer-dom-node-replace-children',
    'prefer-dom-node-text-content',
    'prefer-early-return',
    'prefer-else-if',
    'prefer-event-target',
    'prefer-flat-math-min-max',
    'prefer-get-or-insert-computed',
    'prefer-global-number-constants',
    'prefer-global-this',
    'prefer-has-check',
    'prefer-hoisting-branch-code',
    'prefer-identifier-import-export-specifiers',
    'prefer-import-meta-properties',
    'prefer-iterable-in-constructor',
    'prefer-iterator-concat',
    'prefer-iterator-to-array',
    'prefer-iterator-to-array-at-end',
    'prefer-json-import',
    'prefer-location-assign',
    'prefer-math-abs',
    'prefer-math-constants',
    'prefer-math-min-max',
    'prefer-minimal-ternary',
    'prefer-modern-dom-apis',
    'prefer-object-destructuring-defaults',
    'prefer-observer-apis',
    'prefer-options-parameter',
    'prefer-path2d',
    'prefer-private-class-fields',
    'prefer-promise-static-methods',
    'prefer-promise-try',
    'prefer-promise-with-resolvers',
    'prefer-prototype-methods',
    'prefer-query-selector',
    'prefer-queue-microtask',
    'prefer-response-static-json',
    'prefer-scoped-selector',
    'prefer-short-arrow-method',
    'prefer-short-escape-sequences',
    'prefer-simple-condition-first',
    'prefer-simplified-conditions',
    'prefer-single-array-predicate',
    'prefer-single-call',
    'prefer-single-object-destructuring',
    'prefer-smaller-scope',
    'prefer-split-limit',
    'prefer-switch',
    'prefer-ternary',
    'prefer-then-catch',
    'prefer-toggle-attribute',
    'prefer-type-error',
    'prefer-type-literal-last',
    'prefer-unary-minus',
    'prefer-url-can-parse',
    'prefer-url-href',
    'prefer-while-loop-condition',
    'relative-url-style',
    'require-array-join-separator',
    'require-css-escape',
    'require-module-attributes',
    'require-module-specifiers',
    'require-number-to-fixed-digits-argument',
    'require-passive-events',
    'require-proxy-trap-boolean-return',
    'require-spread-parentheses',
    'require-text-decoder-streaming',
    'single-line-block-comment-style',
    'switch-case-braces',
    'switch-case-break-position',
    'template-indent',
    'text-encoding-identifier-case',
    'throw-new-error',
    'try-complexity',
]);

// ── Browser JavaScript in HTML ──

/**
 * Language options for browser JavaScript the combined processor extracts from
 * `<script>` elements without runat="server": `browser-script-N.mjs` for classic
 * scripts, `browser-module-N.mjs` for type="module". No sfmc rules run on them;
 * your own JavaScript rules apply when their `files` patterns match these names.
 *
 * @returns {object[]} Flat config objects.
 */
function browserScriptConfigs() {
    return [
        {
            name: 'sfmc/embedded-browser-scripts',
            files: ['**/*.html/browser-script-*.mjs'],
            languageOptions: {
                ecmaVersion: 2025,
                sourceType: 'script',
                globals: { ...globals.browser },
            },
        },
        {
            name: 'sfmc/embedded-browser-modules',
            files: ['**/*.html/browser-module-*.mjs'],
            languageOptions: {
                ecmaVersion: 2025,
                sourceType: 'module',
                globals: { ...globals.browser },
            },
        },
    ];
}

// ── MSO / Outlook email rule configs (auto-included, no separate plugin load) ──

/**
 * Virtual-file globs for the MSO blocks the combined processor appends.
 * sfmc's processor only runs on `**\/*.html`, so MSO blocks are emitted as
 * `email.html/{index}_mso-comments.mso` and `email.html/{index}_document.msohtml`.
 */
const msoVirtualFiles = [`**/*.html/*_${MSO_VIRTUAL_BASENAME}`];
const msoDocumentFiles = [`**/*.html/*_${DOCUMENT_VIRTUAL_BASENAME}`];

/**
 * Returns MSO's two rule-config entries (conditional-comment rules on `.mso`
 * virtual files, document rules on `.msohtml` virtual files) wired to the MSO
 * parsers. The `mso/html-processor` entry from eslint-plugin-mso-email is
 * intentionally omitted — sfmc's own combined processor already emits the MSO
 * blocks, so registering MSO's processor too would create a processor conflict.
 *
 * @returns {import('eslint').Linter.Config[]} MSO conditional + document rule configs.
 */
function msoRuleConfigs() {
    return [
        {
            name: 'sfmc/mso-conditional-rules',
            plugins: { mso: msoPlugin },
            files: msoVirtualFiles,
            languageOptions: { parser: msoEslintParser },
            rules: {
                'mso/valid-mso-condition': 'error',
                'mso/matching-mso-endif': 'error',
                'mso/matching-mso-endif-type': 'warn',
            },
        },
        {
            name: 'sfmc/mso-document-rules',
            plugins: { mso: msoPlugin },
            files: msoDocumentFiles,
            languageOptions: { parser: htmlEslintParser },
            rules: {
                'mso/no-unknown-mso-property': 'warn',
                'mso/vml-requires-namespace': 'warn',
                'mso/no-unknown-vml-tag': 'warn',
                'mso/no-unknown-vml-attribute': 'warn',
                'mso/table-presentation-role': 'warn',
            },
        },
    ];
}

// ── Configs (defined after plugin so they can reference it) ───────────────────

plugin.configs = {
    /**
     * AMPscript-only config for standalone .ampscript/.amp files.
     */
    ampscript: {
        name: 'sfmc/ampscript',
        plugins: { sfmc: plugin },
        languageOptions: { parser: ampscriptParser },
        files: ['**/*.ampscript', '**/*.amp'],
        rules: { ...ampRecommendedRules },
    },

    /**
     * SSJS-only config for standalone .ssjs files.
     */
    ssjs: {
        name: 'sfmc/ssjs',
        plugins: { sfmc: plugin },
        files: ['**/*.ssjs'],
        languageOptions: {
            ecmaVersion: 5,
            sourceType: 'script',
            globals: SSJS_GLOBALS_MAP,
        },
        rules: { ...ssjsRecommendedRules },
    },

    /**
     * Recommended config: both AMPscript and SSJS for standalone files.
     * Returns an array of config objects.
     */
    recommended: [
        {
            name: 'sfmc/recommended-ampscript',
            plugins: { sfmc: plugin },
            languageOptions: { parser: ampscriptParser },
            files: ['**/*.ampscript', '**/*.amp'],
            rules: { ...ampRecommendedRules },
        },
        {
            name: 'sfmc/recommended-ssjs',
            plugins: { sfmc: plugin },
            files: ['**/*.ssjs'],
            languageOptions: {
                ecmaVersion: 5,
                sourceType: 'script',
                globals: SSJS_GLOBALS_MAP,
            },
            rules: { ...ssjsRecommendedRules },
        },
    ],

    /**
     * Config for AMPscript and SSJS embedded in HTML files.
     * Uses the combined processor to extract both language regions.
     */
    embedded: [
        {
            name: 'sfmc/embedded-processor',
            plugins: { sfmc: plugin },
            files: ['**/*.html'],
            processor: 'sfmc/sfmc',
        },
        {
            name: 'sfmc/embedded-ampscript-rules',
            plugins: { sfmc: plugin },
            languageOptions: { parser: ampscriptParser },
            files: ['**/*.html/*.amp'],
            rules: { ...ampRecommendedRules },
        },
        {
            name: 'sfmc/embedded-ssjs-rules',
            plugins: { sfmc: plugin },
            files: ['**/*.html/*.js'],
            languageOptions: {
                ecmaVersion: 5,
                sourceType: 'script',
                globals: SSJS_GLOBALS_MAP,
            },
            rules: { ...ssjsRecommendedRules },
        },
        {
            // Classic (non-MCN) HTML: Handlebars is not executed, so all hbs
            // rules are off. The parser is still required so the extracted .hbs
            // virtual file is not handed to espree.
            name: 'sfmc/embedded-handlebars-rules',
            plugins: { sfmc: plugin },
            languageOptions: { ...hbsLanguageOptions },
            files: ['**/*.html/*.hbs'],
            rules: { ...hbsOffRules },
        },
        // MSO / Outlook conditional-comment + VML/CSS checks (auto-included).
        // Browser JavaScript from <script> elements without runat="server".
        ...browserScriptConfigs(),
        ...msoRuleConfigs(),
    ],

    /**
     * Strict config: all rules at error severity for standalone + embedded.
     */
    strict: [
        {
            name: 'sfmc/strict-ampscript',
            plugins: { sfmc: plugin },
            languageOptions: { parser: ampscriptParser },
            files: ['**/*.ampscript', '**/*.amp'],
            rules: { ...ampStrictRules },
        },
        {
            name: 'sfmc/strict-ssjs',
            plugins: { sfmc: plugin },
            files: ['**/*.ssjs'],
            languageOptions: {
                ecmaVersion: 5,
                sourceType: 'script',
                globals: SSJS_GLOBALS_MAP,
            },
            rules: { ...ssjsStrictRules },
        },
        {
            name: 'sfmc/strict-embedded-processor',
            plugins: { sfmc: plugin },
            files: ['**/*.html'],
            processor: 'sfmc/sfmc',
        },
        {
            name: 'sfmc/strict-embedded-ampscript-rules',
            plugins: { sfmc: plugin },
            languageOptions: { parser: ampscriptParser },
            files: ['**/*.html/*.amp'],
            rules: { ...ampStrictRules },
        },
        {
            name: 'sfmc/strict-embedded-ssjs-rules',
            plugins: { sfmc: plugin },
            files: ['**/*.html/*.js'],
            languageOptions: {
                ecmaVersion: 5,
                sourceType: 'script',
                globals: SSJS_GLOBALS_MAP,
            },
            rules: { ...ssjsStrictRules },
        },
        {
            // Classic (non-MCN) HTML: Handlebars rules off, parser still wired.
            name: 'sfmc/strict-embedded-handlebars-rules',
            plugins: { sfmc: plugin },
            languageOptions: { ...hbsLanguageOptions },
            files: ['**/*.html/*.hbs'],
            rules: { ...hbsOffRules },
        },
        // MSO / Outlook conditional-comment + VML/CSS checks (auto-included).
        // Browser JavaScript from <script> elements without runat="server".
        ...browserScriptConfigs(),
        ...msoRuleConfigs(),
    ],

    // ── Marketing Cloud Next configs ──────────────────────────────────────────

    /**
     * AMPscript-only MCN config. Flags functions not supported in MCN.
     * No SSJS portion (AMPscript-only config).
     */
    'ampscript-next': {
        name: 'sfmc/ampscript-next',
        plugins: { sfmc: plugin },
        languageOptions: { parser: ampscriptParser },
        files: ['**/*.ampscript', '**/*.amp'],
        rules: {
            ...ampRecommendedRules,
            'sfmc/amp-no-mcn-unsupported': 'error',
            // Already covered by amp-no-mcn-unsupported in MCN (these functions
            // are mcnSince:null); disabled here to avoid double-reporting.
            'sfmc/amp-no-nonfunctional-function': 'off',
        },
    },

    /**
     * SSJS-only MCN config. Flags all SSJS API calls; disables all other SSJS rules.
     */
    'ssjs-next': {
        name: 'sfmc/ssjs-next',
        plugins: { sfmc: plugin },
        files: ['**/*.ssjs'],
        languageOptions: {
            ecmaVersion: 5,
            sourceType: 'script',
            globals: SSJS_GLOBALS_MAP,
        },
        rules: { ...ssjsMcnRules },
    },

    /**
     * Recommended MCN config: both AMPscript and SSJS for standalone files.
     * AMPscript portion flags MCN-unsupported functions; SSJS portion flags all SSJS as unsupported.
     */
    'recommended-next': [
        {
            name: 'sfmc/recommended-next-ampscript',
            plugins: { sfmc: plugin },
            languageOptions: { parser: ampscriptParser },
            files: ['**/*.ampscript', '**/*.amp'],
            rules: {
                ...ampRecommendedRules,
                'sfmc/amp-no-mcn-unsupported': 'error',
                // Already covered by amp-no-mcn-unsupported in MCN (these
                // functions are mcnSince:null); disabled to avoid double-reporting.
                'sfmc/amp-no-nonfunctional-function': 'off',
            },
        },
        {
            name: 'sfmc/recommended-next-ssjs',
            plugins: { sfmc: plugin },
            files: ['**/*.ssjs'],
            languageOptions: {
                ecmaVersion: 5,
                sourceType: 'script',
                globals: SSJS_GLOBALS_MAP,
            },
            rules: { ...ssjsMcnRules },
        },
        // Standalone .hbs files are Handlebars templates — always MCN.
        ...standaloneHandlebarsConfigs('recommended-next'),
    ],

    /**
     * MCN config for AMPscript and SSJS embedded in HTML files.
     */
    'embedded-next': [
        {
            name: 'sfmc/embedded-next-processor',
            plugins: { sfmc: plugin },
            files: ['**/*.html'],
            processor: 'sfmc/sfmc',
        },
        {
            name: 'sfmc/embedded-next-ampscript-rules',
            plugins: { sfmc: plugin },
            languageOptions: { parser: ampscriptParser },
            files: ['**/*.html/*.amp'],
            rules: {
                ...ampRecommendedRules,
                'sfmc/amp-no-mcn-unsupported': 'error',
                // Already covered by amp-no-mcn-unsupported in MCN (these
                // functions are mcnSince:null); disabled to avoid double-reporting.
                'sfmc/amp-no-nonfunctional-function': 'off',
            },
        },
        {
            name: 'sfmc/embedded-next-ssjs-rules',
            plugins: { sfmc: plugin },
            files: ['**/*.html/*.js'],
            languageOptions: {
                ecmaVersion: 5,
                sourceType: 'script',
                globals: SSJS_GLOBALS_MAP,
            },
            rules: { ...ssjsMcnRules },
        },
        {
            // MCN HTML: Handlebars is the templating language — enable hbs rules.
            name: 'sfmc/embedded-next-handlebars-rules',
            plugins: { sfmc: plugin },
            languageOptions: { ...hbsLanguageOptions },
            files: ['**/*.html/*.hbs'],
            rules: { ...hbsNextRules },
        },
        // Standalone .hbs files are Handlebars templates — always MCN.
        ...standaloneHandlebarsConfigs('embedded-next'),
        // MSO / Outlook conditional-comment + VML/CSS checks (auto-included).
        // Browser JavaScript from <script> elements without runat="server".
        ...browserScriptConfigs(),
        ...msoRuleConfigs(),
    ],

    /**
     * Strict MCN config: all rules at error severity for standalone + embedded.
     */
    'strict-next': [
        {
            name: 'sfmc/strict-next-ampscript',
            plugins: { sfmc: plugin },
            languageOptions: { parser: ampscriptParser },
            files: ['**/*.ampscript', '**/*.amp'],
            rules: {
                ...ampStrictRules,
                'sfmc/amp-no-mcn-unsupported': 'error',
                // Already covered by amp-no-mcn-unsupported in MCN (these
                // functions are mcnSince:null); disabled to avoid double-reporting.
                'sfmc/amp-no-nonfunctional-function': 'off',
            },
        },
        {
            name: 'sfmc/strict-next-ssjs',
            plugins: { sfmc: plugin },
            files: ['**/*.ssjs'],
            languageOptions: {
                ecmaVersion: 5,
                sourceType: 'script',
                globals: SSJS_GLOBALS_MAP,
            },
            rules: { ...ssjsMcnRules },
        },
        {
            name: 'sfmc/strict-next-embedded-processor',
            plugins: { sfmc: plugin },
            files: ['**/*.html'],
            processor: 'sfmc/sfmc',
        },
        {
            name: 'sfmc/strict-next-embedded-ampscript-rules',
            plugins: { sfmc: plugin },
            languageOptions: { parser: ampscriptParser },
            files: ['**/*.html/*.amp'],
            rules: {
                ...ampStrictRules,
                'sfmc/amp-no-mcn-unsupported': 'error',
                // Already covered by amp-no-mcn-unsupported in MCN (these
                // functions are mcnSince:null); disabled to avoid double-reporting.
                'sfmc/amp-no-nonfunctional-function': 'off',
            },
        },
        {
            name: 'sfmc/strict-next-embedded-ssjs-rules',
            plugins: { sfmc: plugin },
            files: ['**/*.html/*.js'],
            languageOptions: {
                ecmaVersion: 5,
                sourceType: 'script',
                globals: SSJS_GLOBALS_MAP,
            },
            rules: { ...ssjsMcnRules },
        },
        {
            // MCN HTML (strict): all Handlebars rules at error severity.
            name: 'sfmc/strict-next-embedded-handlebars-rules',
            plugins: { sfmc: plugin },
            languageOptions: { ...hbsLanguageOptions },
            files: ['**/*.html/*.hbs'],
            rules: { ...hbsNextRules },
        },
        // Standalone .hbs files are Handlebars templates — always MCN.
        ...standaloneHandlebarsConfigs('strict-next'),
        // MSO / Outlook conditional-comment + VML/CSS checks (auto-included).
        // Browser JavaScript from <script> elements without runat="server".
        ...browserScriptConfigs(),
        ...msoRuleConfigs(),
    ],

    // ── Required overrides when eslint-plugin-unicorn covers SSJS ────────────

    /**
     * REQUIRED when unicorn covers standalone `.ssjs` files: turns off the 88
     * unicorn recommended rules incompatible with SFMC SSJS. Plain rules object with NO
     * `plugins` key — eslint-plugin-sfmc does not load unicorn. Insert this object
     * AFTER your own unicorn config (which registers the `unicorn` plugin);
     * otherwise ESLint cannot resolve the `unicorn/*` keys. Omit this config
     * if unicorn is not enabled for standalone SSJS.
     */
    'unicorn-ssjs': {
        name: 'sfmc/unicorn-ssjs',
        files: ['**/*.ssjs'],
        rules: { ...unicornSsjsOffRules },
    },

    /**
     * REQUIRED when unicorn covers SSJS embedded in HTML: same 88-rule override
     * for virtual `**\/*.html/*.js` files. Insert AFTER your unicorn config.
     * Omit this config if unicorn is not enabled for embedded SSJS.
     */
    'unicorn-ssjs-embedded': {
        name: 'sfmc/unicorn-ssjs-embedded',
        files: ['**/*.html/*.js'],
        rules: { ...unicornSsjsOffRules },
    },
};

/**
 * One-line unicorn setup for SSJS (standalone `.ssjs` and SSJS embedded in
 * HTML). Pass the `eslint-plugin-unicorn` object you import and spread the
 * result after your own unicorn config:
 *
 *     ...sfmc.unicornSsjs(eslintPluginUnicorn)
 *
 * Every rule of the given unicorn version is turned off unless the newest
 * audit marked it safe for SSJS and no supported audit marked it off; the
 * rules audited as safe keep whatever your unicorn config sets.
 * Only `'off'` is written, so a rule missing from an older or newer unicorn
 * never causes a "Could not find rule" error.
 *
 * @param {{ rules: object }} unicorn - The imported eslint-plugin-unicorn plugin.
 * @returns {object[]} Flat config objects to spread into the config array.
 */
plugin.unicornSsjs = function unicornSsjs(unicorn) {
    if (!unicorn || typeof unicorn.rules !== 'object' || unicorn.rules === null) {
        throw new TypeError(
            'sfmc.unicornSsjs(unicorn) expects the imported eslint-plugin-unicorn plugin',
        );
    }
    const rules = {};
    for (const name of Object.keys(unicorn.rules)) {
        if (!unicornSsjsActiveRules.has(name)) {
            rules[`unicorn/${name}`] = 'off';
        }
    }
    return [
        {
            name: 'sfmc/unicorn-ssjs-allowlist',
            files: ['**/*.ssjs', '**/*.html/*.js'],
            plugins: { unicorn },
            rules,
        },
    ];
};

export default plugin;
