import { expect, it } from "vitest";
import {
  dataProblems,
  linkedScreens,
  screenProblems,
} from "../../../supabase/functions/_shared/screens/source.ts";

const screen = (
  body: string,
  imports = "",
) => `import { Screen, Text, Button, useNav } from "./kit";
${imports}
export default function Shifts() {
  const nav = useNav();
  return <Screen el="shifts" title="Shifts">${body}</Screen>;
}`;

const DATA = `export type Shift = { id: string; name: string };
export const shifts: Shift[] = [];
export function free() { return 1; }`;

it("accepts a normal screen", () => {
  const source = `import { Fragment, useState, type ReactNode } from "react";
import { Button, Card, Choice, Field, Group, Screen, Tag, Text, useNav, useShared } from "./kit";
import { shifts, type Shift } from "./data";

const row = (shift: Shift): ReactNode => <Text el={\`name-\${shift.id}\`}>{shift.name}</Text>;

export default function Shifts() {
  const { go } = useNav();
  const nav = useNav();
  const [mine] = useShared<string[]>("mine", []);
  const [week, setWeek] = useState<string>("one");
  return (
    <Screen el="shifts" title="Shifts">
      <Choice el="week" options={[{ id: "one", label: "One" }]} value={week} onPick={setWeek} />
      <Field el="find" label="Find" value="" onChange={() => {}} />
      <>
        {shifts.map((shift) => (
          <Fragment key={shift.id}>
            <Card el={\`shift-\${shift.id}\`} onTap={() => go("details", { id: shift.id })}>
              {row(shift)}
              {mine.includes(shift.id) && <Tag el="yours">Yours</Tag>}
            </Card>
          </Fragment>
        ))}
      </>
      <Group el="more"><Button el="open" onTap={() => nav.go(week)}>Open</Button></Group>
    </Screen>
  );
}`;
  expect(screenProblems(source, ["shifts", "details"], DATA)).toEqual([]);
});

it.each([
  ["code that cannot be read", screen("<Text"), /cannot be read/],
  ["await outside a function", screen("", "await 1;"), /cannot be read: .*await/],
  ["no default export", `export const a = 1;`, /no default export component/],
  ["a default export that is no component", `export default 5;`, /no default export component/],
  ["another import", screen("", `import { a } from "./other"; a();`), /Line 2: "\.\/other"/],
  ["a dynamic import", screen("", `const a = import("./kit");`), /Line 2: import\(\)/],
  ["require", screen("", `const a = require("./other");`), /Line 2: "require" cannot be used/],
  ["an export from another file", screen("", `export * from "./other";`), /Line 2: "\.\/other"/],
  ["a named export from another file", screen("", `export { a } from "./other";`), /Line 2/],
  [
    "a kit name that is not a part",
    screen("", `import { NavContext } from "./kit"; NavContext;`),
    /Line 2/,
  ],
  ["an HTML element", screen("\n<div>Hi</div>"), /Line 6: <div> is not a part/],
  [
    "an element that the file makes",
    screen("<Row />", "const Row = () => null;"),
    /<Row> is not a part/,
  ],
  [
    "an element made without JSX",
    screen("", `import { createElement } from "react"; createElement("div");`),
    /Line 2: "react" gives only these names/,
  ],
  [
    "the whole of react",
    screen("", `import React from "react"; React.useState;`),
    /Line 2: "react" gives only these names/,
  ],
  [
    "react under one name",
    screen("", `import * as React from "react"; React.useState;`),
    /Line 2: "react" gives only these names/,
  ],
  ["a ref", screen(`<Text el="a" ref={() => {}}>Hi</Text>`), /<Text> has ref/],
  [
    "attributes that it does not name",
    screen(`<Text el="a" {...{}}>Hi</Text>`),
    /<Text> has {...}/,
  ],
  ["className", screen(`<Text el="a" className="b">Hi</Text>`), /<Text> has className/],
  ["style", screen(`<Text el="a" style={{}}>Hi</Text>`), /<Text> has style/],
  [
    "raw HTML",
    screen(`<Text el="a" dangerouslySetInnerHTML={{ __html: "" }} />`),
    /has dangerouslySetInnerHTML/,
  ],
  ["a part without a handle", screen("\n<Text>Hi</Text>"), /Line 6: <Text> has no el/],
  ["a part with an empty handle", screen(`<Text el="">Hi</Text>`), /<Text> has no el/],
  [
    "a link to no screen",
    screen(`\n<Button el="a" onTap={() => nav.go("gone")}>Go</Button>`),
    /Line 6: go\("gone"\)/,
  ],
])("refuses %s", (_name, source, problem) => {
  expect(screenProblems(source, ["shifts"], DATA).join("\n")).toMatch(problem);
});

