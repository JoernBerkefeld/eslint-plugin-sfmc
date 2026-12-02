/**
 * Flags IF statements whose THEN branch (consequent) is empty.
 *
 * An empty consequent is almost always a mistake — either the condition
 * should be inverted (logic moved to ELSE) or the body was accidentally
 * deleted.
 *
 * An IF can also be left open at the end of its `%%[ ... ]%%` block, with the
 * THEN part written as HTML, text or further blocks up to a later block that
 * holds ELSE / ELSEIF / ENDIF. Such an IF is reported only when nothing but
 * whitespace sits between its block and that later block. In HTML files every
 * block is linted on its own, so the content after an open IF is not visible
 * there and the IF is not reported.
 */

const BRANCH_KEYWORDS = new Set(['ELSE', 'ELSEIF', 'ENDIF']);

/**
 * @param {object} node - AmpIfStatement node.
 * @returns {boolean} true when the IF is still open at the end of its block.
 */
function isOpenAtBlockEnd(node) {
    return !node.originalKeywords?.endif && node.alternates.length === 0;
}

/**
 * @param {object} block - Program-level node that follows the IF's block.
 * @returns {boolean} true when the node is a block that starts with ELSE, ELSEIF or ENDIF.
 */
function isBranchKeywordBlock(block) {
    const first = block?.type === 'Block' ? block.statements[0] : undefined;
    return (
        first?.type === 'RawStatement' && BRANCH_KEYWORDS.has(String(first.keyword).toUpperCase())
    );
}

/**
 * Decides whether the THEN part of an IF that is open at the end of its block
 * is empty, by looking at what follows that block in the same file.
 *
 * @param {object} programBlock - Program-level block that holds the IF.
 * @param {object[]} body - Program body.
 * @returns {boolean} true when only whitespace sits before the next ELSE / ELSEIF / ENDIF block.
 */
function hasEmptyCrossBlockThen(programBlock, body) {
    let index = body.indexOf(programBlock) + 1;
    if (index === 0) {
        return false;
    }
    while (body[index]?.type === 'Content' && body[index].value.trim() === '') {
        index++;
    }
    return isBranchKeywordBlock(body[index]);
}

export default {
    meta: {
        type: 'problem',
        docs: {
            description: 'Disallow IF statements with an empty THEN consequent',
            recommended: true,
        },
        messages: {
            emptyThen: 'IF block has an empty THEN consequent.',
        },
        schema: [],
    },

    create(context) {
        const sourceCode = context.sourceCode ?? context.getSourceCode();

        return {
            AmpIfStatement(node) {
                if (!node.consequent || node.consequent.length > 0) {
                    return;
                }
                if (isOpenAtBlockEnd(node)) {
                    const ancestors = sourceCode.getAncestors(node);
                    const program = ancestors[0];
                    const programBlock = ancestors[1];
                    if (!program?.body || !hasEmptyCrossBlockThen(programBlock, program.body)) {
                        return;
                    }
                }
                context.report({
                    node,
                    messageId: 'emptyThen',
                });
            },
        };
    },
};
