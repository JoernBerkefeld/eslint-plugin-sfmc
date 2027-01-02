import { readFileSync } from 'node:fs';
import { RuleTester, ESLint } from 'eslint';
import jsdoc from 'eslint-plugin-jsdoc';
import * as parser from '../src/ampscript-parser.js';
import sfmcPlugin from '../src/index.js';

// ── AMPscript rule imports ────────────────────────────────────────────────────

import ampNoUnknownFunction from '../src/rules/amp/no-unknown-function.js';
import ampNoMcnUnsupported from '../src/rules/amp/no-mcn-unsupported.js';
import ampNoHtmlComment from '../src/rules/amp/no-html-comment.js';
import ampNoJsLineComment from '../src/rules/amp/no-js-line-comment.js';
import ampNoNestedScriptTag from '../src/rules/amp/no-nested-script-tag.js';
import ampNoNestedAmpscriptDelimiter from '../src/rules/amp/no-nested-ampscript-delimiter.js';
import ampNoAmbiguousPersonalizationDelimiter from '../src/rules/amp/no-ambiguous-personalization-delimiter.js';
import ampNoVariableRedeclaration from '../src/rules/amp/no-variable-redeclaration.js';
import ampSetRequiresTarget from '../src/rules/amp/set-requires-target.js';
import ampNoEmptyBlock from '../src/rules/amp/no-empty-block.js';
import ampNoSmartQuotes from '../src/rules/amp/no-smart-quotes.js';
import ampPreferAttributeValue from '../src/rules/amp/prefer-attribute-value.js';
import ampNoLoopCounterAssign from '../src/rules/amp/no-loop-counter-assign.js';
import ampNoInlineStatement from '../src/rules/amp/no-inline-statement.js';
import ampRequireVariableDeclaration from '../src/rules/amp/require-variable-declaration.js';
import ampFunctionArity from '../src/rules/amp/function-arity.js';
import ampArgumentTypes from '../src/rules/amp/argument-types.js';
import ampPreferBooleanLiteral from '../src/rules/amp/prefer-boolean-literal.js';
import ampNoEmailExcludedFunction from '../src/rules/amp/no-email-excluded-function.js';
import ampNoDeprecatedFunction from '../src/rules/amp/no-deprecated-function.js';
import ampNoNonfunctionalFunction from '../src/rules/amp/no-nonfunctional-function.js';
import ampNamingConvention from '../src/rules/amp/naming-convention.js';
import ampNoEmptyThen from '../src/rules/amp/no-empty-then.js';
import ampRequireRowcountCheck from '../src/rules/amp/require-rowcount-check.js';

// ── SSJS rule imports ─────────────────────────────────────────────────────────

import ssjsRequirePlatformLoad from '../src/rules/ssjs/require-platform-load.js';
import ssjsNoUnsupportedSyntax from '../src/rules/ssjs/no-unsupported-syntax.js';
import ssjsNoUnknownFunction from '../src/rules/ssjs/no-unknown-function.js';
import ssjsNoMcnUnsupported from '../src/rules/ssjs/no-mcn-unsupported.js';
import ssjsNoDeprecatedFunction from '../src/rules/ssjs/no-deprecated-function.js';
import ssjsNoNonexistentGlobal from '../src/rules/ssjs/no-nonexistent-global.js';
import ssjsNoPropertyCall from '../src/rules/ssjs/no-property-call.js';
import ssjsPlatformFunctionArity from '../src/rules/ssjs/platform-function-arity.js';
import ssjsCacheLoopLength from '../src/rules/ssjs/cache-loop-length.js';
import ssjsRequireHasownproperty from '../src/rules/ssjs/require-hasownproperty.js';
import ssjsRequirePlatformLoadOrder from '../src/rules/ssjs/require-platform-load-order.js';
import ssjsNoHardcodedCredentials from '../src/rules/ssjs/no-hardcoded-credentials.js';
import ssjsPreferPlatformLoadVersion from '../src/rules/ssjs/prefer-platform-load-version.js';
import ssjsNoUnavailableMethod from '../src/rules/ssjs/no-unavailable-method.js';
import ssjsPreferParsejsonSafeArgument from '../src/rules/ssjs/prefer-parsejson-safe-argument.js';
import ssjsNoSwitchDefault from '../src/rules/ssjs/no-switch-default.js';
import ssjsNoSwitchFallthrough from '../src/rules/ssjs/no-switch-fallthrough.js';
import ssjsNoTreatAsContentInjection from '../src/rules/ssjs/no-treatascontent-injection.js';
import ssjsArgumentTypes from '../src/rules/ssjs/ssjs-argument-types.js';
import ssjsCoreMethodArity from '../src/rules/ssjs/ssjs-core-method-arity.js';
import ssjsNoNonfunctionalMethod from '../src/rules/ssjs/ssjs-no-nonfunctional-method.js';
import ssjsNoClrHeaderAccess from '../src/rules/ssjs/no-clr-header-access.js';
import ssjsRequireStringClrContent from '../src/rules/ssjs/require-string-clr-content.js';
import ssjsHttpPropertyValue from '../src/rules/ssjs/http-property-value.js';
import ssjsNoInvalidPropertyAccess from '../src/rules/ssjs/no-invalid-property-access.js';

// ── Handlebars (MCN) rule imports ─────────────────────────────────────────────

import hbsNoUnknownHelper from '../src/rules/hbs/no-unknown-helper.js';
import hbsNoMcnUnsupported from '../src/rules/hbs/no-mcn-unsupported.js';
import hbsNoUnknownBinding from '../src/rules/hbs/no-unknown-binding.js';
import hbsHelperArity from '../src/rules/hbs/helper-arity.js';
import hbsNoUnsupportedConstruct from '../src/rules/hbs/no-unsupported-construct.js';

// ── Parser imports ────────────────────────────────────────────────────────────

import * as handlebarsParser from '../src/handlebars-parser.js';

// ── Processor imports ─────────────────────────────────────────────────────────

import { preprocess, postprocess } from '../src/processor.js';
import {
    preprocess as ampscriptPreprocess,
    postprocess as ampscriptPostprocess,
} from '../src/ampscript-processor.js';
import {
    preprocess as ssjsPreprocess,
    postprocess as ssjsPostprocess,
} from '../src/ssjs-processor.js';

// ── AMPscript RuleTester ──────────────────────────────────────────────────────

const ampTester = new RuleTester({
    languageOptions: { parser },
});

// ── 1. amp-no-unknown-function ────────────────────────────────────────────────

ampTester.run('amp-no-unknown-function', ampNoUnknownFunction, {
    valid: [
        { code: '%%[set @x = Lookup("DE", "F", "K", @v)]%%' },
        { code: '%%= V(@name) =%%' },
        { code: '%%[set @x = Trim("  hello  ")]%%' },
        { code: '%%= Now() =%%' },
    ],
    invalid: [
        {
            code: '%%[set @x = FooBar(@v)]%%',
            errors: [{ messageId: 'unknownFunction', data: { name: 'FooBar' } }],
        },
        {
            code: '%%[set @x = MyCustomFunc(1, 2)]%%',
            errors: [{ messageId: 'unknownFunction', data: { name: 'MyCustomFunc' } }],
        },
    ],
});

// ── 1b. amp-no-mcn-unsupported ────────────────────────────────────────────────

ampTester.run('amp-no-mcn-unsupported', ampNoMcnUnsupported, {
    valid: [
        // No apiVersion → MCN-supported functions pass.
        { code: '%%[set @x = Lookup("DE", "F", "K", @v)]%%' },
        { code: '%%= Concat("hello", " ", "world") =%%' },
        { code: '%%[set @d = Now()]%%' },
        // Unknown functions are handled by amp-no-unknown-function, not here.
        { code: '%%[set @x = FooBar(@v)]%%' },
        // apiVersion 67 → a function introduced in 67 passes (mcnSince <= target).
        { code: '%%[set @d = Now()]%%', options: [{ apiVersion: 67 }] },
        // MCN-supported functions pass regardless of Handlebars availability.
        { code: '%%= ContentBlockByID(123) =%%' },
        { code: '%%= ContentBlockByName("Public/MyBlock") =%%' },
    ],
    invalid: [
        // Never supported in MCN → always flagged (no apiVersion).
        {
            code: '%%[InsertDE("MyDE", "Col", "Val")]%%',
            errors: [{ messageId: 'notSupportedInMcn', data: { name: 'InsertDE' } }],
        },
        // apiVersion 65 → a function introduced in 67 is too new for the target.
        {
            code: '%%[set @d = Now()]%%',
            options: [{ apiVersion: 65 }],
            errors: [
                {
                    messageId: 'tooNewForTarget',
                    data: { name: 'Now', since: '67', target: '65' },
                },
            ],
        },
    ],
});

// ── 2. amp-no-var-redeclaration ───────────────────────────────────────────────

ampTester.run('amp-no-var-redeclaration', ampNoVariableRedeclaration, {
    valid: [
        { code: '%%[var @x\nvar @y]%%' },
        { code: '%%[var @firstName, @lastName]%%' },
        { code: '%%[var @a\nset @a = 1\nvar @b]%%' },
    ],
    invalid: [
        {
            code: '%%[var @x\nvar @x]%%',
            errors: [{ messageId: 'redeclared', data: { name: '@x' } }],
        },
        {
            code: '%%[var @Name\nvar @name]%%',
            errors: [{ messageId: 'redeclared', data: { name: '@name' } }],
        },
    ],
});

// ── 3. amp-set-requires-target ────────────────────────────────────────────────

ampTester.run('amp-set-requires-target', ampSetRequiresTarget, {
    valid: [{ code: '%%[set @x = 1]%%' }, { code: '%%[set @name = "hello"]%%' }],
    invalid: [
        {
            code: '%%[set = 1]%%',
            errors: [{ messageId: 'missingTarget' }],
        },
        {
            code: '%%[set = "hello"]%%',
            errors: [{ messageId: 'missingTarget' }],
        },
    ],
});

// ── 4. amp-no-empty-block ─────────────────────────────────────────────────────

ampTester.run('amp-no-empty-block', ampNoEmptyBlock, {
    valid: [{ code: '%%[set @x = 1]%%' }, { code: '%%[var @x]%%' }, { code: '%%= V(@x) =%%' }],
    invalid: [
        {
            code: '%%[]%%',
            errors: [
                {
                    messageId: 'emptyBlock',
                    suggestions: [{ messageId: 'removeEmptyBlock', output: '' }],
                },
            ],
        },
        {
            code: '%%[/* just a comment */]%%',
            errors: [
                {
                    messageId: 'emptyBlock',
                    suggestions: [{ messageId: 'removeEmptyBlock', output: '' }],
                },
            ],
        },
    ],
});

// ── 5. amp-no-smart-quotes ────────────────────────────────────────────────────

ampTester.run('amp-no-smart-quotes', ampNoSmartQuotes, {
    valid: [
        { code: '%%[set @x = "hello"]%%' },
        { code: "%%[set @x = 'world']%%" },
        { code: '%%[set @x = "it\'s fine"]%%' },
    ],
    invalid: [
        {
            // right single curly ' inside a "-delimited string — replace with straight '
            code: '%%[set @x = "he\u{2019}s here"]%%',
            output: '%%[set @x = "he\'s here"]%%',
            errors: [
                {
                    messageId: 'smartQuote',
                    data: { kind: 'right single curly quote \u{2019}' },
                },
            ],
        },
        {
            // double curly quotes — each smart quote is flagged and swapped for a
            // straight ASCII double quote (per-character scan, matches the LSP).
            code: '%%[set @x = "\u{201C}hello\u{201D}"]%%',
            output: '%%[set @x = ""hello""]%%',
            errors: [
                {
                    messageId: 'smartQuote',
                    data: { kind: 'left double curly quote \u{201C}' },
                },
                {
                    messageId: 'smartQuote',
                    data: { kind: 'right double curly quote \u{201D}' },
                },
            ],
        },
    ],
});

// ── 6. amp-prefer-attribute-value ─────────────────────────────────────────────

ampTester.run('amp-prefer-attribute-value', ampPreferAttributeValue, {
    valid: [
        { code: '%%[set @x = AttributeValue("firstname")]%%' },
        { code: '%%[set @x = V(@name)]%%' },
        { code: '%%[set @x = Lookup("DE", "F", "K", @v)]%%' },
        { code: '%%[set @x = 42]%%' },
        { code: '%%[set @x = "hello"]%%' },
        // Known system personalization strings are exempt, bare or bracketed.
        { code: '%%[set @x = firstname]%%' },
        { code: '%%[set @x = emailaddr]%%' },
        { code: '%%[set @x = [_subscriberkey]]%%' },
        { code: '%%[set @x = [emailaddr]]%%' },
        // Case-insensitive system-string exemption.
        { code: '%%[set @x = [_SubscriberKey]]%%' },
        // Parameterized system-string forms are exempt.
        { code: '%%[set @x = [MSG(0).NOUN(0)]]%%' },
    ],
    invalid: [
        // Bare custom attribute is reported.
        {
            code: '%%[set @x = CustomerTier]%%',
            errors: [
                {
                    messageId: 'preferAttributeValue',
                    data: { name: 'CustomerTier' },
                    suggestions: [
                        {
                            messageId: 'wrapWithAttributeValue',
                            data: { name: 'CustomerTier' },
                            output: '%%[set @x = AttributeValue("CustomerTier")]%%',
                        },
                    ],
                },
            ],
        },
        // Bracketed custom attribute is reported; suggestion drops the brackets.
        {
            code: '%%[set @x = [First Name]]%%',
            errors: [
                {
                    messageId: 'preferAttributeValue',
                    data: { name: 'First Name' },
                    suggestions: [
                        {
                            messageId: 'wrapWithAttributeValue',
                            data: { name: 'First Name' },
                            output: '%%[set @x = AttributeValue("First Name")]%%',
                        },
                    ],
                },
            ],
        },
        // Bracketed custom attribute as a standalone expression statement.
        {
            code: '%%[[Customer Tier]]%%',
            errors: [
                {
                    messageId: 'preferAttributeValue',
                    data: { name: 'Customer Tier' },
                    suggestions: [
                        {
                            messageId: 'wrapWithAttributeValue',
                            data: { name: 'Customer Tier' },
                            output: '%%[AttributeValue("Customer Tier")]%%',
                        },
                    ],
                },
            ],
        },
    ],
});

// ── 7. amp-no-loop-counter-assign ─────────────────────────────────────────────

ampTester.run('amp-no-loop-counter-assign', ampNoLoopCounterAssign, {
    valid: [
        {
            code: '%%[for @i = 1 to 10 do\nset @y = V(@i)\nnext @i]%%',
        },
        {
            code: '%%[for @i = 1 to 5 do\nset @name = Field(Row(@rows, @i), "Name")\nnext @i]%%',
        },
    ],
    invalid: [
        {
            code: '%%[for @i = 1 to 10 do\nset @i = 5\nnext @i]%%',
            errors: [{ messageId: 'counterAssign', data: { name: '@i' } }],
        },
        {
            code: '%%[for @cnt = 1 to 10 do\nset @cnt = Add(@cnt, 2)\nnext @cnt]%%',
            errors: [{ messageId: 'counterAssign', data: { name: '@cnt' } }],
        },
    ],
});

// ── 8. amp-no-inline-statement ────────────────────────────────────────────────

ampTester.run('amp-no-inline-statement', ampNoInlineStatement, {
    valid: [
        { code: '%%= V(@name) =%%' },
        { code: '%%= Lookup("DE", "F", "K", @v) =%%' },
        { code: '%%= Trim(@val) =%%' },
    ],
    invalid: [
        {
            code: '%%= set @x = 1 =%%',
            errors: [{ messageId: 'inlineStatement', data: { kind: 'SetStatement' } }],
        },
        {
            code: '%%= var @x =%%',
            errors: [{ messageId: 'inlineStatement', data: { kind: 'VarDeclaration' } }],
        },
    ],
});

// ── 9. amp-require-variable-declaration ───────────────────────────────────────

ampTester.run('amp-require-variable-declaration', ampRequireVariableDeclaration, {
    valid: [
        { code: '%%[var @x\nset @x = 1]%%' },
        { code: '%%[var @a, @b\nset @a = 1\nset @b = 2]%%' },
        { code: '%%[set @@rowcount = 1]%%' },
    ],
    invalid: [
        {
            code: '%%[set @x = 1]%%',
            output: '%%[var @x\nset @x = 1]%%',
            errors: [{ messageId: 'undeclared', data: { name: '@x' } }],
        },
        {
            code: '%%[var @a\nset @b = 2]%%',
            output: '%%[var @a\nvar @b\nset @b = 2]%%',
            errors: [{ messageId: 'undeclared', data: { name: '@b' } }],
        },
    ],
});

// ── 10. amp-function-arity ────────────────────────────────────────────────────

ampTester.run('amp-function-arity', ampFunctionArity, {
    valid: [
        { code: '%%= V(@x) =%%' },
        { code: '%%= Now() =%%' },
        { code: '%%= Add(1, 2) =%%' },
        { code: '%%[set @x = Lookup("DE", "Ret", "Key", @val)]%%' },
        { code: '%%= Concat("a", "b", "c") =%%' },
        // single repeating group (Concat: groupSize 1) — any count >= 2 is complete
        { code: '%%= Concat("a", "b") =%%' },
        // Concat accepts a single argument (minArgs 1, repeat.minGroups 1)
        { code: '%%= Concat("a") =%%' },
        // single repeating group (ReplaceList: 1 fixed + N searchStrings, groupSize 1)
        { code: '%%= ReplaceList("text", "a", "b", "c") =%%' },
        // two repeating groups (UpdateData): columnValuePairs=1 -> 1 search pair + 1 update pair
        { code: '%%[UpdateData("DE", 1, "Key", @k, "Col", @v)]%%' },
        // two repeating groups: columnValuePairs=2 -> 2 search pairs + 1 update pair
        { code: '%%[UpdateData("DE", 2, "K1", @a, "K2", @b, "Col", @v)]%%' },
    ],
    invalid: [
        {
            code: '%%= V() =%%',
            errors: [
                {
                    messageId: 'tooFewArgs',
                    data: { name: 'v', min: '1', actual: '0' },
                },
            ],
        },
        {
            code: '%%= V(@x, @y) =%%',
            errors: [
                {
                    messageId: 'tooManyArgs',
                    data: { name: 'v', max: '1', actual: '2' },
                },
            ],
        },
        {
            code: '%%= Add(1) =%%',
            errors: [
                {
                    messageId: 'tooFewArgs',
                    data: { name: 'Add', min: '2', actual: '1' },
                },
            ],
        },
        {
            code: '%%= Add(1, 2, 3) =%%',
            errors: [
                {
                    messageId: 'tooManyArgs',
                    data: { name: 'Add', max: '2', actual: '3' },
                },
            ],
        },
        {
            // Concat still requires at least one argument (minArgs 1)
            code: '%%= Concat() =%%',
            errors: [
                {
                    messageId: 'tooFewArgs',
                    data: { name: 'Concat', min: '1', actual: '0' },
                },
            ],
        },
        {
            // UpdateData: columnValuePairs=1 (1 search pair), then 3 update args —
            // the second repeating group (size 2) is incomplete (odd count).
            code: '%%[UpdateData("DE", 1, "Key", @k, "Col", @v, "Orphan")]%%',
            errors: [
                {
                    messageId: 'incompleteGroup',
                    data: { name: 'UpdateData', size: '2' },
                },
            ],
        },
    ],
});

// ── 10b. amp-arg-types ────────────────────────────────────────────────────────

