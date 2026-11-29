import { defineConfig } from "oxlint";
import baseConfig from "./dist/index.js";

export default defineConfig({
  extends: [baseConfig],
  options: { denyWarnings: true, reportUnusedDisableDirectives: "warn" },
  ignorePatterns: ["plugin/tests/**"],
  overrides: [
    { files: ["**/*.config.*"], rules: { "import/no-default-export": "off" } },
  ],
});
