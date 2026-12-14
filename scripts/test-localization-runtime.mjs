import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const configuration = JSON.parse(await readFile(new URL("../src/locales/config.json", import.meta.url), "utf8"));
const site = { SITE_URL: "https://century-ai.eu", SITE_NAME: "Century" };

// Exercise the actual TypeScript helpers without a browser or a Next.js server.
async function loadModule(path, dependencies) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  });
  const module = { exports: {} };
  const require = name => {
    assert(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);
    return dependencies[name];
  };
  new Function("require", "module", "exports", outputText)(require, module, module.exports);
  return module.exports;
}

const i18n = await loadModule("../src/lib/i18n.ts", { "@/locales/config.json": configuration, "./site": site });
const metadata = await loadModule("../src/lib/metadata.ts", {
  "./i18n": i18n, "./site": site, "./locale": { LOCALE: configuration.defaultLocale },
});
const { defaultLocale, defaultPath, locales, localizedPath, localeForPath, languageAlternates, guideCountLabel } = i18n;

test("Russian is the default and Belarusian is the only alternate", () => {
  assert.equal(defaultLocale, "ru");
  assert.deepEqual(locales, ["ru", "be"]);
  assert.equal(configuration.locales.ru.label, "Русский");
  assert.equal(configuration.locales.be.label, "Беларуская");
});

test("both languages switch to equivalent routes and preserve query/fragment", () => {
  for (const source of locales) {
    for (const target of locales) {
      const sourcePrefix = source === "ru" ? "" : "/be";
      const targetPrefix = target === "ru" ? "" : "/be";
      for (const route of ["/", "/deployment/", "/industries/insurance/", "/blog/choosing-your-first-ai-workflow/"]) {
        const suffix = "?source=menu&query=%D0%98%D0%98#delivery-ownership";
        assert.equal(localizedPath(`${sourcePrefix}${route}${suffix}`, target), `${targetPrefix}${route}${suffix}`);
      }
      assert.equal(localizedPath(`${sourcePrefix}/platform`, target), `${targetPrefix}/platform/`);
      assert.equal(localizedPath(sourcePrefix || "/", target), `${targetPrefix}/`);
    }
  }
  assert.equal(defaultPath("/be/platform/?source=menu#controls"), "/platform/?source=menu#controls");
  assert.equal(localizedPath("/ru/platform/", "ru"), "/platform/");
  assert.equal(localizedPath("/ru/platform/", "be"), "/be/platform/");
});

test("URL language detection ignores queries, similar names and retired languages", () => {
  for (const locale of locales) {
    for (const ending of ["", "/", "/platform/", "?a=1", "#section"]) {
      assert.equal(localeForPath(`/${locale}${ending}`), locale);
    }
  }
  for (const path of ["/", "/deployment/", "/belarus/", "/russian/", "/platform/?lang=be", "/platform/#be", "/en/", "/de/platform/", "/uk/", "/fr/", "/pl/"]) {
    assert.equal(localeForPath(path), "ru");
  }
});

test("external links, fragments and shared assets never acquire a locale prefix", () => {
  const inputs = [
    "https://century-ai.eu/be/", "//example.com/asset", "mailto:team@example.com", "tel:+37512345",
    "#section", "?q=example", "relative/path", "/media/diagram.svg?v=2#caption", "/brand/century-logo.svg",
    "/fonts/font.woff2", "/founders/portrait.webp", "/images/photo.webp", "/og/preview.png", "/_next/static/chunk.js",
    "/sitemap.xml", "/robots.txt", "/media/ru/diagram.svg", "/media/be/diagram.svg",
    "/be/media/diagram.svg", "/ru/og/image.png?share=1", "/be/_next/data/file.json",
    "/og/century-ai-ru.png", "/og/century-ai-be.png",
  ];
  for (const target of locales) for (const input of inputs) assert.equal(localizedPath(input, target), input);
});

test("alternates contain only ru, be and a Russian x-default from either entry point", () => {
  const expected = {
    ru: "https://century-ai.eu/platform/",
    be: "https://century-ai.eu/be/platform/",
    "x-default": "https://century-ai.eu/platform/",
  };
  for (const locale of locales) {
    assert.deepEqual(languageAlternates(localizedPath("/platform/", locale), "https://century-ai.eu/"), expected);
  }
  assert.deepEqual(languageAlternates("/be/", "https://example.test///"), {
    ru: "https://example.test/", be: "https://example.test/be/", "x-default": "https://example.test/",
  });
});