ampTester.run('amp-arg-types', ampArgumentTypes, {
    valid: [
        // valid enum literal (exact case)
        { code: "%%= DatePart('2026-01-15', 'Y') =%%" },
        // valid enum literal (different case — matching is case-insensitive)
        { code: "%%= DatePart('2026-01-15', 'year') =%%" },
        { code: "%%= DatePart('2026-01-15', 'MONTHNAME') =%%" },
        // RaiseError preserveDataExt accepts each catalogued primitive literal.
        { code: "%%= RaiseError('stop', false, '', 0, true) =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, false) =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, 1) =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, 0) =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, 'true') =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, 'FALSE') =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, '1') =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, '0') =%%" },
        // Number-only enums remain type-sensitive.
        { code: "%%= BarcodeURL('123', 'code128auto', 150, 50, '', false, '', 90) =%%" },
        // variable argument — not statically checkable, skipped
        { code: '%%= DatePart(@d, @part) =%%' },
        // function with no enum params — never flagged
        { code: '%%= Add(1, 2) =%%' },
        // ampscript-data widened the math params to string|number: numeric strings are accepted
        { code: '%%= Add("15", 27) =%%' },
        { code: '%%= Divide(100, "4") =%%' },
        { code: '%%= Random("1", "100") =%%' },
        // Length/Lowercase/Uppercase widened to string|number|date
        { code: '%%= Uppercase(42) =%%' },
        { code: '%%= Length(42) =%%' },
    ],
    invalid: [
        {
            code: "%%= DatePart('2026-01-15', 'decade') =%%",
            errors: [
                {
                    messageId: 'invalidEnumValue',
                    data: {
                        name: 'DatePart',
                        param: 'datePart',
                        allowed:
                            '"year", "Y", "month", "M", "monthName", "day", "D", "hour", "H", "minute", "MI"',
                        actual: 'decade',
                    },
                },
            ],
        },
        {
            // numeric literal in an enum slot is also invalid
            code: "%%= DatePart('2026-01-15', 5) =%%",
            errors: [
                {
                    messageId: 'invalidEnumValue',
                    data: {
                        name: 'DatePart',
                        param: 'datePart',
                        allowed:
                            '"year", "Y", "month", "M", "monthName", "day", "D", "hour", "H", "minute", "MI"',
                        actual: '5',
                    },
                },
            ],
        },
        {
            // boolean literal in a string-only enum slot is invalid
            code: "%%= DatePart('2026-01-15', true) =%%",
            errors: [
                {
                    messageId: 'invalidEnumValue',
                    data: {
                        name: 'DatePart',
                        param: 'datePart',
                        allowed:
                            '"year", "Y", "month", "M", "monthName", "day", "D", "hour", "H", "minute", "MI"',
                        actual: 'true',
                    },
                },
            ],
        },
        ...[2, 'yes'].map((value) => ({
            code: `%%= RaiseError('stop', false, '', 0, ${typeof value === 'string' ? `'${value}'` : value}) =%%`,
            errors: [
                {
                    messageId: 'invalidEnumValue',
                    data: {
                        name: 'RaiseError',
                        param: 'preserveDataExt',
                        allowed: 'true, false, 1, 0, "true", "false", "1", "0"',
                        actual: String(value),
                    },
                },
            ],
        })),
        {
            // A quoted number must not match a number-only enum member.
            code: "%%= BarcodeURL('123', 'code128auto', 150, 50, '', false, '', '90') =%%",
            errors: [
                {
                    messageId: 'invalidEnumValue',
                    data: {
                        name: 'BarcodeURL',
                        param: 'rotation',
                        allowed: '0, 90, 180, 270',
                        actual: '90',
                    },
                },
            ],
        },
    ],
});

// ── 10c. amp-prefer-boolean-literal ───────────────────────────────────────────

ampTester.run('amp-prefer-boolean-literal', ampPreferBooleanLiteral, {
    valid: [
        { code: "%%= RaiseError('stop', true) =%%" },
        { code: "%%= RaiseError('stop', false) =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, true) =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, false) =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, 2) =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, 'yes') =%%" },
        { code: "%%= RaiseError('stop', false, '', 0, @preserveDataExt) =%%" },
        { code: "%%= DatePart('2026-01-15', '1') =%%" },
    ],
    invalid: [
        ...[
            ['1', 'true'],
            ['0', 'false'],
            ["'true'", 'true'],
            ["'FALSE'", 'false'],
            ['"TRUE"', 'true'],
            ['"false"', 'false'],
            ["'1'", 'true'],
            ["'0'", 'false'],
            ['"1"', 'true'],
            ['"0"', 'false'],
        ].map(([actual, preferred]) => ({
            code: `%%= RaiseError('stop', false, '', 0, ${actual}) =%%`,
            output: `%%= RaiseError('stop', false, '', 0, ${preferred}) =%%`,
            errors: [
                {
                    messageId: 'preferBooleanLiteral',
                    data: {
                        name: 'RaiseError',
                        param: 'preserveDataExt',
                        preferred,
                        actual,
                    },
                },
            ],
        })),
        {
            code: "%%= RaiseError('stop', false, '', 0, 'TRUE') =%%",
            output: "%%= RaiseError('stop', false, '', 0, true) =%%",
            errors: [{ messageId: 'preferBooleanLiteral' }],
        },
    ],
});

ampTester.run('amp-prefer-boolean-literal — fixed output is idempotent', ampPreferBooleanLiteral, {
    valid: [{ code: "%%= RaiseError('stop', false, '', 0, true) =%%" }],
    invalid: [],
});

// ── 11. amp-no-email-excluded-function ────────────────────────────────────────

ampTester.run('amp-no-email-excluded-function', ampNoEmailExcludedFunction, {
    valid: [
        {
            code: '%%[set @x = Lookup("DE", "F", "K", @v)]%%',
            options: [{ context: 'email' }],
        },
        {
            code: '%%= V(@name) =%%',
            options: [{ context: 'email' }],
        },
        {
            code: '%%[InsertData("DE", "Col", @val)]%%',
            options: [{ context: 'cloudpage' }],
        },
        {
            code: '%%[Redirect("https://example.com")]%%',
            options: [{ context: 'cloudpage' }],
        },
    ],
    invalid: [
        {
            code: '%%[InsertData("DE", "Col", @val)]%%',
            options: [{ context: 'email' }],
            errors: [{ messageId: 'emailExcluded', data: { name: 'InsertData' } }],
        },
        {
            code: '%%[UpdateData("DE", 1, "Key", @k, "Col", @v)]%%',
            options: [{ context: 'email' }],
            errors: [{ messageId: 'emailExcluded', data: { name: 'UpdateData' } }],
        },
        {
            code: '%%[Redirect("https://example.com")]%%',
            options: [{ context: 'email' }],
            errors: [{ messageId: 'emailExcluded', data: { name: 'Redirect' } }],
        },
        {
            code: '%%[set @p = RequestParameter("id")]%%',
            options: [{ context: 'email' }],
            errors: [
                {
                    messageId: 'emailExcluded',
                    data: { name: 'RequestParameter' },
                },
            ],
        },
    ],
});

// ── 12. amp-no-deprecated-function ────────────────────────────────────────────

ampTester.run('amp-no-deprecated-function', ampNoDeprecatedFunction, {
    valid: [
        { code: '%%[set @x = Lookup("DE", "F", "K", @v)]%%' },
        { code: '%%[InsertData("DE", "Col", @val)]%%' },
        // InsertDE is a valid email-context function, not deprecated
        { code: '%%[InsertDE("DE", "Col", @val)]%%' },
        // Modern Content Builder replacements are not deprecated
        { code: '%%[ContentBlockByID(123)]%%' },
        { code: '%%[ContentBlockByName("Public/MyBlock")]%%' },
    ],
    invalid: [
        {
            // 1:1 replacement — auto-fix renames the function in-place
            code: '%%[ContentArea(123)]%%',
            output: '%%[ContentBlockByID(123)]%%',
            errors: [
                {
                    messageId: 'deprecated',
                    data: {
                        name: 'ContentArea',
                        replacement: 'ContentBlockByID',
                        reason: 'ContentArea references classic content areas, which are no longer supported. Use Content Builder content blocks instead.',
                    },
                },
            ],
        },
        {
            code: '%%[ContentAreaByName("Public/MyBlock")]%%',
            output: '%%[ContentBlockByName("Public/MyBlock")]%%',
            errors: [
                {
                    messageId: 'deprecated',
                    data: {
                        name: 'ContentAreaByName',
                        replacement: 'ContentBlockByName',
                        reason: 'ContentAreaByName references classic content areas, which are no longer supported. Use Content Builder content blocks instead.',
                    },
                },
            ],
        },
    ],
});

// ── 12b. amp-no-nonfunctional-function ────────────────────────────────────────

ampTester.run('amp-no-nonfunctional-function', ampNoNonfunctionalFunction, {
    valid: [
        // Working functions are never flagged
        { code: '%%[set @x = Add(1, 2)]%%' },
        { code: '%%[ContentBlockByID(123)]%%' },
        // Deprecated-but-not-nonfunctional functions are handled by a different rule
        { code: '%%[ContentArea(123)]%%' },
    ],
    invalid: [
        {
            code: "%%[set @x = GetPortfolioItem('key')]%%",
            errors: [{ messageId: 'nonFunctional' }],
        },
        {
            code: "%%=GetPublishedSocialContent('id')=%%",
            errors: [{ messageId: 'nonFunctional' }],
        },
    ],
});

// ── 13. amp-naming-convention ─────────────────────────────────────────────────

ampTester.run('amp-naming-convention', ampNamingConvention, {
    valid: [
        { code: '%%[var @firstName]%%' },
        { code: '%%[var @x]%%' },
        { code: '%%[var @myLongVariableName]%%' },
        {
            code: '%%[var @FirstName]%%',
            options: [{ format: 'PascalCase' }],
        },
        {
            code: '%%[var @MyVar]%%',
            options: [{ format: 'PascalCase' }],
        },
        { code: '%%[set @@rowcount = 1]%%' },
    ],
    invalid: [
        {
            code: '%%[var @FirstName]%%',
            errors: [
                {
                    messageId: 'badName',
                    data: { name: '@FirstName', format: 'camelCase' },
                },
            ],
        },
        {
            code: '%%[var @my_var]%%',
            errors: [
                {
                    messageId: 'badName',
                    data: { name: '@my_var', format: 'camelCase' },
                },
            ],
        },
        {
            code: '%%[var @firstName]%%',
            options: [{ format: 'PascalCase' }],
            errors: [
                {
                    messageId: 'badName',
                    data: { name: '@firstName', format: 'PascalCase' },
                },
            ],
        },
    ],
});

// ── 14. amp-no-empty-then ─────────────────────────────────────────────────────

ampTester.run('amp-no-empty-then', ampNoEmptyThen, {
    valid: [
        {
            code: '%%[if @x == 1 then\nset @y = 2\nendif]%%',
        },
        {
            code: '%%[if @x == 1 then\nset @y = 2\nelse\nset @y = 3\nendif]%%',
        },
        // THEN part is HTML between two blocks
        {
            code: '%%[ IF @skip != "1" THEN ]%%\n<p>Hello</p>\n%%[ ENDIF ]%%',
        },
        // THEN part is inline output
        {
            code: '%%[ IF @x == 1 THEN ]%%%%=v(@x)=%%%%[ ELSE ]%%no%%[ ENDIF ]%%',
        },
        // THEN part is a further block
        {
            code: '%%[ IF @x == 1 THEN ]%%\n%%[ SET @y = 2 ]%%\n%%[ ELSEIF @x == 2 THEN ]%%two%%[ ENDIF ]%%',
        },
        // Script-tag blocks with HTML in between
        {
            code: '<script runat="server" language="ampscript">IF @x == 1 THEN</script><b>x</b><script runat="server" language="ampscript">ENDIF</script>',
        },
        // Open IF at the end of a lone block (HTML processor lints each block alone)
        {
            code: '%%[ IF @x == 1 THEN ]%%',
        },
    ],
    invalid: [
        {
            code: '%%[if @x == 1 then\nendif]%%',
            errors: [{ messageId: 'emptyThen' }],
        },
        // Only whitespace between the THEN block and the ENDIF block
        {
            code: '%%[ IF @x == 1 THEN ]%%\n  \n%%[ ENDIF ]%%',
            errors: [{ messageId: 'emptyThen' }],
        },
        // Adjacent THEN and ELSE blocks
        {
            code: '%%[ IF @x == 1 THEN ]%%%%[ ELSE ]%%no%%[ ENDIF ]%%',
            errors: [{ messageId: 'emptyThen' }],
        },
        // ELSE in the same block as THEN, ENDIF later
        {
            code: '%%[ IF @x == 1 THEN ELSE ]%%no%%[ ENDIF ]%%',
            errors: [{ messageId: 'emptyThen' }],
        },
        {
            code: '%%[if @x == 1 then\nelse\nset @y = 3\nendif]%%',
            errors: [{ messageId: 'emptyThen' }],
        },
    ],
});

// ── 15. amp-require-rowcount-check ────────────────────────────────────────────

ampTester.run('amp-require-rowcount-check', ampRequireRowcountCheck, {
    valid: [
        {
            code: [
                '%%[',
                '  set @rows = LookupRows("DE", "Col", @val)',
                '  if RowCount(@rows) > 0 then',
                '    for @i = 1 to RowCount(@rows) do',
                '      set @name = Field(Row(@rows, @i), "Name")',
                '    next @i',
                '  endif',
                ']%%',
            ].join('\n'),
        },
        {
            code: '%%[for @i = 1 to 10 do\nset @x = V(@i)\nnext @i]%%',
        },
    ],
    invalid: [
        {
            code: [
                '%%[',
                '  set @rows = LookupRows("DE", "Col", @val)',
                '  for @i = 1 to RowCount(@rows) do',
                '    set @name = Field(Row(@rows, @i), "Name")',
                '  next @i',
                ']%%',
            ].join('\n'),
            errors: [{ messageId: 'missingRowCount', data: { name: '@rows' } }],
        },
        {
            code: [
                '%%[',
                '  set @data = LookupOrderedRows("DE", 10, "Col asc", "Key", @val)',
                '  for @j = 1 to RowCount(@data) do',
                '    set @v = Field(Row(@data, @j), "Name")',
                '  next @j',
                ']%%',
            ].join('\n'),
            errors: [{ messageId: 'missingRowCount', data: { name: '@data' } }],
        },
    ],
});

console.log('All AMPscript rule tests passed.');

// ═══════════════════════════════════════════════════════════════════════════════
// SSJS Rule Tests
// ═══════════════════════════════════════════════════════════════════════════════

const ssjsTester = new RuleTester({
    languageOptions: { ecmaVersion: 2022, sourceType: 'script' },
});

const ssjsModuleTester = new RuleTester({
    languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
});

// ─── 1. ssjs-require-platform-load ────────────────────────────────────────────

ssjsTester.run('ssjs-require-platform-load', ssjsRequirePlatformLoad, {
    valid: [
        {
            code: 'Platform.Load("core", "1"); var de = DataExtension.Init("MyDE");',
        },
        {
            code: 'Platform.Load("Core", "1"); Subscriber.Init("sub");',
        },
        {
            code: 'var x = 1 + 2;',
        },
        {
            code: 'Platform.Load("core","1"); var rows = DataExtension.Rows.Init("DE"); rows.Retrieve();',
        },
        {
            // HTTP is a requiresCoreLoad global (ssjs-data >= 2.1.2)
            code: 'Platform.Load("core", "1.1.5"); var res = HTTP.Get("https://example.com");',
        },
    ],
    invalid: [
        {
            // Single violation — fix inserts Platform.Load at the top
            code: 'var de = DataExtension.Init("MyDE");',
            output: 'Platform.Load("core", "1.1.5");\nvar de = DataExtension.Init("MyDE");',
            errors: [{ messageId: 'missingLoad' }],
        },
        {
            // Multiple violations — fix is only applied to the first one
            code: 'Subscriber.Init("sub1"); Email.Init("email1");',
            output: 'Platform.Load("core", "1.1.5");\nSubscriber.Init("sub1"); Email.Init("email1");',
            errors: [{ messageId: 'missingLoad' }, { messageId: 'missingLoad' }],
        },
        {
            code: 'var rows = DataExtension.Rows.Init("MyDE");',
            output: 'Platform.Load("core", "1.1.5");\nvar rows = DataExtension.Rows.Init("MyDE");',
            errors: [{ messageId: 'missingLoad' }],
        },
        {
            // HTTP object used without Platform.Load
            code: 'var res = HTTP.Get("https://example.com");',
            output: 'Platform.Load("core", "1.1.5");\nvar res = HTTP.Get("https://example.com");',
            errors: [{ messageId: 'missingLoad', data: { name: 'HTTP.Get' } }],
        },
        {
            code: 'var res = HTTP.Post("https://example.com", "application/json", "{}");',
            output: 'Platform.Load("core", "1.1.5");\nvar res = HTTP.Post("https://example.com", "application/json", "{}");',
            errors: [{ messageId: 'missingLoad', data: { name: 'HTTP.Post' } }],
        },
    ],
});

// ─── 2. ssjs-no-unsupported-syntax ────────────────────────────────────────────

ssjsTester.run('ssjs-no-unsupported-syntax', ssjsNoUnsupportedSyntax, {
    valid: [
        { code: 'var x = 1;' },
        { code: 'function foo() { return 1; }' },
        { code: 'var s = "hello " + name;' },
        { code: 'for (var i = 0; i < 10; i++) {}' },
    ],
    invalid: [
        {
            code: 'var fn = () => 1;',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            // let -> var: auto-fix
            code: 'let x = 1;',
            output: 'var x = 1;',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            // const -> var: auto-fix
            code: 'const y = 2;',
            output: 'var y = 2;',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            code: 'var s = `hello ${name}`;',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            code: 'for (var x of arr) {}',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            code: 'function foo(a = 1) {}',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            code: 'var x = a ?? b;',
            output: 'var x = a || b;',
            errors: [{ messageId: 'unsupported' }],
        },
    ],
});

ssjsModuleTester.run('ssjs-no-unsupported-syntax (module)', ssjsNoUnsupportedSyntax, {
    valid: [],
    invalid: [
        {
            code: 'import foo from "bar";',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            code: 'export var x = 1;',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            code: 'export default function() {}',
            errors: [{ messageId: 'unsupported' }],
        },
    ],
});

// ─── 3. ssjs-no-unknown-function ──────────────────────────────────────────────

