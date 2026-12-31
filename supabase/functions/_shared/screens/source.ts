import { Parser, type Node, type Program } from "npm:acorn@8.16.0";
import jsx from "npm:acorn-jsx@5.3.2";
import { transform } from "npm:sucrase@3.35.1";

const KIT_PARTS = ["Screen", "Group", "Card", "Text", "Tag", "Button", "Choice", "Field"];
const KIT_NAMES = [...KIT_PARTS, "useNav", "useShared"];
const SCREEN_IMPORTS = ["react", "./kit", "./data"];
const BANNED_ATTRIBUTES = ["className", "style", "dangerouslySetInnerHTML"];

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- acorn-jsx gives no types for its nodes
type Tree = Node & Record<string, any>;
type Found = { problems: string[]; tree: Tree | null };

const JsxParser = Parser.extend(jsx({ allowNamespaces: false }));

function parse(source: string, isScreen: boolean): Found {
  try {
    const { code } = transform(source, {
      transforms: isScreen ? ["typescript", "jsx"] : ["typescript"],
      jsxRuntime: "preserve",
    });
    const tree: Program = (isScreen ? JsxParser : Parser).parse(code, {
      ecmaVersion: 2021,
      sourceType: "module",
      locations: true,
    });
    return { problems: [], tree };
  } catch (error) {
    return { problems: [`The file cannot be read: ${(error as Error).message}`], tree: null };
  }
}

function* nodesOf(node: Tree): Generator<Tree> {
  yield node;
  for (const value of Object.values(node))
    for (const child of Array.isArray(value) ? value : [value])
      if (typeof child?.type === "string") yield* nodesOf(child);
}

const at = (node: Tree) => `Line ${node.loc!.start.line}`;

function plainText(node: Tree | null | undefined): string | null {
  if (node?.type === "JSXExpressionContainer") return plainText(node.expression);
  if (node?.type === "Literal" && typeof node.value === "string") return node.value;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0)
    return node.quasis[0].value.cooked;
  return null;
}

function importProblems(nodes: Tree[], allowed: readonly string[]): string[] {
  const rule =
    allowed.length === 0
      ? "This file imports nothing."
      : `Import only from ${allowed.map((name) => `"${name}"`).join(", ")}.`;
  return nodes.flatMap((node) => {
    if (node.type === "ImportDeclaration" && !allowed.includes(node.source.value))
      return [`${at(node)}: "${node.source.value}" cannot be imported. ${rule}`];
    if (
      node.type === "ImportExpression" ||
      (node.type === "CallExpression" && node.callee.name === "require")
    )
      return [`${at(node)}: import() and require() are not allowed. ${rule}`];
    if (
      node.type === "ExportAllDeclaration" ||
      (node.type === "ExportNamedDeclaration" && node.source)
    )
      return [`${at(node)}: "${node.source.value}" cannot be exported again from this file.`];
    return [];
  });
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
  const fragments = new Set<string>();
  const reactNames = new Set<string>();
  for (const node of nodes) {
    if (node.type !== "ImportDeclaration") continue;
    for (const one of node.specifiers as Tree[]) {
      const name = one.imported?.name;
      if (node.source.value === "./kit") {
        if (KIT_PARTS.includes(name)) parts.set(one.local.name, name);
        else if (!KIT_NAMES.includes(name))
          problems.push(
            `${at(node)}: "./kit" gives only these names, imported in braces: ${KIT_NAMES.join(", ")}.`,
          );
      }
      if (node.source.value !== "react") continue;
      if (name === "Fragment") fragments.add(one.local.name);
      if (name === undefined || name === "default") reactNames.add(one.local.name);
    }
  }
  for (const node of nodes) {
    if (node.type === "Identifier" && ["createElement", "cloneElement"].includes(node.name))
      problems.push(`${at(node)}: ${node.name} is not allowed. Write kit parts as JSX.`);
    if (node.type !== "JSXOpeningElement") continue;
    const { name: tag, attributes } = node as Tree & { attributes: Tree[] };
    const name =
      tag.type === "JSXMemberExpression" ? `${tag.object.name}.${tag.property.name}` : tag.name;
    for (const attribute of attributes)
      if (BANNED_ATTRIBUTES.includes(attribute.name?.name))
        problems.push(
          `${at(attribute)}: <${name}> has ${attribute.name.name}, which is not allowed.`,
        );
    const isFragment =
      fragments.has(name) || (name.endsWith(".Fragment") && reactNames.has(tag.object.name));
    if (isFragment) continue;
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
  const { problems, tree } = parse(source, true);
  if (!tree) return problems;
  const nodes = [...nodesOf(tree)];
  if (!isComponent(tree, defaultExport(tree)))
    problems.push(
      "The file has no default export component. Write: export default function Name().",
    );
  return [
    ...problems,
    ...importProblems(nodes, SCREEN_IMPORTS),
    ...kitProblems(nodes),
    ...linkProblems(nodes, links),
  ];
}

/** What is wrong with the source of the sample data. It reads the source and never runs it. */
export function dataProblems(source: string): string[] {
  const { problems, tree } = parse(source, false);
  return tree ? importProblems([...nodesOf(tree)], []) : problems;
}
