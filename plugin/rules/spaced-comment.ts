import type { CreateOnceRule } from "@oxlint/plugins";
import type { Cases } from "../tests/types.ts";

// Port of ESLint spaced-comment with options: ["always", { markers: ["/"] }]
// "*" is always a marker (JSDoc)
export const spacedComment: CreateOnceRule = {
  meta: {
    messages: {
      error: "Expected space or tab after '{{ start }}' in comment",
    },
    type: "layout",
    fixable: "whitespace",
    schema: [],
  },
  createOnce: (context) => ({
    Program() {
      for (const comment of context.sourceCode.getAllComments()) {
        if (comment.type === "Shebang") continue;
        const value = comment.value;
        if (value === "" || value === "/" || value === "*") continue;
        if (validStartRE.test(value)) continue;
        // oxlint-disable-next-line typescript/prefer-string-starts-ends-with
        const marker = value[0] === "/" || value[0] === "*" ? value[0] : "";
        const start = (comment.type === "Block" ? "/*" : "//") + marker;
        context.report({
          messageId: "error",
          node: comment,
          data: { start },
          fix: (fixer) =>
            fixer.insertTextAfterRange(
              [comment.range[0], comment.range[0] + start.length],
              " ",
            ),
        });
      }
    },
  }),
};

const validStartRE = /^[/*]?\s/u;

export const cases: Cases = {
  valid: [
    { name: "Line comment", code: "// Hello" },
    { name: "Empty line comment", code: "//" },
    {
      name: "Triple slash directive",
      code: '/// <reference types="vite/client" />',
    },
    { name: "Block comment", code: "/* Hello */" },
    { name: "JSDoc", code: "/** Hello */" },
    { name: "Multiline JSDoc", code: "/**\n * Hello\n */" },
    { name: "Empty block comment", code: "/**/" },
    { name: "Only marker", code: "///" },
    { name: "Shebang", code: "#!/usr/bin/env node\nconst a = 1;" },
  ],
  invalid: [
    {
      name: "Line comment without space",
      code: "//Hello",
      fixOutput: "// Hello",
    },
    {
      name: "Marker without space",
      code: "///Hello",
      fixOutput: "/// Hello",
    },
    {
      name: "Block comment without space",
      code: "/*Hello */",
      fixOutput: "/* Hello */",
    },
    {
      name: "JSDoc without space",
      code: "/**Hello */",
      fixOutput: "/** Hello */",
    },
  ],
};
