// From a fresh clone to a running app: pnpm bootstrap
// Safe to repeat. It never overwrites settings and never replaces data.
import { spawnSync } from "node:child_process";

const read = (command, args) => {
  const { status, stdout } = spawnSync(command, args, { encoding: "utf8" });
  return status === 0 ? stdout.trim() : undefined;
};

const missing = [];
const [major = 0, minor = 0] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18))
  missing.push("Node 22.18 or later: https://nodejs.org");
if (!read("uv", ["--version"])) missing.push("uv: https://docs.astral.sh/uv/");
if (!read("docker", ["info", "--format", "{{.ServerVersion}}"]))
  missing.push("Docker, installed and running: https://docs.docker.com/get-docker/");
if (missing.length > 0) {
  console.error(`Tarry needs:\n${missing.map((item) => `- ${item}`).join("\n")}`);
  process.exit(1);
}

const steps = [
  ["Installing web packages", "pnpm", ["install", "--frozen-lockfile"]],
  ["Installing API packages", "uv", ["sync", "--frozen", "--directory", "apps/api"]],
  ["Creating settings", "pnpm", ["setup:env"]],
  ["Starting the database", "pnpm", ["db:up"]],
  ["Preparing tables", "pnpm", ["db:migrate"]],
  ["Loading sample data, if there is none", "pnpm", ["db:seed"]],
];
for (const [name, command, args] of steps) {
  console.log(`\n${name}…`);
  const { status } = spawnSync(command, args, { stdio: "inherit" });
  if (status !== 0) {
    console.error(`\nStopped at: ${name}. Fix the message above, then run pnpm bootstrap again.`);
    process.exit(1);
  }
}

const hooks = read("git", ["config", "core.hooksPath"]);
if (!hooks && read("git", ["rev-parse", "--git-dir"])) {
  spawnSync("git", ["config", "core.hooksPath", ".githooks"]);
  console.log("\nTurned on the commit check for this clone.");
} else if (hooks && hooks !== ".githooks") {
  console.log(`\nLeft your git hooks at ${hooks}. The checks here live in .githooks.`);
}
console.log("\nReady. Run pnpm dev, then open http://localhost:3000");
