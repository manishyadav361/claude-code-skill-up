import { readEnv } from "./env.ts";

export interface Flags {
  /** Photos on a home's page as a carousel. Off shows the photo grid. */
  enableImageCarousel: boolean;
}

/** Call while handling a request, so a restart is enough to change a flag. */
export function readFlags(source?: Record<string, string | undefined>): Flags {
  return { enableImageCarousel: readEnv(source).ENABLE_IMAGE_CAROUSEL };
}
