import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { assetSources, messagesInSource, parseSource, svgMessages } from "./source.mjs";
import { compileSource, compileSvg, createResolver, generateLocales, validatePlaceholders } from "./generate.mjs";

const filename = "src/components/Example.tsx";
const catalog = (messages = {}, assets = {}, keep = {}) => ({ messages, assets, keep });
function compile(source, messages, options = {}) {
  const errors = [];
  const resolver = createResolver(options.locale || "ru", catalog({ [filename]: messages }), errors);
  const result = compileSource({ filename, source, locale: options.locale || "ru", resolve: resolver.resolve, ...options });
  assert.deepEqual(errors, []);
  assert.deepEqual(parseSource(filename, result).parseDiagnostics, [], "generated TSX must parse");
  return result;
}

test("extractor requires short UI copy while protecting keyboard commands, IDs, types and selectors", () => {
  const source = `
    import type { KeyboardEvent } from "react";
    type Tab = "Home" | "End";
    const rows = [{ id: "Ready", label: "Ready", newLabel: "pending" }];
    function onKeyDown(event: KeyboardEvent) {
      switch (event.key) { case "ArrowRight": return 1; case "Home": return 0; }
      if (event.key === "End") return 2;
      if (["ArrowDown", "ArrowUp"].includes(event.key)) return 3;
      document.querySelector("#Ready");
    }
    const category = "All guides";
    export const View = () => <button id="Ready" className="Ready" aria-controls="Ready" aria-label="Choose">{category === "All guides" ? "Start" : "Continue"}</button>;
  `;
  const keys = messagesInSource(filename, source).map(message => message.key);
  for (const key of ["Ready", "pending", "Choose", "Start", "Continue", "All guides"]) assert.ok(keys.includes(key), key);
  for (const key of ["ArrowRight", "ArrowDown", "ArrowUp", "Home", "End", "#Ready", "react"]) assert.ok(!keys.includes(key), key);
  assert.equal(keys.filter(key => key === "Ready").length, 1);
});

test("complete templates reorder placeholders and recursively translate nested display expressions", () => {
  const source = 'export const View = ({ ok, name }) => <p>{`Hello ${name}, ${ok ? "Ready" : "Later"}!`}</p>;';
  const result = compile(source, { "Hello {0}, {1}!": "{1}: привет, {0}!", Ready: "Готово", Later: "Позже" });
  assert.ok(result.includes('`${ok ? "Готово" : "Позже"}: привет, ${name}!`'));
});

test("placeholder validation rejects missing, duplicated and newly introduced expressions", () => {
  assert.doesNotThrow(() => validatePlaceholders("{0} then {1}", "{1}, затем {0}"));
  assert.throws(() => validatePlaceholders("{0} then {1}", "{0}"), /placeholders differ/);
  assert.throws(() => validatePlaceholders("{0} then {1}", "{0} {0} {1}"), /placeholders differ/);
  assert.throws(() => validatePlaceholders("{0}", "{2}"), /placeholders differ/);
});

test("context overrides and literal whitespace survive migration; JSX entities decode once", () => {
  const source = 'const data = { title: "Insurance", operationLabel: "Insurance" }; export const View = () => <p>Security &amp; control<br />{" A tested workflow\\nA team "}</p>;';
  const result = compile(source, {
    Insurance: "Страхование", "@operationLabel:Insurance": "страховании",
    "Security & control": "Безопасность и контроль", " A tested workflow\nA team ": " Проверенный процесс\nКоманда ",
  });
  assert.ok(result.includes('title: "Страхование", operationLabel: "страховании"'));
  assert.ok(result.includes('{"Безопасность и контроль"}'));
  assert.ok(result.includes('" Проверенный процесс\\nКоманда "'));
});

test("route templates prefix once and retain query/fragment suffixes, while imports and assets keep their roles", () => {
  const source = `
    import styles from "./Example.module.css";
    import FooterBrand from "@/components/FooterBrand";
    import Other from "./Other";
    const items = [{ href: "/platform/?mode=cloud#controls", label: "Platform" }];
    export const View = ({ slug, query }) => <a href={\`/blog/\${slug}/?q=\${query}#details\`}><img src="/media/diagram.svg" alt="" /><FooterBrand href="/" /></a>;
    const absolute = \`\${SITE_URL}/platform/\`;
  `;
  const result = compile(source, { Platform: "Платформа" }, {
    locale: "be",
    routeRoots: new Set(["blog", "platform"]),
    destinations: new Map([["src/components/Other.tsx", "src/generated/be/components/Other.tsx"]]),
    assetMap: new Map([["/media/diagram.svg", "/media/be/diagram.svg"]]),
  });
  assert.ok(result.includes('href: "/be/platform/?mode=cloud#controls"'));
  assert.ok(result.includes('`/be/blog/${slug}/?q=${query}#details`'));
  assert.ok(result.includes('`${SITE_URL}/be/platform/`'));
  assert.ok(result.includes('src={"/media/be/diagram.svg"}'));
  assert.ok(result.includes('from "@/components/Example.module.css"'));
  assert.ok(result.includes('from "@/components/FooterBrand"'));
  assert.ok(result.includes('from "@/generated/be/components/Other"'));
  assert.ok(!result.includes('${slug}/be/'));
});

