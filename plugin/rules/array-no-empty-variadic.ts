import type { CreateOnceRule } from "@oxlint/plugins";
import type { Cases } from "../tests/types.ts";

// Port of arnaudBarre/arrayNoEmptyVariadic from @arnaud-barre/tsl-config
const methods = ["push", "unshift", "concat"];

export const arrayNoEmptyVariadic: CreateOnceRule = {
  meta: {
    messages: { error: "This call does nothing" },
    type: "problem",
    schema: [],
  },
  createOnce: (context) => ({
    CallExpression(node) {
      const callee = node.callee;
      if (
        callee.type === "MemberExpression"
        && !callee.computed
        && callee.property.type === "Identifier"
        && methods.includes(callee.property.name)
        && node.arguments.length === 0
      ) {
        context.report({
          messageId: "error",
          loc: { start: callee.property.loc.start, end: node.loc.end },
        });
      }
    },
  }),
};

export const cases: Cases = {
  valid: [
    { name: "push with value", code: "[].push(1)" },
    { name: "unshift with value", code: "[].unshift(2)" },
    { name: "concat with value", code: "[].concat(3)" },
    { name: "Spread argument", code: "[].push(...items)" },
    { name: "Computed access", code: '[]["push"]()' },
  ],
  invalid: [
    {
      name: "push",
      code: "[].push()",
      errorLoc: { line: 1, column: 4, endLine: 1, endColumn: 10 },
    },
    { name: "unshift", code: "[].unshift()" },
    { name: "concat", code: "[].concat()" },
    { name: "Optional call", code: "list?.push()" },
  ],
};
