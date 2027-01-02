/**
 * Server-side script blocks of one page share their global scope and run from top to
 * bottom, but ESLint checks every block as a file of its own. This keeps the methods
 * that earlier blocks of the page defined, so that later blocks can see them.
 */

const definitionsByFile = new Map();

/**
 * Starts a new check of a page. Called by the processors before its blocks are checked.
 *
 * @param {string} filename - Path of the page.
 */
export function resetDefinitions(filename) {
    definitionsByFile.set(filename, new Set());
}

/**
 * Forgets a page once all of its blocks are checked.
 *
 * @param {string} filename - Path of the page.
 */
export function forgetDefinitions(filename) {
    definitionsByFile.delete(filename);
}

/**
 * Set to record definitions in: shared for the blocks of a page, new for any other file.
 *
 * @param {object} context - ESLint rule context.
 * @returns {Set.<string>} names of the defined methods
 */
export function getDefinitions(context) {
    const isBlock = context.filename !== context.physicalFilename;
    return (isBlock && definitionsByFile.get(context.physicalFilename)) || new Set();
}
