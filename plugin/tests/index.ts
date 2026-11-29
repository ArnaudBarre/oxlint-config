import { readdirSync } from "node:fs";
import { RuleTester } from "oxlint/plugins-dev";
import plugin from "../../plugin.ts";
import type { Cases } from "./types.ts";

RuleTester.describe = (_, cb) => cb();
RuleTester.it = (_, cb) => cb();
const ruleTester = new RuleTester({
  eslintCompat: true,
  cwd: import.meta.dirname,
  languageOptions: { env: { browser: true, node: true } },
});

let failedTests = 0;
const it = (
  ruleName: string,
  name: string,
  rule: any,
  cases: Parameters<typeof ruleTester.run>[2],
) => {
  try {
    ruleTester.run(ruleName, rule, cases);
    console.log(`  ${name} ✅`);
  } catch (e) {
    console.log(`  ${name} ❌`);
    console.error(e);
    failedTests++;
  }
};

const testCase = process.argv.at(2);

for (const filePath of readdirSync(`${import.meta.dirname}/../rules`)) {
  const ruleName = filePath.slice(0, -3);
  if (testCase && ruleName !== testCase) continue;
  console.log(`${ruleName}:`);
  const rule = plugin.rules[ruleName];
  if (!rule) throw new Error(`${ruleName} is not registered in plugin.ts`);
  const { cases } = (await import(`../rules/${filePath}`)) as { cases: Cases };

  for (const { name, code, fileName, options } of cases.valid) {
    it(ruleName, name, rule, {
      valid: [
        { code, filename: fileName ?? "mock.tsx", ...(options && { options }) },
      ],
      invalid: [],
    });
  }

  for (const {
    name,
    code,
    fileName,
    options,
    errorId,
    fixOutput,
    suggestionOutput,
    errorLoc,
  } of cases.invalid) {
    const suggestions = suggestionOutput
      ? [{ messageId: "suggestion", output: suggestionOutput }]
      : [];
    it(ruleName, name, rule, {
      valid: [],
      invalid: [
        {
          code,
          filename: fileName ?? "mock.tsx",
          ...(options && { options }),
          errors: Array.isArray(errorId)
            ? errorId.map((id) => ({ messageId: id, suggestions, ...errorLoc }))
            : [{ messageId: errorId ?? "error", suggestions, ...errorLoc }],
          output: fixOutput ?? null,
        },
      ],
    });
  }
}

if (failedTests) {
  console.log(`${failedTests} tests failed`);
  process.exit(1);
}
