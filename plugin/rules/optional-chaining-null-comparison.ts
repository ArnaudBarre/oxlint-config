import type { CreateOnceRule, ESTree } from "@oxlint/plugins";
import type { Cases } from "../tests/types.ts";

// Port of arnaudBarre/optionalChainingNullComparison from @arnaud-barre/tsl-config
export const optionalChainingNullComparison: CreateOnceRule = {
  meta: {
    messages: {
      error:
        "This comparison makes the undefined case not easy to follow. Handle undefined case explicitly.",
    },
    type: "suggestion",
    schema: [],
  },
  createOnce: (context) => ({
    BinaryExpression(node) {
      if (
        (node.operator === "===" || node.operator === "!==")
        && node.right.type === "Literal"
        && node.right.raw === "null"
        && node.left.type === "ChainExpression"
        && node.left.expression.type === "MemberExpression"
        && hasOptionalChain(node.left.expression)
      ) {
        context.report({ messageId: "error", node });
      }
    },
  }),
};

// Only follows property accesses (`a?.b.c`), like the TS version
const hasOptionalChain = (node: ESTree.MemberExpression): boolean =>
  !node.computed
  && (node.optional
    || (node.object.type === "MemberExpression"
      && hasOptionalChain(node.object)));

export const cases: Cases = {
  valid: [
    { name: "No comparison", code: "a?.b" },
    { name: "No optional chain !==", code: "a.b !== null" },
    { name: "No optional chain ===", code: "a.b === null" },
    { name: "Undefined comparison", code: "a?.b === undefined" },
    { name: "Loose comparison", code: "a?.b != null" },
    { name: "Optional call", code: "a?.b() === null" },
    { name: "Element access", code: "a?.[0] === null" },
  ],
  invalid: [
    { name: "Optional !==", code: "a?.b !== null" },
    { name: "Optional ===", code: "a?.b === null" },
    { name: "Optional at the start", code: "a?.b.c !== null" },
    { name: "Optional at the end", code: "a.b?.c === null" },
  ],
};