it.each([
  ["a name of the browser", `window;`, "window"],
  ["a name in a typeof", `typeof document;`, "document"],
  ["a name with an escape", `w\\u0069ndow;`, "window"],
  ["a name of a block, outside it", `{ const window = 1; } window;`, "window"],
  ["a name of a function, outside it", `function f(window: any) {} window;`, "window"],
  ["a name of the body, in a parameter", `function f(a = window) { var window = 1; }`, "window"],
  ["a name of a case, in its switch", `switch (window) { case 1: let window = 1; }`, "window"],
  ["a declaration that is only a type", `declare const window: any; window;`, "window"],
  ["a short property", `const a = { window };`, "window"],
  ["a name inside a function", `const a = () => window;`, "window"],
  ["the arguments", `function f() { return arguments; }`, "arguments"],
  ["code from text", `eval("1");`, "eval"],
  ["a timer", `setTimeout(() => {}, 1);`, "setTimeout"],
  ["Object as a value", `const a = Object;`, "Object"],
  ["another use of Object", `Object.assign({}, {});`, "Object"],
  ["a computed use of Object", `const keys = "assign"; Object[keys]({});`, "Object"],
  ["the name of the page tools", `const $ = 1;`, "$"],
])("refuses %s", (_name, code, name) => {
  expect(screenProblems(screen("", code), [], DATA).join("\n")).toContain(
    `Line 2: "${name}" cannot be used here.`,
  );
});

it.each([
  ["a change of a plain name", `Math = 1;`, /"Math" cannot be changed/],
  ["a change by a pattern", `[{ a: Math }] = [{ a: 1 }];`, /"Math" cannot be changed/],
  ["a change by a loop", `for (Math of [1]);`, /"Math" cannot be changed/],
  ["a count of a plain name", `Math++;`, /"Math" cannot be changed/],
  ["this", `function f(this: any) { return this; }`, /this is not allowed/],
  ["super", `const a = { b() { return super.b; } };`, /super is not allowed/],
  ["new.target", `function f() { return new.target; }`, /new\.target or import\.meta is not/],
  ["import.meta", `import.meta;`, /it has import\.meta/],
  ["a class", `class A {}`, /class is not allowed/],
  ["a getter", `const a = { get b() { return 1; } };`, /Getters and setters are not/],
  ["a setter", `const a = { set b(c) {} };`, /Getters and setters are not/],
  ["an exported name that can change", `export let a = 1;`, /export let is not allowed/],
  ["while", `while (false) {}`, /while is not allowed/],
  ["do", `do {} while (false);`, /do is not allowed/],
  ["a counting loop", `for (let i = 0; i < 1; i++) {}`, /for \(;;\) is not allowed/],
  ["a refused property", `[].constructor;`, /name "constructor" is not allowed/],
  ["a refused optional property", `[]?.constructor;`, /name "constructor" is not allowed/],
  ["a refused property with an escape", `[].con\\u0073tructor;`, /name "constructor" is not/],
  ["a refused property as text", `[]["prototype"];`, /name "prototype" is not allowed/],
  ["a refused property as a template", "[][`prototype`];", /name "prototype" is not allowed/],
  ["a refused key", `const a = { __proto__: null };`, /name "__proto__" is not allowed/],
  ["a refused key as text", `const a = { "__proto__": null };`, /name "__proto__" is not allowed/],
  ["a refused key in a pattern", `const { constructor: a } = [];`, /name "constructor" is not/],
  ["a hidden setter", `[].__defineSetter__("a", () => {});`, /name "__defineSetter__" is not/],
])("refuses %s in a screen and in the sample data", (_name, code, problem) => {
  expect(screenProblems(screen("", code), [], DATA).join("\n")).toMatch(problem);
  expect(dataProblems(code).join("\n")).toMatch(problem);
});