test("Russian default routes stay at the root while using Russian modules and diagrams", () => {
  const source = `
    import Other from "./Other";
    const items = [{ href: "/platform/?mode=cloud#controls", label: "Platform" }];
    export const View = ({ slug, query }) => <a href={\`/blog/\${slug}/?q=\${query}#details\`}><img src="/media/diagram.svg" alt="" /></a>;
    const absolute = \`\${SITE_URL}/platform/\`;
  `;
  const result = compile(source, { Platform: "Платформа" }, {
    routeRoots: new Set(["blog", "platform"]),
    destinations: new Map([["src/components/Other.tsx", "src/generated/ru/components/Other.tsx"]]),
    assetMap: new Map([["/media/diagram.svg", "/media/ru/diagram.svg"]]),
  });
  assert.ok(result.includes('href: "/platform/?mode=cloud#controls"'));
  assert.ok(result.includes('`/blog/${slug}/?q=${query}#details`'));
  assert.ok(result.includes('`${SITE_URL}/platform/`'));
  assert.ok(result.includes('src={"/media/ru/diagram.svg"}'));
  assert.ok(result.includes('from "@/generated/ru/components/Other"'));
  assert.ok(!result.includes('"/ru/platform/'));
});

test("SVG coverage includes title, description and nested tspans with named and numeric entities", () => {
  const source = '<svg xmlns="http://www.w3.org/2000/svg"><title>Team &amp; review</title><desc>Source &#x26; result</desc><text x="10" y="20">Human <tspan>review</tspan></text></svg>';
  const file = "public/media/example.svg";
  const messages = svgMessages(source);
  assert.deepEqual(messages.map(message => message.key), ["Team & review", "Source & result", "Human", "review"]);
  const errors = [];
  const resolver = createResolver("ru", catalog({}, { [file]: { "Team & review": "Команда и проверка", "Source & result": "Источник и результат", Human: "Человек", review: "проверяет" } }), errors);
  const result = compileSvg({ source, messages, filename: file, locale: "ru", resolve: resolver.resolve });
  assert.ok(result.includes('xml:lang="ru"'));
  assert.ok(result.includes('Человек <tspan>проверяет</tspan>'));
  assert.deepEqual(errors, []);
  const incomplete = createResolver("be", catalog({}, { [file]: { Human: "Чалавек" } }), errors);
  compileSvg({ source, messages, filename: file, locale: "be", resolve: incomplete.resolve });
  assert.equal(errors.filter(error => error.includes("missing")).length, 3);
});

test("all locales use the existing SVG slot fitting", () => {
  const source = '<svg xmlns="http://www.w3.org/2000/svg"><text x="640" y="419" font-size="28">Human review</text></svg>';
  for (const locale of ["ru", "be"]) {
    const result = compileSvg({ source, messages: svgMessages(source), filename: "public/media/insurance/platform.svg", locale, resolve: () => "A deliberately very long translated diagram label that must stay inside the original slot" });
    assert.match(result, /textLength="478"/);
    assert.match(result, /lengthAdjust="spacingAndGlyphs"/);
    assert.match(result, new RegExp(`xml:lang="${locale}"`));
  }
});

async function fixture() {
  const temporary = path.join(process.cwd(), ".localizations");
  await mkdir(temporary, { recursive: true });
  const root = await mkdtemp(path.join(temporary, "i18n-fixture-"));
  const put = async (name, content) => {
    await mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await writeFile(path.join(root, name), typeof content === "string" ? content : JSON.stringify(content));
  };
  await put("src/locales/config.json", { defaultLocale: "ru", locales: { ru: {}, be: {} } });
  await put("src/templates/app/page.tsx", 'export default function Page() { return <h1>Welcome</h1>; }');
  await put("src/components/Example.tsx", 'export const View = () => <p>Ready</p>;');
  await put("src/lib/locale.ts", 'export const LOCALE = "ru";');
  await put("public/media/original.svg", '<svg><text>Review</text></svg>');
  await put("public/media/pl/stale.svg", '<svg><text>Obsolete Polish text</text></svg>');
  await put("public/media/sr/stale.svg", '<svg><text>Obsolete Serbian text</text></svg>');
  await put("public/media/cs/stale.svg", '<svg><text>Obsolete Czech text</text></svg>');
  await put("src/app/(de)/de/page.tsx", 'export default function Page() { return <h1>Old German page</h1>; }');
  await put("src/generated/de/sentinel.txt", "obsolete generated locale");
  const phrases = {
    ru: { welcome: "Добро пожаловать", ready: "Готово", review: "Проверка" },
    be: { welcome: "Вітаем", ready: "Гатова", review: "Праверка" },
  };
  for (const [locale, copy] of Object.entries(phrases)) {
    await put(`src/locales/${locale}/messages.json`, { "src/templates/app/page.tsx": { Welcome: copy.welcome }, "src/components/Example.tsx": { Ready: copy.ready } });
    await put(`src/locales/${locale}/assets.json`, { "public/media/original.svg": { Review: copy.review } });
    await put(`src/locales/${locale}/keep.json`, {});
    await put(`src/generated/${locale}/sentinel.txt`, "previous successful generation");
  }
  return { root, put };
}

