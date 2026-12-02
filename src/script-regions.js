/**
 * Finds and classifies `<script>` elements in an HTML document.
 *
 * Mirrors `getScriptRegions` / `classifyScript` in sfmc-language-lsp
 * (`src/utils/regions.ts`), so the ESLint plugin and the VS Code extension
 * agree on which scripts are AMPscript, SSJS, browser JavaScript or not
 * JavaScript at all.
 */

const JAVASCRIPT_MIME_TYPES = new Set([
    'application/ecmascript',
    'application/javascript',
    'application/x-ecmascript',
    'application/x-javascript',
    'text/ecmascript',
    'text/javascript',
    'text/javascript1.0',
    'text/javascript1.1',
    'text/javascript1.2',
    'text/javascript1.3',
    'text/javascript1.4',
    'text/javascript1.5',
    'text/jscript',
    'text/livescript',
    'text/x-ecmascript',
    'text/x-javascript',
]);

const RAW_TEXT_ELEMENTS = new Set([
    'script',
    'style',
    'textarea',
    'title',
    'xmp',
    'iframe',
    'noembed',
    'noframes',
]);

/**
 * @param {Record<string, string>} attributes - Lowercase attribute names.
 * @returns {'ampscript' | 'ssjs' | 'browser-classic' | 'browser-module' | 'non-js'} Kind.
 */
function classifyScript(attributes) {
    const language = (attributes.language ?? '').trim().toLowerCase();
    if (language === 'ampscript') {
        return 'ampscript';
    }
    const type = (attributes.type ?? '').trim().toLowerCase();
    const isServer = (attributes.runat ?? '').trim().toLowerCase() === 'server';
    if (type === 'module') {
        return isServer ? 'non-js' : 'browser-module';
    }
    // An explicit type wins over the obsolete language attribute.
    const isJavascript = Object.hasOwn(attributes, 'type')
        ? !type || JAVASCRIPT_MIME_TYPES.has(type)
        : !language || JAVASCRIPT_MIME_TYPES.has(`text/${language}`);
    if (!isJavascript) {
        return 'non-js';
    }
    return isServer ? 'ssjs' : 'browser-classic';
}

/**
 * @param {string} text - Full document.
 * @param {number} start - Index inside the opening tag, after its name.
 * @returns {number} Index just past the closing `>`, or -1.
 */
function findTagEnd(text, start) {
    let quote = '';
    for (let index = start; index < text.length; index++) {
        const char = text[index];
        if (quote) {
            if (char === quote) {
                quote = '';
            }
        } else if (char === '"' || char === "'") {
            quote = char;
        } else if (char === '>') {
            return index + 1;
        }
    }
    return -1;
}

/**
 * @param {string} text - Attribute part of an opening tag.
 * @returns {Record<string, string>} Lowercase names, original values; first duplicate wins.
 */
function parseScriptAttributes(text) {
    const attributes = Object.create(null);
    const pattern = /([^\s/=>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    let match;
    while ((match = pattern.exec(text)) !== null) {
        const name = match[1].toLowerCase();
        if (!Object.hasOwn(attributes, name)) {
            attributes[name] = match[2] ?? match[3] ?? match[4] ?? '';
        }
    }
    return attributes;
}

/**
 * Lists the `<script>` elements of a document in order. HTML comments and
 * quoted attribute values are skipped; an unfinished body runs to the end of
 * the document.
 *
 * @param {string} text - Full document.
 * @returns {{ kind: string, bodyStart: number, bodyEnd: number }[]} Script regions.
 */
export function getScriptRegions(text) {
    const regions = [];
    const tagPattern = /^<\/?([a-z][\w:-]*)(?=[\t\n\f\r />])/i;
    let offset = 0;
    while (offset < text.length) {
        const tagStart = text.indexOf('<', offset);
        if (tagStart === -1) {
            break;
        }
        if (text.startsWith('<!--', tagStart)) {
            const commentEnd = text.indexOf('-->', tagStart + 4);
            offset = commentEnd === -1 ? text.length : commentEnd + 3;
            continue;
        }
        const match = tagPattern.exec(text.slice(tagStart));
        if (!match) {
            offset = tagStart + 1;
            continue;
        }
        const tagEnd = findTagEnd(text, tagStart + match[0].length);
        if (tagEnd === -1) {
            break;
        }
        offset = tagEnd;
        if (text[tagStart + 1] === '/') {
            continue;
        }
        const name = match[1].toLowerCase();
        if (name === 'plaintext') {
            break;
        }
        if (!RAW_TEXT_ELEMENTS.has(name)) {
            continue;
        }
        const closePattern = new RegExp(String.raw`</${name}(?=[\t\n\f\r />])[^>]*>`, 'gi');
        closePattern.lastIndex = tagEnd;
        const close = closePattern.exec(text);
        const bodyEnd = close?.index ?? text.length;
        offset = close ? close.index + close[0].length : text.length;
        if (name !== 'script') {
            continue;
        }
        const attributes = parseScriptAttributes(
            text.slice(tagStart + match[0].length, tagEnd - 1),
        );
        regions.push({ kind: classifyScript(attributes), bodyStart: tagEnd, bodyEnd });
    }
    return regions;
}
