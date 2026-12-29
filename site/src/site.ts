import { base } from "astro:config/client"

import titles from "./data/books.json"
import docs from "./data/docs.json"
import { library } from "./Library.ts"

export type { Book, Page } from "./Library.ts"

export const title = "Zibaldone"

export const description = "Study notes, written as comments in source files"

export const books = library({
  sources: import.meta.glob<string>("../../{java,scala}/*/src/**/*.{java,scala}", {
    query: "?raw",
    import: "default",
    eager: true
  }),
  titles,
  docs,
  base,
  origin: "https://github.com/leowajda/zibaldone/blob/master"
})
