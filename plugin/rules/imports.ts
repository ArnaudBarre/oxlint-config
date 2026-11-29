import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, relative } from "node:path";
import type { CreateOnceRule, ESTree } from "@oxlint/plugins";
import type { Cases } from "../tests/types.ts";

// Other import checks are covered by native rules:
// import/first, import/no-duplicates, import/no-self-import,
// import/no-named-default, import/extensions, import/no-default-export
export const imports: CreateOnceRule = {
  meta: {
    messages: {
      unresolved: "Unresolved import",
      uselessPathSegments:
        'Useless path segments for "{{ importPath }}", should be "{{ shortPath }}"',
      suggestion: "Simplify",
    },
    type: "problem",
    hasSuggestions: true,
    schema: [],
  },
  createOnce: (context) => {
    const check = (
      node:
        | ESTree.ImportDeclaration
        | ESTree.ExportNamedDeclaration
        | ESTree.ExportAllDeclaration,
    ) => {
      const source = node.source;
      if (!source) return;
      const rawValue = source.value;
      if (!rawValue.startsWith(".")) return;
      const queryStringIndex = rawValue.indexOf("?");
      const value =
        queryStringIndex === -1
          ? rawValue
          : rawValue.slice(0, queryStringIndex);

      // Missing extensions are reported by import/extensions
      if (!value.split("/").pop()!.includes(".")) return;

      const importerDir = dirname(context.filename);
      const importedPath = join(importerDir, value);
      let expected = relative(importerDir, importedPath);
      if (countParents(value) > countParents(expected)) {
        if (!expected.startsWith(".")) expected = `./${expected}`;
        context.report({
          messageId: "uselessPathSegments",
          node,
          data: { importPath: value, shortPath: expected },
          suggest: [
            {
              messageId: "suggestion",
              fix: (fixer) =>
                fixer.replaceTextRange(
                  [source.range[0] + 1, source.range[1] - 1],
                  expected,
                ),
            },
          ],
        });
        return;
      }

      if (!existsSync(importedPath)) {
        context.report({ messageId: "unresolved", node });
      }
    };
    return {
      before() {
        if (!isAbsolute(context.filename)) {
          throw new Error("context.filename is not absolute");
        }
      },
      ImportDeclaration(node) {
        if (node.parent.type === "TSModuleBlock") return;
        check(node);
      },
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};

const countParents = (path: string) =>
  path.split("/").filter((x) => x === "..").length;

export const cases: Cases = {
  valid: [
    {
      name: "Explicit import",
      code: "import './mock2.tsx';",
    },
    {
      name: "With query string",
      code: "import './mock2.tsx?raw';",
    },
    {
      name: "Dynamic import",
      code: "if (1) await import('./mock2.tsx');",
    },
    {
      name: "Import parent",
      code: "import '../mock2.tsx';",
      fileName: "mock-folder/mock3.tsx",
    },
    {
      name: "Import parent from nested",
      code: "import '../mock3.tsx';",
      fileName: "mock-folder/nested/mock4.tsx",
    },
    {
      name: "Import parent parent",
      code: "import '../../mock.tsx';",
      fileName: "mock-folder/nested/mock4.tsx",
    },
    {
      name: "Re-export",
      code: "export * from './mock2.tsx'; export { a } from './mock2.tsx';",
    },
    {
      name: "No extension (handled by import/extensions)",
      code: "import './mock2';",
    },
    {
      name: "Import inside module declaration",
      code: `
declare module "*.svg" {
  import { FunctionComponent, SVGProps } from "./not-a-file.tsx";
  const ReactComponent: FunctionComponent<
    SVGProps<SVGSVGElement> & { title?: string }
  >;
  export default ReactComponent;
}`,
    },
  ],
  invalid: [
    {
      name: "Useless path segments sibling",
      code: "import '../tests/mock2.tsx';",
      errorId: "uselessPathSegments",
      suggestionOutput: "import './mock2.tsx';",
    },
    {
      name: "Useless path segments nested",
      code: "import '../tests/nested/mock2.tsx';",
      errorId: "uselessPathSegments",
      suggestionOutput: "import './nested/mock2.tsx';",
    },
    {
      name: "Useless path segments parent",
      code: "import '../../tests/mock2.tsx';",
      fileName: "mock-folder/mock3.tsx",
      errorId: "uselessPathSegments",
      suggestionOutput: "import '../mock2.tsx';",
    },
    {
      name: "Unresolved",
      code: "import './mock3.tsx';",
      errorId: "unresolved",
    },
    {
      name: "Unresolved re-export",
      code: "export * from './mock3.tsx';",
      errorId: "unresolved",
    },
  ],
};
