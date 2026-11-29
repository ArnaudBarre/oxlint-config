import { execSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import packageJSON from "./package.json" with { type: "json" };

rmSync("dist", { force: true, recursive: true });

const result = await Bun.build({
  entrypoints: ["index.ts", "plugin.ts"],
  outdir: "dist",
  target: "node",
  packages: "external",
});
if (!result.success) {
  console.error(result.logs);
  process.exit(1);
}
execSync("cp LICENSE README.md dist/");

writeFileSync(
  "dist/index.d.ts",
  `import type { OxlintConfig } from "oxlint";

declare const config: OxlintConfig;
export default config;
`,
);

writeFileSync(
  "dist/package.json",
  JSON.stringify(
    {
      name: packageJSON.name,
      description: packageJSON.description,
      version: packageJSON.version,
      author: packageJSON.author,
      license: packageJSON.license,
      repository: "github:ArnaudBarre/oxlint-config",
      type: "module",
      main: "index.js",
      types: "index.d.ts",
      peerDependencies: packageJSON.peerDependencies,
    },
    null,
    2,
  ),
);
