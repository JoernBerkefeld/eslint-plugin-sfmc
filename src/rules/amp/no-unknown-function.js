import { functionNames } from 'ampscript-data';

export default {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Disallow function calls to names not in the known AMPscript function catalog',
            recommended: true,
        },
        messages: {
            unknownFunction:
                "'{{name}}' is not a recognized AMPscript function. AMPscript does not support custom functions.",
        },
        schema: [],
    },

    create(context) {
        return {
            FunctionCall(node) {
                if (functionNames.has(node.name.toLowerCase())) {
                    return;
                }
                const { start } = node.loc;
                context.report({
                    node,
                    // only the name is wrong, not its arguments
                    loc: {
                        start,
                        end: { line: start.line, column: start.column + node.name.length },
                    },
                    messageId: 'unknownFunction',
                    data: { name: node.name },
                });
            },
        };
    },
};