it("accepts each declared name and the plain language", () => {
  const code = `
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import * as data from "./data";
type Kind = "a" | "b";
enum State { Open, Full }
const names: Record<string, string> = { window: "Window", class: "Class" };
const { window, a: { b = window } = { b: "b" }, ...rest } = { ...names } as any;
export const [document, , ...others] = ["one", "two", "three"];
var self = 1;
function count(this_: number, { name }: { name: string }, ...all: string[]): number {
  if (all.length > 0) { var late = name; }
  switch (this_) { case 1: { const top = late; return Number(top); } default: let left = 2; return left; }
}
const named = function again(n: number): number { return n > 0 ? again(n - 1) : n; };
function wait() { try { named(1); } catch (error) { return String(error); } finally { self += 1; } }
export function* each() { for (const one of others) yield one; }
outer: for (const key in rest) { for (const [at, one] of Object.entries(names)) { if (at === key) continue outer; names[key] = one; } }
const all = [Math.max(0, NaN, Infinity), JSON.stringify(data[b as keyof typeof data] ?? undefined), new Date(0).getTime(), isNaN(parseInt("1")), isFinite(parseFloat("1")), new Map(Object.entries(names)), new Set(Object.keys(names)), Array.from({ length: 2 }, (_, index) => index), Boolean(document), Object.values(names), Object.fromEntries([]), new Intl.NumberFormat("en").format(1), "a (b) c".replace(/\\(/g, ""), State.Open];
const uses = [useCallback, useEffect, useMemo, useReducer, useRef, count, named, wait, each, all];
uses.length;`;
  expect(screenProblems(screen("", code), [], DATA)).toEqual([]);
});

it.each([
  ["nested defaults", `const a = ${"(a=".repeat(40)}1${")=>1".repeat(40)};`],
  ["nested defaults with comments", `const a = ${"(a=/*)*/".repeat(40)}1${")=>1".repeat(40)};`],
  ["a deep sum", `const a = 1; ${"a+".repeat(15_000)}a;`],
  ["deep blocks", `${"{".repeat(300)}${"}".repeat(300)}`],
  ["a long file", `const a = "${"a".repeat(40_000)}";`],
  ["a character that no text has", `const a = "\0";`],
  ["half of a character", `const a = "\ud800";`],
  ["the start of a comment in HTML", `const a = "<!--";`],
  ["a link to a source map", `//# sourceMappingURL=a.map`],
])("refuses %s, and soon", (_name, code) => {
  const start = performance.now();
  expect(screenProblems(screen("", code), [], DATA).join("\n")).toMatch(
    /cannot be read: it|call stack/,
  );
  expect(dataProblems(code).join("\n")).toMatch(/cannot be read: it|call stack/);
  expect(performance.now() - start).toBeLessThan(10_000);
});

it.each([
  [`import other from "other";`, '"other" cannot be imported'],
  [`import { a } from "https://other.example/a.js";`, "cannot be imported"],
  [`import other = require("other");`, "require cannot be used"],
])("refuses %s when nothing uses it, in a screen and in the sample data", (code, problem) => {
  expect(screenProblems(screen("", code), [], DATA).join("\n")).toContain(`Line 2: `);
  expect(screenProblems(screen("", code), [], DATA).join("\n")).toContain(problem);
  expect(dataProblems(code).join("\n")).toContain(problem);
});

