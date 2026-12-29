# Agent guide

Astro site on Bun, made from the [Katagami](https://github.com/leowajda/katagami) template. It shows the notes of this repository: the comments in the Java and Scala source files, in their code. `bun check` is the gate: the work is complete only when it exits 0.

```mermaid
---
config:
  treeView:
    showIcons: true
---
treeView-beta
    %% Astro: https://docs.astro.build
    src/ :::highlight
        %% Shiki: https://shiki.style/guide
        Source.ts ## a source file: its language, its place (book, chapter, page) and its tokens
        Listing.ts ## the tokens as blocks: text of the page, cards of code, remarks, chips
        Links.ts ## the address of a name that a file imports
        Library.ts ## the books, chapters and pages
        site.ts ## reads the sources and the catalog; the one module that an Astro file imports
        catalog.json ## titles of the books and chapters; documentation address of each package
        styles/
            global.css ## colors, sizes and defaults of the elements; the one file with the numbers of a color
        components/ ## the chapters of a book; the text and the cards of a file
        layouts/ ## head, fonts, top bar, frame mode
        pages/ ## first page, book, page of notes, 404
    %% Bun test runner: https://bun.com/docs/test
    test/ ## 100% line and function coverage
        Library.test.ts ## examples and properties of the model
        lib/
            effect.ts ## it.effect, as in Katagami
    %% Oxlint: https://oxc.rs/docs/guide/usage/linter/config.html
    .oxlintrc.json ## the rules of Katagami, with an entry for the Astro files
    %% rev-dep: https://rev-dep.com/docs/config-based-checks/config-file-structure
    .rev-dep.config.jsonc ## dead code, packages and architecture
    %% Stylelint rules: https://stylelint.io/user-guide/rules
    .stylelintrc.json ## the standard rules; no comment, hex color, named color, !important, nested rule or ID
    astro.config.ts ## address of the site, fonts
    bunfig.toml ## installs, tests, format
    package.json ## scripts; the Astro plugin of Prettier
    tsconfig.json
```

## Model

- **Place:** the path of a file is `<language>/<book>/…/<chapter>/<page>`. The chapter is the first folder with a name that starts with `ch_`. The page is the next part of the path: one file, or a folder with each file below it. With no such folder, the chapter is the folder of the file.
- **Notes:** a comment at the first column is text of the page. An indented comment on its own lines is a remark at its column. A comment in a line of code is a chip. The code between two texts of the page is a card.
- **Links:** a name that a file imports by name gets a link: to the page of its file, else to its documentation. `catalog.json` gives the address of the name, or of its longest package. A file in the same folder needs no import when its name starts with a capital letter.
- **Titles:** `catalog.json` gives the title of a book and of a chapter. A chapter there shows also with no page. The title of a page is its name in words: `linkedList` gives "Linked List".
- **Address:** a text of the page, a remark and a line of code have the id `<file>-L<line>`, with the number of their first line in the source file.
- **Frame:** in a frame, such as in RemNote, the `html` element has `data-frame`. The page shows only its content, and a link opens in a new tab.

## Workflow

1. Run `bun install` first. Its `prepare` script patches Oxlint with the Effect rules.
2. Put each rule in a model file, with its test. Keep an Astro file thin: no tool checks its types.
3. Run `bun run fix`, then `bun check`. Correct each report in the code. Do not switch a rule off, and do not add a disable comment.
4. Look at the pages with `bun run build`, then `bun run preview`. `bun run dev` has no search.

## Forms

- **Code:** the forms of Katagami. Effect modules, `match` and `pipe` in place of `if`, a loop and `let`, `Option` for absence, a Schema for data, a return type on each function, no comment.
- **Tests:** `it.effect` from `test/lib/effect.ts`. The examples must run each line: the input of a property changes with each run, so its coverage changes too.
- **Styles:** a `<style>` in the Astro file that owns the elements. A color is a custom property of `global.css`, with `light-dark()` for the two modes.
- **A new book:** add its folder below `java/` or `scala/`, and its titles to `catalog.json`.
- **A new language:** add it to `Language` and its grammar to `Source.ts`, its files to the pattern in `site.ts`, and its import form to `Links.ts`.
