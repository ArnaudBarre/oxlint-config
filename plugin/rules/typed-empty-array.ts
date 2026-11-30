import type { CreateOnceRule } from "@oxlint/plugins";
import type { Cases } from "../tests/types.ts";

// Port of arnaudBarre/typedEmptyArray from @arnaud-barre/tsl-config
export const typedEmptyArray: CreateOnceRule = {
  meta: {
    messages: { error: "Empty array needs explicit type annotation" },
    type: "suggestion",
    schema: [],
  },
  createOnce: (context) => ({
    before() {
      // Type annotations are only available in TS files
      if (!/\.[cm]?tsx?$/u.test(context.filename)) return false;
    },
    VariableDeclarator(node) {
      const declaration = node.parent;
      // Same scope as TS VariableStatement: skip `for (let a = []; ...)` & co
      if (
        declaration.type === "VariableDeclaration"
        && (declaration.parent.type === "ForStatement"
          || declaration.parent.type === "ForInStatement"
          || declaration.parent.type === "ForOfStatement")
      ) {
        return;
      }
      if (
        node.init?.type === "ArrayExpression"
        && node.init.elements.length === 0
        && !node.id.typeAnnotation
      ) {
        context.report({ messageId: "error", node: node.id });
      }
    },
  }),
};

export const cases: Cases = {
  valid: [
    { name: "Typed const", code: "const foo: string[] = []" },
    { name: "Typed let", code: "let foo: string[] = []" },
    { name: "Typed var", code: "var foo: number[] = []" },
    { name: "Generic type", code: "const bar: Array<number> = []" },
    { name: "Non-empty array", code: "const baz = [1, 2, 3]" },
    { name: "JS file", code: "const foo = []", fileName: "mock.js" },
    {
      name: "For loop initializer",
      code: "for (let a = [], i = 0; i < 1; i++);",
    },
  ],
  invalid: [
    { name: "const", code: "const foo = []" },
    { name: "let", code: "let bar = []" },
    { name: "var", code: "var baz = []" },
    {
      name: "Multiple declarations",
      code: "const bar = [], baz = []",
      errorId: ["error", "error"],
    },
    {
      name: "Report on the name",
      code: "export const items = [];",
      errorLoc: { line: 1, column: 14, endLine: 1, endColumn: 19 },
    },
  ],
};
