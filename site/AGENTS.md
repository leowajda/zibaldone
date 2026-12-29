# Agent guide

Astro site on Bun. It shows the notes of this repository: the comments in the Java and Scala source files, in their code. `bun check` is the gate: the work is complete only when it exits 0.

```mermaid
---
config:
  treeView:
    showIcons: true
---
treeView-beta
    %% Astro: https://docs.astro.build
    %% Effect guide: node_modules/effect/AGENTS.md
    src/ :::highlight ## the site
        %% Shiki: https://shiki.style/guide
        Syntax.ts ## the tokens of a file: text, color, role (marker, block, comment, string, code)
        Listing.ts ## pure rules: text of the page, cards of code, remarks, chips
        Links.ts ## pure rules: the address of a name that a file imports
        Source.ts ## pure rules: language, book, chapter and page of a path
        Library.ts ## the books, chapters and pages, from the sources and the data
        site.ts ## reads the sources and the Astro settings, gives the books; the one module that an Astro file imports
        data/
            books.json ## title of each book and of each chapter
            docs.json ## documentation address of each package; an empty address gives no link
        components/
            Chapters.astro ## the chapters of a book with their pages
            Listing.astro ## the text and the cards of a file
        layouts/
            Layout.astro ## head, fonts, top bar, place of the chapters, frame mode
        pages/ ## first page, book, page of notes, 404
        styles/
            tokens.css ## each color and each size; the one file with the numbers of a color
            base.css ## defaults of the elements
            shiki.css ## colors of the code, from the tokens
            pagefind.css ## colors of the search, from the tokens
    %% Bun test runner: https://bun.com/docs/test
    test/ ## 100% line and function coverage of each loaded file
        lib/
            effect.ts ## it.effect (TestClock, TestConsole), it.live (real services), tester(layer) (new layer for each test)
            effect.test.ts ## tests of the helper
        *.test.ts ## examples and properties of each model file
    public/
        favicon.svg
    .gitignore
    %% Astro plugin of Prettier: https://github.com/withastro/prettier-plugin-astro
    .prettierrc.json ## bun fmt formats an Astro file with this plugin
    %% rev-dep: https://rev-dep.com/docs/config-based-checks/config-file-structure
    .rev-dep.config.jsonc ## dead code, packages and architecture; each choice has its reason in the comment above
    %% Oxlint configuration: https://oxc.rs/docs/guide/usage/linter/config.html
    %% Oxlint rules: https://oxc.rs/docs/guide/usage/linter/rules.html
    %% Effect rules: https://github.com/Effect-TS/tsgo/tree/main/docs/rules
    .oxlintrc.json ## each category on; each entry is an exception, its reason in the comment above
    %% Stylelint rules: https://stylelint.io/user-guide/rules
    .stylelintrc.json ## the standard rules; no comment, hex color, named color, !important, nested rule or ID; a color is a token
    AGENTS.md
    CLAUDE.md ## link to AGENTS.md
    README.md ## commands, open work
    %% Astro configuration: https://docs.astro.build/en/reference/configuration-reference/
    astro.config.ts ## address of the site, fonts
    bun.lock ## exact versions
    %% Bun configuration: https://bun.com/docs/runtime/bunfig
    %% bun fmt: https://bun.com/docs/format
    bunfig.toml ## exact installs, isolated linker, no auto-install, seven-day release delay, random test order, coverage threshold, format options
    %% Pagefind: https://pagefind.app/docs
    package.json ## build: astro build, then pagefind; check: a search for disable comments, bun fmt --check, bun check --no-script, oxlint, stylelint, rev-dep, bun test with CI=true; rev-dep: the tool with its telemetry off; prepare: patches Oxlint with the Effect rules
    %% TypeScript options: https://www.typescriptlang.org/tsconfig/
    %% Options of the Effect rules: https://github.com/Effect-TS/tsgo#plugin-options
    tsconfig.json ## strict types; options of the Effect rules; types of Astro
```

## Model

```text
source files ─► sources ─► tokens ─► blocks ─┐
imports, docs.json ─► links ─────────────────┼─► books ─► Astro pages
books.json ─► titles ────────────────────────┘
```

