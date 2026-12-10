// A leading `_` marks exactly the `private` class members, so a call site shows one without opening its declaration; a `#` member is marked already.
/** @typedef {{ type: string, key?: import("estree").Node, computed?: boolean, accessibility?: string, parameter?: import("estree").Pattern }} ClassMember */

/** @type {import("eslint").Rule.RuleModule} */
export const privateMemberUnderscore = {
  meta: {
    type: "suggestion",
    messages: {
      missing: "{{name}} is `private`: its name starts with `_`.",
      stray:
        "{{name}} isn't `private`: drop its leading `_`, which marks only private members.",
    },
  },
  create(context) {
    /** @param {ClassMember} member */
    function check(member) {
      const key = keyOf(member);
      if (key?.type !== "Identifier" || key.name === "constructor") return;
      const isPrivate = member.accessibility === "private";
      if (isPrivate === key.name.startsWith("_")) return;
      context.report({
        node: key,
        messageId: isPrivate ? "missing" : "stray",
        data: { name: key.name },
      });
    }
    return {
      MethodDefinition: check,
      PropertyDefinition: check,
      AccessorProperty: check,
      TSAbstractMethodDefinition: check,
      TSAbstractPropertyDefinition: check,
      TSAbstractAccessorProperty: check,
      TSParameterProperty: check,
    };
  },
};

// A parameter property's name is its parameter's, behind any default.
/** @param {ClassMember} member */
function keyOf(member) {
  if (member.type !== "TSParameterProperty") {
    return member.computed ? undefined : member.key;
  }
  const { parameter } = member;
  return parameter?.type === "AssignmentPattern" ? parameter.left : parameter;
}
