import { defineConfig } from "oxlint";
import baseConfig from "./dist/index.js";

export default defineConfig({
  extends: [baseConfig],
  options: {
    typeAware: true,
    denyWarnings: true,
    reportUnusedDisableDirectives: "warn",
  },
  ignorePatterns: ["/plugin/tests/", "/dist/"],
  overrides: [
    {
      files: ["*.config.ts", "index.ts"],
      rules: { "import/no-default-export": "off" },
    },
  ],
});
