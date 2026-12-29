import { Array as Arr, Number as Num, Option, pipe, Record, Schema, String as Str } from "effect"

import { Docs, resolver } from "./Links.ts"
import { Block, blocks } from "./Listing.ts"
import type { Source } from "./Source.ts"
import { sources } from "./Source.ts"
import { lines } from "./Syntax.ts"

const Titles = Schema.Struct({ title: Schema.String, chapters: Schema.Record(Schema.String, Schema.String) })
interface Titles extends Schema.Schema.Type<typeof Titles> {}

const Repository = Schema.Struct({
  sources: Schema.Record(Schema.String, Schema.String),
  titles: Schema.Record(Schema.String, Titles),
  docs: Docs,
  base: Schema.String,
  origin: Schema.String
})
interface Repository extends Schema.Schema.Type<typeof Repository> {}

const File = Schema.Struct({ name: Schema.String, source: Schema.String, blocks: Schema.Array(Block) })
interface File extends Schema.Schema.Type<typeof File> {}

const Page = Schema.Struct({
  params: Schema.Struct({
    language: Schema.String,
    book: Schema.String,
    chapter: Schema.String,
    page: Schema.String
  }),
  url: Schema.String,
  title: Schema.String,
  files: Schema.Array(File)
})
export interface Page extends Schema.Schema.Type<typeof Page> {}

const Chapter = Schema.Struct({ number: Schema.String, title: Schema.String, pages: Schema.Array(Page) })
interface Chapter extends Schema.Schema.Type<typeof Chapter> {}

const Book = Schema.Struct({
  params: Schema.Struct({ language: Schema.String, book: Schema.String }),
  url: Schema.String,
  language: Schema.String,
  title: Schema.String,
  chapters: Schema.Array(Chapter)
})
export interface Book extends Schema.Schema.Type<typeof Book> {}

type Sources = Arr.NonEmptyReadonlyArray<Source>

const humps = /(?<=[a-z\d])(?=[A-Z])/gu

const url = (base: string, ...names: ReadonlyArray<string>): string => `${base}${Arr.join(names, "/")}/`

const address = ({ base }: Repository, { book, chapter, language, page }: Source): string =>
  url(base, language, book, chapter, page)

const words = (name: string): string => Str.capitalize(Str.replaceAll(humps, " ")(name))

const number = (folder: string): string =>
  Option.match(Num.parse(Arr.lastNonEmpty(Str.split(folder, "_"))), {
    onNone: () => "",
    onSome: (value) => `${value}`
  })

const page =
  (repository: Repository, links: ReturnType<typeof resolver>) =>
  (files: Sources): Page => {
    const first = Arr.headNonEmpty(files)
    return {
      params: { language: first.language, book: first.book, chapter: first.chapter, page: first.page },
      url: address(repository, first),
      title: words(first.page),
      files: Arr.map(files, ({ language, name, path, text }) => ({
        name,
        source: `${repository.origin}/${path}`,
        blocks: blocks(lines(text, language), links(path, text))
      }))
    }
  }

const book =
  (repository: Repository, links: ReturnType<typeof resolver>) =>
  (files: Sources): Book => {
    const { language, book: folder } = Arr.headNonEmpty(files)
    const { chapters, title } = Option.getOrElse(
      Record.get(repository.titles, `${language}/${folder}`),
      (): Titles => ({ title: folder, chapters: {} })
    )
    const folders = Arr.dedupe(
      Arr.appendAll(
        Record.keys(chapters),
        Arr.map(files, (file) => file.chapter)
      )
    )
    return {
      params: { language, book: folder },
      url: url(repository.base, language, folder),
      language: Str.capitalize(language),
      title,
      chapters: Arr.map(folders, (chapter) => ({
        number: number(chapter),
        title: Option.getOrElse(Record.get(chapters, chapter), () => chapter),
        pages: pipe(
          Arr.filter(files, (file) => file.chapter === chapter),
          Arr.groupBy((file) => file.page),
          Record.values,
          Arr.map(page(repository, links))
        )
      }))
    }
  }

export const library = (repository: Repository): ReadonlyArray<Book> => {
  const files = sources(repository.sources)
  const links = resolver(
    Arr.map(files, (file) => ({ path: file.path, href: `${address(repository, file)}#${file.name}` })),
    repository.docs
  )
  return Arr.map(Record.values(Arr.groupBy(files, (file) => `${file.language}/${file.book}`)), book(repository, links))
}
