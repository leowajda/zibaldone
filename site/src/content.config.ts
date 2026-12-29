import { defineCollection } from "astro:content"
import { file } from "astro/loaders"
import { z } from "astro/zod"
import { isSource, root, sources } from "./sources"

/** The titles of the books and of their chapters */
const books = defineCollection({
  loader: file("src/data/books.yml"),
  schema: z.object({ title: z.string(), short: z.string().optional(), chapters: z.record(z.string(), z.string()).default({}) }),
})

/** The source files are the content of the site. In `astro dev`, a saved file updates its page. */
const pages = defineCollection({
  loader: {
    name: "sources",
    async load({ store, parseData, renderMarkdown, watcher }) {
      const load = async () => {
        const entries = await Promise.all((await sources()).map(async ({ id, body, ...data }) => ({ id, data: await parseData({ id, data }), rendered: await renderMarkdown(body) })))
        store.clear()
        for (const entry of entries) store.set(entry)
      }
      await load()
      watcher?.add(root).on("all", (_, path) => isSource(path) && load())
    },
  },
  schema: z.object({ title: z.string(), book: z.string(), chapter: z.string(), notes: z.number() }),
})

export const collections = { books, pages }
