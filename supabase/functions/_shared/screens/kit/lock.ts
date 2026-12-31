const KIT_TAGS: Record<string, true> = Object.setPrototypeOf(
  {
    div: true,
    main: true,
    header: true,
    section: true,
    h1: true,
    h2: true,
    p: true,
    span: true,
    label: true,
    button: true,
    input: true,
  },
  null,
);
const FEATURES = ["RTCPeerConnection", "webkitRTCPeerConnection", "DOMParser", "XSLTProcessor"];
const METHODS =
  /HTML|^(createElementNS|createDocument|createContextualFragment|write|writeln|execCommand|define|back|forward|go)$/;
const LANGUAGE = [
  ...[Array, Boolean, Date, Error, Intl, JSON, Map, Math, Number, Object, Promise],
  ...[RegExp, Set, String, Symbol, WeakMap],
];

/** Leaves the page only what the kit needs of the browser. */
export function lockPage() {
  // No policy rule turns these browser features off.
  for (const name of FEATURES) Reflect.deleteProperty(window, name);
  for (const { value } of Object.values(Object.getOwnPropertyDescriptors(window))) {
    if (typeof value !== "function") continue;
    for (const owner of [value, value.prototype ?? {}])
      for (const name of Object.getOwnPropertyNames(owner))
        if (METHODS.test(name)) Reflect.deleteProperty(owner, name);
  }

  const { apply } = Reflect;
  const { createElement } = Document.prototype;
  Document.prototype.createElement = function (this: Document, name: string) {
    const tag = `${name}`;
    if (!(tag in KIT_TAGS)) throw new Error(`<${tag}> is not a part of the kit.`);
    return apply(createElement, this, [tag]);
  };
}

function freeze(value: unknown) {
  if (Object(value) !== value || Object.isFrozen(value)) return;
  Object.freeze(value);
  for (const own of Object.values(Object.getOwnPropertyDescriptors(value)))
    [own.value, own.get, own.set].forEach(freeze);
  freeze(Object.getPrototypeOf(value));
}

/** Freezes the language itself and what the page gives to the screens. */
export function lockValues(given: unknown) {
  [...LANGUAGE, given].forEach(freeze);
}
