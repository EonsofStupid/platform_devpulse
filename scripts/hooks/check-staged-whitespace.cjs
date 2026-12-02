// Historical source is preserved byte-for-byte, including old whitespace.
const { spawnSync } = require("node:child_process");

const historical = [
  "alpha/**",
  "OLD_PROJECTS_CSS_TSX/**",
  "recovered/**",
  "interfaces/desktop/src/lib/design/**",
  "interfaces/desktop/src/lib/domains/app/models/feature/setup-wizard/_archive/**",
  "systems/maestro/**",
  "systems/engine/**",
  "systems/devpulse-engine/src/engine/**",
  "systems/devpulse-engine/src/hyde/**",
  "kernel/core/**",
  "kernel/devpulse-maestro/**",
  "kernel/devpulse-clyffy/src/connectome/**",
];
// Files the recovery manifest records as restored byte-for-byte (a destination
// and no reconciled digest) are historical wherever they sit; CI's provenance
// check holds them to their original Git blob. Only staged ones are listed, to
// keep the command line short.
const fs = require("node:fs");
const staged = spawnSync("git", ["diff", "--cached", "--name-only", "-z"], { encoding: "utf8" });
if (staged.error || staged.status !== 0) {
  console.error(staged.error ? staged.error.message : staged.stderr);
  process.exit(1);
}
const stagedPaths = new Set(staged.stdout.split("\0").filter(Boolean));
const verbatim = [];
const manifest = "recovered/repo/SOURCES.tsv";
if (fs.existsSync(manifest)) {
  const [header, ...rows] = fs.readFileSync(manifest, "utf8").split(/\r?\n/);
  const column = Object.fromEntries(header.split("\t").map((name, index) => [name, index]));
  for (const row of rows) {
    const fields = row.split("\t");
    const restoredTo = fields[column.restored_to];
    if (restoredTo && !fields[column.restored_sha256] && stagedPaths.has(restoredTo)) verbatim.push(restoredTo);
  }
}
const excluded = [...historical.map((p) => `:(exclude)${p}`), ...verbatim.map((p) => `:(exclude,literal)${p}`)];
const result = spawnSync("git", ["diff", "--cached", "--check", "--", ".", ...excluded], { stdio: "inherit" });
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