async function snapshot(directory, prefix = "") {
  const entries = await readdir(path.join(directory, prefix), { withFileTypes: true });
  const result = {};
  for (const entry of entries) {
    const name = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) Object.assign(result, await snapshot(directory, name));
    else result[name] = (await readFile(path.join(directory, name))).toString("base64");
  }
  return result;
}

test("check is read-only and SVG discovery excludes every generated locale subtree", async () => {
  const { root } = await fixture();
  try {
    assert.deepEqual([...await assetSources(root, ["ru", "be"])].map(([file]) => file), ["public/media/original.svg"]);
    const before = await snapshot(root);
    const result = await generateLocales({ root, check: true, socialImages: false });
    assert.equal(result.summaries.length, 2);
    assert.deepEqual(await snapshot(root), before);
    assert.ok(result.outputs.has("src/generated/ru/components/Example.tsx"));
    assert.ok(result.outputs.has("src/generated/be/components/Example.tsx"));
    assert.ok(result.outputs.get("src/app/(ru)/page.tsx").includes("Добро пожаловать"));
    assert.ok(result.outputs.get("src/app/(be)/be/page.tsx").includes("Вітаем"));
    assert.ok(!result.outputs.has("src/app/(ru)/ru/page.tsx"));
    assert.ok(![...result.outputs.keys()].some(file => file.includes("media/ru/pl/")));
    await generateLocales({ root, socialImages: false });
    const generated = await snapshot(root);
    assert.ok(!Object.hasOwn(generated, "public/media/pl/stale.svg"));
    assert.ok(!Object.hasOwn(generated, "public/media/sr/stale.svg"));
    assert.ok(!Object.hasOwn(generated, "public/media/cs/stale.svg"));
    assert.ok(!Object.hasOwn(generated, "src/generated/de/sentinel.txt"));
    assert.ok(!Object.hasOwn(generated, "src/app/(de)/de/page.tsx"));
    assert.ok(!Object.hasOwn(generated, "src/generated/ru/sentinel.txt"));
    assert.ok(Object.hasOwn(generated, "public/media/ru/original.svg"));
    assert.ok(Object.hasOwn(generated, "public/media/be/original.svg"));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("missing copy or stale catalogs abort every locale before changing existing output", async () => {
  const { root, put } = await fixture();
  try {
    await put("src/locales/ru/messages.json", { "src/templates/app/page.tsx": { Welcome: "Добро пожаловать", "Removed heading": "Удалённый заголовок" } });
    const before = await snapshot(root);
    await assert.rejects(generateLocales({ root, socialImages: false }), error => /missing.*Ready/.test(error.message) && /stale.*Removed heading/.test(error.message));
    assert.deepEqual(await snapshot(root), before);
    await put("src/locales/ru/messages.json", { "src/templates/app/page.tsx": { Welcome: "Добро пожаловать" }, "src/components/Example.tsx": { Ready: "Готово" } });
    await put("public/media/original.svg", '<svg><text>Review</text><text>New label</text></svg>');
    const withNewSvg = await snapshot(root);
    await assert.rejects(generateLocales({ root, socialImages: false }), /missing.*New label/);
    assert.deepEqual(await snapshot(root), withNewSvg);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("metadata wrappers and LOCALE are bound explicitly without copying shared metadata logic", () => {
  const resolve = () => { throw new Error("Shared metadata must not be cataloged"); };
  const output = compileSource({ filename: "src/lib/metadata.ts", source: "throw new Error('not copied');", locale: "ru", resolve });
  assert.ok(output.includes('from "@/lib/metadata"'));
  assert.ok(output.includes('page(title, description, path, "ru")'));
  assert.ok(output.includes('home(title, description, "ru")'));
  assert.ok(!output.includes("not copied"));
  const locale = compileSource({ filename: "src/lib/locale.ts", source: 'export const LOCALE = "ru";', locale: "be", resolve });
  assert.ok(locale.includes('LOCALE: Locale = "be"'));
});

test("the default locale can be generated explicitly and retired locales are rejected", async () => {
  const { root } = await fixture();
  try {
    const result = await generateLocales({ root, locales: ["ru"], check: true, socialImages: false });
    assert.deepEqual(result.locales, ["ru"]);
    assert.ok(result.outputs.has("src/app/(ru)/page.tsx"));
    assert.ok(!result.outputs.has("src/app/(be)/be/page.tsx"));
    await assert.rejects(generateLocales({ root, locales: ["en"], check: true }), /configured locale/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
