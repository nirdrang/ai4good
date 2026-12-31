import { expect, it } from "vitest";
import {
  dataProblems,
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

it("accepts a normal screen", () => {
  const source = `import React, { Fragment, useState, type ReactNode } from "react";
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
              <React.Fragment>{mine.includes(shift.id) && <Tag el="yours">Yours</Tag>}</React.Fragment>
            </Card>
          </Fragment>
        ))}
      </>
      <Group el="more"><Button el="open" onTap={() => nav.go(week)}>Open</Button></Group>
    </Screen>
  );
}`;
  expect(screenProblems(source, ["shifts", "details"])).toEqual([]);
});

it.each([
  ["code that cannot be read", screen("<Text"), /cannot be read/],
  ["await outside a function", screen("", "await 1;"), /cannot be read: .*await/],
  ["no default export", `export const a = 1;`, /no default export component/],
  ["a default export that is no component", `export default 5;`, /no default export component/],
  ["another import", screen("", `import { a } from "./other"; a();`), /Line 2: "\.\/other"/],
  ["a dynamic import", screen("", `const a = import("./kit");`), /Line 2: import\(\)/],
  ["require", screen("", `const a = require("./other");`), /Line 2: .*require\(\)/],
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
    /createElement is not allowed/,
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
  expect(screenProblems(source, ["shifts"]).join("\n")).toMatch(problem);
});

it.each([
  `const A = () => null; export default A;`,
  `function A() { return null; } export { A as default };`,
])("accepts another way to export a component", (source) => {
  expect(screenProblems(source, [])).toEqual([]);
});

it("answers for a component that names itself", () => {
  expect(screenProblems(`const A = A; export default A;`, []).join()).toMatch(/no default export/);
});

it("accepts sample data and refuses an import in it", () => {
  expect(
    dataProblems(`export type A = { id: string };\nexport const all: A[] = [{ id: "a" }];`),
  ).toEqual([]);
  expect(dataProblems(`import { a } from "./kit";\nexport const b = a;`)).toEqual([
    `Line 1: "./kit" cannot be imported. This file imports nothing.`,
  ]);
  expect(dataProblems(`export const a = ;`).join()).toMatch(/cannot be read/);
});
