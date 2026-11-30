import type { CreateOnceRule, ESTree, Fix } from "@oxlint/plugins";
import type { Cases } from "../tests/types.ts";

// Port of ESLint arrow-body-style with the default "as-needed" option.
// The report spans `=> {` instead of the whole body (https://github.com/oxc-project/oxc/issues/30524)
export const arrowBodyStyle: CreateOnceRule = {
  meta: {
    messages: {
      unexpectedSingleBlock:
        "Unexpected block statement surrounding arrow body; move the returned value immediately after the `=>`.",
      unexpectedObjectBlock:
        "Unexpected block statement surrounding arrow body; parenthesize the returned value and move it immediately after the `=>`.",
    },
    type: "suggestion",
    fixable: "code",
    schema: [],
  },
  createOnce: (context) => ({
    ArrowFunctionExpression(node) {
      const body = node.body;
      if (body.type !== "BlockStatement") return;
      if (body.body.length !== 1) return;
      const statement = body.body[0];
      if (statement.type !== "ReturnStatement") return;

      const { sourceCode } = context;
      const arrowToken = sourceCode.getTokenBefore(body)!;
      const openingBrace = sourceCode.getFirstToken(body)!;
      const argument = statement.argument;
      const firstValueToken = argument
        ? sourceCode.getFirstToken(statement, { skip: 1 })!
        : null;

      context.report({
        messageId:
          firstValueToken?.value === "{"
            ? "unexpectedObjectBlock"
            : "unexpectedSingleBlock",
        loc: { start: arrowToken.loc.start, end: openingBrace.loc.end },
        fix: (fixer) => {
          if (!argument || !firstValueToken) return null;
          if (hasASIProblem(sourceCode.getTokenAfter(body)?.value)) return null;
          if (isInsideForLoopInitializer(node)) return null;

          const closingBrace = sourceCode.getLastToken(body)!;
          const lastToken = sourceCode.getLastToken(statement)!;
          const hasSemicolon = lastToken.value === ";";
          const lastValueToken = hasSemicolon
            ? sourceCode.getTokenBefore(lastToken)!
            : lastToken;

          const fixes: Fix[] = [];
          if (
            sourceCode.commentsExistBetween(openingBrace, firstValueToken)
            || sourceCode.commentsExistBetween(lastValueToken, closingBrace)
          ) {
            // Keep comments, only remove tokens
            fixes.push(
              fixer.remove(openingBrace),
              fixer.remove(closingBrace),
              fixer.remove(sourceCode.getTokenAfter(openingBrace)!), // return keyword
            );
            if (hasSemicolon) fixes.push(fixer.remove(lastToken));
          } else {
            fixes.push(
              fixer.removeRange([
                openingBrace.range[0],
                firstValueToken.range[0],
              ]),
              fixer.removeRange([
                lastValueToken.range[1],
                closingBrace.range[1],
              ]),
            );
          }

          if (
            (firstValueToken.value === "{"
              || argument.type === "SequenceExpression")
            && !isParenthesized(sourceCode, argument)
          ) {
            fixes.push(
              fixer.insertTextBefore(firstValueToken, "("),
              fixer.insertTextAfter(lastValueToken, ")"),
            );
          }

          return fixes;
        },
      });
    },
  }),
};

// Removing `}` before these tokens would change how the next line is parsed
const hasASIProblem = (value: string | undefined) =>
  value !== undefined && /^[([/`+-]/u.test(value);

// `for (const f = () => { return "a" in b; }; ...)` would become invalid
const isInsideForLoopInitializer = (node: ESTree.Node): boolean => {
  let current = node;
  while (current.parent) {
    if (current.parent.type === "ForStatement") {
      return current.parent.init === current;
    }
    current = current.parent;
  }
  return false;
};

const isParenthesized = (
  sourceCode: Parameters<CreateOnceRule["createOnce"]>[0]["sourceCode"],
  node: ESTree.Node,
) => {
  const before = sourceCode.getTokenBefore(node);
  const after = sourceCode.getTokenAfter(node);
  return before?.value === "(" && after?.value === ")";
};

export const cases: Cases = {
  valid: [
    { name: "Expression body", code: "const f = () => 1;" },
    {
      name: "Multiple statements",
      code: "const f = () => { a(); return 1; };",
    },
    { name: "Single non-return statement", code: "const f = () => { a(); };" },
    { name: "Empty block", code: "const f = () => {};" },
    {
      name: "Function expression",
      code: "const f = function () { return 1; };",
    },
  ],
  invalid: [
    {
      name: "Single return",
      code: "const f = (a) => { return a + 1; };",
      errorId: "unexpectedSingleBlock",
      errorLoc: { line: 1, column: 15, endLine: 1, endColumn: 19 },
      fixOutput: "const f = (a) => a + 1;",
    },
    {
      name: "Multiline return",
      code: `const f = (a: number): number => {
  return a + 1;
};`,
      errorId: "unexpectedSingleBlock",
      errorLoc: { line: 1, column: 31, endLine: 1, endColumn: 35 },
      fixOutput: "const f = (a: number): number => a + 1;",
    },
    {
      name: "Object literal",
      code: "const f = () => { return { a: 1 }; };",
      errorId: "unexpectedObjectBlock",
      fixOutput: "const f = () => ({ a: 1 });",
    },
    {
      name: "Object literal with type assertion",
      code: "const f = () => { return { a: 1 } as const; };",
      errorId: "unexpectedObjectBlock",
      fixOutput: "const f = () => ({ a: 1 } as const);",
    },
    {
      name: "Parenthesized object literal",
      code: "const f = () => { return ({ a: 1 }); };",
      errorId: "unexpectedSingleBlock",
      fixOutput: "const f = () => ({ a: 1 });",
    },
    {
      name: "Sequence expression",
      code: "const f = () => { return a(), b; };",
      errorId: "unexpectedSingleBlock",
      fixOutput: "const f = () => (a(), b);",
    },
    {
      name: "Comment is kept",
      code: "const f = () => {\n  // Explanation\n  return 1;\n};",
      errorId: "unexpectedSingleBlock",
      fixOutput: "const f = () => \n  // Explanation\n   1\n;",
    },
    {
      name: "Empty return: no fix",
      code: "const f = () => { return; };",
      errorId: "unexpectedSingleBlock",
    },
    {
      name: "ASI hazard: no fix",
      code: "const f = () => { return 1 }\n(a)",
      errorId: "unexpectedSingleBlock",
    },
  ],
};
