import type { DecorationItem } from "shiki"
import c from "./data/c.json"
import docs from "./data/docs.json"

/** Finds the links in a part of the code. */
export type Links = (code: string) => DecorationItem[]
type File = { path: string; text: string; url: string; book: string }

/** `import a.b.C` and `import a.b.{C, D}` → `a.b.C`, `a.b.D` */
const named = (text: string) =>
  [...text.matchAll(/^import (?:static )?([\w.]+)\.(?:\{(.+)\}|(\w+));?$/gm)].flatMap(([, from, group, name]) => (name ? [name] : group.split(/, */)).map(type => `${from}.${type}`))

/** `import a.b.*` → `a.b` */
const wildcards = (text: string) => [...text.matchAll(/^import (?:static )?([\w.]+)\.\*;?$/gm)].map(([, from]) => from)

/** `java/spring-boot/src/main/java/com/tutego/Photo.java` → `com.tutego.Photo` */
const qualified = (path: string) => path.replace(/.*src\/(main|test)\/\w+\//, "").replace(/\.\w+$/, "").replaceAll("/", ".")
const packageOf = (type: string) => type.replace(/\.\w+$/, "")
const isType = (name: string) => /\.[A-Z]\w*$/.test(name)
/** A comment or a string contains no names. Spaces keep each other name in its place. */
const plain = (code: string) => code.replace(/\/\/.*|\/\*[^]*?\*\/|"(?:[^"\\\n]|\\.)*"/g, text => " ".repeat(text.length))

/** `docs.json` has the official documentation of each package. The longest package counts: `cats.effect` before `cats`. */
const addresses = Object.entries<string>(docs).sort(([a], [b]) => b.length - a.length)

/** `java.util.Map.Entry` → `https://…/java/util/Map.Entry.html`. A type in `docs.json` has its own address. */
const documentation = (name: string) => {
  const [, packages, type] = name.match(/^((?:[a-z]\w*\.)+)([A-Z]\w*(?:\.[A-Z]\w*)*)/) ?? []
  const [, address] = addresses.find(([prefix]) => packages?.startsWith(`${prefix}.`)) ?? []
  return (docs as Record<string, string>)[name] ?? (address && `${address}${packages.replaceAll(".", "/")}${type}.html`)
}

/** Gives each name in the code a link: to the page of a file in the same book, or to the official documentation. */
export const linker = (files: File[]) => {
  // The types of the libraries: each type that a file imports by name, and each type in `docs.json`.
  const library = [...new Set([...files.flatMap(({ text }) => named(text)), ...Object.keys(docs).filter(isType)])]

  const names = (file: File): Map<string, { href?: string; title?: string }> => {
    if (/\.[ch]$/.test(file.path)) return new Map(Object.entries(c).map(([name, page]) => [name, { href: `https://en.cppreference.com/c/${page}` }]))
    const own = new Map(files.filter(other => other.book === file.book && other !== file).map(other => [qualified(other.path), other.url]))
    // Without an import, a file sees the types of its package and of each `import a.b.*`.
    const visible = [packageOf(qualified(file.path)), ...wildcards(file.text)]
    const types = [...library, ...[...own.keys()].filter(isType)].filter(type => visible.includes(packageOf(type)))
    return new Map([...types, ...named(file.text)].map(type => [type.split(".").at(-1)!, { href: own.get(type) ?? documentation(type), title: type }]))
  }

  return (file: File): Links => {
    const links = names(file)
    // A name that the file declares is not the name from the library.
    const declared = /\b(?:class|interface|enum|record|trait|object|int|char|long|short|float|double|unsigned|bool|void|\w+_t) \**(?=(\w+))/g
    for (const [, name] of plain(file.text).matchAll(declared)) links.delete(name)
    return code =>
      [...plain(code).matchAll(/\b[A-Za-z_]\w+(?:\.h\b)?/g)].flatMap(({ 0: name, index }) => {
        const { href, title } = links.get(name) ?? {}
        return href ? { start: index, end: index + name.length, tagName: "a", properties: { href, title } } : []
      })
  }
}
