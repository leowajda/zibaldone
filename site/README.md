# Site

An [Astro](https://astro.build) site for [Bun](https://bun.com), made from the [Katagami](https://github.com/leowajda/katagami) template. It shows the notes of this repository at [leowajda.github.io/zibaldone](https://leowajda.github.io/zibaldone/): the comments of each Java and Scala source file, in their code.

| Command           | What it does                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| `bun run dev`     | Serves the site and loads a page again after a change. It has no search                                            |
| `bun run build`   | Builds the site into `dist/`. [Pagefind](https://pagefind.app) then makes the search index                         |
| `bun run preview` | Serves `dist/`                                                                                                     |
| `bun check`       | Checks the format, the types, the rules, the style sheets, the dead code and the architecture, then runs the tests |
| `bun run fix`     | Applies the safe fixes of [Oxlint](https://oxc.rs/docs/guide/usage/linter.html), then formats                      |

The address of a line is `<page>#<file>-L<line>`, for example `…/scala/cats-effect/ch_02/cancellation/#cancellation.scala-L57`. In a frame, such as an embed in RemNote, the page shows only its content and starts at this line.

A push to `master` publishes the build to GitHub Pages. `AGENTS.md` describes the model and the rules of the code.

## To do

- [ ] Remove `minimumReleaseAgeExcludes` from `bunfig.toml` after 2027-01-04: `@fontsource/openmono` is then seven days old
- [ ] Load only the Latin files of [OpenMono](https://fontsource.org/fonts/openmono): the files of the other alphabets include the space, so the browser gets one of them too
- [ ] Remove the exceptions of `bun audit` from `.github/workflows/checks.yml` when svgo and htmlparser2 accept css-what 8.1.0 and domutils 4.1.0
- [ ] Add the C notes when `c/beej` is on `master`: the language, its grammar and the links of `#include`
- [ ] Give a link to a name from an import of a full package or of a group
- [ ] Show the chapters of a book on a small screen
- [ ] Check the types of the Astro files when `@astrojs/check` runs on TypeScript 7
