/**
 * ESLint processor that extracts AMPscript regions from HTML files.
 *
 * Detects:
 *   1. %%[ ... ]%% blocks (with nesting support)
 *   2. %%= ... =%% inline expressions
 *   3. <script runat="server" language="ampscript"> ... </script> tags
 *
 * Returns extracted regions as virtual .amp files for the AMPscript parser.
 * Lines and columns are preserved so ESLint reports errors at correct locations.
 */

import { matchPersonalizationString } from 'ampscript-parser';
import { rememberBlockStarts, restoreColumns } from './block-columns.js';

const SCRIPT_OPEN_RE =
    /^<script\b(?=[^>]*\brunat\s*=\s*['"]server['"])(?=[^>]*\blanguage\s*=\s*['"]ampscript['"])[^>]*>/i;
const SCRIPT_CLOSE_G = /<\/script\s*>/gi;

function countNewlinesBefore(text, pos) {
    let count = 0;
    for (let index = 0; index < pos; index++) {
        if (text[index] === '\n') {
            count++;
        }
    }
    return count;
}

/**
 * Scans forward for the closing `=%%` of an inline AMPscript expression.
 *
 * @param {string} text - Full document text.
 * @param {number} from - Index to start scanning from (just past the opening `%%=`).
 * @returns {number} Index just past the closing `=%%`, or -1 when not found.
 */
function findInlineExpressionEnd(text, from) {
    for (let index = from; index < text.length; index++) {
        if (text[index] === '=' && text[index + 1] === '%' && text[index + 2] === '%') {
            return index + 3;
        }
    }
    return -1;
}

export function preprocess(text, filename) {
    const blocks = [];
    const blockStarts = [];
    let index = 0;

    while (index < text.length) {
        // <script runat="server" language="ampscript"> ... </script>
        if (text[index] === '<') {
            const openMatch = SCRIPT_OPEN_RE.exec(text.slice(index));
            if (openMatch) {
                const openTagEnd = index + openMatch[0].length;

                SCRIPT_CLOSE_G.lastIndex = openTagEnd;
                const closeMatch = SCRIPT_CLOSE_G.exec(text);
                if (closeMatch) {
                    const blockEnd = closeMatch.index + closeMatch[0].length;
                    const fullBlock = text.slice(index, blockEnd);
                    const padding = '\n'.repeat(countNewlinesBefore(text, index));

                    blockStarts[blocks.length] = index;
                    blocks.push({
                        text: padding + fullBlock,
                        filename: `${filename}/ampscript-block-${blocks.length}.amp`,
                    });

                    index = blockEnd;
                    continue;
                }
            }
        }

        // %%[ ... ]%%
        if (text[index] === '%' && text[index + 1] === '%' && text[index + 2] === '[') {
            const blockStart = index;
            index += 3;
            let depth = 1;

            while (index < text.length && depth > 0) {
                if (text[index] === '%' && text[index + 1] === '%' && text[index + 2] === '[') {
                    depth++;
                    index += 3;
                } else if (
                    text[index] === ']' &&
                    text[index + 1] === '%' &&
                    text[index + 2] === '%'
                ) {
                    depth--;
                    index += 3;
                } else {
                    index++;
                }
            }

            if (depth !== 0) {
                continue;
            }

            const fullBlock = text.slice(blockStart, index);
            const padding = '\n'.repeat(countNewlinesBefore(text, blockStart));

            blockStarts[blocks.length] = blockStart;
            blocks.push({
                text: padding + fullBlock,
                filename: `${filename}/ampscript-block-${blocks.length}.amp`,
            });
            continue;
        }

        // %%= ... =%%
        if (text[index] === '%' && text[index + 1] === '%' && text[index + 2] === '=') {
            const expressionStart = index;
            const expressionEnd = findInlineExpressionEnd(text, index + 3);
            if (expressionEnd === -1) {
                // Unclosed opener: step past it, otherwise the scan never advances.
                index += 3;
                continue;
            }
            index = expressionEnd;

            // Wrap in %%[ ]%% so the AMPscript parser receives valid block syntax.
            // %%[ is 3 chars, same as %%= — column offsets for inner code are preserved.
            const innerCode = text.slice(expressionStart + 3, index - 3);
            const wrappedBlock = `%%[${innerCode}]%%`;
            const padding = '\n'.repeat(countNewlinesBefore(text, expressionStart));

            blockStarts[blocks.length] = expressionStart;
            blocks.push({
                text: padding + wrappedBlock,
                filename: `${filename}/ampscript-block-${blocks.length}.amp`,
            });
            continue;
        }

        // %%name%% personalisation string: plain text. Skip it whole so its
        // closing %% is never read as the start of a %%[ / %%= delimiter.
        if (text[index] === '%' && text[index + 1] === '%') {
            const personalizationEnd = matchPersonalizationString(text, index);
            if (personalizationEnd !== -1) {
                index = personalizationEnd;
                continue;
            }
        }

        index++;
    }

    rememberBlockStarts(filename, text, blockStarts);
    return blocks;
}

export function postprocess(messages, filename) {
    return restoreColumns(messages, filename);
}

export default { preprocess, postprocess, supportsAutofix: false };