ssjsTester.run('ssjs-no-unknown-function', ssjsNoUnknownFunction, {
    valid: [
        // Platform.Function — known method
        { code: 'Platform.Function.Lookup("DE", "Field", "Key", "Val");' },
        { code: 'Platform.Function.LookupRows("DE", "K", "V");' },
        // Platform.Variable — known methods
        { code: 'Platform.Variable.GetValue("myVar");' },
        { code: 'Platform.Variable.SetValue("myVar", "x");' },
        // Platform.Request — known method
        { code: 'Platform.Request.GetQueryStringParameter("id");' },
        // Platform.Response — known method
        { code: 'Platform.Response.Write("<p>Hello</p>");' },
        // HTTP — known methods
        { code: 'HTTP.Get("https://example.com");' },
        { code: 'HTTP.Post("https://example.com", "application/json", "{}");' },
        // Core Library — valid instance method
        { code: 'var de = DataExtension.Init("MyDE"); de.Retrieve();' },
        { code: 'var sub = Subscriber.Init("s"); sub.Add();' },
        // Core Library — untracked variable (no false positive)
        { code: 'var x = somethingElse(); x.Anything();' },
        // WSProxy — valid method
        {
            code: 'var api = new Script.Util.WSProxy(); api.retrieve("DataExtension", ["Name"], {});',
        },
        { code: 'var api = new Script.Util.WSProxy(); api.setClientId(12345);' },
        // WSProxy — untracked variable (no false positive)
        { code: 'someObj.unknownMethod();' },
    ],
    invalid: [
        // Platform.Function — unknown method
        {
            code: 'Platform.Function.FetchRows("DE");',
            errors: [{ messageId: 'unknownPlatformMethod' }],
        },
        {
            code: 'Platform.Function.DoSomethingFake();',
            errors: [{ messageId: 'unknownPlatformMethod' }],
        },
        // Platform.Variable — unknown method
        {
            code: 'Platform.Variable.Delete("myVar");',
            errors: [{ messageId: 'unknownPlatformMethod' }],
        },
        // HTTP — unknown method
        {
            code: 'HTTP.Put("https://example.com");',
            errors: [{ messageId: 'unknownHttpMethod' }],
        },
        {
            code: 'HTTP.Patch("https://example.com");',
            errors: [{ messageId: 'unknownHttpMethod' }],
        },
        // Core Library — unknown instance method
        {
            code: 'var de = DataExtension.Init("MyDE"); de.Execute();',
            errors: [{ messageId: 'unknownCoreMethod' }],
        },
        {
            code: 'var sub = Subscriber.Init("s"); sub.Send();',
            errors: [{ messageId: 'unknownCoreMethod' }],
        },
        // WSProxy — unknown method
        {
            code: 'var api = new Script.Util.WSProxy(); api.query();',
            errors: [{ messageId: 'unknownWsproxyMethod' }],
        },
        {
            code: 'var proxy = new Script.Util.WSProxy(); proxy.fetch();',
            errors: [{ messageId: 'unknownWsproxyMethod' }],
        },
    ],
});

// ─── 3b. ssjs-no-mcn-unsupported ──────────────────────────────────────────────

ssjsTester.run('ssjs-no-mcn-unsupported', ssjsNoMcnUnsupported, {
    valid: [
        // Bare JS calls (not SFMC API calls) are not flagged.
        { code: 'someObj.unknownMethod();' },
        { code: 'var x = somethingElse(); x.Anything();' },
        // apiVersion is accepted for parity but has no effect (SSJS never supported).
        { code: 'var y = plainHelper();', options: [{ apiVersion: 67 }] },
    ],
    invalid: [
        // Platform namespace call flagged.
        {
            code: 'Platform.Function.Lookup("DE", "F", "K", "V");',
            errors: [{ messageId: 'ssjsNotSupportedInMcn' }],
        },
        // Platform.Load flagged (previously missed by no-unknown-function).
        {
            code: 'Platform.Load("Core", "1.1.1");',
            errors: [{ messageId: 'ssjsNotSupportedInMcn' }],
        },
        // HTTP call flagged.
        {
            code: 'HTTP.Get("https://example.com");',
            errors: [{ messageId: 'ssjsNotSupportedInMcn' }],
        },
        // Core Library instance call flagged.
        {
            code: 'var de = DataExtension.Init("MyDE"); de.Rows.Retrieve();',
            errors: [{ messageId: 'ssjsNotSupportedInMcn' }],
        },
        // WSProxy construction flagged (previously missed by no-unknown-function).
        {
            code: 'var api = new Script.Util.WSProxy();',
            errors: [{ messageId: 'ssjsNotSupportedInMcn' }],
        },
        // WSProxy instance call flagged (construction + call = two reports).
        {
            code: 'var api = new Script.Util.WSProxy(); api.retrieve("DataExtension", ["Name"], {});',
            errors: [
                { messageId: 'ssjsNotSupportedInMcn' },
                { messageId: 'ssjsNotSupportedInMcn' },
            ],
        },
        // apiVersion has no effect — still flagged.
        {
            code: 'Platform.Function.Lookup("DE", "F", "K", "V");',
            options: [{ apiVersion: 67 }],
            errors: [{ messageId: 'ssjsNotSupportedInMcn' }],
        },
    ],
});

// ─── 5. ssjs-platform-function-arity ──────────────────────────────────────────

ssjsTester.run('ssjs-platform-function-arity', ssjsPlatformFunctionArity, {
    valid: [
        {
            code: 'Platform.Function.Lookup("DE", "Field", "Key", "Val");',
        },
        {
            code: 'Platform.Function.Now();',
        },
        {
            // Now accepts an optional boolean (0-1 args are both valid)
            code: 'Platform.Function.Now(true);',
        },
        {
            code: 'Platform.Function.Stringify("hello");',
        },
        {
            // Correct 3-arg signature: deName, fieldNamesArray, fieldValuesArray
            code: 'Platform.Function.InsertData("DE", ["Col1"], ["Val1"]);',
        },
        {
            // HTTPGet discontinuous overload: the 1-argument form is valid
            code: 'Platform.Function.HTTPGet("https://example.com");',
        },
        {
            // HTTPGet discontinuous overload: the full 6-argument form is valid
            code: 'Platform.Function.HTTPGet("https://example.com", false, 0, null, null, []);',
        },
        {
            // HTTPPost discontinuous overload: the 3-argument form is valid
            code: 'Platform.Function.HTTPPost("https://example.com", "application/json", "{}");',
        },
        {
            // HTTPPost discontinuous overload: the full 6-argument form is valid
            code: 'Platform.Function.HTTPPost("https://example.com", "application/json", "{}", null, null, []);',
        },
    ],
    invalid: [
        {
            code: 'Platform.Function.Lookup();',
            errors: [{ messageId: 'tooFewArgs' }],
        },
        {
            // Now accepts at most 1 arg; 2 args should be flagged
            code: 'Platform.Function.Now(true, "tooMany");',
            errors: [{ messageId: 'tooManyArgs' }],
        },
        {
            // Stringify accepts exactly 1 arg; 2 args should be flagged
            code: 'Platform.Function.Stringify("a", "b");',
            errors: [{ messageId: 'tooManyArgs' }],
        },
        {
            // HTTPGet with 2 args is inside [1,6] but not a valid arity ({1,6})
            code: 'Platform.Function.HTTPGet("https://example.com", false);',
            errors: [
                {
                    messageId: 'invalidArity',
                    data: { name: 'HTTPGet', arities: '1 or 6', actual: '2' },
                },
            ],
        },
        {
            // HTTPGet with 4 args is inside [1,6] but not a valid arity ({1,6})
            code: 'Platform.Function.HTTPGet("https://example.com", false, 0, null);',
            errors: [
                {
                    messageId: 'invalidArity',
                    data: { name: 'HTTPGet', arities: '1 or 6', actual: '4' },
                },
            ],
        },
        {
            // HTTPPost with 4 args is inside [3,6] but not a valid arity ({3,6})
            code: 'Platform.Function.HTTPPost("https://example.com", "application/json", "{}", null);',
            errors: [
                {
                    messageId: 'invalidArity',
                    data: { name: 'HTTPPost', arities: '3 or 6', actual: '4' },
                },
            ],
        },
        {
            // HTTPPost with 5 args is inside [3,6] but not a valid arity ({3,6})
            code: 'Platform.Function.HTTPPost("https://example.com", "application/json", "{}", null, null);',
            errors: [
                {
                    messageId: 'invalidArity',
                    data: { name: 'HTTPPost', arities: '3 or 6', actual: '5' },
                },
            ],
        },
    ],
});

// ─── 6. ssjs-no-deprecated-function ───────────────────────────────────────────

ssjsTester.run('ssjs-no-deprecated-function', ssjsNoDeprecatedFunction, {
    valid: [
        // Non-deprecated functions
        { code: 'Platform.Function.ContentBlockByKey("MyBlock");' },
        { code: 'Platform.Function.ContentBlockByID(12345);' },
        { code: 'var de = DataExtension.Init("MyDE"); de.Retrieve();' },
        // Unrelated bare call — not deprecated
        { code: 'Write("hello");' },
    ],
    invalid: [
        // Bare global alias
        {
            code: 'var html = ContentAreaByName("Public Content/MyBlock");',
            errors: [{ messageId: 'deprecatedGlobal' }],
        },
        {
            code: 'var html = ContentArea(12345);',
            errors: [{ messageId: 'deprecatedGlobal' }],
        },
        // Platform.Function deprecated
        {
            code: 'Platform.Function.ContentAreaByName("Public Content/MyBlock");',
            errors: [{ messageId: 'deprecatedPlatformFunction' }],
        },
        {
            code: 'Platform.Function.ContentArea(12345);',
            errors: [{ messageId: 'deprecatedPlatformFunction' }],
        },
        // ContentAreaObj static method
        {
            code: 'var results = ContentAreaObj.Retrieve({ Property: "CustomerKey", SimpleOperator: "equals", Value: "myCA" });',
            errors: [{ messageId: 'deprecatedCoreStatic' }],
        },
        {
            code: 'ContentAreaObj.Add({ CustomerKey: "test" });',
            errors: [{ messageId: 'deprecatedCoreStatic' }],
        },
        // ContentAreaObj instance method
        {
            code: 'var area = ContentAreaObj.Init("myCA"); area.Update({ Name: "New" });',
            errors: [{ messageId: 'deprecatedCoreInstance' }],
        },
        {
            code: 'var area = ContentAreaObj.Init("myCA"); area.Remove();',
            errors: [{ messageId: 'deprecatedCoreInstance' }],
        },
        // ErrorUtil.ThrowWSProxyError — deprecated (Core 1 only)
        {
            code: 'ErrorUtil.ThrowWSProxyError(result);',
            errors: [{ messageId: 'deprecatedErrorUtil' }],
        },
        // Core "1" explicitly loaded — ErrorUtil exists, so only deprecated
        {
            code: 'Platform.Load("Core", "1");\nErrorUtil.ThrowWSProxyError(result);',
            errors: [{ messageId: 'deprecatedErrorUtil' }],
        },
        // Version argument omitted — cannot tell which version loads, stay generic
        {
            code: 'Platform.Load("Core");\nErrorUtil.ThrowWSProxyError(result);',
            errors: [{ messageId: 'deprecatedErrorUtil' }],
        },
        // Core versions above "1" — ErrorUtil is undefined at runtime
        {
            code: 'Platform.Load("Core", "1.1.1");\nErrorUtil.ThrowWSProxyError(result);',
            errors: [{ messageId: 'unavailableInCoreVersion' }],
        },
        {
            code: 'Platform.Load("Core", "1.1.5");\nErrorUtil.ThrowWSProxyError(result);',
            errors: [{ messageId: 'unavailableInCoreVersion' }],
        },
        {
            code: 'Platform.Load("Core", "2");\nErrorUtil.ThrowWSProxyError(result);',
            errors: [{ messageId: 'unavailableInCoreVersion' }],
        },
        // Load after use — the load still governs at runtime
        {
            code: 'ErrorUtil.ThrowWSProxyError(result);\nPlatform.Load("Core", "1.1.5");',
            errors: [{ messageId: 'unavailableInCoreVersion' }],
        },
        // Portfolio static method — deprecated (legacy Classic Content)
        {
            code: 'var results = Portfolio.Retrieve("Name", "MyPortfolio");',
            errors: [{ messageId: 'deprecatedCoreStatic' }],
        },
        // Portfolio instance method — deprecated
        {
            code: 'var p = Portfolio.Init("myPortfolioCK"); p.Update();',
            errors: [{ messageId: 'deprecatedCoreInstance' }],
        },
        // Template static method — deprecated (legacy Classic Content)
        {
            code: 'var results = Template.Retrieve("Name", "MyTemplate");',
            errors: [{ messageId: 'deprecatedCoreStatic' }],
        },
        // Template instance method — deprecated
        {
            code: 'var t = Template.Init("myTemplateCK"); t.Update();',
            errors: [{ messageId: 'deprecatedCoreInstance' }],
        },
        // Send static method — deprecated (legacy Classic Content send)
        {
            code: 'var results = Send.Retrieve("Name", "MySend");',
            errors: [{ messageId: 'deprecatedCoreStatic' }],
        },
        // Send instance method — deprecated
        {
            code: 'var s = Send.Init("mySendCK"); s.CancelSend();',
            errors: [{ messageId: 'deprecatedCoreInstance' }],
        },
        // Send.Definition static method (multi-part path) — deprecated
        {
            code: 'Send.Definition.Add({ Name: "MySendDefinition" });',
            errors: [{ messageId: 'deprecatedCoreStatic' }],
        },
        // Send.Definition instance method (multi-part Init path) — deprecated
        {
            code: 'var sd = Send.Definition.Init("mySendDefinitionCK"); sd.Send();',
            errors: [{ messageId: 'deprecatedCoreInstance' }],
        },
    ],
});

// ─── 6b. ssjs-no-nonexistent-global ───────────────────────────────────────────

ssjsTester.run('ssjs-no-nonexistent-global', ssjsNoNonexistentGlobal, {
    valid: [
        // Supported runtime alternative — not flagged
        { code: 'Platform.Response.Redirect("https://example.com", false);' },
        // Unrelated bare call
        { code: 'Write("hello");' },
        // Member access, not a bare-name call
        { code: 'Foo.Redirect("https://example.com");' },
        // Bare-name Redirect — runtime-verified to EXIST as a function after
        // Platform.Load("core") when called in the same scope, so no longer flagged.
        { code: 'Redirect("https://example.com", false);' },
    ],
    // No bare-name-callable phantom globals remain in ssjs-data: the only current
    // `notDefinedAtRuntime` entry is `Recipient`, which is an object accessed via a
    // member call (Recipient.GetAttributeValue) rather than a bare Identifier call,
    // so this data-driven rule has no invalid Identifier-call case to assert today.
    // The rule still fires automatically if a bare-name phantom global is added later.
    invalid: [],
});

// ─── 7. ssjs-no-property-call ─────────────────────────────────────────────────

ssjsTester.run('ssjs-no-property-call', ssjsNoPropertyCall, {
    valid: [
        // Properties accessed correctly (no parentheses)
        { code: 'var m = Platform.Request.Method;' },
        { code: 'var ip = Platform.Request.ClientIP;' },
        { code: 'var ct = Platform.Response.ContentType;' },
        // Real methods called correctly (with parentheses)
        { code: 'Platform.Request.GetQueryStringParameter("id");' },
        { code: 'Platform.Response.Write("<p>Hi</p>");' },
    ],
    invalid: [
        // Platform.Request property read with parens — fix: remove ()
        {
            code: 'var m = Platform.Request.Method();',
            errors: [{ messageId: 'propertyReadWithCall' }],
            output: 'var m = Platform.Request.Method;',
        },
        {
            code: 'var ip = Platform.Request.ClientIP();',
            errors: [{ messageId: 'propertyReadWithCall' }],
            output: 'var ip = Platform.Request.ClientIP;',
        },
        {
            code: 'if (Platform.Request.HasSSL()) {}',
            errors: [{ messageId: 'propertyReadWithCall' }],
            output: 'if (Platform.Request.HasSSL) {}',
        },
        // Platform.Request property called with args — read-only, no fix
        {
            code: 'Platform.Request.Method("POST");',
            errors: [{ messageId: 'readOnlyPropertySet' }],
        },
        // Platform.Response property read with parens — fix: remove ()
        {
            code: 'var ct = Platform.Response.ContentType();',
            errors: [{ messageId: 'propertyReadWithCall' }],
            output: 'var ct = Platform.Response.ContentType;',
        },
        // Platform.Response property set via function call — fix: convert to assignment
        {
            code: 'Platform.Response.ContentType("application/json");',
            errors: [{ messageId: 'writablePropertySet' }],
            output: 'Platform.Response.ContentType = "application/json";',
        },
        {
            code: 'Platform.Response.CharacterSet("UTF-8");',
            errors: [{ messageId: 'writablePropertySet' }],
            output: 'Platform.Response.CharacterSet = "UTF-8";',
        },
        {
            code: 'Platform.Response.ContentType("application/json"), foo();',
            errors: [{ messageId: 'writablePropertySet' }],
            output: 'Platform.Response.ContentType = "application/json", foo();',
        },
    ],
});

// ─── 11. ssjs-cache-loop-length ───────────────────────────────────────────────

ssjsTester.run('ssjs-cache-loop-length', ssjsCacheLoopLength, {
    valid: [
        {
            code: 'for (var i = 0, len = arr.length; i < len; i++) {}',
        },
        {
            code: 'for (var i = 0; i < 10; i++) {}',
        },
        {
            code: 'for (var i = 0; i < max; i++) {}',
        },
        {
            code: 'while (i < arr.length) { i++; }',
        },
    ],
    invalid: [
        {
            code: 'for (var i = 0; i < arr.length; i++) {}',
            output: 'for (var i = 0, _len = arr.length; i < _len; i++) {}',
            errors: [{ messageId: 'cacheLength' }],
        },
        {
            code: 'for (var i = 0; i < rows.length; i++) {}',
            output: 'for (var i = 0, _len = rows.length; i < _len; i++) {}',
            errors: [{ messageId: 'cacheLength' }],
        },
        {
            // No auto-fix when init is not a VariableDeclaration — still reported
            code: 'for (i = 0; i < arr.length; i++) {}',
            errors: [{ messageId: 'cacheLength' }],
        },
    ],
});

// ─── 12. ssjs-require-hasownproperty ──────────────────────────────────────────

ssjsTester.run('ssjs-require-hasownproperty', ssjsRequireHasownproperty, {
    valid: [
        {
            code: 'for (var k in obj) { if (obj.hasOwnProperty(k)) { doSomething(k); } }',
        },
        {
            code: 'for (var k in obj) { if (!obj.hasOwnProperty(k)) continue; doSomething(k); }',
        },
        {
            code: 'for (var k in obj) {}',
        },
    ],
    invalid: [
        {
            code: 'for (var k in obj) { doSomething(k); }',
            output: 'for (var k in obj) { if (obj.hasOwnProperty(k)) { doSomething(k); } }',
            errors: [{ messageId: 'missingGuard' }],
        },
        {
            code: "for (var k in obj) { if (k !== '_type') { use(k); } }",
            output: "for (var k in obj) { if (obj.hasOwnProperty(k)) { if (k !== '_type') { use(k); } } }",
            errors: [{ messageId: 'missingGuard' }],
        },
        {
            code: 'for (var k in obj) doSomething(k);',
            output: 'for (var k in obj) { if (obj.hasOwnProperty(k)) { doSomething(k); } }',
            errors: [{ messageId: 'missingGuard' }],
        },
    ],
});

// ─── 13. ssjs-require-platform-load-order ─────────────────────────────────────

ssjsTester.run('ssjs-require-platform-load-order', ssjsRequirePlatformLoadOrder, {
    valid: [
        {
            code: 'Platform.Load("core", "1");\nvar de = DataExtension.Init("MyDE");',
        },
        {
            code: 'Platform.Load("core", "1");\nSubscriber.Init("sub");',
        },
        {
            code: 'var x = 1;',
        },
        {
            code: 'var de = DataExtension.Init("MyDE");',
        },
    ],
    invalid: [
        {
            code: 'var de = DataExtension.Init("MyDE");\nPlatform.Load("core", "1");',
            errors: [{ messageId: 'loadAfterUse' }],
        },
        {
            code: 'Subscriber.Init("sub");\nEmail.Init("e");\nPlatform.Load("core", "1");',
            errors: [{ messageId: 'loadAfterUse' }, { messageId: 'loadAfterUse' }],
        },
        {
            code: 'DataExtension.Rows.Init("DE");\nPlatform.Load("core","1");',
            errors: [{ messageId: 'loadAfterUse' }],
        },
    ],
});

// ─── 14. ssjs-no-hardcoded-credentials ────────────────────────────────────────

