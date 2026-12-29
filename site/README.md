# Site

The website of this repository: <https://leowajda.github.io/zibaldone/>. It shows the source files and makes their comments readable. There is no copy of a note.

```sh
bun install
bun run dev      # http://localhost:4321/zibaldone/, with a live update of each saved file
bun run build    # the finished site with its search, in dist/
bun run preview  # shows dist/
```

The search is only in the finished site, because Pagefind makes it from `dist/`.

## New material

| New | What to do |
| --- | --- |
| File, chapter or book | Add the files. Nothing else is necessary. |
| Title of a book or of a chapter | Add it to `src/data/books.yml`. Without a title, the site shows the name of the folder. |
| Library | Add the address of its documentation to `src/data/docs.json`. Each type that a file imports by name then gets a link. |
| Language | Add its folder and its file extension at the start of `src/sources.ts`. |

A file in a chapter folder (`ch_04`) is one page. A folder in a chapter folder is one page with all its files.
The address comes from the names: `java/spring-boot/…/ch_09/errorHandling/` is `/zibaldone/java/spring-boot/ch-09/error-handling/`. A new name gives a new address.
The number of a chapter comes from its folder: `ch_05` is chapter 5.

## Notes

A comment on its own lines is a note.

| Comment | On the page |
| --- | --- |
| `/* … */` at the first column | Text of the page, between the code |
| Each other comment on its own lines | A remark in the code, in the column of its code |
| A comment at the end of a line of code | A remark in that line |

- `/** … */` can contain Markdown, and the Doxygen commands `@par`, `@note`, `@return`, `@code` and `@verbatim`.
- `//code`, without a space, stays code. A comment with three or more spaces, such as a drawing, stays as it is.

## Links

- A type that a file imports by name gets a link: to its page, if it is a file of the same book, or to the official documentation.
- `import a.b.*` gives a link to each type of `a.b` that another file imports by name, or that `src/data/docs.json` lists.
- A file sees the types of its own package without an import.
- A C file gets a link for each name in `src/data/c.json`.
- In `src/data/docs.json`, a key is a package, and the longest package counts. A key with a capital letter is a type with its own address. An empty address gives no link.

## In RemNote

Each address works as a link and as an embed. In a frame, a page shows only its content, and each link opens a new window.
On a page with more than one file, the name of a file is an address too: `…/bean-qualification/#photoservicejava`.

## Files

| File | Purpose |
| --- | --- |
| `astro.config.ts` | Address of the site, fonts, Markdown |
| `src/content.config.ts` | Gives the books and the source files to Astro as content |
| `src/data/` | Titles of the books and chapters, addresses of the official documentation, names of the C standard library |
| `src/sources.ts` | Makes a page from each source file: its code, its notes |
| `src/links.ts` | Gives the names in the code a link |
| `src/theme.ts` | Gives each part of the code a color role |
| `src/library.ts` | Puts the pages in books and chapters |
| `src/layouts/Layout.astro` | The frame of each page: the books at the top, the chapters at the side, the search |
| `src/pages/` | The first page, the page of a book, the page of notes |
| `src/styles/global.css` | Colors and layout |

## GitHub Pages

`.github/workflows/deploy.yml` is the workflow of the [Astro guide](https://docs.astro.build/en/guides/deploy/github/). It builds and publishes the site after each push to `master`.
The repository setting Settings → Pages → Source must be "GitHub Actions".
