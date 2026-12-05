// Generates the site and app copies of data/curriculum.json.
//   node scripts/build-curriculum.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = JSON.parse(readFileSync(join(root, "data/curriculum.json"), "utf8"));
const data = { courses: src.courses || {}, programmes: src.programmes || {} };
const json = JSON.stringify(data, null, 2);
const note = "Generated from data/curriculum.json by scripts/build-curriculum.mjs. Do not edit by hand.";

writeFileSync(
  join(root, "js/curriculum.js"),
  `/* ${note} */\nwindow.EBB_CURRICULUM = ${json};\n`
);
writeFileSync(
  join(root, "mobile/data/curriculum.ts"),
  `// ${note}\nexport type CurriculumCourse = { name?: string; department?: string };\n` +
    `export type CurriculumProgramme = { alsoCourses?: string[] };\n` +
    `export const curriculum: {\n  courses: Record<string, CurriculumCourse>;\n  programmes: Record<string, CurriculumProgramme>;\n} = ${json};\n`
);
console.log(`curriculum: ${Object.keys(data.courses).length} course names, ${Object.keys(data.programmes).length} programme mapping(s)`);
