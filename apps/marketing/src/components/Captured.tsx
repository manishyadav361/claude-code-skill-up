import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Artwork taken from the original by the capture script and never committed. It is read when the
 * app is built, and is empty until then.
 */
export function Captured({ file, className }: { file: string; className?: string }) {
  const path = resolve(process.cwd(), "public/reference", file);
  const svg = existsSync(path) ? readFileSync(path, "utf8") : "";
  return (
    <span
      className={className}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: our own captured file, not user input.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
