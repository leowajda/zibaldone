# AGENTS

## Structure
- `java/` contains the Java study modules and build tooling.
- `scala/` contains the Scala study modules and build tooling.
- `site/` contains the Astro website. It shows the source files of the modules on GitHub Pages. See `site/README.md`.
- `.github/assets/` contains the banner of the README. PNG renders go to `.github/assets/png/`, which Git ignores.

## Commands
- Java build: `cd java && ./gradlew test`
- Scala build: `cd scala && sbt test`
- Site build: `cd site && bun install && bun run build`

## Content Rules
- Keep one repository-level `README.md` and one repository-level `LICENSE.md` at the root.
- Keep module-specific `README.md` files inside each module directory when they describe that module.
