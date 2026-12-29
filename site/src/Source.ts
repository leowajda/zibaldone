import { Array as Arr, identity, Option, Order, Predicate, Record, Schema, String as Str } from "effect"

import { Language } from "./Syntax.ts"

export interface Source {
  readonly language: Language
  readonly book: string
  readonly chapter: string
  readonly page: string
  readonly name: string
  readonly path: string
  readonly text: string
}

const isChapter = Str.startsWith("ch_")

const bySegments = Order.mapInput(Arr.makeOrder(Order.String), (source: Source) => Str.split(source.path, "/"))

const place = (folders: ReadonlyArray<string>): ReadonlyArray<string> =>
  Arr.match(Arr.dropWhile(folders, Predicate.not(isChapter)), {
    onEmpty: () => Arr.takeRight(folders, 2),
    onNonEmpty: identity
  })

const source = ([key, text]: readonly [string, string]): Option.Option<Source> => {
  const [folder, book = "", ...folders] = Arr.dropWhile(Str.split(key, "/"), Str.startsWith("."))
  const [chapter = "", entry = ""] = place(folders)
  return Option.map(Schema.decodeUnknownOption(Language)(folder), (language) => ({
    language,
    book,
    chapter,
    page: Arr.headNonEmpty(Str.split(entry, ".")),
    name: Arr.lastNonEmpty(Str.split(key, "/")),
    path: Arr.join([language, book, ...folders], "/"),
    text
  }))
}

export const sources = (files: Record<string, string>): ReadonlyArray<Source> =>
  Arr.sort(Arr.getSomes(Arr.map(Record.toEntries(files), source)), bySegments)
