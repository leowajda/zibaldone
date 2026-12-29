import { globSync, readFileSync } from "node:fs"
import { basename, extname, resolve } from "node:path"
import { codeToHtml, type ShikiTransformer } from "shiki"
import { linker, type Links } from "./links"
import { theme } from "./theme"

/** The repository. A language is a folder in it, a book is a folder in a language. */
export const root = resolve("..")
export const isSource = (path: string) => /\.(c|h|java|scala)$/.test(path)

/** `pointer_arithmetic.c` → "Pointer Arithmetic", `beanQualification` → "Bean Qualification" */
export const words = (name: string) => name.replace(/\.\w+$/, "").replace(/[_-]|(?<=[a-z\d])(?=[A-Z])/g, " ").replace(/\b[a-z]/g, letter => letter.toUpperCase())
const slug = (name: string) => words(name).replaceAll(" ", "-").toLowerCase()

/** Each file in a chapter is a page. A folder in a chapter is one page with all its files. */
const files = () =>
  globSync("{c,java,scala}/*/**", { cwd: root, exclude: ["{*,*/*}/{build,project,target}/**"] }).filter(isSource).sort().map(path => {
    const [language, name, ...rest] = path.split("/")
    const at = rest.findIndex(folder => /^ch_\d+$/.test(folder))
    // A file directly in the folder of a book is a chapter with one page.
    const [chapter, page = chapter] = rest.slice(at < 0 ? -2 : at) as [string, string?]
    const book = `${language}/${name}`
    const id = `${book}/${slug(chapter)}/${slug(page)}`
    // On the page of a folder, `PhotoService.java` is at `#photoservicejava`.
    const url = `${import.meta.env.BASE_URL}${id}/${path.endsWith(page) ? "" : `#${basename(path).replaceAll(".", "").toLowerCase()}`}`
    return { path, text: readFileSync(resolve(root, path), "utf8").replaceAll("\r", ""), book, chapter, id, url, title: words(page) }
  })

/** The commands of Doxygen and Javadoc, in Markdown */
const doxygen = (text: string) =>
  text
    .replace(/\n(?=@(?!end))/g, "  \n")
    .replace(/^@(?:code|verbatim)(?:\{\.(\w+)\})?$/gm, "```$1")
    .replace(/^@end(?:code|verbatim)$/gm, "```")
    .replace(/^@par (.+)$/gm, "**$1**  ")
    .replace(/^@note /gm, "**Note:** ")
    .replace(/^@return /gm, "**Returns:** ")
    .replace(/^@(file.*|brief )/gm, "")

/** The text of a comment, in Markdown. Code and addresses stay as they are. */
const note = (comment: string) => {
  const text = comment.replace(/^\s*\/\*+ ?|\s*\*\/$/g, "").replace(/^ *(\*|\/\/) ?/gm, "")
  // `/** … */` contains Markdown, but `F[_]` and `List<T>` are never a format.
  if (comment.trim().startsWith("/**")) return doxygen(text).replace(/(```[^]*?```|`[^`\n]*`|https?:\S+|^ {4}.*)|[<_]/gm, (sign, keep) => keep ?? `\\${sign}`)
  // In each other comment, a line is a line and a sign is a sign.
  return text.replace(/^[ \t]+/gm, "").replace(/(`[^`\n]*`|https?:\S+)|[!-\/:-@[-`{-~]/g, (sign, keep) => keep ?? `\\${sign}`).replace(/$/gm, "  ")
}

/** Each line of code is a block that knows its indent. Thus a long line continues below its own start. */
const indents: ShikiTransformer = {
  line(node, number) {
    node.properties.style = `--indent: ${this.source.split("\n")[number - 1].search(/\S|$/)}`
  },
  code(node) {
    node.children = node.children.filter(({ type }) => type === "element")
  },
}

/** One file, in Markdown: its code in cards, and its notes. */
const listing = async (path: string, text: string, links: Links) => {
  // `split` gives in turn: the code between, and a group of comments.
  const parts = `${text}\n`.split(/((?:^ *\/\/(?: .*)?\n)+|^ *\/\*(?:(?!\*\/)[^])*\*\/ *\n)/m)
  const blocks: string[] = []
  let card: string[] = []
  let notes = 0
  const close = () => {
    if (card.length) blocks.push(`<div class="card">\n\n${card.join("\n\n")}\n\n</div>`)
    card = []
  }
  for (const [index, part] of parts.entries()) {
    const lines = part.replace(/^\n+|\s+$/g, "")
    if (!lines) continue
    // A comment with three or more spaces is a drawing. It stays code.
    if (index % 2 === 0 || /^ *\/\/ {3}/m.test(lines)) {
      // The grammar needs the text before a part, for example to know that it is in a class.
      card.push(await codeToHtml(lines, { lang: path.endsWith(".h") ? "c" : extname(path).slice(1), theme, decorations: links(lines), transformers: [indents], grammarContextCode: parts.slice(0, index).join("") }))
      continue
    }
    const indent = lines.search(/\S/)
    const html = `<div class="note" data-pagefind-weight="4" style="--indent: ${indent}">\n\n${note(lines)}\n\n</div>`
    notes++
    // A note at the first column starts a new card.
    if (!indent) close()
    // A block comment at the first column is text of the page. Each other note is a remark in its code.
    ;(!indent && lines.startsWith("/*") ? blocks : card).push(html)
  }
  close()
  return { notes, html: blocks.join("\n\n") }
}

/** The pages of the site, in Markdown: one for each file in a chapter, and one for each folder in a chapter */
export const sources = async () => {
  const all = files()
  const linksOf = linker(all)
  const page = async ([id, parts]: [string, typeof all]) => {
    const listings = await Promise.all(parts.map(async file => ({ ...file, ...(await listing(file.path, file.text, linksOf(file))) })))
    // The file with the most notes comes first. Its name is a heading, with a link to GitHub.
    const sections = listings.sort((a, b) => b.notes - a.notes).map(({ path, html }) => `<section class="file">\n\n## [${basename(path)}](https://github.com/leowajda/zibaldone/blob/master/${path} "This file on GitHub")\n\n${html}\n\n</section>`)
    const { title, book, chapter } = parts[0]
    return { id, title, book, chapter, notes: listings.reduce((sum, { notes }) => sum + notes, 0), body: sections.join("\n\n") }
  }
  return Promise.all([...Map.groupBy(all, file => file.id)].map(page))
}
