// Entry point for dist/plugin.js, loaded by oxlint via jsPlugins
import type { Plugin } from "@oxlint/plugins";
import { arrayNoEmptyVariadic } from "./plugin/rules/array-no-empty-variadic.ts";
import { arrowBodyStyle } from "./plugin/rules/arrow-body-style.ts";
import { contextDisplayName } from "./plugin/rules/context-display-name.ts";
import { imports } from "./plugin/rules/imports.ts";
import { isolatedFunctions } from "./plugin/rules/isolated-functions.ts";
import { jsxDataLowercase } from "./plugin/rules/jsx-data-lowercase.ts";
import { jsxNoLonelyTemplateString } from "./plugin/rules/jsx-no-lonely-template-string.ts";
import { jsxNoUselessFragment } from "./plugin/rules/jsx-no-useless-fragment.ts";
import { noUnusedPropertySignature } from "./plugin/rules/no-unused-property-signature.ts";
import { noUselessTemplateString } from "./plugin/rules/no-useless-template-string.ts";
import { oneLineIf } from "./plugin/rules/one-line-if.ts";
import { optionalChainingNullComparison } from "./plugin/rules/optional-chaining-null-comparison.ts";
import { spacedComment } from "./plugin/rules/spaced-comment.ts";
import { typedEmptyArray } from "./plugin/rules/typed-empty-array.ts";

const plugin: Plugin = {
  meta: { name: "@arnaud-barre" },
  rules: {
    "array-no-empty-variadic": arrayNoEmptyVariadic,
    "arrow-body-style": arrowBodyStyle,
    "context-display-name": contextDisplayName,
    imports,
    "isolated-functions": isolatedFunctions,
    "jsx-data-lowercase": jsxDataLowercase,
    "jsx-no-lonely-template-string": jsxNoLonelyTemplateString,
    "jsx-no-useless-fragment": jsxNoUselessFragment,
    "no-unused-property-signature": noUnusedPropertySignature,
    "no-useless-template-string": noUselessTemplateString,
    "one-line-if": oneLineIf,
    "optional-chaining-null-comparison": optionalChainingNullComparison,
    "spaced-comment": spacedComment,
    "typed-empty-array": typedEmptyArray,
  },
};

// oxlint-disable-next-line import/no-default-export
export default plugin;
