import { setupServer } from "msw/node";

/** Shared mock server. Tests add handlers with `server.use(...)`. */
export const server = setupServer();
