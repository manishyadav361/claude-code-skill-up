// Fails on code that has already caused trouble. Each rule matches an entry in docs/known-issues.md.
import { globSync, readFileSync } from "node:fs";

const WEB = "apps/web/src/**/*.{ts,tsx}";
const RULES = [
  {
    files: WEB,
    pattern: /\bzHomeChanges\b/,
    instead: "Send a typed HomeChanges object. zHomeChanges fills in defaults and wipes fields",
  },
  {
    files: WEB,
    pattern: /\bnew Date\(|\bDate\.now\(/,
    instead: "Use apps/web/src/lib/dates.ts",
    except: ["apps/web/src/lib/dates.ts"],
  },
  {
    files: WEB,
    pattern: /\btoLocaleString\(|\bIntl\.NumberFormat\b/,
    instead: "Show the amount.text that the API sends",
    // The highest price someone picks is their own number, not an amount from the API.
    except: ["apps/web/src/features/search/components/SearchFilters.tsx"],
  },
  {
    files: "{apps/web,packages/ui}/src/**/*.tsx",
    pattern: /\btabular-nums\b/,
    instead: "Leave the figures as they are. Fixed-width ones put gaps around commas",
  },
  {
    files: WEB,
    pattern: /\bprocess\.env\b/,
    instead: "Use readEnv from apps/web/src/lib/env.ts, which checks settings",
    except: ["apps/web/src/lib/env.ts"],
  },
  {
    files: "apps/api/app/**/*.py",
    pattern: /\bdatetime\.now\(|\bdate\.today\(|\bdatetime\.utcnow\(/,
    instead: "Use now() or today() from app.core.dates, which know the home's time zone",
    except: ["apps/api/app/core/dates.py"],
  },
];

const problems = [];
for (const { files, pattern, instead, except = [] } of RULES) {
  for (const file of globSync(files)) {
    if (except.includes(file) || file.includes("__tests__")) continue;
    for (const [index, line] of readFileSync(file, "utf8").split("\n").entries()) {
      if (pattern.test(line)) problems.push(`${file}:${index + 1} ${instead}`);
    }
  }
}

if (problems.length > 0) {
  console.error(`${problems.join("\n")}\n\nWhy: docs/known-issues.md`);
  process.exit(1);
}
console.log(`Pattern check passed (${RULES.length} rules)`);