ssjsTester.run('ssjs-no-hardcoded-credentials', ssjsNoHardcodedCredentials, {
    valid: [
        {
            code: 'Platform.Function.EncryptSymmetric(plainText, algo, keyVar, keyDE, ivVar, ivDE, saltVar, saltDE);',
        },
        {
            code: 'Platform.Function.DecryptSymmetric(encrypted, algo, keyVar, keyDE, ivVar, ivDE, saltVar, saltDE);',
        },
        {
            code: 'Platform.Function.Lookup("DE", "Field", "Key", "Val");',
        },
        {
            code: 'Platform.Function.EncryptSymmetric("plain", algo, keyVar, keyDE, ivVar, ivDE);',
        },
    ],
    invalid: [
        {
            code: 'Platform.Function.EncryptSymmetric("plain", "hardkey", keyVar, keyDE, ivVar, ivDE, saltVar, saltDE);',
            errors: [{ messageId: 'hardcodedCredential' }],
        },
        {
            code: 'Platform.Function.DecryptSymmetric(encrypted, "hardkey", keyVar, "hardiv", ivVar, ivDE, saltVar, saltDE);',
            errors: [{ messageId: 'hardcodedCredential' }, { messageId: 'hardcodedCredential' }],
        },
        {
            code: 'Platform.Function.EncryptSymmetric("plain", "k", keyVar, "i", ivVar, "s", saltVar, "x");',
            errors: [
                { messageId: 'hardcodedCredential' },
                { messageId: 'hardcodedCredential' },
                { messageId: 'hardcodedCredential' },
                { messageId: 'hardcodedCredential' },
            ],
        },
    ],
});

// ─── 15. ssjs-prefer-platform-load-version ────────────────────────────────────

ssjsTester.run('ssjs-prefer-platform-load-version', ssjsPreferPlatformLoadVersion, {
    valid: [
        {
            code: 'Platform.Load("core", "1.1.5");',
        },
        {
            code: 'Platform.Load("Core", "1.1.5");',
        },
        {
            code: 'var x = 1;',
        },
        {
            code: 'Platform.Load("core", "1.1.5"); var de = DataExtension.Init("MyDE");',
        },
        {
            code: 'Platform.Load("core", "2.0.0");',
            options: [{ version: '2.0.0' }],
        },
    ],
    invalid: [
        {
            code: 'Platform.Load("core", "1");',
            errors: [{ messageId: 'outdatedVersion' }],
            output: 'Platform.Load("core", "1.1.5");',
        },
        {
            code: 'Platform.Load("Core", "1.1.1");',
            errors: [{ messageId: 'outdatedVersion' }],
            output: 'Platform.Load("Core", "1.1.5");',
        },
        {
            code: 'Platform.Load("core", "1.1");',
            errors: [{ messageId: 'outdatedVersion' }],
            output: 'Platform.Load("core", "1.1.5");',
        },
        {
            code: 'Platform.Load("core", "1");',
            options: [{ version: '2.0.0' }],
            errors: [{ messageId: 'outdatedVersion' }],
            output: 'Platform.Load("core", "2.0.0");',
        },
        {
            // Missing version argument — fix inserts the default version
            code: 'Platform.Load("core");',
            errors: [
                { messageId: 'outdatedVersion', data: { actual: '(none)', expected: '1.1.5' } },
            ],
            output: 'Platform.Load("core", "1.1.5");',
        },
        {
            // ErrorUtil only exists under Core "1" — report, but do not autofix
            code: 'Platform.Load("core", "1");\nErrorUtil.ThrowWSProxyError(result);',
            errors: [{ messageId: 'outdatedVersion' }],
            output: null,
        },
        {
            // Missing version argument + ErrorUtil — also unfixable
            code: 'Platform.Load("core");\nErrorUtil.ThrowWSProxyError(result);',
            errors: [{ messageId: 'outdatedVersion' }],
            output: null,
        },
    ],
});

// ─── 16. ssjs-no-unavailable-method ──────────────────────────────────────────

ssjsTester.run('ssjs-no-unavailable-method', ssjsNoUnavailableMethod, {
    valid: [
        // Native methods that work correctly — never flagged
        { code: 'var a = [1,2,3]; a.push(4);' },
        { code: 'var a = [1,2,3]; a.pop();' },
        { code: 'var a = [1,2,3]; a.reverse();' },
        { code: 'var a = [1,2,3]; a.join(",");' },
        { code: 'var a = [1,2,3]; a.slice(0,2);' },

        // A user method named like a missing global is not the global
        { code: 'var o = { set: function () {}, url: function () {} }; o.set(1); o.url();' },
        { code: 'Platform.Load("core", "1.1.5"); var u = Request.URL();' },

        // Polyfill already defined inline — suppressed
        {
            code: 'Array.prototype.map = function (cb) { var r=[]; for(var i=0;i<this.length;i++){r.push(cb(this[i]));} return r; };\nvar a = [1,2,3];\na.map(function(x){return x;});',
        },
        { code: 'Array.isArray = function(v){ return true; }; Array.isArray([]);' },
        { code: 'var JSON = { parse: function () {} }; JSON.parse(s);' },
        { code: 'JSON = { "parse": function () {} }; JSON.parse(s);' },

        // Methods of the user's own objects
        { code: 'var util = { find: function () {} }; util.find(1);' },
        { code: 'var util = {}; util.trim = function () {}; util.trim(s);' },
        { code: 'Date.prototype.toISOString = function () {}; d.toISOString();' },
        { code: 'Array.prototype["map"] = function () {}; a.map(f);' },
        { code: 'Object.keys = Object.keys || function () {}; Object.keys(o);' },
        { code: 'String.prototype.padStart = function () {}; s.padStart(2);' },

        // splice(start, deleteCount) works natively
        { code: 'var a = [1,2,3]; a.splice(1, 1);' },

        // The called name is the value of the variable, not "map"
        { code: 'handlers[map](x);' },

        // SFMC objects — must not be flagged even when method name matches
        { code: 'Platform.Function.Lookup("DE","F","K","V");' },
        { code: 'HTTP.Get("https://example.com");' },

        // String .indexOf() on an unknown receiver — ambiguous, should not be flagged
        { code: 'var s = "hello"; s.indexOf("e");' },
        { code: '"hello".indexOf("h");' },
        { code: 'var x = someString.indexOf("z");' },

        // ignore option
        {
            code: 'var a = [1,2,3]; a.map(function(x){return x;});',
            options: [{ ignore: ['map'] }],
        },
        {
            code: 'Array.isArray([]);',
            options: [{ ignore: ['isArray'] }],
        },

        // KNOWN_UNSUPPORTED — ignore option suppresses
        {
            code: 'JSON.parse("{}");',
            options: [{ ignore: ['parse'] }],
        },
        {
            code: 'var s = "hi"; s.trimStart();',
            options: [{ ignore: ['trimStart'] }],
        },

        // KNOWN_UNSUPPORTED method name on an SFMC receiver — never flagged
        { code: 'DataExtension.flat();' },
    ],
    invalid: [
        // ── Prototype methods (unavailable) ──────────────────────────────────
        {
            code: 'var a = [1,2,3]; a.map(function(x){ return x * 2; });',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'map' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.filter(function(x){ return x > 1; });',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'filter' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.find(function(x){ return x === 2; });',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'find' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.findIndex(function(x){ return x === 2; });',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'findIndex' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.forEach(function(x){ Write(x); });',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'forEach' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.reduce(function(acc,x){ return acc + x; }, 0);',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'reduce' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.reduceRight(function(acc,x){ return acc + x; }, 0);',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'reduceRight' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.fill(0);',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'fill' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.entries();',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'entries' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.copyWithin(1, 0);',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'copyWithin' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.includes(2);',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'includes' },
                    suggestions: 1,
                },
            ],
        },

        // ── indexOf / lastIndexOf on literal arrays (unambiguous) ─────────────
        {
            code: '[1,2,3].indexOf(2);',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array.prototype', method: 'indexOf' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: '[1,2,3].lastIndexOf(2);',
            errors: [
                {
                    messageId: 'broken',
                    data: { owner: 'Array.prototype', method: 'lastIndexOf' },
                    suggestions: 1,
                },
            ],
        },

        // ── Broken prototype methods ──────────────────────────────────────────
        {
            code: 'var a = [1,2,3]; a.splice(1);',
            errors: [
                {
                    messageId: 'broken',
                    data: { owner: 'Array.prototype', method: 'splice' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: 'var a = [1,2,3]; a.splice(1, 0, 9);',
            errors: [{ messageId: 'broken', suggestions: 1 }],
        },

        // Function.prototype is sealed, so this assignment has no effect at runtime
        {
            code: 'Function.prototype.bind = function () {}; f.bind(o);',
            errors: [{ messageId: 'unavailable', suggestions: 1 }],
        },

        // ── A definition of something else does not count as a polyfill ───────
        {
            code: 'Array.prototype.isArray = function () {}; Array.isArray([]);',
            errors: [{ messageId: 'unavailable', suggestions: 1 }],
        },
        {
            code: 'helper.map = function () {}; a.map(f);',
            errors: [{ messageId: 'unavailable', suggestions: 1 }],
        },
        {
            code: 'Array.prototype[map] = function () {}; a.map(f);',
            errors: [{ messageId: 'unavailable', suggestions: 1 }],
        },

        // ── Static methods ────────────────────────────────────────────────────
        {
            code: 'Array.of(1, 2, 3);',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'Array', method: 'of' },
                    suggestions: 1,
                },
            ],
        },

        // ── Suggestion inserts polyfill at top of file ────────────────────────
        {
            code: 'var a = [1,2,3]; a.some(function(x){ return x > 2; });',
            errors: [
                {
                    messageId: 'unavailable',
                    suggestions: [
                        {
                            messageId: 'addPolyfill',
                            data: { owner: 'Array.prototype', method: 'some' },
                            output:
                                '/**\n' +
                                ' * Polyfill for Array.prototype.some (SFMC SSJS).\n' +
                                ' * @param {Function} predicate - test called with (element, index, array)\n' +
                                ' * @returns {boolean} true when the predicate passes for any element\n' +
                                ' */\n' +
                                'Array.prototype.some = Array.prototype.some || function (predicate) {\n' +
                                "    if (typeof predicate !== 'function') { return false; }\n" +
                                '    for (var i = 0; i < this.length; i++) {\n' +
                                '        if (predicate(this[i], i, this)) { return true; }\n' +
                                '    }\n' +
                                '    return false;\n' +
                                '};\n\n' +
                                'var a = [1,2,3]; a.some(function(x){ return x > 2; });',
                        },
                    ],
                },
            ],
        },
        {
            code: 'Array.isArray([]);',
            errors: [
                {
                    messageId: 'unavailable',
                    suggestions: [
                        {
                            messageId: 'addPolyfill',
                            data: { owner: 'Array', method: 'isArray' },
                            output:
                                '/**\n' +
                                ' * Polyfill for Array.isArray (SFMC SSJS).\n' +
                                ' * @param {*} value - the value to test\n' +
                                ' * @returns {boolean} true when the value is an Array\n' +
                                ' */\n' +
                                'Array.isArray = Array.isArray || function (value) {\n' +
                                "    return Object.prototype.toString.call(value) === '[object Array]';\n" +
                                '};\n\n' +
                                'Array.isArray([]);',
                        },
                    ],
                },
            ],
        },

        // ── KNOWN_UNSUPPORTED static members (no polyfill, suggestion only) ───
        // Cataloged in ssjs-data 2.2.0
        {
            code: 'var o = { a: 1 }; Object.hasOwn(o, "a");',
            errors: [{ messageId: 'unavailableNoPolyfill' }],
        },
        {
            code: 'JSON.parse("{}");',
            errors: [
                {
                    messageId: 'unavailableNoPolyfill',
                    data: {
                        owner: 'JSON',
                        method: 'parse',
                        suggestion:
                            'JSON is undefined in SFMC SSJS. Use Platform.Function.ParseJSON(string) instead of JSON.parse.',
                    },
                    suggestions: 0,
                },
            ],
        },
        {
            code: 'Object.keys(obj);',
            errors: [
                {
                    messageId: 'unavailableNoPolyfill',
                    data: {
                        owner: 'Object',
                        method: 'keys',
                        suggestion:
                            'Object.keys is unavailable in SFMC. Use a for...in loop with hasOwnProperty.',
                    },
                    suggestions: 0,
                },
            ],
        },

        // ── KNOWN_UNSUPPORTED prototype members (no polyfill, suggestion only) ─
        {
            code: 'var s = "hi"; s.trimStart();',
            errors: [
                {
                    messageId: 'unavailableNoPolyfill',
                    data: {
                        owner: 'String',
                        method: 'trimStart',
                        suggestion: String.raw`String.prototype.trimStart is unavailable in SFMC. Use a /^\s+/ replace.`,
                    },
                    suggestions: 0,
                },
            ],
        },
        {
            code: 'var a = [1,[2]]; a.flat();',
            errors: [
                {
                    messageId: 'unavailableNoPolyfill',
                    data: {
                        owner: 'Array',
                        method: 'flat',
                        suggestion:
                            'Array.prototype.flat is unavailable in SFMC. Concatenate nested arrays manually in a loop.',
                    },
                    suggestions: 0,
                },
            ],
        },
    ],
});

// ─── 17. ssjs-no-unsupported-syntax: NewExpression ──────

ssjsTester.run('ssjs-no-unsupported-syntax (NewExpression)', ssjsNoUnsupportedSyntax, {
    valid: [
        { code: 'var d = new Date();' },
        { code: 'var r = new RegExp("abc");' },
        { code: 'var e = new Error("fail");' },
        { code: 'var proxy = new Script.Util.WSProxy();' },
        { code: 'var instance = MyClass();' },
    ],
    invalid: [
        {
            code: 'var proxy = new WSProxy();',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            code: 'var instance = new MyClass();',
            errors: [{ messageId: 'unsupported' }],
        },
        {
            code: 'var x = new Foo(1, 2);',
            errors: [{ messageId: 'unsupported' }],
        },
    ],
});

// ─── 18. ssjs-no-unavailable-method: String polyfills ────────────────────────

ssjsTester.run('ssjs-no-unavailable-method (String polyfills)', ssjsNoUnavailableMethod, {
    valid: [
        { code: 'String.prototype.trim = function() { return "x"; }; var s = "hi"; s.trim();' },
        { code: 'String.prototype.endsWith = function() { return true; }; "hi".endsWith("i");' },
    ],
    invalid: [
        {
            code: 'var s = "hello "; s.trim();',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'String.prototype', method: 'trim' },
                    suggestions: 1,
                },
            ],
        },
        {
            code: '"hello".endsWith("lo");',
            errors: [
                {
                    messageId: 'unavailable',
                    data: { owner: 'String.prototype', method: 'endsWith' },
                    suggestions: 1,
                },
            ],
        },
    ],
});

// ─── 19. ssjs-prefer-parsejson-safe-arg ──────────────────────────────────────

ssjsTester.run('ssjs-prefer-parsejson-safe-arg', ssjsPreferParsejsonSafeArgument, {
    valid: [
        { code: "Platform.Function.ParseJSON(someVar + '');" },
        { code: "Platform.Function.ParseJSON('' + someVar);" },
        { code: String.raw`Platform.Function.ParseJSON("{\"a\":1}");` },
        { code: 'var x = 1;' },
    ],
    invalid: [
        {
            code: 'Platform.Function.ParseJSON(someVar);',
            errors: [{ messageId: 'unsafeArg' }],
            output: "Platform.Function.ParseJSON(someVar + '');",
        },
        {
            code: 'Platform.Function.ParseJSON(getData());',
            errors: [{ messageId: 'unsafeArg' }],
            output: "Platform.Function.ParseJSON(getData() + '');",
        },
    ],
});

// ─── 20. ssjs-no-switch-default ──────────────────────────────────────────────

ssjsTester.run('ssjs-no-switch-default', ssjsNoSwitchDefault, {
    valid: [{ code: 'switch(x) { case 1: break; case 2: break; }' }, { code: 'var x = 1;' }],
    invalid: [
        {
            code: 'switch(x) { case 1: break; default: break; }',
            errors: [{ messageId: 'noDefault' }],
        },
    ],
});

// ─── 20b. ssjs-no-switch-fallthrough ─────────────────────────────────────────

ssjsTester.run('ssjs-no-switch-fallthrough', ssjsNoSwitchFallthrough, {
    valid: [
        // Every case has its own break-terminated body.
        { code: 'switch(x) { case 1: y = "a"; break; case 2: y = "b"; break; }' },
        // return / throw also terminate a case body.
        {
            code: 'function f(x) { switch(x) { case 1: return 1; case 2: throw new Error("x"); default: y = 0; } }',
        },
        // The LAST empty case has nothing to fall into — fine.
        { code: 'switch(x) { case 1: y = "a"; break; case 2: }' },
        // A single self-contained matched case with a break.
        { code: 'switch(x) { case 1: y = "a"; break; }' },
        { code: 'var x = 1;' },
    ],
    invalid: [
        // Stacked empty leading label relying on shared-body fall-through.
        {
            code: 'switch(x) { case 1: case 2: y = "full"; break; }',
            errors: [{ messageId: 'emptyLabelFallthrough' }],
        },
        // Break-less non-empty body cascading into the next case.
        {
            code: 'switch(x) { case 1: y = "a"; case 2: y = "b"; break; }',
            errors: [{ messageId: 'bodyFallthrough' }],
        },
        // Empty case falling through into default.
        {
            code: 'switch(x) { case 1: default: y = "d"; }',
            errors: [{ messageId: 'emptyLabelFallthrough' }],
        },
    ],
});

// ─── 21. ssjs-no-treatascontent-injection ────────────────────────────────────

ssjsTester.run('ssjs-no-treatascontent-injection', ssjsNoTreatAsContentInjection, {
    valid: [
        { code: 'Platform.Function.TreatAsContent("%%[ Set @x = Trim(@input) ]%%");' },
        { code: 'TreatAsContent("%%[ Set @x = 1 ]%%");' },
        { code: 'var x = "a" + "b";' },
    ],
    invalid: [
        {
            code: String.raw`Platform.Function.TreatAsContent("%%[ Set @x = Trim(\"" + myVar + "\") ]%%");`,
            errors: [{ messageId: 'injection' }],
        },
        {
            code: 'TreatAsContent("%%[ " + code + " ]%%");',
            errors: [{ messageId: 'injection' }],
        },
    ],
});

// ─── 22. ssjs-no-clr-header-access ────────────────────────────────────────────

const HEADER_MAP_HELPER_OUTPUT = `/**
 * Build a plain { name: value } header map from an HttpResponse.
 * Reads only the for..in enumeration keys (shaped "[Name, Value]") so it never
 * touches a CLR value — avoiding "Use of Common Language Runtime (CLR) is not allowed".
 * @param {object} resp - the response returned by req.send()
 * @returns {object} map of lowercased header name => value string
 */
function getHeaderMap(resp) {
    var map = {};
    for (var k in resp.headers) {
        var pair = String(k);
        if (pair.charAt(0) === "[") { pair = pair.substring(1); }
        if (pair.charAt(pair.length - 1) === "]") { pair = pair.substring(0, pair.length - 1); }
        var idx = pair.indexOf(", ");
        if (idx > -1) {
            map[pair.substring(0, idx).toLowerCase()] = pair.substring(idx + 2);
        }
    }
    return map;
}
`;

