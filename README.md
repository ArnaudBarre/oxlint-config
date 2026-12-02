# oxlint-config

TS-React focused [Oxlint](https://oxc.rs/docs/guide/usage/linter) configuration, with the matching TS and [Oxfmt](https://oxc.rs/docs/guide/usage/formatter) configurations.

The goal is to fill in the gap between a strict TS & Oxfmt without overlap.

Type-aware rules are included and run with [tsrs](https://github.com/oxc-project/tsrs) via `oxlint --type-check`.

## Install

```sh
bun add --dev oxlint oxfmt tsrs @arnaud-barre/oxlint-config
```

```ts
// oxlint.config.ts
import baseConfig from "@arnaud-barre/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [baseConfig],
  options: {
    typeAware: true,
    denyWarnings: true,
    reportUnusedDisableDirectives: "warn",
  },
  ignorePatterns: ["/dist/"],
  overrides: [
    { files: ["*.config.ts"], rules: { "import/no-default-export": "off" } },
  ],
});
```

```json
// package.json
"scripts": {
  "lint": "oxlint --type-check"
}
```

## Custom rules

Oxlint doesn't support every rule of the previous config, so some rules are implemented in a local JS plugin, without any dependency.

- array-no-empty-variadic: Catch `push()`, `unshift()` & `concat()` calls without arguments
- arrow-body-style: Same as the `as-needed` option of [arrow-body-style](https://oxc.rs/docs/guide/usage/linter/rules/eslint/arrow-body-style), but the warning only spans `=> {` instead of the whole body ([oxc-project/oxc#30524](https://github.com/oxc-project/oxc/issues/30524))
- context-display-name: Enforce displayName for React contexts, with the same name as the variable
- imports: Relative imports should resolve to actual files on disk and not contain useless path segments
- isolated-functions: Functions annotated with `/** @isolated */` (ex: Puppeteer `evaluate` callbacks) can't reference variables from outer scopes. Simplified version of [unicorn/isolated-functions](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/isolated-functions.md)
- jsx-data-lowercase: Enforce lowercase data attributes, also for components
- jsx-no-lonely-template-string: Enforce ``{`Hello ${name}`}`` -> `Hello {name}` in JSX
- jsx-no-useless-fragment: Catch useless fragments, including `<>{list.map(...)}</>` and fragments that are direct children of components. [Feature request on oxlint](https://github.com/oxc-project/oxc/issues/30518)
- no-unused-property-signature: Check for unused option in functions using object parameters types
- no-useless-template-string: Enforce `` `Hello` `` -> `"Hello"`
- one-line-if: Enforce `if (condition) ...` on one line when possible
- optional-chaining-null-comparison: Forbid `a?.b === null` & `a?.b !== null`, where the `undefined` case is easy to miss
- spaced-comment: Require a space after `//` and `/*`
- typed-empty-array: Require a type annotation on variables initialized with `[]`

## Custom type-aware rules

Oxlint JS plugins don't have access to type information yet ([oxc-project/oxc#29250](https://github.com/oxc-project/oxc/pull/29250), [oxc-project/tsrs#958](https://github.com/oxc-project/tsrs/pull/958)). Until then, custom type-aware rules run with [tsl](https://github.com/ArnaudBarre/tsl) and [@arnaud-barre/tsl-config](https://npmx.dev/package/@arnaud-barre/tsl-config), with `tsl --lint-only` (with typescript@6 installed) as the type check is already done by Oxlint.

## TS config (6.0)

### Web project

```json
{
  "include": ["**/*.ts", "**/*.tsx"],
  "compilerOptions": {
    "target": "ES2022",
    "jsx": "react-jsx",
    "module": "ESNext",
    "moduleDetection": "force",
    "lib": ["ES2022", "DOM"],
    "types": ["vite/client", "tsl/patches"],
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "erasableSyntaxOnly": true,
    "noEmit": true,

    /* Linting */
    "noFallthroughCasesInSwitch": true,
    "useUnknownInCatchVariables": true,
    "noPropertyAccessFromIndexSignature": true
  }
}
```

### Node project (24)

```json
{
  "include": ["**/*.ts"],
  "compilerOptions": {
    "target": "ES2024",
    "module": "ESNext",
    "moduleDetection": "force",
    "lib": [
      "es2024",
      "ESNext.Array",
      "ESNext.Collection",
      "ESNext.Iterator",
      "ESNext.Promise"
    ],
    "types": ["node", "tsl/patches"],
    "skipLibCheck": true

    /* Same as web */
  }
}
```

## Oxfmt config (0.80)

```json
// package.json
"scripts": {
  "format": "oxfmt",
}
```

Use `--check` in CI.

```ts
// oxfmt.config.ts
import { defineConfig } from "oxfmt";

export default defineConfig({
  printWidth: 80,
  experimentalOperatorPosition: "start",
  associations: [{ files: ["*.svg"], language: "html" }],
  sortImports: {
    newlinesBetween: false,
    partitionByNewline: true, // Add a line after side effect imports that need to run first (https://github.com/oxc-project/oxc/issues/21689)
    customGroups: [{ groupName: "bun", elementNamePattern: ["bun:**"] }],
    groups: [
      "bun",
      "builtin",
      "external",
      "internal",
      ["parent", "sibling", "index"],
      "unknown",
    ],
  },
});
```

### VS Code

```json
// .vscode/settings.json
{
  "editor.defaultFormatter": "oxc.oxc-vscode"
}
```

## Adding local rules

Here is an example of a local plugin with a hypothetical "no-while" rule. See [Writing JS plugins](https://oxc.rs/docs/guide/usage/linter/writing-js-plugins) for the full API.

```ts
// lint/plugin.ts
import type { Plugin } from "@oxlint/plugins";

const plugin: Plugin = {
  meta: { name: "local" },
  rules: {
    "no-while": {
      // createOnce is called once instead of per file (use the `before` hook to reset per-file state)
      createOnce: (context) => ({
        WhileStatement(node) {
          context.report({ node, message: "Don't use while" });
        },
      }),
    },
  },
};

// oxlint-disable-next-line import/no-default-export
export default plugin;
```

```ts
// oxlint.config.ts
import baseConfig from "@arnaud-barre/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [baseConfig],
  ignorePatterns: ["/dist/"],
  jsPlugins: ["./lint/plugin.ts"],
  rules: { "local/no-while": "warn" },
});
```
