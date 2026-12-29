import { expect } from "bun:test"

import { Arbitrary, Array as Arr, Effect, Option, Schema, String as Str } from "effect"

import { Block, blocks, Row, Span } from "../src/Listing.ts"
import { lines, Token } from "../src/Syntax.ts"
import { it } from "./lib/effect.ts"

const Lines = Token.pipe(Schema.Array, Schema.Array)

const none = (): Option.Option<string> => Option.none()

const list = (name: string): Option.Option<string> => (name === "List" ? Option.some("/list/") : Option.none())

const span = Span.match({
  Code: ({ text }) => text,
  Link: ({ href, text }) => `<${text} ${href}>`,
  Chip: ({ text }) => `[${text}]`
})

const row = Row.match({
  Line: ({ indent, spans }) => `${indent} ${Arr.join(Arr.map(spans, span), "")}`,
  Remark: ({ indent, text }) => `${indent} # ${text}`
})

const outline = (code: string, link: Parameters<typeof blocks>[1] = none): ReadonlyArray<unknown> =>
  Arr.map(
    blocks(lines(code, "java"), link),
    Block.match({ Prose: ({ text }): unknown => text, Card: ({ rows }) => Arr.map(rows, row) })
  )

const rows = (listing: ReadonlyArray<Block>): ReadonlyArray<Row> =>
  Arr.flatMap(listing, Block.match({ Prose: (): ReadonlyArray<Row> => [], Card: (card) => card.rows }))

const parts = Row.match({ Line: (line) => line.spans, Remark: (): ReadonlyArray<Span> => [] })

const spans = (listing: ReadonlyArray<Block>): ReadonlyArray<Span> => Arr.flatMap(rows(listing), parts)

const isMerged = (line: ReadonlyArray<Span>): boolean =>
  Arr.every(
    Arr.zip(line, Arr.drop(line, 1)),
    ([first, second]) => !(first._tag === "Code" && second._tag === "Code" && first.color === second.color)
  )

const numbers = (code: string): ReadonlyArray<number> =>
  Arr.flatMap(
    blocks(lines(code, "java"), none),
    Block.match({
      Prose: ({ line }): ReadonlyArray<number> => [line],
      Card: (card) => Arr.map(card.rows, (item) => item.line)
    })
  )

const squeezed = (texts: ReadonlyArray<string>): string => Str.replaceAll(/\s/gu, "")(Arr.join(texts, ""))

const isBlank = Row.match({
  Line: (line) => Str.isEmpty(squeezed(Arr.map(line.spans, (part) => part.text))),
  Remark: () => false
})

it.effect("a comment at the first column is text of the page, and the code between the comments is a card", () =>
  Effect.sync(() => {
    expect(outline("// a\n// b\n\nclass A {\n\n}\n\n// c\n")).toEqual(["a\nb", ["0 class A {", "0 ", "0 }"], "c"])
  })
)

it.effect("an indented comment is a remark at its column, and a comment in a line of code is a chip", () =>
  Effect.sync(() => {
    expect(outline("class A {\n    // a\n    // b\n    int c = 1; // d\n    int e /* f */ = 2;\n}")).toEqual([
      ["0 class A {", "4 # a\nb", "4     int c = 1; [d]", "4     int e [f] = 2;", "0 }"]
    ])
  })
)

it.effect("a block comment loses its markers and its gutter, and keeps the indent of its text", () =>
  Effect.sync(() => {
    expect(outline("/**\n * a\n *\n *   - b\n */\nclass A {\n    /*\n     * c\n     */\n}")).toEqual([
      "a\n\n  - b",
      ["0 class A {", "4 # c", "0 }"]
    ])
  })
)

it.effect("a text of the page and a row have the number of their first line in the file", () =>
  Effect.sync(() => {
    expect(numbers("// a\n// b\n\nclass A {\n    // c\n    // d\n    int e;\n}")).toEqual([1, 4, 5, 7, 8])
  })
)

it.effect("a comment with no text gives nothing", () =>
  Effect.sync(() => {
    expect(outline("//\nclass A {\n    //\n    int b; //\n}\n/* */")).toEqual([["0 class A {", "4     int b; ", "0 }"]])
  })
)

it.effect("a name with an address is a link, but not in a string and not in a comment", () =>
  Effect.sync(() => {
    expect(outline('List<A> a = "List"; // List', list)).toEqual([['0 <List /list/><A> a = "List"; [List]']])
  })
)

it.effect("the code of the lines is the code of the cards", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(Arbitrary.schema(Lines), (input) => {
      const code = Arr.filter(Arr.flatten(input), (token) => token.role === "code" || token.role === "string")
      const shown = Arr.filter(spans(blocks(input, none)), Span.isAnyOf(["Code", "Link"]))
      return squeezed(Arr.map(code, (token) => token.text)) === squeezed(Arr.map(shown, (part) => part.text))
    })
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)

it.effect("code of one color with no link between is one span", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(Arbitrary.schema(Lines), (input) =>
      Arr.every(rows(blocks(input, none)), (item) => isMerged(parts(item)))
    )
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)

it.effect("a card has rows, no blank line at its edges and no text of the page", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(Arbitrary.schema(Lines), (input) =>
      Arr.every(
        blocks(input, none),
        Block.match({
          Prose: ({ text }) => Str.isNonEmpty(text),
          Card: (card) =>
            Arr.isReadonlyArrayNonEmpty(card.rows) &&
            !isBlank(Arr.headNonEmpty(card.rows)) &&
            !isBlank(Arr.lastNonEmpty(card.rows)) &&
            Arr.every(card.rows, Row.match({ Line: () => true, Remark: ({ indent }) => indent > 0 }))
        })
      )
    )
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)
