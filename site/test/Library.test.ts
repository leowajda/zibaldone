import { expect } from "bun:test"

import { Arbitrary, Array as Arr, Effect, Option, Order, pipe, Record, Schema, String as Str } from "effect"

import type { Book, Page } from "../src/Library.ts"
import { library } from "../src/Library.ts"
import { resolver } from "../src/Links.ts"
import { Block, blocks, Row, Span } from "../src/Listing.ts"
import { Language, lines, Token } from "../src/Source.ts"
import { it } from "./lib/effect.ts"

const Name = Schema.String.pipe(Schema.check(Schema.isPattern(/^[A-Za-z][A-Za-z\d]*$/u)))

const Place = Schema.Struct({
  language: Language,
  book: Schema.Literals(["first", "second"]),
  roots: Schema.Array(Name),
  chapter: Schema.Literals([1, 2, 3]),
  page: Schema.Literals(["tree", "linkedList"]),
  folders: Schema.Array(Name),
  file: Name
})

const Places = Schema.Array(Place)

const Text = Schema.Struct({ language: Language, rows: Schema.NonEmptyArray(Schema.String) })

const Lines = Token.pipe(Schema.Array, Schema.Array)

const settings = {
  titles: { "java/first": { title: "The First Book", chapters: { ch_01: "Trees", ch_02: "Lists", ch_03: "Stacks" } } },
  docs: {
    java: "/java/",
    "java.sql": "/sql/",
    cats: "/cats/",
    "cats.Monoid": "/cats/kernel/Monoid.html",
    "org.mockito": "/mockito/",
    "org.mockito.junit.jupiter": ""
  },
  base: "/site/",
  origin: "https://git.example/blob/main"
}

const tree = [
  "import java.util.List;",
  "",
  "/**",
  " * A tree has nodes.",
  " *",
  " *   - a list",
  " */",
  "class Tree {",
  "",
  "    // The nodes",
  "    // of the tree.",
  '    List<Node> nodes = "List"; // List',
  "    //",
  "    int size /* count */ = 0; //",
  "    /*",
  "     * The last one.",
  "     */",
  "}",
  "",
  "// The end.",
  "",
  "// The last line."
]

const sources = {
  "../../scala/second-b/src/main/scala/extra/free.scala": "",
  "./scala/second/src/main/scala/extra/monadTransformer.scala":
    "import cats.Monoid\n\n// A stack.\nval zero = Monoid[Int].empty\n  // of numbers",
  "../../java/first/src/main/java/app/ch_10/LRUCache.java": "",
  "../../java/first/src/main/java/app/ch_02/linkedList/deep/Walk.java": "",
  "../../java/first/src/main/java/app/ch_02/linkedList/Cell.java": "",
  "../../java/first/src/main/java/app/ch_01/utils.java": "",
  "../../java/first/src/main/java/app/ch_01/Tree.java": Arr.join(tree, "\n"),
  "../../java/first/src/main/java/app/ch_01/Node.java": "class Node {}",
  "../../c/first/src/ch_01/main.c": ""
}

const targets = [
  { path: "java/first/src/main/java/app/ch_01/Node.java", href: "/node" },
  { path: "java/first/src/main/java/app/ch_01/Tree.java", href: "/tree" },
  { path: "java/first/src/main/java/app/ch_01/utils.java", href: "/utils" },
  { path: "java/first/src/main/java/app/ch_02/linkedList/Cell.java", href: "/cell" }
]

const imports = [
  ["import java.util.List;", "List", "/java/java/util/List.html"],
  ["import java.sql.Connection;", "Connection", "/sql/java/sql/Connection.html"],
  ["import java.util.Map.Entry;", "Entry", "/java/java/util/Map.Entry.html"],
  ["import static java.util.stream.Collectors.toList;", "toList", "/java/java/util/stream/Collectors.html"],
  ["  import cats.Monoid", "Monoid", "/cats/kernel/Monoid.html"],
  ["import org.mockito.Mock;", "Mock", "/mockito/org/mockito/Mock.html"],
  ["import app.ch_02.linkedList.Cell;", "Cell", "/cell"],
  ["import java.util.*;", "Set", ""],
  ["import cats.{Eval, Foldable}", "Eval", ""],
  ["import unknown.Type;", "Type", ""],
  ["import cats.syntax.flatMap", "flatMap", ""],
  ["import org.mockito.junit.jupiter.MockitoExtension;", "MockitoExtension", ""],
  ["", "Node", "/node"],
  ["", "Tree", ""],
  ["", "utils", ""]
] as const

