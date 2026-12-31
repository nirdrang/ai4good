import {
  at,
  languageProblems,
  moduleText,
  nodesOf,
  plainText,
  readFile,
  type Tree,
} from "./language.ts";

const KIT_PARTS = ["Screen", "Group", "Card", "Text", "Tag", "Button", "Choice", "Field"];
const SCREEN_IMPORTS: Record<string, string[] | null> = {
  react: [
    ...["useState", "useMemo", "useCallback", "useEffect", "useRef", "useReducer"],
    "Fragment",
  ],
  "./kit": [...KIT_PARTS, "useNav", "useShared"],
  "./data": null,
};
const JSX_RUNTIME = "react/jsx-runtime";
const REFUSED_ATTRIBUTES = ["className", "style", "dangerouslySetInnerHTML", "ref"];

type Kind = "screen" | "data";

function importProblems(nodes: Tree[], kind: Kind): string[] {
  const allowed = kind === "screen" ? SCREEN_IMPORTS : {};
  const rule =
    kind === "screen"
      ? `Import only from ${Object.keys(allowed)
          .map((name) => `"${name}"`)
          .join(", ")}.`
      : "This file imports nothing.";
  return nodes.flatMap((node) => {
    const from = node.source?.value;
    if (node.type === "ImportDeclaration") {
      if (!Object.hasOwn(allowed, from))
        return [`${at(node)}: "${from}" cannot be imported. ${rule}`];
      const names = allowed[from];
      return !names || node.specifiers.every((one: Tree) => names.includes(one.imported?.name))
        ? []
        : [
            `${at(node)}: "${from}" gives only these names, imported in braces: ${names.join(", ")}.`,
          ];
    }
    return /^Export(All|Named)Declaration$/.test(node.type) && from
      ? [`${at(node)}: "${from}" cannot be exported again from this file.`]
      : [];
  });
}

/** Checks the code that goes into the page, after each change that the builder makes to it. */
function build(source: string, kind: Kind): { problems: string[]; module: string } {
  const { code, tree } = readFile(source, kind === "screen" ? "automatic" : null);
  const problems = [
    ...languageProblems(tree),
    ...importProblems(
      (tree.body as Tree[]).filter((node) => node.source?.value !== JSX_RUNTIME),
      kind,
    ),
  ];
  return { problems, module: moduleText(code, tree) };
}

function checked(check: () => string[]): string[] {
  try {
    return [...new Set(check())];
  } catch (error) {
    return [`The file cannot be read: ${(error as Error).message}.`];
  }
}

function defaultExport(tree: Tree): Tree | undefined {
  for (const node of tree.body as Tree[]) {
    if (node.type === "ExportDefaultDeclaration") return node.declaration;
    const named = node.specifiers?.find((one: Tree) => one.exported?.name === "default");
    if (named) return named.local;
  }
}

function isComponent(tree: Tree, exported: Tree | undefined): boolean {
  const declared = (tree.body as Tree[])
    .map((node) => node.declaration ?? node)
    .flatMap((node) => node.declarations ?? [node])
    .find((node) => exported?.type === "Identifier" && node.id?.name === exported.name);
  const made = declared ? (declared.init ?? declared) : exported;
  return (
    ["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"].includes(made?.type) &&
    !made.async &&
    !made.generator
  );
}

function kitProblems(nodes: Tree[]): string[] {
  const problems: string[] = [];
  const parts = new Map<string, string>();
  for (const node of nodes)
    if (node.type === "ImportDeclaration")
      for (const one of node.specifiers as Tree[])
        if ([...KIT_PARTS, "Fragment"].includes(one.imported?.name))
          parts.set(one.local.name, one.imported.name);
  for (const node of nodes) {
    if (node.type !== "JSXOpeningElement") continue;
    const { name: tag, attributes } = node as Tree & { attributes: Tree[] };
    const name =
      tag.type === "JSXMemberExpression" ? `${tag.object.name}.${tag.property.name}` : tag.name;
    for (const attribute of attributes) {
      if (attribute.type === "JSXSpreadAttribute")
        problems.push(`${at(attribute)}: <${name}> has {...}. Write each attribute by its name.`);
      if (REFUSED_ATTRIBUTES.includes(attribute.name?.name))
        problems.push(
          `${at(attribute)}: <${name}> has ${attribute.name.name}, which is not allowed.`,
        );
    }
    if (parts.get(name) === "Fragment") continue;
    if (!parts.has(name)) {
      problems.push(
        `${at(node)}: <${name}> is not a part of "./kit". Use only ${KIT_PARTS.join(", ")} and fragments.`,
      );
      continue;
    }
    const el = attributes.find((attribute) => attribute.name?.name === "el");
    if (!el?.value || plainText(el.value)?.trim() === "")
      problems.push(
        `${at(node)}: <${name}> has no el. Give it a handle that is unique on the screen.`,
      );
  }
  return problems;
}

function linkProblems(nodes: Tree[], links: readonly string[]): string[] {
  return nodes.flatMap((node) => {
    if (node.type !== "CallExpression") return [];
    const { callee } = node;
    const called = callee.type === "MemberExpression" ? callee.property.name : callee.name;
    const to = plainText(node.arguments[0]);
    if (called !== "go" || to === null || links.includes(to)) return [];
    return [
      `${at(node)}: go("${to}") names no screen. The screens are ${links.map((key) => `"${key}"`).join(", ")}.`,
    ];
  });
}

/** What is wrong with the source of one screen. It reads the source and never runs it. */
export function screenProblems(source: string, links: readonly string[]): string[] {
  return checked(() => {
    const { problems } = build(source, "screen");
    const { tree } = readFile(source, "preserve");
    const nodes = nodesOf(tree);
    if (!isComponent(tree, defaultExport(tree)))
      problems.push(
        "The file has no default export component. Write: export default function Name().",
      );
    return [
      ...problems,
      ...importProblems(nodes, "screen"),
      ...kitProblems(nodes),
      ...linkProblems(nodes, links),
    ];
  });
}

/** What is wrong with the source of the sample data. It reads the source and never runs it. */
export function dataProblems(source: string): string[] {
  return checked(() => build(source, "data").problems);
}

/** The module that the page runs for one file, or null when the file breaks a rule. */
export function moduleOf(source: string, kind: Kind): string | null {
  try {
    const { problems, module } = build(source, kind);
    return problems.length === 0 ? module : null;
  } catch {
    return null;
  }
}
