// Required, not imported: import-x/no-cycle parses each module an import names, and TypeScript's is 9 MB, so every lint of a file importing the preset would parse it.
import { createRequire } from "node:module";

/** @type {typeof import("typescript-6")} */
export const ts = createRequire(import.meta.url)("typescript-6");