const none = (): Option.Option<string> => Option.none()

const text = (parts: ReadonlyArray<{ readonly text: string }>): string =>
  Arr.join(
    Arr.map(parts, (part) => part.text),
    ""
  )

const squeezed = (parts: ReadonlyArray<{ readonly text: string }>): string => Str.replaceAll(/\s/gu, "")(text(parts))

const path = ({ book, chapter, file, folders, language, page, roots }: typeof Place.Type): string =>
  Arr.join([language, book, ...roots, `ch_0${chapter}`, page, ...folders, `${file}.${language}`], "/")

const pages = (shelf: ReadonlyArray<Book>): ReadonlyArray<Page> =>
  Arr.flatMap(shelf, (book) => Arr.flatMap(book.chapters, (chapter) => chapter.pages))

const files = (shelf: ReadonlyArray<Book>): ReadonlyArray<string> =>
  Arr.flatMap(pages(shelf), (page) => Arr.map(page.files, (file) => `${page.url} ${file.source}`))

const outline = (shelf: ReadonlyArray<Book>): ReadonlyArray<string> =>
  Arr.flatMap(shelf, (book) => [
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

const span = Span.match({
  Code: (code) => code.text,
  Link: (link) => `‹${link.text} ${link.href}›`,
  Chip: (chip) => `[${chip.text}]`
})

const row = Row.match({
  Line: ({ indent, line, spans }) => `${line} ${indent} ${Arr.join(Arr.map(spans, span), "")}`,
  Remark: (remark) => `${remark.line} ${remark.indent} # ${remark.text}`
})

const listing = (title: string): ReadonlyArray<unknown> =>
  pipe(
    Arr.filter(pages(library({ ...settings, sources })), (page) => page.title === title),
    Arr.flatMap((page) => page.files),
    Arr.flatMap((file) => file.blocks),
    Arr.map(
      Block.match({ Prose: (prose): unknown => `${prose.line} ${prose.text}`, Card: (card) => Arr.map(card.rows, row) })
    )
  )

const rows = Block.match({ Prose: (): ReadonlyArray<Row> => [], Card: (card) => card.rows })

const spans = Row.match({ Line: (line) => line.spans, Remark: (): ReadonlyArray<Span> => [] })

const isJoined = (line: ReadonlyArray<Span>): boolean =>
  Arr.every(
    Arr.zip(line, Arr.drop(line, 1)),
    ([first, second]) => !(first._tag === "Code" && second._tag === "Code" && first.color === second.color)
  )

const isEdge = Row.match({ Line: (line) => Str.isNonEmpty(squeezed(line.spans)), Remark: () => true })

const isSound = Block.match({
  Prose: (prose) => Str.isNonEmpty(prose.text),
  Card: (card) =>
    Option.exists(Arr.head(card.rows), isEdge) &&
    Option.exists(Arr.last(card.rows), isEdge) &&
    Arr.every(card.rows, Row.match({ Line: (line) => isJoined(line.spans), Remark: (remark) => remark.indent > 0 }))
})

it.effect("the books are in the order of their folders, with each chapter of the catalog and each page", () =>
  Effect.sync(() => {
    expect(outline(library({ ...settings, sources }))).toEqual([
      "Java | The First Book | /site/java/first/ | java first",
      "  1 | Trees",
      "    Node | /site/java/first/ch_01/Node/ | java first ch_01 Node | 1",
      "    Tree | /site/java/first/ch_01/Tree/ | java first ch_01 Tree | 1",
      "    Utils | /site/java/first/ch_01/utils/ | java first ch_01 utils | 1",
      "  2 | Lists",
      "    Linked List | /site/java/first/ch_02/linkedList/ | java first ch_02 linkedList | 2",
      "  3 | Stacks",
      "  10 | ch_10",
      "    LRUCache | /site/java/first/ch_10/LRUCache/ | java first ch_10 LRUCache | 1",
      "Scala | second | /site/scala/second/ | scala second",
      "   | extra",
      "    Monad Transformer | /site/scala/second/extra/monadTransformer/ | scala second extra monadTransformer | 1",
      "Scala | second-b | /site/scala/second-b/ | scala second-b",
      "   | extra",
      "    Free | /site/scala/second-b/extra/free/ | scala second-b extra free | 1"
    ])
  })
)

it.effect("a comment is text of the page, a remark at its column or a chip, and a name with an address is a link", () =>
  Effect.sync(() => {
    expect(listing("Tree")).toEqual([
      ["1 0 import java.util.‹List /java/java/util/List.html›;"],
      "3 A tree has nodes.\n\n  - a list",
      [
        "8 0 class Tree {",
        "9 0 ",
        "10 4 # The nodes\nof the tree.",
        '12 4     ‹List /java/java/util/List.html›<‹Node /site/java/first/ch_01/Node/#Node.java›> nodes = "List"; [List]',
        "14 4     int size [count] = 0; ",
        "15 4 # The last one.",
        "18 0 }"
      ],
      "20 The end.",
      "22 The last line."
    ])
    expect(listing("Monad Transformer")).toEqual([
      ["1 0 import cats.‹Monoid /cats/kernel/Monoid.html›"],
      "3 A stack.",
      ["4 0 val zero = ‹Monoid /cats/kernel/Monoid.html›[Int].empty", "5 2 # of numbers"]
    ])
  })
)

it.effect("a name has the address of its file or of its documentation, by its import or in the same folder", () =>
  Effect.sync(() => {
    const resolve = resolver(targets, settings.docs)(
      "java/first/src/main/java/app/ch_01/Tree.java",
      Arr.join(
        Arr.map(imports, ([line]) => line),
        "\n"
      )
    )
    expect(Arr.map(imports, ([, name]) => Option.getOrElse(resolve(name), () => ""))).toEqual(
      Arr.map(imports, (entry) => entry[2])
    )
  })
)

it.effect("a token has the color of the theme as a custom property", () =>
  Effect.sync(() => {
    const colors = Arr.map(Arr.flatten(lines("class A {}", "java")), (token) => token.color)
    expect(colors).toContain("var(--code-token-keyword)")
  })
)

it.effect("each source is one file, on the page of its chapter folder and of the name after it", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(Arbitrary.schema(Places), (places) => {
      const empty = Record.fromIterableWith(places, (place) => [`../../${path(place)}`, ""])
      const wanted = Arr.map(
        places,
        (place) =>
          `/site/${place.language}/${place.book}/ch_0${place.chapter}/${place.page}/ ${settings.origin}/${path(place)}`
      )
      return (
        Arr.join(Arr.sort(files(library({ ...settings, sources: empty })), Order.String), "\n") ===
        Arr.join(Arr.sort(Arr.dedupe(wanted), Order.String), "\n")
      )
    })
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)

it.effect("the tokens of a file give its text again", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(
      Arbitrary.schema(Text),
      (file) =>
        Arr.join(Arr.map(lines(Arr.join(file.rows, "\n"), file.language), text), "\n") === Arr.join(file.rows, "\n")
    )
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)

it.effect("a listing keeps the code; a card has no blank edge, no text of the page and one span for one color", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(Arbitrary.schema(Lines), (input) => {
      const shown = blocks(input, none)
      const code = Arr.filter(Arr.flatten(input), (token) => token.role === "code" || token.role === "string")
      const cards = Arr.filter(Arr.flatMap(Arr.flatMap(shown, rows), spans), Span.isAnyOf(["Code", "Link"]))
      return squeezed(code) === squeezed(cards) && Arr.every(shown, isSound)
    })
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)
