// Cloud sessions only: installs the packages a fresh container lacks, so checks run at once.
// Never blocks the session: a failure is printed and the session carries on.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

if (process.env.CLAUDE_CODE_REMOTE !== "true") process.exit(0);

const root = resolve(import.meta.dirname, "../..");
const steps = [
  ["pnpm", ["install", "--frozen-lockfile"], root],
  ["uv", ["sync", "--frozen", "--directory", "apps/api"], root],
];
for (const [command, args, cwd] of steps) {
  const { status, error } = spawnSync(command, args, { cwd, stdio: "ignore", timeout: 300_000 });
  if (status !== 0 || error) {
    console.error(`Setup step failed: ${command} ${args.join(" ")}. Run it by hand.`);
  }
}
