# AGENTS

## Structure
- `java/` contains the Java study modules and build tooling.
- `scala/` contains the Scala study modules and build tooling.
- `site/` contains the Astro site that shows the comments of the source files as notes. `site/AGENTS.md` is its guide.
- `.github/workflows/checks.yml` checks the site and publishes it to GitHub Pages on a push to `master`.
- `.github/assets/` contains the banner of the README. PNG renders go to `.github/assets/png/`, which Git ignores.

## Commands
- Java build: `cd java && ./gradlew test`
- Scala build: `cd scala && sbt test`
- Site checks: `cd site && bun install && bun check`
- Site build: `cd site && bun run build`

## Content Rules
- Keep one repository-level `README.md` and one repository-level `LICENSE.md` at the root.
- Keep module-specific `README.md` files inside each module directory when they describe that module.
- Write a note as a comment in its source file. A comment at the first column is text of the page, and each other comment stays in its code.
- Add the title of a new book and of its chapters to `site/src/data/books.json`.
