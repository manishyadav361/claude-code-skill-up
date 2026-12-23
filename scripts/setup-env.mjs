// Creates apps/web/.env with a fresh secret. Never overwrites an existing file.
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const example = readFileSync("apps/web/.env.example", "utf8");
const secret = randomBytes(32).toString("base64url");
try {
  writeFileSync(
    "apps/web/.env",
    example.replace(/^BETTER_AUTH_SECRET=$/m, `BETTER_AUTH_SECRET=${secret}`),
    {
      flag: "wx",
      mode: 0o600,
    },
  );
  console.log("Created apps/web/.env");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log("apps/web/.env already exists; left unchanged");
}
