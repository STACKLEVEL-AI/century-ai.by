# Website localization

Century publishes **Russian as the default language and Belarusian as the second language**. Each language has 26 content routes, for **52 pages**. Russian uses the root URLs; Belarusian uses `/be/`. Other language catalogs and public route variants have been removed.

| Language | Label | Example URL | HTML language | Open Graph locale |
| --- | --- | --- | --- | --- |
| Russian | Русский | `/platform/` | `ru` | `ru_RU` |
| Belarusian | Беларуская | `/be/platform/` | `be` | `be_BY` |

The menu always lists Russian first and Belarusian second. The URL selects the language. Native links open the equivalent page without JavaScript. After hydration, switching also preserves the query string and fragment. No language preference is stored in cookies or browser storage.

## Shared templates and reviewed catalogs

Page templates live in `src/templates/app/`, component templates in `src/components/` and content in `src/lib/`. English text in these templates supplies stable source keys; it is not an English public version. All public pages, including the default Russian pages, are compiled from the reviewed catalogs.

`src/locales/config.json` defines the default locale, ordered language registry, accessible labels, Open Graph settings, product SEO titles, guide-count grammar, redirect copy and recovery messages. Runtime helpers, metadata, social-image generation, packaging and export validation use this registry.

| Language | Catalogs | Generated modules | Generated routes | Generated diagrams |
| --- | --- | --- | --- | --- |
| Russian | `src/locales/ru/` | `src/generated/ru/` | `src/app/(ru)/` | `public/media/ru/` |
| Belarusian | `src/locales/be/` | `src/generated/be/` | `src/app/(be)/be/` | `public/media/be/` |

Generated files are ignored by Git. Edit maintained templates and catalogs instead. The generator validates every selected locale before changing output files, then removes obsolete generated language directories. Generated SVG directories are excluded from source discovery.

### Messages

Each `messages.json` maps a maintained source path to complete English messages and their translations:

```json
{
  "src/components/HomeIndustries.tsx": {
    "Explore {0}": "Подробнее: {0}"
  }
}
```

Page scopes use `src/templates/app/...`. JSX whitespace is normalized for lookup while intentional spaces between inline elements are preserved. String literals retain meaningful whitespace. Dynamic expressions use `{0}`, `{1}` and subsequent numbered placeholders. Translations may reorder placeholders but must preserve their complete multiset. Missing, duplicated or invented placeholders fail validation.

Use `@field:English message` entries for grammatical context when an object field or JSX attribute needs a different form. Translate complete sentences and check headings split across JSX elements. Routes, IDs, keyboard commands, CSS and code tokens must remain unchanged.

### Diagrams and preserved names

`assets.json` uses source SVG paths such as `public/media/century/diagrams/industry-platform.svg`. It translates visible labels, nested text, titles and descriptions. Both languages have their own generated SVGs with `xml:lang` and the shared fitting rules.

`keep.json` lists deliberate invariants per source file, including official product names, personal names and technical abbreviations. Never use it to bypass ordinary translations. A message cannot be both translated and kept; stale catalog entries are rejected.

The shared footer lockup retains the fixed brand signature **WE LEAVE IN THE AI CENTURY**, including `translate="no"`, `notranslate`, `lang="en"` and `dir="ltr"`. Its homepage destination follows the selected locale. This brand lockup does not add an English language option or page version.

## Terminology

Russian uses natural professional language, **ИИ** for generic artificial intelligence, **рабочие процессы** for workflows and **управление и контроль** for governance. Preserve official Century product names. Keep the scope of source claims about permissions, human review and deployment. Russian guide counts use `Intl.PluralRules("ru")`: **1/21 руководство**, **2/22 руководства**, **0/5/11 руководств**, and **1.5 руководства**. The general suffix is **для ознакомления**; categories use **из категории «{category}»**.

Belarusian retains its reviewed copy and native label **Беларуская**, including **ШІ** in ordinary text. Guide counts use **дапаможнік**, **дапаможнікі**, **дапаможнікаў** and **дапаможніка**, selected by `Intl.PluralRules("be")`.

## Updating content

1. Edit the shared template and update the corresponding entries in both catalogs.
2. Add contextual field overrides where grammar requires them. Preserve only deliberate invariants.
3. Run `npm run locales:check` and resolve missing, stale or invalid entries.
4. Run `npm run test:i18n`, `npm run typecheck`, `npm run build` and `npm run check:export`.

```bash
npm run localize
npm run locales:check
node scripts/i18n/generate.mjs --locale=ru --check
node scripts/i18n/generate.mjs --locale=be --check
node scripts/i18n/generate.mjs --report
```

`--check` and `--report` do not create or alter generated routes, assets or social images. Development, builds and type checks generate both languages automatically. Regenerate after editing source content while the development server is running.

## Metadata, fonts and recovery

Each generated route group has an independent root layout and emits its correct HTML language before hydration. Canonicals use the Russian root URL or the Belarusian `/be/` URL. Reciprocal alternates contain only `ru`, `be` and `x-default`; `x-default` points to Russian. The sitemap contains 52 content routes with matching language links. Homepage structured data lists only the two supported languages.

Social previews are generated at `/og/century-ai-ru.png` and `/og/century-ai-be.png`. Both languages use Inter for Cyrillic headings where the supplied Favorit font lacks the required glyphs. Layout, original photographs and screenshots are shared. Screenshot pixels remain authentic and are checked against `docs/app-capture-provenance.json`; captions, alternative text and open-image labels are translated.

Legacy `/ai-os/` and `/be/ai-os/` routes redirect to the corresponding platform page while preserving queries and fragments. The global `404.html` has `lang="ru"`, one primary heading, and separate Russian and Belarusian recovery sections with native homepage links. Local route-level not-found boundaries are also generated.

## Verification

```bash
npm run test:i18n
npm run locales:check
npm run typecheck
npm run build
npm run check:export
npm run test:e2e
```

Node tests cover compilation, code-token preservation, placeholders, read-only preflight, default-locale generation, URL switching, assets, metadata and Russian/Belarusian plural rules. The export inspector checks all 52 pages, metadata, alternate links, menu order, local links and fragments, source-language leakage, screenshot integrity, localized diagrams, social previews, sitemap, redirects and 404 recovery. Removed language directories must not appear in the export.

Browser tests cover navigation, guide filters, tabs, Russian/Belarusian switching, no-JavaScript pages and narrow layouts.

**CI remains deployment-only.** Local validation and browser tests are not GitHub CI jobs. The existing workflow installs dependencies, builds the static site and publishes it. `DEPLOY_ONLY=true` skips Next.js build-time lint and type checks; run those checks locally before merging.
