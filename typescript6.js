// Sends `typescript` imports to the `typescript-6` alias, as TypeScript 7 ships no library API for typescript-eslint and other library users; imported before any of them.
import { registerHooks } from "node:module";

const typescriptSpecifier = /^typescript(\/.*)?$/;

registerHooks({
  // eslint-disable-next-line style/parameter-shape -- Node's registerHooks fixes the resolve hook's signature.
  resolve(specifier, context, nextResolve) {
    const match = typescriptSpecifier.exec(specifier);
    if (match === null) return nextResolve(specifier, context);
    return nextResolve(`typescript-6${match[1] ?? ""}`, {
      ...context,
      parentURL: import.meta.url,
    });
  },
});