ssjsTester.run('ssjs-no-clr-header-access', ssjsNoClrHeaderAccess, {
    valid: [
        // .headers on an object that is not a tracked HttpResponse — ignored.
        { code: 'var config = { headers: {} }; var x = config.headers["Content-Type"];' },
        // Reading a tracked response's headers via for..in — the correct pattern.
        {
            code: 'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); for (var k in resp.headers) { var v = String(k); }',
        },
        // A `.send()` call on an untracked object does not make a response var.
        { code: 'var resp = foo.send(); var ct = resp.headers["Content-Type"];' },
    ],
    invalid: [
        // Computed index read of a tracked HttpRequest response's headers.
        {
            code: 'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); var ct = resp.headers["Content-Type"];',
            errors: [
                {
                    messageId: 'clrHeaderAccess',
                    suggestions: [
                        {
                            messageId: 'insertHelperAndRewrite',
                            data: { respName: 'resp' },
                            output:
                                `${HEADER_MAP_HELPER_OUTPUT}\n` +
                                'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); var ct = getHeaderMap(resp)["Content-Type"];',
                        },
                    ],
                },
            ],
        },
        // CLR .Get() call on a tracked HttpGet response's headers.
        {
            code: 'var greq = Script.Util.HttpGet("u"); var gresp = greq.send(); var loc = gresp.headers.Get("Location");',
            errors: [
                {
                    messageId: 'clrHeaderAccess',
                    suggestions: [
                        {
                            messageId: 'insertHelperAndRewrite',
                            data: { respName: 'gresp' },
                            output:
                                `${HEADER_MAP_HELPER_OUTPUT}\n` +
                                'var greq = Script.Util.HttpGet("u"); var gresp = greq.send(); var loc = getHeaderMap(gresp)["Location"];',
                        },
                    ],
                },
            ],
        },
        // CLR .Item() call on a tracked response's headers.
        {
            code: 'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); var enc = resp.headers.Item("Content-Encoding");',
            errors: [
                {
                    messageId: 'clrHeaderAccess',
                    suggestions: [
                        {
                            messageId: 'insertHelperAndRewrite',
                            data: { respName: 'resp' },
                            output:
                                `${HEADER_MAP_HELPER_OUTPUT}\n` +
                                'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); var enc = getHeaderMap(resp)["Content-Encoding"];',
                        },
                    ],
                },
            ],
        },
    ],
});

// ─── 23. ssjs-require-string-clr-content ──────────────────────────────────────

ssjsTester.run('ssjs-require-string-clr-content', ssjsRequireStringClrContent, {
    valid: [
        // .content on an object that is not a tracked HttpResponse — ignored.
        { code: 'var config = { content: "x" }; var raw = config.content;' },
        // Reading a tracked response's content already wrapped in String().
        {
            code: 'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); var d = Platform.Function.ParseJSON(String(resp.content));',
        },
        // A `.send()` call on an untracked object does not make a response var.
        { code: 'var resp = foo.send(); var body = resp.content;' },
    ],
    invalid: [
        // content passed to ParseJSON without String() wrap.
        {
            code: 'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); var d = Platform.Function.ParseJSON(resp.content);',
            errors: [{ messageId: 'clrContentAccess', data: { text: 'resp.content' } }],
            output: 'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); var d = Platform.Function.ParseJSON(String(resp.content));',
        },
        // content assigned directly to a variable.
        {
            code: 'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); var body = resp.content;',
            errors: [{ messageId: 'clrContentAccess' }],
            output: 'var req = new Script.Util.HttpRequest("u"); var resp = req.send(); var body = String(resp.content);',
        },
        // content of an HttpGet response used without String().
        {
            code: 'var greq = Script.Util.HttpGet("u"); var gresp = greq.send(); var b = Platform.Function.ParseJSON(gresp.content);',
            errors: [{ messageId: 'clrContentAccess', data: { text: 'gresp.content' } }],
            output: 'var greq = Script.Util.HttpGet("u"); var gresp = greq.send(); var b = Platform.Function.ParseJSON(String(gresp.content));',
        },
    ],
});

// ─── 24. ssjs-http-property-value ─────────────────────────────────────────────

ssjsTester.run('ssjs-http-property-value', ssjsHttpPropertyValue, {
    valid: [
        // Valid enum / numeric assignments on a tracked request.
        { code: 'var req = new Script.Util.HttpRequest("u"); req.method = "POST";' },
        { code: 'var req = new Script.Util.HttpRequest("u"); req.emptyContentHandling = 1;' },
        { code: 'var req = new Script.Util.HttpRequest("u"); req.retries = 3;' },
        // Non-literal RHS cannot be verified statically — ignored.
        { code: 'var req = new Script.Util.HttpRequest("u"); req.method = someVar;' },
        // Assignment on an object that is not a tracked request — ignored.
        { code: 'var config = { method: "x" }; config.method = "POT";' },
        // Property without a valueConstraint — ignored.
        { code: 'var req = new Script.Util.HttpRequest("u"); req.contentType = "anything";' },
    ],
    invalid: [
        // emptyContentHandling outside the allowed enum.
        {
            code: 'var req = new Script.Util.HttpRequest("u"); req.emptyContentHandling = 5;',
            errors: [
                {
                    message: 'Invalid value for emptyContentHandling: it must be one of 0, 1, 2.',
                    suggestions: [
                        {
                            messageId: 'replaceWithLabel',
                            data: { value: '0', label: 'continue' },
                            output: 'var req = new Script.Util.HttpRequest("u"); req.emptyContentHandling = 0;',
                        },
                        {
                            messageId: 'replaceWithLabel',
                            data: { value: '1', label: 'stop' },
                            output: 'var req = new Script.Util.HttpRequest("u"); req.emptyContentHandling = 1;',
                        },
                        {
                            messageId: 'replaceWithLabel',
                            data: {
                                value: '2',
                                label: 'continue to next subscriber - email sends only',
                            },
                            output: 'var req = new Script.Util.HttpRequest("u"); req.emptyContentHandling = 2;',
                        },
                    ],
                },
            ],
        },
        // retries must be a non-negative integer (numeric — no suggestions offered).
        {
            code: 'var req = new Script.Util.HttpRequest("u"); req.retries = -2.45;',
            errors: [
                {
                    message: 'Invalid value for retries: it must be an integer.',
                    suggestions: [],
                },
            ],
        },
        // Invalid method enum value — offers replacement suggestions.
        {
            code: 'var req = new Script.Util.HttpRequest("u"); req.method = "POT";',
            errors: [
                {
                    message:
                        'Invalid value for method: it must be one of "GET", "POST", "PUT", "PATCH", "DELETE".',
                    suggestions: [
                        {
                            messageId: 'replaceWith',
                            output: 'var req = new Script.Util.HttpRequest("u"); req.method = \'GET\';',
                        },
                        {
                            messageId: 'replaceWith',
                            output: 'var req = new Script.Util.HttpRequest("u"); req.method = \'POST\';',
                        },
                        {
                            messageId: 'replaceWith',
                            output: 'var req = new Script.Util.HttpRequest("u"); req.method = \'PUT\';',
                        },
                        {
                            messageId: 'replaceWith',
                            output: 'var req = new Script.Util.HttpRequest("u"); req.method = \'PATCH\';',
                        },
                        {
                            messageId: 'replaceWith',
                            output: 'var req = new Script.Util.HttpRequest("u"); req.method = \'DELETE\';',
                        },
                    ],
                },
            ],
        },
        // Invalid value on an HttpGet instance.
        {
            code: 'var greq = Script.Util.HttpGet("u"); greq.emptyContentHandling = 9;',
            errors: [
                {
                    message: 'Invalid value for emptyContentHandling: it must be one of 0, 1, 2.',
                    suggestions: [
                        {
                            messageId: 'replaceWithLabel',
                            data: { value: '0', label: 'continue' },
                            output: 'var greq = Script.Util.HttpGet("u"); greq.emptyContentHandling = 0;',
                        },
                        {
                            messageId: 'replaceWithLabel',
                            data: { value: '1', label: 'stop' },
                            output: 'var greq = Script.Util.HttpGet("u"); greq.emptyContentHandling = 1;',
                        },
                        {
                            messageId: 'replaceWithLabel',
                            data: {
                                value: '2',
                                label: 'continue to next subscriber - email sends only',
                            },
                            output: 'var greq = Script.Util.HttpGet("u"); greq.emptyContentHandling = 2;',
                        },
                    ],
                },
            ],
        },
    ],
});

// ─── 25. ssjs-no-invalid-property-access ──────────────────────────────────────

ssjsTester.run('ssjs-no-invalid-property-access', ssjsNoInvalidPropertyAccess, {
    valid: [
        // Assigning a write-only property is the supported direction.
        { code: 'var req = new Script.Util.HttpRequest("u"); req.postData = body;' },
        // Reading a property without an access restriction.
        { code: 'var req = new Script.Util.HttpRequest("u"); var t = req.timeout;' },
        // Reading a read-only Platform.Request property.
        { code: 'var m = String(Platform.Request.Method);' },
        // Assigning a write-only-opaque Platform.Response property.
        { code: 'Platform.Response.ContentType = "application/json";' },
        // Same property name on an untracked variable — ignored.
        { code: 'var config = { postData: "x" }; Write(config.postData);' },
        // The call form belongs to ssjs-no-property-call, not this rule.
        { code: 'var ct = Platform.Response.ContentType();' },
    ],
    invalid: [
        // Reading a write-only property throws at runtime.
        {
            code: 'var req = new Script.Util.HttpRequest("u"); Write(req.postData);',
            errors: [
                {
                    messageId: 'writeOnlyRead',
                    data: { owner: 'Script.Util.HttpRequest', name: 'postData' },
                },
            ],
        },
        // Same on an HttpGet instance variable.
        {
            code: 'var greq = Script.Util.HttpGet("u"); Write(greq.postData);',
            errors: [{ messageId: 'writeOnlyRead' }],
        },
        // Reading a write-only-opaque Platform.Response property.
        {
            code: 'var ct = Platform.Response.ContentType;',
            errors: [
                {
                    messageId: 'opaqueRead',
                    data: { owner: 'Platform.Response', name: 'ContentType' },
                },
            ],
        },
        {
            code: 'var cs = Platform.Response.CharacterSet;',
            errors: [{ messageId: 'opaqueRead' }],
        },
        // Assigning a read-only Platform.Request property.
        {
            code: 'Platform.Request.Method = "POST";',
            errors: [
                {
                    messageId: 'readOnlyWrite',
                    data: { owner: 'Platform.Request', name: 'Method' },
                },
            ],
        },
        {
            code: 'Platform.Request.ClientIP = "127.0.0.1";',
            errors: [{ messageId: 'readOnlyWrite' }],
        },
    ],
});

console.log('All SSJS rule tests passed.');

// ── 16. amp-no-html-comment ───────────────────────────────────────────────────

ampTester.run('amp-no-html-comment', ampNoHtmlComment, {
    valid: [
        { code: '%%[ /* valid AMPscript comment */ set @x = 1 ]%%' },
        { code: '%%[ set @x = "<!-- not inside ampscript context" ]%%' },
        { code: '<script runat="server" language="ampscript">/* ok */\nset @x = 1\n</script>' },
    ],
    invalid: [
        {
            code: '%%[\n  <!--/* OPCO specific Language */-->\n  set @x = 1\n]%%',
            errors: [{ messageId: 'htmlWrappedComment' }],
            output: '%%[\n  /* OPCO specific Language */\n  set @x = 1\n]%%',
        },
        {
            code: '%%[\n  <!-- some comment -->\n  set @x = 1\n]%%',
            errors: [{ messageId: 'htmlComment' }],
            output: '%%[\n  /* some comment */\n  set @x = 1\n]%%',
        },
        {
            code: '<script runat="server" language="ampscript">\n  <!--/* Script */-->\n  set @x = 1\n</script>',
            errors: [{ messageId: 'htmlWrappedComment' }],
            output: '<script runat="server" language="ampscript">\n  /* Script */\n  set @x = 1\n</script>',
        },
    ],
});

// ── 17. amp-no-js-line-comment ────────────────────────────────────────────────

ampTester.run('amp-no-js-line-comment', ampNoJsLineComment, {
    valid: [
        { code: '%%[ /* valid block comment */ set @x = 1 ]%%' },
        { code: '%%[ set @url = "https://example.com" ]%%' },
        { code: '<script runat="server" language="ampscript">/* ok */\nset @x = 1\n</script>' },
    ],
    invalid: [
        {
            code: '%%[\n  // Language\n  set @x = 1\n]%%',
            errors: [{ messageId: 'jsLineComment' }],
            output: '%%[\n  /* Language */\n  set @x = 1\n]%%',
        },
        {
            code: '<script runat="server" language="ampscript">\n  // some comment\n  set @x = 1\n</script>',
            errors: [{ messageId: 'jsLineComment' }],
            output: '<script runat="server" language="ampscript">\n  /* some comment */\n  set @x = 1\n</script>',
        },
        {
            code: '%%[\n  // \n  set @x = 1\n]%%',
            errors: [{ messageId: 'jsLineComment' }],
            output: '%%[\n  /**/\n  set @x = 1\n]%%',
        },
    ],
});

// ── 18. amp-no-nested-script-tag ─────────────────────────────────────────────

ampTester.run('amp-no-nested-script-tag', ampNoNestedScriptTag, {
    valid: [
        {
            code: '<script runat="server" language="ampscript">\nset @x = 1\n</script>',
        },
        { code: '%%[ set @x = 1 ]%%' },
    ],
    invalid: [
        {
            code: '<script runat="server" language="ampscript">\nset @x = 1\n<script runat="server" language="ampscript">\nset @y = 2\n</script>\n</script>',
            errors: [{ messageId: 'nestedScriptTag' }],
            output: '<script runat="server" language="ampscript">\nset @x = 1\n</script>\n<script runat="server" language="ampscript">\nset @y = 2\n</script>\n</script>',
        },
    ],
});

// ── 19. amp-no-nested-ampscript-delimiter ────────────────────────────────────

ampTester.run('amp-no-nested-ampscript-delimiter', ampNoNestedAmpscriptDelimiter, {
    valid: [
        { code: '%%[ set @x = 1 ]%%' },
        { code: '%%= V(@name) =%%' },
        { code: '<script runat="server" language="ampscript">\nset @x = 1\n</script>' },
        // Two sibling blocks in a raw .amp file: the 2nd %%[ is not nested.
        { code: '%%[ set @x = 1 ]%%\n\n%%[ set @y = 2 ]%%' },
        // The closing %% of a personalisation string is not the start of a delimiter.
        { code: '<a href="x?e=%%emailaddr%%=1">go</a>\n<p>x</p>\n%%=v(@a)=%%' },
        { code: '<td>%%First Name%%[x]</td>' },
        { code: '<a href="x?e=%%emailaddr%%&a=1">go</a> %%=v(@a)=%%' },
        { code: '<td width="100%%">%%=v(@a)=%%</td>' },
        // Two adjacent inline expressions are siblings.
        { code: '%%=v(@a)=%%%%=v(@b)=%%' },
        // Content after </script> is template text again, not script body.
        {
            code: '<script runat="server" language="ampscript">\nset @x = 1\n</script>\n<a href="x?e=%%emailaddr%%=1">go</a>',
        },
        {
            code: '<script runat="server" language="ampscript">\nset @x = 1\n</script>\n%%[ set @y = 2 ]%% %%=v(@y)=%%',
        },
    ],
    invalid: [
        {
            code: '%%[\n  %%[ set @inner = 1 ]%%\n]%%',
            errors: [{ messageId: 'nestedDelimiter', data: { delimiter: '%%[' } }],
            output: '%%[\n   set @inner = 1 \n]%%',
        },
        {
            code: '<script runat="server" language="ampscript">\n%%[ set @x = 1 ]%%\n</script>',
            errors: [{ messageId: 'nestedDelimiterInScript', data: { delimiter: '%%[' } }],
            output: '<script runat="server" language="ampscript">\n set @x = 1 \n</script>',
        },
        {
            // Only the script body is reported; the fix leaves the trailing
            // personalisation string and its "=" alone.
            code: '<script runat="server" language="ampscript">\n%%= v(@x)\n</script>\n<a href="x?e=%%emailaddr%%=1">go</a>',
            errors: [{ messageId: 'nestedDelimiterInScript', data: { delimiter: '%%=' }, line: 2 }],
            output: '<script runat="server" language="ampscript">\n v(@x)\n</script>\n<a href="x?e=%%emailaddr%%=1">go</a>',
        },
        {
            // Real nesting after a script block is still reported.
            code: '<script runat="server" language="ampscript">\nset @x = 1\n</script>\n%%[\n  %%[ set @inner = 1 ]%%\n]%%',
            errors: [{ messageId: 'nestedDelimiter', data: { delimiter: '%%[' }, line: 5 }],
            output: '<script runat="server" language="ampscript">\nset @x = 1\n</script>\n%%[\n   set @inner = 1 \n]%%',
        },
        {
            // Personalisation strings before the block do not hide real nesting.
            code: '<a href="x?e=%%emailaddr%%=1">%%First Name%%[x]</a>\n%%[\n  %%[ set @inner = 1 ]%%\n]%%',
            errors: [{ messageId: 'nestedDelimiter', data: { delimiter: '%%[' }, line: 3 }],
            output: '<a href="x?e=%%emailaddr%%=1">%%First Name%%[x]</a>\n%%[\n   set @inner = 1 \n]%%',
        },
    ],
});

// ── 20. amp-no-ambiguous-personalization-delimiter ───────────────────────────

ampTester.run(
    'amp-no-ambiguous-personalization-delimiter',
    ampNoAmbiguousPersonalizationDelimiter,
    {
        valid: [
            // The opposite side is the normal URL-parameter form.
            { code: '<a href="x?e=%%emailaddr%%&a=1">go</a>' },
            { code: '<p>%%emailaddr%% = 1</p>' },
            { code: '<p>%%First Name%% [x]</p>' },
            { code: '%%=v(@a)=%%%%=v(@b)=%%' },
            // Inside AMPscript regions the string is not template text.
            { code: "%%[ set @a = '%%emailaddr%%=1' ]%%" },
            { code: '%%=Concat("%%emailaddr%%=1", "")=%%' },
            {
                code: '<script runat="server" language="ampscript">\nset @a = "%%emailaddr%%=1"\n</script>',
            },
            // Server-side JavaScript bodies are not checked.
            { code: '<script runat="server">\nvar link = "%%emailaddr%%=1";\n</script>' },
            { code: '<td width="100%%">%%=v(@a)=%%</td>' },
        ],
        invalid: [
            {
                code: '<a href="x?e=%%emailaddr%%=1">go</a>',
                errors: [
                    {
                        messageId: 'systemString',
                        data: { string: '%%emailaddr%%', character: '=' },
                        line: 1,
                        column: 14,
                        endLine: 1,
                        endColumn: 28,
                    },
                ],
            },
            {
                code: '%%emailaddr%%=v(@a)=%%',
                errors: [
                    {
                        messageId: 'systemString',
                        data: { string: '%%emailaddr%%', character: '=' },
                        column: 1,
                        endColumn: 15,
                    },
                ],
            },
            {
                code: '<td>%%First Name%%[x]</td>',
                errors: [
                    {
                        messageId: 'unknownName',
                        data: { string: '%%First Name%%', character: '[' },
                        column: 5,
                        endColumn: 20,
                    },
                ],
            },
            {
                code: '50%%off%%[ set @x = 1 ]%%',
                errors: [
                    {
                        messageId: 'unknownName',
                        data: { string: '%%off%%', character: '[' },
                        column: 3,
                        endColumn: 11,
                    },
                ],
            },
            {
                // Template text around real AMPscript regions and after a
                // server-side JavaScript block is still checked.
                code: '%%[ set @a = 1 ]%%\n<script runat="server">var s = "%%emailaddr%%=1";</script>\n<p>%%memberid%%[x] %%=v(@a)=%%</p>',
                errors: [
                    {
                        messageId: 'systemString',
                        data: { string: '%%memberid%%', character: '[' },
                        line: 3,
                    },
                ],
            },
        ],
    },
);

console.log('All new AMPscript syntax rule tests passed.');

// ═══════════════════════════════════════════════════════════════════════════════
// Combined Processor Tests
// ═══════════════════════════════════════════════════════════════════════════════

import { describe, it } from 'node:test';
import { strict as assert } from 'node:assert';

const browserBlocks = (html) =>
    preprocess(html, 'test.html').filter((b) => b.filename.includes('/browser-'));

