import { Parser, type Node } from "npm:acorn@8.16.0";
import jsx from "npm:acorn-jsx@5.3.2";
import { getFormattedTokens, transform, type Transform } from "npm:sucrase@3.35.1";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- acorn-jsx gives no types for its nodes
export type Tree = Node & Record<string, any>;

const MAX_LENGTH = 40_000;
const MAX_READS = 5_000_000;
const MAX_DEPTH = 100;

export const GLOBALS = [
  ...["Array", "Boolean", "Date", "Intl", "JSON", "Map", "Math", "Number", "Set", "String"],
  ...["Infinity", "NaN", "undefined", "isFinite", "isNaN", "parseFloat", "parseInt"],
];
export const OBJECT_USES = ["keys", "values", "entries", "fromEntries"];
const REFUSED_NAME = /^(constructor|prototype|__\w+__)$/;
const REFUSED_SYNTAX: Record<string, string> = {
  ThisExpression: "this",
  Super: "super",
  MetaProperty: "new.target or import.meta",
  ClassDeclaration: "class",
  ClassExpression: "class",
  ImportExpression: "import()",
  WhileStatement: "while",
  DoWhileStatement: "do",
  ForStatement: "for (;;)",
};
const NAME_FIELDS: Record<string, string> = {
  MemberExpression: "property",
  Property: "key",
  ImportSpecifier: "imported",
  ExportSpecifier: "exported",
  LabeledStatement: "label",
  BreakStatement: "label",
  ContinueStatement: "label",
};

const REMOVED_BLOCK = /^\S+ +name +(?:namespace|module) .* isType .*\n\S+ +(?:name|string) /m;

const JsxParser = Parser.extend(jsx({ allowNamespaces: false }));

// sucrase can read the same text again for each level around it, so its reads have a limit.
class Metered extends String {
  reads = 0;
  override charCodeAt(index: number) {
    this.reads += 1;
    if (this.reads > MAX_READS) throw new Error("it is too complex");
    return super.charCodeAt(index);
  }
}

export function parseFile(
  source: string,
  jsxRuntime: "automatic" | "preserve" | null,
  keepUnusedImports = false,
) {
  if (source.length > MAX_LENGTH)
    throw new Error(`it is longer than ${MAX_LENGTH} characters. Write less`);
  if (/[\0\p{Cs}]/u.test(source)) throw new Error("it has a character that is not text");
  const refused = /<!--|sourceMappingURL/.exec(source);
  if (refused) throw new Error(`it has ${refused[0]}`);
  const transforms: Transform[] = jsxRuntime ? ["typescript", "jsx"] : ["typescript"];
  if (
    REMOVED_BLOCK.test(getFormattedTokens(new Metered(source) as unknown as string, { transforms }))
  )
    throw new Error("it has a namespace or module block");
  const made = transform(new Metered(source) as unknown as string, {
    transforms,
    jsxRuntime: jsxRuntime ?? undefined,
    production: true,
    disableESTransforms: true,
    keepUnusedImports,
  });
  const code = made.code.replace(/<(?=!--|\/script)/gi, "\\x3c").replace(/\r\n?/g, "\n");
  const tree: Tree = (jsxRuntime === "preserve" ? JsxParser : Parser).parse(code, {
    ecmaVersion: 2021,
    sourceType: "module",
    locations: true,
  });
  return { code, tree };
}

const childrenOf = (node: Tree): [string, Tree][] =>
  Object.entries(node).flatMap(([field, value]) =>
    (Array.isArray(value) ? value : [value])
      .filter((child) => typeof child?.type === "string")
      .map((child): [string, Tree] => [field, child]),
  );

export function nodesOf(node: Tree): Tree[] {
  const nodes = [node];
  for (const one of nodes) for (const [, child] of childrenOf(one)) nodes.push(child);
  return nodes;
}

export const at = (node: Tree) => `Line ${node.loc!.start.line}`;

export function plainText(node: Tree | null | undefined): string | null {
  if (node?.type === "JSXExpressionContainer") return plainText(node.expression);
  if (node?.type === "Literal" && typeof node.value === "string") return node.value;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0)
    return node.quasis[0].value.cooked;
  return null;
}

const isFunction = (node: Tree | null) => /Function/.test(node?.type ?? "");

function boundNames(node: Tree | null): string[] {
  switch (node?.type) {
    case "Identifier":
      return [node.name];
    case "ArrayPattern":
      return node.elements.flatMap((one: Tree) => boundNames(one));
    case "ObjectPattern":
      return node.properties.flatMap((one: Tree) => boundNames(one.value ?? one));
    case "AssignmentPattern":
      return boundNames(node.left);
    case "RestElement":
      return boundNames(node.argument);
    case "VariableDeclaration":
      return node.declarations.flatMap((one: Tree) => boundNames(one.id));
    case "FunctionDeclaration":
      return boundNames(node.id);
    default:
      return [];
  }
}

export function exportedNames(tree: Tree): string[] {
  return (tree.body as Tree[]).flatMap((node) =>
    node.type === "ExportDefaultDeclaration"
      ? ["default"]
      : node.type === "ExportNamedDeclaration"
        ? [
            ...boundNames(node.declaration),
            ...node.specifiers.map((one: Tree) => one.exported.name),
          ]
        : [],
  );
}

function declaredIn(statements: Tree[]): string[] {
  return statements.flatMap((node) =>
    node.type === "ImportDeclaration"
      ? node.specifiers.map((one: Tree) => one.local.name)
      : /Declaration$/.test((node.declaration ?? node).type)
        ? boundNames(node.declaration ?? node)
        : [],
  );
}

