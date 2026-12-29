import { getCollection, type CollectionEntry } from "astro:content"
import { words } from "./sources"

const notes = (pages: CollectionEntry<"pages">[]) => pages.reduce((sum, { data }) => sum + data.notes, 0)

/** The books in the order of `books.yml`, and then each other folder. A book shows when it has pages. */
export const library = async () => {
  const titles = new Map((await getCollection("books")).map(({ id, data }) => [id, data]))
  const all = (await getCollection("pages")).sort((a, b) => a.id.localeCompare(b.id))
  return [...new Set([...titles.keys(), ...all.map(({ data }) => data.book)])].flatMap(id => {
    const own = all.filter(({ data }) => data.book === id)
    const [language, folder] = id.split("/") as [string, string]
    const { title = words(folder), short = title, chapters: named = {} } = titles.get(id) ?? {}
    // A chapter of `books.yml` without files is a chapter without notes. `ch_05` is chapter 5, each other folder has no number.
    const chapters = [...new Set([...Object.keys(named), ...own.map(({ data }) => data.chapter)])].map(folder => {
      const number = Number(folder.match(/^ch_(\d+)$/)?.[1]) || undefined
      const pages = own.filter(({ data }) => data.chapter === folder)
      return { number, title: named[folder] ?? (number ? `Chapter ${number}` : words(folder)), pages, notes: notes(pages) }
    })
    return own.length ? { id, title, short, language: words(language), chapters, pages: chapters.flatMap(({ pages }) => pages), notes: notes(own) } : []
  })
}

/** `no notes`, `1 note`, `3 notes` */
export const count = (number: number, thing: string) => `${number || "no"} ${thing}${number === 1 ? "" : "s"}`
