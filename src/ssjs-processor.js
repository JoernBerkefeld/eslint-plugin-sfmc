/**
 * ESLint processor that extracts SSJS blocks from HTML/AMPscript files.
 *
 * Detects <script runat="server"> blocks (without language="ampscript")
 * and returns them as JavaScript code blocks for ESLint to lint.
 * Lines and columns are preserved so ESLint reports errors at correct locations.
 */

import { rememberBlockStarts, restoreColumns } from './block-columns.js';
import { forgetDefinitions, resetDefinitions } from './file-definitions.js';

const SCRIPT_OPEN_RE =
    /<script\b(?=[^>]*(?<![\w-])runat\s*=\s*['"]server['"])(?![^>]*\blanguage\s*=\s*['"]ampscript['"])[^>]*>/gi;
const SCRIPT_CLOSE_RE = /<\/script\s*>/gi;

export function preprocess(text, filename) {
    const blocks = [];
    const blockStarts = [];
    let match;

    SCRIPT_OPEN_RE.lastIndex = 0;
    while ((match = SCRIPT_OPEN_RE.exec(text)) !== null) {
        const openEnd = match.index + match[0].length;

        SCRIPT_CLOSE_RE.lastIndex = openEnd;
        const closeMatch = SCRIPT_CLOSE_RE.exec(text);
        if (!closeMatch) {
            break;
        }

        const jsCode = text.slice(openEnd, closeMatch.index);

        const linesBefore = text.slice(0, openEnd).split('\n');
        const startLine = linesBefore.length - 1;
        const padding = '\n'.repeat(startLine);

        blockStarts[blocks.length] = openEnd;
        blocks.push({
            text: padding + jsCode,
            filename: `${filename}/ssjs-block-${blocks.length}.js`,
        });
    }

    rememberBlockStarts(filename, text, blockStarts);
    resetDefinitions(filename);
    return blocks;
}

export function postprocess(messages, filename) {
    forgetDefinitions(filename);
    return restoreColumns(messages, filename);
}

export default { preprocess, postprocess, supportsAutofix: false };
