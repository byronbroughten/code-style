// Sends every `typescript` import in the importing process to the `typescript-6` alias: TypeScript 7's package ships
// no library API, so a project type-checks on 7 while typescript-eslint, whose peer range stops before 7, and other
// library users such as @rollup/plugin-typescript run on 6.
// Imported first, before any library user, so its first `typescript` import already takes the alias.
import { registerHooks } from "node:module";

const typescriptSpecifier = /^typescript(\/.*)?$/;

registerHooks({
  resolve(specifier, context, nextResolve) {
    const match = typescriptSpecifier.exec(specifier);
    if (match === null) return nextResolve(specifier, context);
    return nextResolve(`typescript-6${match[1] ?? ""}`, {
      ...context,
      parentURL: import.meta.url,
    });
  },
});