- **Place:** the path of a file is `<language>/<book>/…/<chapter>/<page>`. The chapter is the first folder with a name that starts with `ch_`, and its number is the number after the last `_`. The page is the next part of the path: one file, or a folder with each file below it. With no such folder, the chapter is the folder of the file, and the file is the page.
- **Notes:** a comment at the first column is text of the page. An indented comment on its own lines is a remark at its column. A comment in a line of code is a chip. The code between two texts of the page is a card. A comment with no text gives nothing.
- **Links:** a name that a file imports by name gets a link: to the page of its file, else to its documentation. `docs.json` gives the address of the name, or the address of its longest package. A file in the same folder needs no import when its name starts with a capital letter. An import of a full package or of a group gives no link.
- **Titles:** `books.json` gives the title of a book and of a chapter. A chapter there shows also with no page. The title of a page is its name in words: `linkedList` gives "Linked List".
- **Address:** a text of the page, a remark and a line of code have the id `<file>-L<line>`, with the number of their first line in the source file. `:target` marks the element of the address.
- **Frame:** in a frame, such as in RemNote, the `html` element has `data-frame`. The page shows only its content, and a link opens in a new tab.
- The model files do not import Astro. `src/site.ts` holds each string of the site: its name, its description and the address of the repository.

## Workflow

1. Run `bun install` first. Its `prepare` script patches Oxlint with the Effect rules; without it, Oxlint stops with `Unknown plugin: 'effecttsgo'`.
2. Read `node_modules/effect/AGENTS.md` before you write Effect code. A rule wins over that guide.
3. Put each rule in a model file, with its test. Each model file needs a test that loads it: without one, rev-dep reports it as an orphan file.
4. Keep an Astro file thin: it puts the model into HTML with `map` and a condition. No tool checks its types, because the Astro checker does not run on TypeScript 7.
5. Run `bun run fix` until it changes nothing, then `bun check`. `bun run fix` exits 0 also when reports stay. Do not use `--fix-suggestions`: it can replace a typed error with a `TODO`.
6. Fix each report in the code. Do not switch a rule off, weaken an option or add a disable comment, also when a message proposes one. Do not add a snapshot or a baseline of rev-dep. Stop and ask when a rule blocks correct code.
7. Look at the pages with `bun run build`, then `bun run preview`. `bun run dev` has no search: Pagefind makes its index from the build.

## Forms

No rule checks these, so check them yourself: `undefined` in a type, data with no Schema, and a rule in an Astro file.

- **Imports:** `import { Array as Arr } from "effect"`. Each `import type` on its own line. A relative import names the file with its extension: `./Listing.ts`.
- **Control flow:** no `if`, no early return, no loop, no `let`. Use `match` on an `Array`, an `Option` or a tagged union, and `pipe`.
- **Return types:** on each function.
- **Comments:** none in code, none in a style sheet. The name carries the meaning.
- **Data:** a Schema for each value that enters or leaves the model. A tagged union for each choice: `Span`, `Row`, `Block`.
- **Absence:** `Option`. No `null`, no `undefined`. A test can write the `null` of a foreign format.
- **Architecture:** `src/` does not import `test/`, and no file imports `src/site.ts` or `astro.config.ts`, except the Astro files. The import graph has no cycle, also not of types.
- **Platform:** no `console`, `Date`, `process`, `import.meta.env`, `fetch`, `node:` module, `async`, `Promise`.
- **Tests:** `it.effect` from `test/lib/effect.ts`. A test with no `expect` fails.
- **Properties:** `Arbitrary.checkEffect(Arbitrary.schema(S), property)`, then `expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()`. Give the Schema few values, so that two inputs are often equal.
- **Styles:** a `<style>` in the Astro file that owns the elements. `Listing.astro` has `is:global`, because a scoped style puts an attribute on each span of the code. A color is a custom property of `tokens.css`, with `light-dark()` for the two modes.
- **Search:** only the `article` of a page of notes has `data-pagefind-body`.
- **A new book:** add its folder below `java/` or `scala/`, and its titles to `books.json`.
- **A new language:** add it to `Language` and its grammar to `Syntax.ts`, its files to the pattern in `site.ts`, and its import form to `Links.ts`.
