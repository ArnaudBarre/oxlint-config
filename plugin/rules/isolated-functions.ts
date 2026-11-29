import type { CreateOnceRule, ESTree } from "@oxlint/plugins";
import type { Cases } from "../tests/types.ts";

// Simplified port of unicorn/isolated-functions, only with the `@isolated` comment trigger.
// Globals are allowed without a list: only references resolved to a non-global
// variable are reported, undeclared names are left to TS.
export const isolatedFunctions: CreateOnceRule = {
  meta: {
    messages: {
      error: "{{ name }} is not defined in the scope of this isolated function",
    },
    type: "problem",
    schema: [],
  },
  createOnce: (context) => {
    const hasIsolatedComment = (node: ESTree.Node) => {
      let commentable: ESTree.Node = node;
      while (true) {
        const comment = context.sourceCode
          .getCommentsBefore(commentable)
          .at(-1);
        if (comment) return isolatedCommentRE.test(comment.value);
        const parent = commentable.parent;
        if (
          parent?.type === "VariableDeclarator"
          || parent?.type === "VariableDeclaration"
          || parent?.type === "ExportNamedDeclaration"
          || parent?.type === "ExportDefaultDeclaration"
        ) {
          commentable = parent;
        } else {
          return false;
        }
      }
    };

    const check = (node: ESTree.Function | ESTree.ArrowFunctionExpression) => {
      if (!hasIsolatedComment(node)) return;
      for (const reference of context.sourceCode.getScope(node).through) {
        const { identifier, resolved } = reference;
        if (!resolved || resolved.scope.type === "global") continue;
        const parentType = identifier.parent?.type;
        if (
          parentType === "TSTypeReference"
          || parentType === "TSTypeQuery"
          || parentType === "TSQualifiedName"
        ) {
          continue;
        }
        context.report({
          messageId: "error",
          node: identifier,
          data: { name: resolved.name },
        });
      }
    };

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
};

// `/** @isolated */`, `// @isolated`, `/* @isolated - reason */`
const isolatedCommentRE = /^[\s*]*@isolated(?:\s+--?\s.*)?\s*$/su;

export const cases: Cases = {
  valid: [
    {
      name: "Not annotated",
      code: "const a = 1; export const fn = () => a;",
    },
    {
      name: "Only locals, params and globals",
      code: `
await page.evaluate(
  /** @isolated */
  (detail) => {
    const event = new CustomEvent("batch", { detail });
    window.dispatchEvent(event);
    console.log(document.title, JSON.stringify(detail));
  },
  opts,
);`,
    },
    {
      name: "Type references",
      code: `
import type { Payload } from "./mock2.tsx";
const schema = { a: 1 };
export const fn = /** @isolated */ (p: Payload): typeof schema => {
  const payload: Payload = p;
  return payload as typeof schema;
};`,
    },
    {
      name: "Nested function uses isolated function variables",
      code: `
/** @isolated */
export const fn = (rootNode: HTMLElement) => {
  const map = new Map<string, string>();
  const get = (key: string) => map.get(key) ?? rootNode.id;
  return get("a");
};`,
    },
  ],
  invalid: [
    {
      name: "Callback uses outer variable",
      code: `
const uuid = "a";
await page.evaluate(
  /** @isolated */
  () => window.dispatchEvent(new CustomEvent("batch", { detail: uuid })),
);`,
    },
    {
      name: "Comment before export const",
      code: `
import { helper } from "./mock2.tsx";
/** @isolated */
export const fn = (rootNode: HTMLElement) => helper(rootNode);`,
    },
    {
      name: "Line comment before function declaration",
      code: `
const a = 1;
// @isolated
function fn() {
  return a;
}`,
    },
    {
      name: "Each outer reference is reported",
      code: `
const a = 1;
const b = 2;
/** @isolated */
export function fn() {
  return a + b;
}`,
      errorId: ["error", "error"],
    },
  ],
};
