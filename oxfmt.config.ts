import { defineConfig } from "oxfmt";

export default defineConfig({
  printWidth: 80,
  quoteProps: "consistent",
  experimentalOperatorPosition: "start",
  sortImports: {
    newlinesBetween: false,
    partitionByNewline: true,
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