describe('combined SFMC processor', () => {
    it('extracts %%[ ]%% blocks as virtual .amp files', () => {
        const html = '<p>Hello</p>%%[set @x = 1]%%<p>World</p>';
        const result = preprocess(html, 'test.html');
        const ampBlocks = result.filter((b) => b.filename && b.filename.endsWith('.amp'));
        assert.ok(ampBlocks.length > 0, 'Should extract at least one .amp block');
        assert.ok(ampBlocks[0].text.includes('%%[set @x = 1]%%'));
    });

    it('extracts %%= =%% inline expressions as virtual .amp files', () => {
        const html = '<p>Hello %%= V(@name) =%%!</p>';
        const result = preprocess(html, 'test.html');
        const ampBlocks = result.filter((b) => b.filename && b.filename.endsWith('.amp'));
        assert.ok(ampBlocks.length > 0, 'Should extract inline expression');
        assert.ok(ampBlocks[0].text.includes('V(@name)'));
    });

    it('extracts <script runat=server language=ampscript> as virtual .amp files', () => {
        const html = '<script runat="server" language="ampscript">set @x = 1</script>';
        const result = preprocess(html, 'test.html');
        const ampBlocks = result.filter((b) => b.filename && b.filename.endsWith('.amp'));
        assert.ok(ampBlocks.length > 0, 'Should extract ampscript script tag');
    });

    it('extracts <script runat=server> (SSJS) as virtual .js files', () => {
        const html = '<script runat="server">var x = 1;</script>';
        const result = preprocess(html, 'test.html');
        const jsBlocks = result.filter((b) => b.filename && b.filename.endsWith('.js'));
        assert.ok(jsBlocks.length > 0, 'Should extract SSJS block');
        assert.ok(jsBlocks[0].text.includes('var x = 1;'));
    });

    it('extracts both AMPscript and SSJS from a mixed HTML file', () => {
        const html = [
            '<html><body>',
            '%%[set @name = "World"]%%',
            '<p>Hello %%= V(@name) =%%!</p>',
            '<script runat="server">',
            'Platform.Load("core", "1");',
            'var de = DataExtension.Init("MyDE");',
            '</script>',
            '</body></html>',
        ].join('\n');
        const result = preprocess(html, 'test.html');
        const ampBlocks = result.filter((b) => b.filename && b.filename.endsWith('.amp'));
        const jsBlocks = result.filter((b) => b.filename && b.filename.endsWith('.js'));
        assert.ok(ampBlocks.length >= 2, `Expected >= 2 .amp blocks, got ${ampBlocks.length}`);
        assert.ok(jsBlocks.length > 0, `Expected >= 1 .js blocks, got ${jsBlocks.length}`);
    });

    it('returns no blocks when nothing can be extracted', () => {
        const html = '<p>Just HTML</p><style>a{}</style>';
        assert.deepEqual(preprocess(html, 'test.html'), []);
    });

    describe('browser scripts', () => {
        it('extracts a classic browser script as browser-script-N.mjs', () => {
            const blocks = browserBlocks('<p>x</p>\n<script>\nvar a = 1;\n</script>');
            assert.equal(blocks.length, 1);
            assert.equal(blocks[0].filename, 'test.html/browser-script-0.mjs');
            assert.equal(blocks[0].text.split('\n', 3)[2], 'var a = 1;');
        });

        it('extracts type="module" as browser-module-N.mjs', () => {
            const blocks = browserBlocks('<script type="module">import a from "./a.js";</script>');
            assert.deepEqual(
                blocks.map((b) => b.filename),
                ['test.html/browser-module-0.mjs'],
            );
        });

        it('keeps the column of code on the opening-tag line', () => {
            const [block] = browserBlocks('<div>\n  <script>foo(1);</script>');
            const line = block.text.split('\n', 2)[1];
            assert.equal(line.indexOf('foo'), '  <script>'.length);
        });

        it('leaves out non-JavaScript types, src-only scripts and server scripts', () => {
            const html = [
                '<script type="application/json">{"a":1}</script>',
                '<script type="application/ld+json">{"@type":"Thing"}</script>',
                '<script type="text/template"><b>x</b></script>',
                '<script src="https://example.com/a.js"></script>',
                '<script runat="server">Platform.Load("core", "1");</script>',
                '<!-- <script>var hidden = 1;</script> -->',
            ].join('\n');
            assert.equal(browserBlocks(html).length, 0);
            const ssjs = preprocess(html, 'test.html').filter((b) =>
                b.filename.endsWith('/ssjs-block-0.js'),
            );
            assert.equal(ssjs.length, 1);
        });

        it('blanks quoted AMPscript output and keeps offsets', () => {
            const body = 'var name = "%%=v(@name)=%%"; // %%[ ]%%';
            const [block] = browserBlocks(`<script>${body}</script>`);
            assert.equal(block.text.length, '<script>'.length + body.length);
            assert.ok(!block.text.includes('%%'));
            assert.ok(block.text.includes('var name = "'));
        });

        it('skips a script whose AMPscript output stands in the code', () => {
            assert.equal(browserBlocks('<script>var n = %%=v(@n)=%%;</script>').length, 0);
            assert.equal(browserBlocks('<script>var n = "%%=v(@n)";</script>').length, 0);
        });

        it('treats data-runat="server" as a browser script, not SSJS', () => {
            const names = preprocess(
                '<script data-runat="server">let z = 1;</script>',
                'test.html',
            ).map((b) => b.filename);
            assert.deepEqual(names, ['test.html/browser-script-0.mjs']);
            assert.deepEqual(
                ssjsPreprocess('<script data-runat="server">x</script>', 't.html'),
                [],
            );
            assert.deepEqual(ssjsPreprocess('<p>Just HTML</p>', 't.html'), []);
        });

        it('keeps a script with a JavaScript syntax error so ESLint reports it', () => {
            assert.equal(browserBlocks('<script>var a = ;</script>').length, 1);
        });
    });

    it('does not extract <script runat=server language=ampscript> as SSJS', () => {
        const html = '<script runat="server" language="ampscript">set @x = 1</script>';
        const result = preprocess(html, 'test.html');
        const jsBlocks = result.filter((b) => b.filename && b.filename.endsWith('.js'));
        assert.equal(jsBlocks.length, 0, 'AMPscript script tags should not produce .js blocks');
    });

    it('extracts {{ }} Handlebars expressions as a single virtual .hbs file', () => {
        const html = '<p>Hello {{firstName}}, you have {{add 1 2}} points</p>';
        const result = preprocess(html, 'test.html');
        const hbsBlocks = result.filter((b) => b.filename && b.filename.endsWith('.hbs'));
        assert.equal(hbsBlocks.length, 1, 'Should extract exactly one .hbs block');
        assert.ok(hbsBlocks[0].text.includes('{{firstName}}'));
        assert.ok(hbsBlocks[0].text.includes('{{add 1 2}}'));
    });

    it('extracts {!$...} bindings into the virtual .hbs file', () => {
        const html = '<p>{!$organization.Address}</p>';
        const result = preprocess(html, 'test.html');
        const hbsBlocks = result.filter((b) => b.filename && b.filename.endsWith('.hbs'));
        assert.equal(hbsBlocks.length, 1, 'Should extract one .hbs block for bindings');
        assert.ok(hbsBlocks[0].text.includes('{!$organization.Address}'));
    });

    it('blanks AMPscript regions but keeps Handlebars in the virtual .hbs file', () => {
        const html = '%%[set @x = 1]%%<p>{{firstName}}</p>';
        const result = preprocess(html, 'test.html');
        const hbsBlocks = result.filter((b) => b.filename && b.filename.endsWith('.hbs'));
        assert.equal(hbsBlocks.length, 1, 'Should extract one .hbs block');
        // AMPscript is blanked so the Handlebars parser never sees %%[ ]%%
        assert.ok(!hbsBlocks[0].text.includes('%%['), 'AMPscript region should be blanked');
        assert.ok(!hbsBlocks[0].text.includes('set @x'), 'AMPscript body should be blanked');
        // Offsets are preserved: the .hbs text has the same length as the source
        assert.equal(hbsBlocks[0].text.length, html.length, 'Offsets must be preserved');
        // Handlebars content survives
        assert.ok(hbsBlocks[0].text.includes('{{firstName}}'));
    });

    it('does not emit a .hbs file when there is no Handlebars or binding syntax', () => {
        const html = '<p>Just HTML</p>%%[set @x = 1]%%';
        const result = preprocess(html, 'test.html');
        const hbsBlocks = result.filter((b) => b.filename && b.filename.endsWith('.hbs'));
        assert.equal(hbsBlocks.length, 0, 'No .hbs block should be emitted without {{ or {!$');
    });

    it('postprocess flattens messages', () => {
        const messages = [['msg1', 'msg2'], ['msg3']];
        const result = postprocess(messages);
        assert.deepEqual(result, ['msg1', 'msg2', 'msg3']);
    });
});

// Personalisation strings (%%name%%) are plain text: their closing %% must not
// be read as the start of a %%[ / %%= delimiter. Both processors share the scan.
const PERSONALIZATION_CASES = [
    {
        name: 'personalisation string followed by "=" and a later inline expression',
        html: '<a href="x?e=%%emailaddr%%=1">go</a>\n<p>x</p>\n%%=v(@a)=%%',
        amp: ['\n\n%%[v(@a)]%%'],
        personalization: `${' '.repeat(13)}%%emailaddr%%=${' '.repeat(9)}\n${' '.repeat(8)}\n${' '.repeat(11)}`,
        messageIds: ['systemString'],
    },
    {
        name: 'personalisation string followed by "["',
        html: '<td>%%First Name%%[x]</td>',
        amp: [],
        personalization: `${' '.repeat(4)}%%First Name%%[${' '.repeat(7)}`,
        messageIds: ['unknownName'],
    },
    {
        name: 'personalisation string preceded by "=" and a later inline expression',
        html: '<a href="x?e=%%emailaddr%%&a=1">go</a> %%=v(@a)=%%',
        amp: ['%%[v(@a)]%%'],
    },
    {
        name: 'literal %% directly before an inline expression',
        html: '<td width="100%%">%%=v(@a)=%%</td>',
        amp: ['%%[v(@a)]%%'],
    },
    {
        name: 'two adjacent inline expressions',
        html: '%%=v(@a)=%%%%=v(@b)=%%',
        amp: ['%%[v(@a)]%%', '%%[v(@b)]%%'],
    },
];

describe('processors treat personalisation strings as plain text', () => {
    for (const { name, html, amp, personalization, messageIds = [] } of PERSONALIZATION_CASES) {
        it(`combined processor: ${name}`, () => {
            const result = preprocess(html, 'test.html');
            const ampTexts = result
                .filter((b) => b.filename && b.filename.includes('/ampscript-block-'))
                .map((b) => b.text);
            assert.deepEqual(ampTexts, amp);
            // A personalisation string directly followed by [ or = is handed to
            // the AMPscript rules in a block of its own, at its original offset.
            const personalizationTexts = result
                .filter((b) => b.filename === 'test.html/ampscript-personalization.amp')
                .map((b) => b.text);
            assert.deepEqual(personalizationTexts, personalization ? [personalization] : []);
        });

        it(`AMPscript processor: ${name}`, () => {
            const result = ampscriptPreprocess(html, 'test.html');
            assert.deepEqual(
                result,
                amp.map((text, index) => ({
                    text,
                    filename: `test.html/ampscript-block-${index}.amp`,
                })),
            );
        });

        if (personalization || amp.length > 0) {
            for (const configName of ['strict', 'embedded']) {
                it(`${configName} config reports only the ambiguous string: ${name}`, async () => {
                    const eslint = new ESLint({
                        overrideConfigFile: true,
                        overrideConfig: sfmcPlugin.configs[configName],
                        cwd: process.cwd(),
                        warnIgnored: false,
                    });
                    const results = await eslint.lintText(html, { filePath: 'fixture.html' });
                    assert.deepEqual(
                        results[0].messages.map((m) => [m.ruleId, m.messageId, m.severity]),
                        messageIds.map((messageId) => [
                            'sfmc/amp-no-ambiguous-personalization-delimiter',
                            messageId,
                            1,
                        ]),
                    );
                });
            }
        }
    }

    it('reports an ambiguous string at its position in an HTML document with comments and SSJS', async () => {
        const html = [
            '<!-- header -->',
            '%%[ var @a set @a = "x" ]%%',
            '<script runat="server">',
            'Platform.Load("core", "1.1.5");',
            'var link = "x?e=%%emailaddr%%=1";',
            '</script>',
            '<a href="https://example.com/?e=%%emailaddr%%=1">go</a>',
        ].join('\n');
        const eslint = new ESLint({
            overrideConfigFile: true,
            overrideConfig: sfmcPlugin.configs.strict,
            cwd: process.cwd(),
            warnIgnored: false,
        });
        const results = await eslint.lintText(html, { filePath: 'fixture.html' });
        assert.deepEqual(
            results[0].messages.map((m) => [m.ruleId, m.messageId, m.line, m.column, m.endColumn]),
            [['sfmc/amp-no-ambiguous-personalization-delimiter', 'systemString', 7, 33, 47]],
        );
    });

    it('does not emit a personalization block for strings inside server-side JavaScript', () => {
        const html = '<script runat="server">var link = "x?e=%%emailaddr%%=1";</script>';
        const result = preprocess(html, 'test.html');
        assert.deepEqual(
            result.map((b) => b.filename),
            ['test.html/ssjs-block-0.js'],
        );
    });

    it('keeps Handlebars next to a personalisation string in the virtual .hbs file', () => {
        const html = '<a href="x?e=%%emailaddr%%=1">{{firstName}}</a>\n%%=v(@a)=%%';
        const result = preprocess(html, 'test.html');
        const hbsBlocks = result.filter((b) => b.filename && b.filename.endsWith('.hbs'));
        assert.equal(hbsBlocks.length, 1);
        assert.equal(
            hbsBlocks[0].text,
            '<a href="x?e=%%emailaddr%%=1">{{firstName}}</a>\n' + ' '.repeat(11),
        );
    });

    it('does not hang on an unclosed inline expression opener', () => {
        const html = '<a>%%= v(@a)</a>';
        assert.deepEqual(preprocess(html, 'test.html'), []);
        assert.deepEqual(ampscriptPreprocess(html, 'test.html'), []);
    });
});

console.log('All combined processor tests passed.');

// ─── 22. ssjs-arg-types ───────────────────────────────────────────────────────

ssjsTester.run('ssjs-arg-types', ssjsArgumentTypes, {
    valid: [
        { code: 'Platform.Function.Lookup("DE", "field", "key", "val");' },
        {
            code: 'var api = new Script.Util.WSProxy(); api.retrieve("DataExtension", ["Name"], {});',
        },
        // Now() accepts string|boolean|number for useContextTime
        { code: 'Platform.Function.Now(1);' },
    ],
    invalid: [
        {
            code: 'Platform.Function.Now({});',
            errors: [{ messageId: 'typeMismatch' }],
        },
        {
            code: 'Platform.Function.Lookup(123, "field", "key", "val");',
            errors: [{ messageId: 'typeMismatch' }],
        },
    ],
});

// ─── 23. ssjs-core-method-arity ───────────────────────────────────────────────

ssjsTester.run('ssjs-core-method-arity', ssjsCoreMethodArity, {
    valid: [
        { code: 'DataExtension.Init("key");' },
        {
            code: 'BounceEvent.Retrieve({ Property: "SendID", SimpleOperator: "equals", Value: 12345 });',
        },
        // Instance sub-path with the correct arity passes.
        { code: 'var de = DataExtension.Init("key");\nde.Rows.Add(row);' },
    ],
    invalid: [
        {
            code: 'DataExtension.Init();',
            errors: [{ messageId: 'tooFewArgs' }],
        },
        {
            code: 'DataExtension.Init("key", "extra");',
            errors: [{ messageId: 'tooManyArgs' }],
        },
        // Instance sub-path: de.Rows.Add resolves via the tracked DataExtension.Init instance.
        {
            code: 'var de = DataExtension.Init("key");\nde.Rows.Add(row, "extra");',
            errors: [{ messageId: 'tooManyArgs' }],
        },
    ],
});

console.log('All ssjs-arg-types and ssjs-core-method-arity tests passed.');

// ─── 24. ssjs-no-nonfunctional-method ─────────────────────────────────────────

ssjsTester.run('ssjs-no-nonfunctional-method', ssjsNoNonfunctionalMethod, {
    valid: [
        // Working FilterDefinition methods do not warn.
        { code: 'var fd = FilterDefinition.Init("x");\nfd.Retrieve();' },
        { code: 'var fd = FilterDefinition.Init("x");\nfd.Add(filterObj);' },
        { code: 'FilterDefinition.Init("x");' },
        // A normal working method on another object does not warn.
        { code: 'var de = DataExtension.Init("key");\nde.Add(row);' },
        // Non-core variable is ignored.
        { code: 'var obj = {};\nobj.Update({});' },
        // Update is instance-only (isStatic: false) — calling it in the static
        // form does not match a known method in that call style, so it must not
        // be flagged (it is not a "known" call at all; see also Bug 2 regression
        // test for the parallel `ssjs/deprecated` behaviour).
        { code: 'FilterDefinition.Update({ Name: "renamed" });' },
    ],
    invalid: [
        // Instance Init-tracked non-functional methods warn.
        {
            code: 'var fd = FilterDefinition.Init("x");\nfd.Update({ Name: "renamed" });',
            errors: [{ messageId: 'nonFunctional' }],
        },
        {
            code: 'var fd = FilterDefinition.Init("x");\nfd.Remove();',
            errors: [{ messageId: 'nonFunctional' }],
        },
        // Static single-name call also warns — TriggeredSend.Add is a genuinely
        // static-only (isStatic: true) non-functional method, unlike
        // FilterDefinition.Update which is instance-only and must NOT be flagged
        // when called in the (wrong) static form.
        {
            code: 'TriggeredSend.Add({ Name: "renamed" });',
            errors: [{ messageId: 'nonFunctional' }],
        },
    ],
});

console.log('All ssjs-no-nonfunctional-method tests passed.');

// ═══════════════════════════════════════════════════════════════════════════════
// Handlebars (Marketing Cloud Next) Rule Tests
// ═══════════════════════════════════════════════════════════════════════════════

const hbsTester = new RuleTester({
    languageOptions: { parser: handlebarsParser },
});

// ── H1. hbs-no-unknown-helper ─────────────────────────────────────────────────

