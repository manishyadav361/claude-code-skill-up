import { z } from "zod";

const schema = z.object({
  APP_URL: z.url(),
  // On Vercel this is injected by the private service binding.
  API_URL: z.url(),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "Run `pnpm setup:env` to create one"),
  ENABLE_IMAGE_CAROUSEL: z.stringbool().default(false),
});

export type Env = z.infer<typeof schema>;

export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    // Names and reasons only: values may be secrets.
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