function varNames(node: Tree): string[] {
  if (isFunction(node)) return [];
  const own = node.type === "VariableDeclaration" && node.kind === "var" ? boundNames(node) : [];
  return [...own, ...childrenOf(node).flatMap(([, child]) => varNames(child))];
}

function scopeOf(node: Tree, parent: Tree | null): string[] {
  if (node.type === "Program") return [...declaredIn(node.body), ...varNames(node)];
  if (isFunction(node))
    return [
      ...(node.type === "FunctionExpression" ? boundNames(node.id) : []),
      ...node.params.flatMap((one: Tree) => boundNames(one)),
    ];
  if (node.type === "BlockStatement")
    return [...declaredIn(node.body), ...(isFunction(parent) ? varNames(node) : [])];
  if (node.type === "SwitchStatement")
    return declaredIn(node.cases.flatMap((one: Tree) => one.consequent));
  if (/^For/.test(node.type)) return declaredIn([node.left ?? node.init ?? node.body]);
  return node.type === "CatchClause" ? boundNames(node.param) : [];
}

const isKnownUse = (name: string, field: string, parent: Tree) =>
  name === "Object"
    ? parent.type === "MemberExpression" &&
      field === "object" &&
      !parent.computed &&
      OBJECT_USES.includes(parent.property.name)
    : GLOBALS.includes(name);

export function languageProblems(tree: Tree): string[] {
  const problems: string[] = [];
  const say = (node: Tree, text: string) => problems.push(`${at(node)}: ${text}`);

  const visit = (
    node: Tree,
    field: string,
    parent: Tree | null,
    outer: Set<string>[],
    depth: number,
  ) => {
    if (depth > MAX_DEPTH) throw new Error("it is nested too deeply");
    const own = scopeOf(node, parent);
    const scopes = own.length > 0 ? [new Set(own), ...outer] : outer;
    const isDeclared = (name: string) => scopes.some((names) => names.has(name));

    if (Object.hasOwn(REFUSED_SYNTAX, node.type))
      say(node, `${REFUSED_SYNTAX[node.type]} is not allowed.`);
    if (node.type === "Property" && node.kind !== "init")
      say(node, "Getters and setters are not allowed.");
    if (node.type === "ExportNamedDeclaration" && node.declaration?.kind === "let")
      say(node, "export let is not allowed. Export a const, and keep what changes in useShared.");
    if (
      node.type === "Identifier" &&
      (node.name === "$" || !(isDeclared(node.name) || isKnownUse(node.name, field, parent!)))
    )
      say(
        node,
        `"${node.name}" cannot be used here. Use only names that the file declares or imports, and plain JavaScript such as Math, Date and JSON.`,
      );
    if (/^(AssignmentExpression|UpdateExpression|For(In|Of)Statement)$/.test(node.type))
      for (const name of boundNames(node.left ?? node.argument))
        if (!isDeclared(name)) say(node, `"${name}" cannot be changed.`);

    for (const [name, child] of childrenOf(node)) {
      const isName = NAME_FIELDS[node.type] === name;
      const text = isName && !node.computed ? (child.name ?? child.value) : plainText(child);
      if (isName && REFUSED_NAME.test(text ?? "")) say(child, `The name "${text}" is not allowed.`);
      if (isName && !node.computed) continue;
      visit(child, name, node, name === "discriminant" ? outer : scopes, depth + 1);
    }
  };
  visit(tree, "", null, [], 0);
  return problems;
}

export function moduleText(code: string, tree: Tree): string {
  const edits: { start: number; end: number; text: string }[] = [];
  const edit = (start: number, end: number, text: string) => edits.push({ start, end, text });
  const imports: string[] = [];
  const exports: string[] = [];
  const give = (name: string, local: string) => exports.push(`$.exports.${name} = ${local};`);

  for (const node of tree.body as Tree[]) {
    const { declaration, specifiers = [] } = node;
    if (node.type === "ImportDeclaration") {
      edit(node.start, node.end, ";");
      for (const { type, imported, local } of specifiers) {
        const name = type === "ImportDefaultSpecifier" ? "default" : imported?.name;
        imports.push(
          `const ${local.name} = $.import(${JSON.stringify(node.source.value)})${name ? `.${name}` : ""};`,
        );
      }
    } else if (node.type === "ExportNamedDeclaration") {
      edit(node.start, declaration ? node.start + "export".length : node.end, ";");
      for (const name of boundNames(declaration)) give(name, name);
      for (const { exported, local } of specifiers) give(exported.name, local.name);
    } else if (node.type === "ExportDefaultDeclaration") {
      const words = Parser.tokenizer(code.slice(node.start), { ecmaVersion: 2021 });
      words.getToken();
      const end = node.start + words.getToken().end;
      const name = declaration.type === "FunctionDeclaration" && declaration.id?.name;
      edit(node.start, end, name ? ";" : ";$.exports.default =");
      edit(node.end, node.end, ";");
      if (name) give("default", name);
    }
  }
  for (const node of nodesOf(tree)) {
    if (!node.computed) continue;
    const key: Tree = node[NAME_FIELDS[node.type]!];
    edit(key.start, key.start, "$.key((");
    edit(key.end, key.end, "))");
  }

  let text = "";
  let from = 0;
  for (const { start, end, text: added } of edits.sort((a, b) => a.start - b.start)) {
    text += code.slice(from, start) + added;
    from = end;
  }
  return `($) => {${imports.join("")}${text}${code.slice(from)}\n${exports.join("")}}`;
}