hbsTester.run('hbs-no-unknown-helper', hbsNoUnknownHelper, {
    valid: [
        // Known inline helper invocation
        { code: '{{add 1 2}}' },
        { code: '{{uppercase name}}' },
        // Known block helper
        { code: '{{#each items}}{{this}}{{/each}}' },
        { code: '{{#if ready}}yes{{/if}}' },
        // Bare mustache with no args is a data binding, not a helper invocation
        { code: '<p>{{firstName}}</p>' },
        { code: '{{customer.email}}' },
        // Plain HTML content with no Handlebars
        { code: '<p>Hello world</p>' },
        // Known helper as subexpression
        { code: '{{uppercase (concat first last)}}' },
        // Helpers added with MCN API 68 (categories Data, Encryption, HTTP and others)
        { code: '{{md5 emailAddress}}' },
        { code: '{{sha256 emailAddress charset="UTF-16"}}' },
        { code: '{{encodeURIComponent query}}' },
        { code: '{{isNullDefault nickname firstName}}' },
        { code: '{{claimRow object="Coupons" claimCol="IsClaimed" Email=emailAddress}}' },
        { code: '{{#impressionRegion "hero"}}<p>Hi</p>{{/impressionRegion}}' },
        { code: '{{uppercase (guid)}}' },
    ],
    invalid: [
        // Unknown inline helper (with args → invocation)
        {
            code: '{{fooBar 1 2}}',
            errors: [{ messageId: 'unknownHelper', data: { kind: 'helper', name: 'fooBar' } }],
        },
        // Unknown block helper
        {
            code: '{{#fooBlock items}}{{this}}{{/fooBlock}}',
            errors: [
                { messageId: 'unknownHelper', data: { kind: 'block helper', name: 'fooBlock' } },
            ],
        },
        // Unknown helper with a close catalog match → suggestion
        {
            code: '{{addd 1 2}}',
            errors: [
                {
                    messageId: 'unknownHelperSuggest',
                    data: { kind: 'helper', name: 'addd', suggestion: 'add' },
                },
            ],
        },
        // Unknown helper in a subexpression
        {
            code: '{{uppercase (fooBar x)}}',
            errors: [{ messageId: 'unknownHelper', data: { kind: 'helper', name: 'fooBar' } }],
        },
        // Typo of an API 68 helper → suggestion from the new catalog entries
        {
            code: '{{sha265 emailAddress}}',
            errors: [
                {
                    messageId: 'unknownHelperSuggest',
                    data: { kind: 'helper', name: 'sha265', suggestion: 'sha256' },
                },
            ],
        },
        // AMPscript-style name that is not a Handlebars helper
        {
            code: '{{claimRowValue object="Coupons" claimCol="IsClaimed"}}',
            errors: [{ messageId: 'unknownHelper' }],
        },
    ],
});

// ── H2. hbs-helper-arity ──────────────────────────────────────────────────────

hbsTester.run('hbs-helper-arity', hbsHelperArity, {
    valid: [
        // add requires exactly 2 positional args
        { code: '{{add 1 2}}' },
        // concat is variadic (1 required, no upper bound)
        { code: '{{concat a}}' },
        { code: '{{concat a b c d}}' },
        // each block helper with its single collection arg
        { code: '{{#each items}}{{this}}{{/each}}' },
        // Bare mustache binding (no args) — not validated as an invocation
        { code: '{{firstName}}' },
        // Unknown helper — arity rule defers to no-unknown-helper
        { code: '{{fooBar 1 2 3}}' },
        // Named (hash) arguments are never counted as positional arguments
        { code: '{{md5 emailAddress}}' },
        { code: '{{md5 emailAddress charset="UTF-16"}}' },
        { code: '{{base64Encode text characterEncoding="UTF-8"}}' },
        { code: String.raw`{{regExMatch subject "(\\d+)" "1"}}` },
        { code: String.raw`{{regExMatch subject "(\\d+)" "1" ignoreCase=true multiline=true}}` },
        { code: '{{buildRowSetFromXml xml "/a/b" returnEmptyOnError=true}}' },
        { code: '{{buildUrl "https://example.com" utm_source="email" promo="x"}}' },
        // Named-argument-only helpers have no positional arguments at all
        { code: '{{claimRow object="Coupons" claimCol="IsClaimed" Email=emailAddress}}' },
        { code: '{{encode alg="sha256" value=emailAddress}}' },
        { code: '{{#each (query object="Account" type="CRM")}}{{this.Name}}{{/each}}' },
        { code: '{{#each (query object="Orders" type="MO" limit=5)}}{{this.Id}}{{/each}}' },
        // Fixed-arity helpers added with MCN API 68
        { code: '{{datePart orderDate "Y"}}' },
        { code: '{{isNullDefault nickname firstName}}' },
        { code: '{{uppercase (guid)}}' },
        { code: '{{#impressionRegion "hero"}}<p>Hi</p>{{/impressionRegion}}' },
    ],
    invalid: [
        // add with too few args
        {
            code: '{{add 1}}',
            errors: [{ messageId: 'tooFewArgs', data: { name: 'add', min: '2', actual: '1' } }],
        },
        // add with too many args
        {
            code: '{{add 1 2 3}}',
            errors: [{ messageId: 'tooManyArgs', data: { name: 'add', max: '2', actual: '3' } }],
        },
        // concat with zero args as a subexpression (always an invocation; requires at least 1)
        {
            code: '{{uppercase (concat)}}',
            errors: [{ messageId: 'tooFewArgs', data: { name: 'concat', min: '1', actual: '0' } }],
        },
        // md5 needs its text even when a named argument is given
        {
            code: '{{uppercase (md5 charset="UTF-16")}}',
            errors: [{ messageId: 'tooFewArgs', data: { name: 'md5', min: '1', actual: '0' } }],
        },
        // regExMatch requires subject, pattern and group
        {
            code: String.raw`{{regExMatch subject "(\\d+)" ignoreCase=true}}`,
            errors: [
                { messageId: 'tooFewArgs', data: { name: 'regExMatch', min: '3', actual: '2' } },
            ],
        },
        // buildRowSetFromXml requires the xml and the xpath
        {
            code: '{{buildRowSetFromXml xml returnEmptyOnError=true}}',
            errors: [
                {
                    messageId: 'tooFewArgs',
                    data: { name: 'buildRowSetFromXml', min: '2', actual: '1' },
                },
            ],
        },
        // datePart and isNullDefault take exactly two arguments
        {
            code: '{{datePart orderDate}}',
            errors: [
                { messageId: 'tooFewArgs', data: { name: 'datePart', min: '2', actual: '1' } },
            ],
        },
        {
            code: '{{isNullDefault nickname firstName lastName}}',
            errors: [
                {
                    messageId: 'tooManyArgs',
                    data: { name: 'isNullDefault', max: '2', actual: '3' },
                },
            ],
        },
        // guid takes no arguments
        {
            code: '{{guid "x"}}',
            errors: [{ messageId: 'tooManyArgs', data: { name: 'guid', max: '0', actual: '1' } }],
        },
        // impressionRegion block without its name
        {
            code: '{{#impressionRegion}}<p>Hi</p>{{/impressionRegion}}',
            errors: [
                {
                    messageId: 'tooFewArgs',
                    data: { name: 'impressionRegion', min: '1', actual: '0' },
                },
            ],
        },
    ],
});

// ── H3. hbs-no-unknown-binding ────────────────────────────────────────────────

hbsTester.run('hbs-no-unknown-binding', hbsNoUnknownBinding, {
    valid: [
        // Known built-in bindings
        { code: '<p>{!$organization.Address}</p>' },
        { code: '{!$link.EmailAddressOptOutUrl}' },
        { code: '{!$link.PreferenceCenterUrl}' },
        // No binding syntax at all
        { code: '<p>{{firstName}}</p>' },
    ],
    invalid: [
        // Unknown binding with no close match
        {
            code: '<p>{!$foo.Bar}</p>',
            errors: [{ messageId: 'unknownBinding', data: { token: '{!$foo.Bar}' } }],
        },
        // Unknown binding with a close catalog match → suggestion
        {
            code: '{!$organization.Addres}',
            errors: [
                {
                    messageId: 'unknownBindingSuggest',
                    data: {
                        token: '{!$organization.Addres}',
                        suggestion: '{!$organization.Address}',
                    },
                },
            ],
        },
    ],
});

// ── H4. hbs-no-unsupported-construct ──────────────────────────────────────────

hbsTester.run('hbs-no-unsupported-construct', hbsNoUnsupportedConstruct, {
    valid: [
        // Supported helpers and blocks
        { code: '{{add 1 2}}' },
        { code: '{{#each items}}{{this}}{{/each}}' },
        { code: '<p>{{firstName}}</p>' },
    ],
    invalid: [
        // Partial
        {
            code: '{{> myPartial}}',
            errors: [{ messageId: 'partial' }],
        },
        // Partial block
        {
            code: '{{#> layout}}content{{/layout}}',
            errors: [{ messageId: 'partial-block' }],
        },
        // Decorator
        {
            code: '{{* myDecorator}}',
            errors: [{ messageId: 'decorator' }],
        },
        // log helper (handlebars.js-only debugging helper)
        {
            code: '{{log message}}',
            errors: [{ messageId: 'log' }],
        },
    ],
});

// ── H5. hbs-no-mcn-unsupported ────────────────────────────────────────────────

hbsTester.run('hbs-no-mcn-unsupported', hbsNoMcnUnsupported, {
    valid: [
        // No apiVersion → nothing flagged (no null-mcnSince items in the catalog).
        { code: '{{dateAdd d 1}}' },
        // Helper available at the target version (add: mcnSince 65).
        { code: '{{add 1 2}}', options: [{ apiVersion: 65 }] },
        // Helper introduced exactly at the target version (dateAdd: mcnSince 67).
        { code: '{{dateAdd d 1}}', options: [{ apiVersion: 67 }] },
        // Bare binding — not an invocation, not checked.
        { code: '{{firstName}}', options: [{ apiVersion: 65 }] },
        // Unknown helper is handled by hbs-no-unknown-helper, not here.
        { code: '{{totallyUnknownHelper x}}', options: [{ apiVersion: 65 }] },
        // Supported binding at the target version passes.
        { code: '{!$organization.Address}', options: [{ apiVersion: 65 }] },
        // Helpers introduced in 68 pass with no target and when targeting 68.
        { code: '{{md5 emailAddress}}' },
        { code: '{{md5 emailAddress}}', options: [{ apiVersion: 68 }] },
        {
            code: '{{claimRow object="Coupons" claimCol="IsClaimed"}}',
            options: [{ apiVersion: 68 }],
        },
        // query shipped in 67 and stays available when targeting 67.
        {
            code: '{{#each (query object="Account" type="CRM")}}{{this.Name}}{{/each}}',
            options: [{ apiVersion: 67 }],
        },
    ],
    invalid: [
        // dateAdd (mcnSince 67) used while targeting 65.
        {
            code: '{{dateAdd d 1}}',
            options: [{ apiVersion: 65 }],
            errors: [
                {
                    messageId: 'helperTooNew',
                    data: { name: 'dateAdd', since: '67', target: '65' },
                },
            ],
        },
        // lookup (mcnSince 67) as a block-less invocation while targeting 65.
        {
            code: '{{lookup "DE" "key"}}',
            options: [{ apiVersion: 65 }],
            errors: [
                {
                    messageId: 'helperTooNew',
                    data: { name: 'lookup', since: '67', target: '65' },
                },
            ],
        },
        // md5 (mcnSince 68) used while targeting 67.
        {
            code: '{{md5 emailAddress}}',
            options: [{ apiVersion: 67 }],
            errors: [
                { messageId: 'helperTooNew', data: { name: 'md5', since: '68', target: '67' } },
            ],
        },
        // Named-argument-only helper (claimRow, mcnSince 68) while targeting 67.
        {
            code: '{{claimRow object="Coupons" claimCol="IsClaimed"}}',
            options: [{ apiVersion: 67 }],
            errors: [
                {
                    messageId: 'helperTooNew',
                    data: { name: 'claimRow', since: '68', target: '67' },
                },
            ],
        },
        // impressionRegion block (mcnSince 68) while targeting 65.
        {
            code: '{{#impressionRegion "hero"}}<p>Hi</p>{{/impressionRegion}}',
            options: [{ apiVersion: 65 }],
            errors: [
                {
                    messageId: 'helperTooNew',
                    data: { name: 'impressionRegion', since: '68', target: '65' },
                },
            ],
        },
        // Binding (mcnSince 65) too new for an older target.
        {
            code: '{!$organization.Address}',
            options: [{ apiVersion: 40 }],
            errors: [
                {
                    messageId: 'bindingTooNew',
                    data: { token: '{!$organization.Address}', since: '65', target: '40' },
                },
            ],
        },
    ],
});

console.log('All Handlebars (MCN) rule tests passed.');

// ═══════════════════════════════════════════════════════════════════════════════
// Handlebars end-to-end config wiring (processor + .hbs routing)
// ═══════════════════════════════════════════════════════════════════════════════
//
// Verifies the full pipeline: the combined processor extracts {{...}} from HTML
// into a virtual .hbs file, and the -next configs lint it while the classic
// configs leave it alone.

/**
 * Lints an HTML string with a flat config array and returns the messages.
 *
 * @param {Array} config - Flat ESLint config array (e.g. a plugin config).
 * @param {string} html - HTML source containing embedded Handlebars.
 * @returns {Promise.<import('eslint').Linter.LintMessage[]>} Lint messages.
 */
async function lintHtml(config, html) {
    const eslint = new ESLint({
        overrideConfigFile: true,
        overrideConfig: config,
        cwd: process.cwd(),
        warnIgnored: false,
    });
    const results = await eslint.lintText(html, { filePath: 'fixture.html' });
    return results[0]?.messages ?? [];
}

describe('Handlebars config wiring (embedded HTML)', () => {
    // Unknown helper + unsupported construct in one document.
    const html = '<p>{{fooBar 1 2}}</p>\n<p>{{> myPartial}}</p>\n';

    it('embedded-next flags Handlebars issues in HTML', async () => {
        const messages = await lintHtml(sfmcPlugin.configs['embedded-next'], html);
        const ruleIds = messages.map((m) => m.ruleId);
        assert.ok(
            ruleIds.includes('sfmc/hbs-no-unknown-helper'),
            `Expected hbs-no-unknown-helper, got ${JSON.stringify(ruleIds)}`,
        );
        assert.ok(
            ruleIds.includes('sfmc/hbs-no-unsupported-construct'),
            `Expected hbs-no-unsupported-construct, got ${JSON.stringify(ruleIds)}`,
        );
    });

    it('classic embedded config does NOT flag Handlebars in HTML', async () => {
        const messages = await lintHtml(sfmcPlugin.configs.embedded, html);
        const hbsMessages = messages.filter((m) => m.ruleId && m.ruleId.startsWith('sfmc/hbs-'));
        assert.deepEqual(
            hbsMessages.map((m) => m.ruleId),
            [],
            'Classic (non-MCN) config must not emit any hbs-* diagnostics',
        );
    });

    it('plain HTML with no Handlebars produces no hbs diagnostics in -next', async () => {
        const plain = '<p>Hello world</p>';
        const messages = await lintHtml(sfmcPlugin.configs['embedded-next'], plain);
        const hbsMessages = messages.filter((m) => m.ruleId && m.ruleId.startsWith('sfmc/hbs-'));
        assert.deepEqual(hbsMessages, [], 'Plain HTML must not trigger hbs-* rules');
    });
});

/**
 * Lints a standalone Handlebars source string with a flat config array.
 *
 * @param {Array} config - Flat ESLint config array (e.g. a plugin config).
 * @param {string} hbs - Handlebars source (the full file, no HTML wrapper).
 * @returns {Promise.<import('eslint').Linter.LintMessage[]>} Lint messages.
 */
async function lintHbs(config, hbs) {
    const eslint = new ESLint({
        overrideConfigFile: true,
        overrideConfig: config,
        cwd: process.cwd(),
        warnIgnored: false,
    });
    const results = await eslint.lintText(hbs, { filePath: 'fixture.hbs' });
    return results[0]?.messages ?? [];
}

describe('Handlebars config wiring (standalone .hbs)', () => {
    // Unknown helper + unsupported construct in one standalone Handlebars file.
    const hbs = '<p>{{fooBar 1 2}}</p>\n{{> myPartial}}\n';

    it('recommended-next lints standalone .hbs files', async () => {
        const messages = await lintHbs(sfmcPlugin.configs['recommended-next'], hbs);
        const ruleIds = messages.map((m) => m.ruleId);
        assert.ok(
            ruleIds.includes('sfmc/hbs-no-unknown-helper'),
            `Expected hbs-no-unknown-helper, got ${JSON.stringify(ruleIds)}`,
        );
        assert.ok(
            ruleIds.includes('sfmc/hbs-no-unsupported-construct'),
            `Expected hbs-no-unsupported-construct, got ${JSON.stringify(ruleIds)}`,
        );
    });

    it('strict-next lints standalone .hbs files', async () => {
        const messages = await lintHbs(sfmcPlugin.configs['strict-next'], hbs);
        const ruleIds = messages.map((m) => m.ruleId);
        assert.ok(
            ruleIds.includes('sfmc/hbs-no-unknown-helper'),
            `Expected hbs-no-unknown-helper in strict-next, got ${JSON.stringify(ruleIds)}`,
        );
    });

    it('classic recommended config does NOT lint standalone .hbs files', async () => {
        const messages = await lintHbs(sfmcPlugin.configs.recommended, hbs);
        const hbsMessages = messages.filter((m) => m.ruleId && m.ruleId.startsWith('sfmc/hbs-'));
        assert.deepEqual(
            hbsMessages.map((m) => m.ruleId),
            [],
            'Classic (MCE) recommended config must not emit hbs-* diagnostics for .hbs files',
        );
    });

    it('classic strict config does NOT lint standalone .hbs files', async () => {
        const messages = await lintHbs(sfmcPlugin.configs.strict, hbs);
        const hbsMessages = messages.filter((m) => m.ruleId && m.ruleId.startsWith('sfmc/hbs-'));
        assert.deepEqual(
            hbsMessages.map((m) => m.ruleId),
            [],
            'Classic (MCE) strict config must not emit hbs-* diagnostics for .hbs files',
        );
    });
});

console.log('All Handlebars config-wiring tests passed.');

// ═══════════════════════════════════════════════════════════════════════════════
// MSO / Outlook email config wiring (processor delegation + mso/* routing)
// ═══════════════════════════════════════════════════════════════════════════════
//
// Verifies that the combined sfmc processor delegates MSO extraction to
// eslint-plugin-mso-email and that the re-exported mso/* rule-configs fire
// through the embedded/strict configs — without a second processor and without
// a processor conflict.

describe('Browser script config wiring (embedded HTML)', () => {
    it('lints HTML with only a browser script clean', async () => {
        const messages = await lintHtml(
            sfmcPlugin.configs.embedded,
            '<style>a{}</style><script>var a = 1;</script>',
        );
        assert.deepEqual(messages, []);
    });

    it('parses browser scripts as modern JavaScript with browser globals', async () => {
        const html = [
            '<script runat="server">Platform.Load("core", "1.1.5"); var s = 1;</script>',
            '<script>',
            'const show = () => document.querySelector(".x")?.remove();',
            'show();',
            '</script>',
        ].join('\n');
        const messages = await lintHtml(
            [
                ...sfmcPlugin.configs.embedded,
                { files: ['**/*.mjs'], rules: { 'no-undef': 'error' } },
            ],
            html,
        );
        assert.deepEqual(messages, []);
    });

    it('reports a parsing error at the right place in a browser script', async () => {
        const messages = await lintHtml(
            sfmcPlugin.configs.embedded,
            '<p>x</p>\n  <script>var a = ;</script>',
        );
        assert.equal(messages.length, 1);
        assert.ok(messages[0].fatal);
        assert.equal(messages[0].line, 2);
        assert.equal(messages[0].column, 19);
    });

    it('keeps SSJS rules and ES5 parsing off browser scripts', async () => {
        const messages = await lintHtml(
            sfmcPlugin.configs.strict,
            '<script>let a = 1; Platform.Function.Lookup("a", "b", "c", "d");</script>',
        );
        assert.deepEqual(
            messages.map((m) => m.ruleId),
            [],
        );
    });
});