test("Russian and Belarusian guide counts follow integer and fractional plural rules", () => {
  const counts = [0, 1, 2, 5, 11, 12, 14, 21, 22, 25, 101, 111, 112, 1.5];
  const russian = ["руководств", "руководство", "руководства", "руководств", "руководств", "руководств", "руководств", "руководство", "руководства", "руководств", "руководство", "руководств", "руководств", "руководства"];
  const belarusian = ["дапаможнікаў", "дапаможнік", "дапаможнікі", "дапаможнікаў", "дапаможнікаў", "дапаможнікаў", "дапаможнікаў", "дапаможнік", "дапаможнікі", "дапаможнікаў", "дапаможнік", "дапаможнікаў", "дапаможнікаў", "дапаможніка"];
  for (const [index, count] of counts.entries()) {
    assert.equal(guideCountLabel(count, undefined, "ru"), `${count} ${russian[index]} для ознакомления`);
    assert.equal(guideCountLabel(count, undefined, "be"), `${count} ${belarusian[index]} для азнаямлення`);
  }
  assert.equal(guideCountLabel(1, "Первые шаги", "ru"), "1 руководство из категории «Первые шаги»");
  assert.equal(guideCountLabel(2, "Знания", "ru"), "2 руководства из категории «Знания»");
  assert.equal(guideCountLabel(1, "Першыя крокі", "be"), "1 дапаможнік з катэгорыі «Першыя крокі»");
  assert.equal(guideCountLabel(2, "Веды", "be"), "2 дапаможнікі з катэгорыі «Веды»");
});

test("metadata binds canonical, social preview and alternates to each requested language", () => {
  for (const locale of locales) {
    const settings = configuration.locales[locale];
    const result = metadata.pageMetadata("Century AI Platform", "Локальное описание", "/platform/", locale);
    assert.equal(result.alternates.canonical, `${site.SITE_URL}${localizedPath("/platform/", locale)}`);
    assert.deepEqual(result.alternates.languages, languageAlternates("/platform/"));
    assert.equal(result.openGraph.locale, settings.openGraphLocale);
    assert.deepEqual(result.openGraph.alternateLocale, [configuration.locales[locale === "ru" ? "be" : "ru"].openGraphLocale]);
    assert.equal(result.openGraph.images[0].url, `${site.SITE_URL}${settings.socialImage}`);
    assert.equal(result.twitter.images[0].alt, settings.imageAlt);
    assert.equal(result.description, "Локальное описание");
    assert.equal(result.title, `${settings.productTitles["Century AI Platform"] ?? "Century AI Platform"} | Century`);
    const home = metadata.homeMetadata("Заголовок главной", "Описание главной", locale);
    assert.equal(home.title, "Заголовок главной");
    assert.equal(home.openGraph.title, home.title);
    assert.equal(home.alternates.canonical, `${site.SITE_URL}${localizedPath("/", locale)}`);
  }
});

test("metadata without an explicit language uses Russian at the unprefixed URL", () => {
  const result = metadata.pageMetadata("Century AI Platform", "Описание", "/platform/");
  assert.equal(result.alternates.canonical, "https://century-ai.eu/platform/");
  assert.equal(result.openGraph.locale, "ru_RU");
  assert.equal(result.openGraph.images[0].url, "https://century-ai.eu/og/century-ai-ru.png");
});

test("both languages have unique social assets and native recovery copy", () => {
  assert.equal(new Set(locales.map(locale => configuration.locales[locale].socialImage)).size, 2);
  for (const locale of locales) {
    const settings = configuration.locales[locale];
    assert.match(settings.socialImage, /^\/og\/century-ai-(ru|be)\.png$/);
    for (const value of [settings.label, settings.accessibleLabel, settings.imageAlt, settings.redirect.message, ...Object.values(settings.notFound), ...settings.socialPreview.lines]) {
      assert.equal(typeof value, "string");
      assert(value.trim().length > 0);
      assert.match(value, /\p{Script=Cyrillic}/u);
    }
  }
});
