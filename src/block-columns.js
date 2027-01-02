/**
 * Keeps the columns of findings right for code that is cut out of an HTML file.
 *
 * The processors pad an extracted block with line breaks, so its lines match the
 * HTML file. Its first line starts at column 1 though, while the code may start
 * anywhere on that line: `<p>Hello %%=ProperCase(name)=%%</p>`. Spaces as padding
 * would change what whitespace rules see, so the columns are corrected afterwards.
 */

/**
Start of the extracted blocks per file, kept between preprocess and postprocess.
 */
const startsByFile = new Map();

/**
 * Finds the line and column of an offset.
 *
 * @param {string} text - Full document text.
 * @param {number} offset - Index in the document.
 * @returns {{ line: number, column: number }} 1-based line, 0-based column.
 */
function locate(text, offset) {
    const before = text.slice(0, offset).split('\n');
    const lastLine = before.at(-1);
    // ESLint does not count a byte-order mark as a column
    const column = lastLine.startsWith('\u{FEFF}') ? lastLine.length - 1 : lastLine.length;
    return { line: before.length, column };
}

/**
 * Remembers where the blocks of a file start, until its findings are reported.
 *
 * @param {string} filename - File given to preprocess.
 * @param {string} text - Full document text.
 * @param {(number | undefined)[]} offsets - Start of each block in the document, in
 * the order of the blocks; undefined for blocks that already have the right columns.
 */
export function rememberBlockStarts(filename, text, offsets) {
    startsByFile.set(
        filename,
        offsets.map((offset) => (offset === undefined ? undefined : locate(text, offset))),
    );
}

/**
 * Flattens the findings of all blocks and moves those on the first line of a
 * block to their column in the document.
 *
 * @param {import('eslint').Linter.LintMessage[][]} messages - Findings per block.
 * @param {string} filename - File given to postprocess.
 * @returns {import('eslint').Linter.LintMessage[]} Findings of the document.
 */
export function restoreColumns(messages, filename) {
    const starts = startsByFile.get(filename);
    startsByFile.delete(filename);
    return messages.flatMap((blockMessages, index) => {
        const start = starts?.[index];
        if (!start) {
            return blockMessages;
        }
        return blockMessages.map((message) => {
            const moved = { ...message };
            if (message.line === start.line) {
                moved.column += start.column;
            }
            // parse errors have no end
            if (message.endLine === start.line) {
                moved.endColumn += start.column;
            }
            return moved;
        });
    });
}