describe('MSO config wiring (embedded HTML)', () => {
    // An invalid MSO condition ("mos" typo) plus a layout table missing
    // role="presentation" — one conditional-rule error and one document-rule warning.
    const html = ['<!--[if mos]>', '<table><tr><td>x</td></tr></table>', '<![endif]-->'].join('\n');

    it('strict flags the invalid MSO condition (mso/valid-mso-condition)', async () => {
        const messages = await lintHtml(sfmcPlugin.configs.strict, html);
        const ruleIds = messages.map((m) => m.ruleId);
        assert.ok(
            ruleIds.includes('mso/valid-mso-condition'),
            `Expected mso/valid-mso-condition, got ${JSON.stringify(ruleIds)}`,
        );
    });

    it('strict flags the layout table missing role (mso/table-presentation-role)', async () => {
        const messages = await lintHtml(sfmcPlugin.configs.strict, html);
        const ruleIds = messages.map((m) => m.ruleId);
        assert.ok(
            ruleIds.includes('mso/table-presentation-role'),
            `Expected mso/table-presentation-role, got ${JSON.stringify(ruleIds)}`,
        );
    });

    it('embedded also flags MSO issues in HTML', async () => {
        const messages = await lintHtml(sfmcPlugin.configs.embedded, html);
        const ruleIds = messages.map((m) => m.ruleId);
        assert.ok(
            ruleIds.includes('mso/valid-mso-condition'),
            `Expected mso/valid-mso-condition in embedded, got ${JSON.stringify(ruleIds)}`,
        );
    });

    it('retains MSO diagnostics with unscoped jsdoc/check-access without crashing', async () => {
        const messages = await lintHtml(
            [
                { plugins: { jsdoc }, rules: { 'jsdoc/check-access': 'error' } },
                ...sfmcPlugin.configs.embedded,
            ],
            html,
        );
        assert.ok(
            messages.every((message) => !message.fatal),
            'No fatal parser diagnostics',
        );
        const ruleIds = messages.map((message) => message.ruleId);
        assert.ok(ruleIds.includes('mso/valid-mso-condition'));
        assert.ok(ruleIds.includes('mso/table-presentation-role'));
    });

    it('does not emit an MSO document block for plain HTML without MSO markup', () => {
        // The sfmc processor only delegates to MSO when MSO markup is present, so a
        // plain table (no conditional comment) must NOT be extracted as an MSO block.
        const plain = '<table><tr><td>x</td></tr></table>';
        const result = preprocess(plain, 'plain.html');
        const msoBlocks = result.filter(
            (b) => b.filename && (b.filename.endsWith('.mso') || b.filename.endsWith('.msohtml')),
        );
        assert.deepEqual(msoBlocks, [], 'No MSO blocks should be emitted without MSO markup');
    });

    it('delegates MSO extraction when MSO markup is present', () => {
        const withMso = '<!--[if mso]>\n<p>x</p>\n<![endif]-->';
        const result = preprocess(withMso, 'mso.html');
        const msoBlocks = result.filter(
            (b) => b.filename && (b.filename.endsWith('.mso') || b.filename.endsWith('.msohtml')),
        );
        assert.ok(msoBlocks.length > 0, 'MSO blocks should be appended when MSO markup is present');
    });
});

console.log('All MSO config-wiring tests passed.');

// ═══════════════════════════════════════════════════════════════════════════════
// Optional eslint-plugin-unicorn override configs (unicorn-ssjs*)
// ═══════════════════════════════════════════════════════════════════════════════
//
// These are plain rules objects with NO `plugins` key: they only resolve when the
// consumer has already loaded eslint-plugin-unicorn (which registers the `unicorn`
// plugin) earlier in the flat-config array. Assert their shape here.

describe('unicorn-ssjs override configs', () => {
    it('exposes unicorn-ssjs and unicorn-ssjs-embedded configs', () => {
        assert.ok(sfmcPlugin.configs['unicorn-ssjs'], 'unicorn-ssjs config must exist');
        assert.ok(
            sfmcPlugin.configs['unicorn-ssjs-embedded'],
            'unicorn-ssjs-embedded config must exist',
        );
    });

    it('registers NO plugins (relies on the user loading unicorn)', () => {
        assert.equal(
            sfmcPlugin.configs['unicorn-ssjs'].plugins,
            undefined,
            'unicorn-ssjs must not register any plugin',
        );
        assert.equal(
            sfmcPlugin.configs['unicorn-ssjs-embedded'].plugins,
            undefined,
            'unicorn-ssjs-embedded must not register any plugin',
        );
    });

    it('targets SSJS files and embedded SSJS respectively', () => {
        assert.deepEqual(sfmcPlugin.configs['unicorn-ssjs'].files, ['**/*.ssjs']);
        assert.deepEqual(sfmcPlugin.configs['unicorn-ssjs-embedded'].files, ['**/*.html/*.js']);
    });

    it('turns every override rule OFF and only touches unicorn/* rules', () => {
        const rules = sfmcPlugin.configs['unicorn-ssjs'].rules;
        const ruleNames = Object.keys(rules);
        assert.equal(
            ruleNames.length,
            88,
            'Unicorn 76 + 80 audits: 88 SSJS policy exclusions (union)',
        );
        assert.equal(Array.isArray(sfmcPlugin.configs['unicorn-ssjs']), false);
        assert.equal(Array.isArray(sfmcPlugin.configs['unicorn-ssjs-embedded']), false);
        for (const name of ruleNames) {
            assert.ok(
                name.startsWith('unicorn/'),
                `Only unicorn/* rules may be overridden, found ${name}`,
            );
            assert.equal(rules[name], 'off', `${name} must be set to 'off'`);
        }
    });

    it('both configs override the identical rule set', () => {
        assert.deepEqual(
            Object.keys(sfmcPlugin.configs['unicorn-ssjs'].rules).toSorted((a, b) =>
                a.localeCompare(b),
            ),
            Object.keys(sfmcPlugin.configs['unicorn-ssjs-embedded'].rules).toSorted((a, b) =>
                a.localeCompare(b),
            ),
        );
    });

    it('overrides only rules that unicorn still recommends, and classifies every recommended rule', async () => {
        const unicorn = (await import('eslint-plugin-unicorn')).default;
        const recommended = Object.entries(unicorn.configs.recommended.rules ?? {})
            .filter(([name, level]) => {
                const severity = Array.isArray(level) ? level[0] : level;
                return name.startsWith('unicorn/') && severity !== 'off' && severity !== 0;
            })
            .map(([name]) => name);

        const overridden = Object.keys(sfmcPlugin.configs['unicorn-ssjs'].rules);
        const stale = overridden.filter((name) => !recommended.includes(name));
        assert.deepEqual(
            stale,
            [],
            `Override list contains rules unicorn no longer recommends: ${stale.join(', ')}`,
        );

        // docs/unicorn-compatibility.md must classify every recommended rule, so a
        // newly added unicorn rule cannot silently reach SSJS unaudited.
        const document = readFileSync(
            new URL('../docs/unicorn-compatibility.md', import.meta.url),
            'utf8',
        );
        const disabledSection = document.split('## Section 2', 2)[1].split('## Section 3', 1)[0];
        const activeSection = document
            .split('<!-- BEGIN ACTIVE-LIST -->', 2)[1]
            .split('<!-- END ACTIVE-LIST -->', 1)[0];
        const documentedDisabled = Array.from(
            disabledSection.matchAll(/^\| \[`([^`]+)`\]/gm),
            (match) => `unicorn/${match[1]}`,
        );
        const documentedActive = Array.from(
            activeSection.matchAll(/^- \[([^\]]+)\]/gm),
            (match) => `unicorn/${match[1]}`,
        );
        assert.deepEqual(
            documentedDisabled.toSorted((a, b) => a.localeCompare(b)),
            overridden.toSorted((a, b) => a.localeCompare(b)),
        );
        assert.equal(new Set(documentedDisabled).size, documentedDisabled.length);
        assert.equal(new Set(documentedActive).size, documentedActive.length);
        assert.deepEqual(
            documentedActive.filter((name) => documentedDisabled.includes(name)),
            [],
        );
        assert.deepEqual(
            documentedActive.toSorted((a, b) => a.localeCompare(b)),
            recommended
                .filter((name) => !overridden.includes(name))
                .toSorted((a, b) => a.localeCompare(b)),
        );
        assert.equal(documentedActive.length, recommended.length - overridden.length);
        assert.equal(recommended.length, 340);
        const unclassified = recommended.filter(
            (name) => !documentedDisabled.includes(name) && !documentedActive.includes(name),
        );
        assert.deepEqual(
            unclassified,
            [],
            `docs/unicorn-compatibility.md does not classify: ${unclassified.join(', ')}`,
        );
    });
});

describe('Unicorn array mutation compatibility integration', () => {
    const code =
        'function reorder() { var values = [3, 1, 2]; var sorted = [2, 1].sort(); values.splice(1, 1, 4); return values.length + sorted.length; } reorder();';
    const targets = [
        'unicorn/no-array-sort',
        'unicorn/no-array-splice',
        'unicorn/require-array-sort-compare',
    ];

    for (const embedded of [false, true]) {
        const filePath = embedded ? 'mutation.html' : 'mutation.ssjs';
        const source = embedded ? '<script runat="server">' + code + '</script>' : code;

        it(`blocks unavailable suggestions and fixes in ${filePath}`, async () => {
            const unicorn = (await import('eslint-plugin-unicorn')).default;
            const base = [
                unicorn.configs.recommended,
                ...sfmcPlugin.configs.recommended,
                ...sfmcPlugin.configs.embedded,
            ];
            const unsafe = new ESLint({ overrideConfigFile: true, overrideConfig: base });
            const [before] = await unsafe.lintText(source, { filePath });
            assert.equal(before.fatalErrorCount, 0);
            for (const ruleId of targets) {
                const diagnostic = before.messages.find((message) => message.ruleId === ruleId);
                assert.ok(diagnostic, `${ruleId} must reproduce under ES5 parsing`);
                assert.equal(
                    diagnostic.fix,
                    undefined,
                    'Unicorn uses suggestions, not automatic fixes',
                );
                const replacement = ruleId.endsWith('compare')
                    ? '=>'
                    : ruleId.endsWith('sort')
                      ? 'toSorted'
                      : 'toSpliced';
                // ESLint strips suggestions for the HTML processor (supportsAutofix: false).
                // Standalone coverage above proves the underlying ES5 rule suggestions.
                if (embedded) {
                    assert.equal(diagnostic.suggestions, undefined);
                } else {
                    assert.ok(
                        diagnostic.suggestions.some(({ fix }) => fix.text.includes(replacement)),
                    );
                }
                const suggestions = diagnostic.suggestions ?? [];
                for (const { fix } of suggestions) {
                    const suggested =
                        source.slice(0, fix.range[0]) + fix.text + source.slice(fix.range[1]);
                    assert.ok(suggested.includes(replacement));
                    if (!embedded) {
                        continue;
                    }

                    assert.ok(suggested.startsWith('<script runat="server">'));
                    assert.ok(suggested.endsWith('</script>'));
                }
            }
            const safeConfig = [
                ...base,
                sfmcPlugin.configs['unicorn-ssjs'],
                sfmcPlugin.configs['unicorn-ssjs-embedded'],
            ];
            for (const fix of [false, true]) {
                const safe = new ESLint({
                    overrideConfigFile: true,
                    overrideConfig: safeConfig,
                    fix,
                });
                const [after] = await safe.lintText(source, { filePath });
                assert.equal(after.fatalErrorCount, 0);
                assert.ok(after.messages.every((message) => !targets.includes(message.ruleId)));
                assert.doesNotMatch(after.output ?? source, /toSorted|toSpliced/);
                assert.match(after.output ?? source, /\.sort\(/);
                assert.match(after.output ?? source, /\.splice\(/);
            }
        });
    }

    it('preserves both suggestions for modern JavaScript', async () => {
        const unicorn = (await import('eslint-plugin-unicorn')).default;
        const eslint = new ESLint({
            overrideConfigFile: true,
            overrideConfig: [
                unicorn.configs.recommended,
                ...sfmcPlugin.configs.recommended,
                ...sfmcPlugin.configs.embedded,
                sfmcPlugin.configs['unicorn-ssjs'],
                sfmcPlugin.configs['unicorn-ssjs-embedded'],
            ],
        });
        for (const filePath of ['browser.js', 'hook.mjs']) {
            const [result] = await eslint.lintText(code, { filePath });
            assert.equal(result.fatalErrorCount, 0);
            for (const ruleId of targets) {
                assert.ok(
                    result.messages.find((message) => message.ruleId === ruleId)?.suggestions
                        .length,
                );
            }
        }
    });
});

describe('Documented Unicorn language isolation', () => {
    it('preserves the complete preset without applying JS visitors to custom ASTs', async () => {
        const unicorn = (await import('eslint-plugin-unicorn')).default;
        const eslint = new ESLint({
            overrideConfigFile: true,
            overrideConfig: [
                {
                    ...unicorn.configs.recommended,
                    files: ['**/*.{js,mjs,cjs,ssjs}'],
                    languageOptions: {
                        ...unicorn.configs.recommended.languageOptions,
                        globals: {},
                    },
                },
                ...sfmcPlugin.configs.recommended,
                ...sfmcPlugin.configs.embedded,
                sfmcPlugin.configs['unicorn-ssjs'],
                sfmcPlugin.configs['unicorn-ssjs-embedded'],
            ],
        });
        for (const [filePath, source] of [
            ['content.amp', '%%[ var @value set @value = "hello" ]%%'],
            [
                'content.html',
                '<!--[if mso]><table></table><![endif]-->%%[ var @value set @value = "hello" ]%%{{FirstName}}<script runat="server">var value = 1; Write(value);</script>',
            ],
        ]) {
            const [result] = await eslint.lintText(source, { filePath });
            assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
            assert.ok(result.messages.every(({ ruleId }) => !ruleId?.startsWith('unicorn/')));
        }
        for (const filePath of ['client.js', 'hook.mjs', 'hook.cjs']) {
            const config = await eslint.calculateConfigForFile(filePath);
            assert.equal(config.rules['unicorn/require-array-sort-compare'][0], 2);
        }
        for (const filePath of ['script.ssjs', 'content.html/0.js']) {
            const config = await eslint.calculateConfigForFile(filePath);
            assert.equal(config.languageOptions.globals.Promise, undefined);
            assert.equal(config.languageOptions.globals.Platform, 'readonly');
        }
    });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Columns of findings in embedded code
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Lints a document and cuts out what each finding of one rule marks.
 *
 * @param {string} code - Document to lint.
 * @param {string} ruleId - Rule to look at.
 * @param {string} [filePath] - Name of the document.
 * @param {object[]} [extra] - Config entries to add.
 * @returns {Promise.<string[]>} Marked text, each with its `line:column`.
 */
async function marked(code, ruleId, filePath = 'page.html', extra = []) {
    const eslint = new ESLint({
        overrideConfigFile: true,
        overrideConfig: [
            ...sfmcPlugin.configs.recommended,
            ...sfmcPlugin.configs.embedded,
            ...extra,
        ],
    });
    const [{ messages }] = await eslint.lintText(code, { filePath });
    const lines = code.replace(/^\u{FEFF}/u, '').split(/\r?\n/);
    return messages
        .filter((m) => m.ruleId === ruleId)
        .map((m) => {
            assert.equal(m.endLine, m.line);
            const text = lines[m.line - 1].slice(m.column - 1, m.endColumn - 1);
            return `${m.line}:${m.column} ${text}`;
        });
}

describe('ssjs-no-unavailable-method severity', () => {
    for (const config of ['recommended', 'strict']) {
        it(`is an error in ${config}`, () => {
            const severities = sfmcPlugin.configs[config]
                .map((entry) => entry.rules?.['sfmc/ssjs-no-unavailable-method'])
                .filter(Boolean);
            assert.ok(severities.length > 0);
            assert.ok(severities.every((severity) => severity === 'error'));
        });
    }
});

describe('findings in embedded code mark the right characters', () => {
    const AMP = 'sfmc/amp-no-unknown-function';
    const ARITY = 'sfmc/amp-function-arity';
    const SSJS = 'sfmc/ssjs-no-unavailable-method';

    for (const [name, code, ruleId, expected] of [
        [
            'an inline expression',
            '<h1>Hi</h1>\n<p>Hello %%=ProperCse(firstname)=%%,</p>',
            AMP,
            ['2:13 ProperCse'],
        ],
        ['the first column', '%%=Foo(a)=%%', AMP, ['1:4 Foo']],
        [
            'several inline expressions on one line',
            '<p>%%=Foo(a)=%% and %%=Bar(b)=%%</p>',
            AMP,
            ['1:7 Foo', '1:24 Bar'],
        ],
        [
            'a rule that marks the whole call',
            '<p>Hi %%=Lookup("a", "b", c)=%%</p>',
            ARITY,
            ['1:10 Lookup("a", "b", c)'],
        ],
        ['a block on one line', '<b>x</b> %%[ set @a = Foo(b) ]%%', AMP, ['1:23 Foo']],
        [
            'the first and a later line of a block',
            '<p> %%[ set @a = Foo(b)\n  set @c = Bar(d)\n]%%',
            AMP,
            ['1:18 Foo', '2:12 Bar'],
        ],
        [
            'an AMPscript script tag',
            '<p> <script runat="server" language="ampscript">set @a = Foo(b)</script>',
            AMP,
            ['1:58 Foo'],
        ],
        [
            'the first and a later line of server-side JavaScript',
            '<p>\n  <script runat="server">a.forEach(b);\na.map(b);</script>',
            SSJS,
            ['2:28 forEach', '3:3 map'],
        ],
        ['Windows line breaks', '<p>\r\n<p> %%=Foo(a)=%%', AMP, ['2:8 Foo']],
        ['a byte-order mark', '\u{FEFF}<p> %%=Foo(a)=%%', AMP, ['1:8 Foo']],
    ]) {
        it(name, async () => {
            assert.deepEqual(await marked(code, ruleId), expected);
        });
    }

    it('only calls without a polyfill in the same or an earlier block', async () => {
        const call = '<script runat="server">a.map(b);</script>\n';
        const polyfill = '<script runat="server">Array.prototype.map = function () {};</script>\n';
        assert.deepEqual(await marked(polyfill + call, SSJS), []);
        assert.deepEqual(await marked(call + polyfill, SSJS), ['1:26 map']);
        assert.deepEqual(await marked(call, SSJS), ['1:26 map']);
    });

    it('an .amp file', async () => {
        const code = '<p>Hello %%=ProperCse(firstname)=%%,</p>';
        assert.deepEqual(await marked(code, AMP, 'page.amp'), ['1:13 ProperCse']);
    });

    it('a document that also has browser JavaScript and Handlebars', async () => {
        const code = '<p>%%=Foo(a)=%% <script>debugger;</script> {{bar baz}}';
        const extra = [
            { files: ['**/*.mjs'], rules: { 'no-debugger': 'error' } },
            { files: ['**/*.html/*.hbs'], rules: { 'sfmc/hbs-no-unknown-helper': 'error' } },
        ];
        assert.deepEqual(await marked(code, AMP, 'page.html', extra), ['1:7 Foo']);
        assert.deepEqual(await marked(code, 'no-debugger', 'page.html', extra), ['1:25 debugger;']);
        assert.deepEqual(await marked(code, 'sfmc/hbs-no-unknown-helper', 'page.html', extra), [
            '1:44 {{bar baz}}',
        ]);
    });

    it('a syntax error, which has no end', () => {
        const html = '<p> <script runat="server">var a = ;</script>';
        for (const [cut, restore] of [
            [preprocess, postprocess],
            [ssjsPreprocess, ssjsPostprocess],
        ]) {
            cut(html, 'page.html');
            assert.deepEqual(restore([[{ line: 1, column: 9 }]], 'page.html'), [
                { line: 1, column: 36 },
            ]);
        }
    });

    it('the AMPscript-only processor', () => {
        ampscriptPreprocess('<p>%%=Foo(a)=%% %%[ x ]%%', 'page.html');
        const found = { line: 1, column: 4, endLine: 1, endColumn: 7 };
        assert.deepEqual(ampscriptPostprocess([[found], [found]], 'page.html'), [
            { line: 1, column: 7, endLine: 1, endColumn: 10 },
            { line: 1, column: 20, endLine: 1, endColumn: 23 },
        ]);
    });
});

console.log('All unicorn-ssjs override-config tests passed.');