it("refuses a comment that changes how the drawing is compiled", () => {
  const code = `/** @jsxImportSource other */`;
  expect(screenProblems(screen("", code), [], DATA).join("\n")).toContain("@jsx");
  expect(dataProblems(code).join("\n")).toContain("@jsx");
});

it.each([
  ["const a = 1; const b = 2; const x = async (a) => {} ? a : b; x;", "async is not allowed"],
  ["const x = async () => 1; x;", "async is not allowed"],
  ["const of = 1; const x\nof;", "A const needs a value"],
])("refuses code that would leave the whole flow blank: %s", (code, problem) => {
  expect(screenProblems(screen("", code), [], DATA).join("\n")).toContain(problem);
  expect(dataProblems(code).join("\n")).toContain(problem);
});

it("asks for each link that the plan gives the screen", () => {
  const drawing = screen(
    "",
    `const open = (nav: { go(key: string): void }) => nav.go("one"); open;`,
  );
  expect(screenProblems(drawing, ["one", "two"], DATA, ["one"])).toEqual([]);
  expect(screenProblems(drawing, ["one", "two"], DATA, ["one", "two"])).toEqual([
    'Nothing opens the screen "two". The plan opens it from here, with go("two").',
  ]);
});

it("accepts a type that is imported without the word type", () => {
  const code = `import { ReactNode } from "react";
import { ScreenProps } from "./kit";
import { Shift } from "./data";
const row = (shift: Shift, props: ScreenProps): ReactNode => shift.name + props.title;
row;`;
  expect(screenProblems(screen("", code), [], DATA)).toEqual([]);
});

it("refuses a name that the sample data does not export, and lists what it does", () => {
  const code = `import other, { shifts, bookings as mine, free } from "./data"; [other, shifts, mine, free];`;
  expect(screenProblems(screen("", code), [], DATA)).toEqual([
    'Line 2: "./data" does not export "default". It exports shifts, free.',
    'Line 2: "./data" does not export "bookings". It exports shifts, free.',
  ]);
  const every = `const a = 1; export { a as b }; export const [c, { d }] = [1, { d: 2 }]; export default a;`;
  const used = `import e, { b, c, d } from "./data"; [b, c, d, e];`;
  expect(screenProblems(screen("", used), [], every)).toEqual([]);
});

it("reads the screens that a source links to", () => {
  const code = `const { go } = nav; const key = "week"; go("details"); go(\`rota\`); go(key); // go("old")`;
  const button = `<Button el="a" onTap={() => nav.go("details", { id: "go" })}>Go</Button>`;
  expect(linkedScreens(screen(button, code))).toEqual(["details", "rota"]);
});

it.each([
  `const A = () => null; export default A;`,
  `function A() { return null; } export { A as default };`,
])("accepts another way to export a component", (source) => {
  expect(screenProblems(source, [], DATA)).toEqual([]);
});

it("answers for a component that names itself", () => {
  expect(screenProblems(`const A = A; export default A;`, [], DATA).join()).toMatch(
    /no default export/,
  );
});

it("accepts sample data and refuses an import in it", () => {
  expect(
    dataProblems(`export type A = { id: string };\nexport const all: A[] = [{ id: "a" }];`),
  ).toEqual([]);
  expect(dataProblems(`import { a } from "./kit";\nexport const b = a;`)).toEqual([
    `Line 1: "./kit" cannot be imported. This file imports nothing.`,
  ]);
  expect(dataProblems(`export default window;`).join()).toMatch(/"window" cannot be used/);
  expect(dataProblems(`export const a = ;`).join()).toMatch(/cannot be read/);
});
