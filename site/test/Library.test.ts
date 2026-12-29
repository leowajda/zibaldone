import { expect } from "bun:test"

import { Arbitrary, Array as Arr, Effect, Order, Record, Schema } from "effect"

import type { Book } from "../src/Library.ts"
import { library } from "../src/Library.ts"
import { Block, Row, Span } from "../src/Listing.ts"
import { Language } from "../src/Syntax.ts"
import { it } from "./lib/effect.ts"

const Name = Schema.String.pipe(Schema.check(Schema.isPattern(/^[A-Za-z][A-Za-z\d]*$/u)))

const Place = Schema.Struct({
  language: Language,
  book: Schema.Literals(["first", "second"]),
  chapter: Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 1, maximum: 3 }))),
  page: Schema.Literals(["tree", "linkedList"]),
  file: Name
})

const Places = Schema.Array(Place)

const settings = {
  titles: { "java/first": { title: "The First Book", chapters: { ch_01: "Trees", ch_02: "Lists" } } },
  docs: { java: "https://docs.example/java/" },
  base: "/site/",
  origin: "https://git.example/blob/main"
}

const path = ({ book, chapter, file, language, page }: typeof Place.Type): string =>
  `${language}/${book}/src/ch_0${chapter}/${page}/${file}.${language}`

const pages = (books: ReadonlyArray<Book>): ReadonlyArray<Book["chapters"][number]["pages"][number]> =>
  Arr.flatMap(books, (book) => Arr.flatMap(book.chapters, (chapter) => chapter.pages))

const files = (books: ReadonlyArray<Book>): ReadonlyArray<string> =>
  Arr.flatMap(pages(books), (page) => Arr.map(page.files, (file) => file.source))

const outline = (books: ReadonlyArray<Book>): ReadonlyArray<string> =>
  Arr.flatMap(books, (book) => [
    `${book.language} | ${book.title} | ${book.url} | ${Arr.join(Record.values(book.params), " ")}`,
    ...Arr.flatMap(book.chapters, (chapter) => [
      `  ${chapter.number} | ${chapter.title}`,
      ...Arr.map(
        chapter.pages,
        (page) =>
          `    ${page.title} | ${page.url} | ${Arr.join(Record.values(page.params), " ")} | ${page.files.length}`
      )
    ])
  ])

const links = (blocks: ReadonlyArray<Block>): ReadonlyArray<string> =>
  Arr.map(
    Arr.filter(
      Arr.flatMap(
        Arr.flatMap(blocks, Block.match({ Prose: (): ReadonlyArray<Row> => [], Card: (card) => card.rows })),
        Row.match({ Line: (line) => line.spans, Remark: (): ReadonlyArray<Span> => [] })
      ),
      Span.isAnyOf(["Link"])
    ),
    (link) => `${link.text} ${link.href}`
  )

it.effect("each source is one file of one page, and each page has its own address", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(Arbitrary.schema(Places), (places) => {
      const books = library({
        ...settings,
        sources: Record.fromIterableWith(places, (place) => [`../../${path(place)}`, ""])
      })
      const wanted = Arr.dedupe(Arr.map(places, (place) => `${settings.origin}/${path(place)}`))
      const addresses = Arr.map(pages(books), (page) => page.url)
      return (
        Arr.join(Arr.sort(files(books), Order.String), " ") === Arr.join(Arr.sort(wanted, Order.String), " ") &&
        Arr.dedupe(addresses).length === addresses.length
      )
    })
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)

it.effect("a book has its title and each chapter of the catalog, and a page has the words of its name", () =>
  Effect.sync(() => {
    const books = library({
      ...settings,
      sources: {
        "../../java/first/src/main/java/app/ch_02/linkedList/Cell.java": "",
        "../../java/first/src/main/java/app/ch_02/linkedList/deep/Walk.java": "",
        "../../java/first/src/main/java/app/ch_10/LRUCache.java": "",
        "../../scala/second/src/main/scala/extra/monadTransformer.scala": ""
      }
    })
    expect(outline(books)).toEqual([
      "Java | The First Book | /site/java/first/ | java first",
      "  1 | Trees",
      "  2 | Lists",
      "    Linked List | /site/java/first/ch_02/linkedList/ | java first ch_02 linkedList | 2",
      "  10 | ch_10",
      "    LRUCache | /site/java/first/ch_10/LRUCache/ | java first ch_10 LRUCache | 1",
      "Scala | second | /site/scala/second/ | scala second",
      "   | extra",
      "    Monad Transformer | /site/scala/second/extra/monadTransformer/ | scala second extra monadTransformer | 1"
    ])
  })
)

it.effect("a file has the address of its source, and its listing has the text and the links", () =>
  Effect.sync(() => {
    const books = library({
      ...settings,
      sources: {
        "../../java/first/src/ch_01/Node.java": "class Node {}",
        "../../java/first/src/ch_01/Tree.java":
          "import java.util.List;\n\n// A tree has nodes.\nclass Tree {\n    List<Node> nodes;\n}"
      }
    })
    const [, tree = []] = Arr.map(pages(books), (page) => Arr.flatMap(page.files, (file) => file.blocks))
    expect(files(books)).toEqual([
      "https://git.example/blob/main/java/first/src/ch_01/Node.java",
      "https://git.example/blob/main/java/first/src/ch_01/Tree.java"
    ])
    expect(Arr.filter(tree, Block.isAnyOf(["Prose"]))).toEqual([{ _tag: "Prose", line: 3, text: "A tree has nodes." }])
    expect(links(tree)).toEqual([
      "List https://docs.example/java/java/util/List.html",
      "List https://docs.example/java/java/util/List.html",
      "Node /site/java/first/ch_01/Node/#Node.java"
    ])
  })
)
