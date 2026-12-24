import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const now = new Date();
const pad = (value) => String(value).padStart(2, "0");
const stamp = `v${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;

const target = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "buildInfo.ts",
);

writeFileSync(
  target,
  `// 由 scripts/stamp-build.mjs 在 build 时自动生成\nexport const BUILD_STAMP = "${stamp}";\n`,
  "utf8",
);

console.log(`build stamp: ${stamp}`);