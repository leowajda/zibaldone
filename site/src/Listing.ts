import { Array as Arr, identity, Option, pipe, Schema, String as Str } from "effect"

import type { Token } from "./Source.ts"

export const Span = Schema.TaggedUnion({
  Code: { text: Schema.String, color: Schema.String },
  Link: { text: Schema.String, color: Schema.String, href: Schema.String },
  Chip: { text: Schema.String }
})
export type Span = typeof Span.Type

export const Row = Schema.TaggedUnion({
  Line: { line: Schema.Int, indent: Schema.Int, spans: Schema.Array(Span) },
  Remark: { line: Schema.Int, indent: Schema.Int, text: Schema.String }
})
export type Row = typeof Row.Type

export const Block = Schema.TaggedUnion({
  Prose: { line: Schema.Int, text: Schema.String },
  Card: { rows: Schema.Array(Row) }
})
export type Block = typeof Block.Type

type Tokens = ReadonlyArray<Token>
type Resolve = (name: string) => Option.Option<string>

interface Numbered {
  readonly line: number
  readonly tokens: Tokens
}

const gutter = /^\*+ ?/u

const isBlank = (text: string): boolean => Str.isEmpty(Str.trim(text))

const isNote = (token: Token): boolean => token.role !== "code" && token.role !== "string"

const isRemark = (line: Tokens): boolean =>
  Arr.some(line, isNote) && Arr.every(line, (token) => isNote(token) || isBlank(token.text))

const hasText = Row.match({ Line: () => true, Remark: ({ text }) => Str.isNonEmpty(text) })

const isBlankLine = Row.match({
  Line: ({ spans }) => Arr.every(spans, (span) => isBlank(span.text)),
  Remark: () => false
})

const isProse = Row.match({ Line: () => false, Remark: ({ indent }) => indent === 0 })

const runs = <A>(
  items: ReadonlyArray<A>,
  isSame: (first: A, second: A) => boolean
): ReadonlyArray<Arr.NonEmptyReadonlyArray<A>> =>
  Arr.match(items, { onEmpty: () => [], onNonEmpty: Arr.groupWith(isSame) })

const text = (parts: ReadonlyArray<{ readonly text: string }>): string =>
  Arr.join(
    Arr.map(parts, (part) => part.text),
    ""
  )

const indent = (line: Tokens): number => text(line).length - Str.trimStart(text(line)).length

const note = (line: Tokens): string =>
  pipe(
    Arr.filter(line, (token) => token.role !== "marker"),
    text,
    Str.trim,
    Arr.some(line, (token) => token.role === "block") ? Str.replace(gutter, "") : identity
  )

const chip = (line: Tokens): ReadonlyArray<Span> =>
  pipe(
    Option.liftPredicate(note(line), Str.isNonEmpty),
    Option.map((words): Span => ({ _tag: "Chip", text: words })),
    Arr.fromOption
  )

const code =
  (link: Resolve) =>
  (token: Token): Span =>
    Option.match(token.role === "code" ? link(token.text) : Option.none(), {
      onNone: () => ({ _tag: "Code", text: token.text, color: token.color }),
      onSome: (href) => ({ _tag: "Link", text: token.text, color: token.color, href })
    })

const merged = (spans: ReadonlyArray<Span>): ReadonlyArray<Span> =>
  Arr.map(
    runs(spans, (first, second) => first._tag === "Code" && second._tag === "Code" && first.color === second.color),
    (run) => ({ ...Arr.headNonEmpty(run), text: text(run) })
  )

const spans =
  (link: Resolve) =>
  (line: Tokens): ReadonlyArray<Span> =>
    merged(
      Arr.flatMap(
        runs(line, (first, second) => isNote(first) === isNote(second)),
        (run) => (isNote(Arr.headNonEmpty(run)) ? chip(run) : Arr.map(run, code(link)))
      )
    )

const row =
  (link: Resolve) =>
  (lines: Arr.NonEmptyReadonlyArray<Numbered>): Row => {
    const { line, tokens } = Arr.headNonEmpty(lines)
    const notes = Arr.map(lines, (item) => note(item.tokens))
    return isRemark(tokens)
      ? { _tag: "Remark", line, indent: indent(tokens), text: Str.trim(Arr.join(notes, "\n")) }
      : { _tag: "Line", line, indent: indent(tokens), spans: spans(link)(tokens) }
  }

const card = (rows: ReadonlyArray<Row>): ReadonlyArray<Block> =>
  pipe(
    rows,
    Arr.dropWhile(isBlankLine),
    Arr.reverse,
    Arr.dropWhile(isBlankLine),
    Arr.reverse,
    Arr.match({ onEmpty: () => [], onNonEmpty: (kept): ReadonlyArray<Block> => [{ _tag: "Card", rows: kept }] })
  )

const block = (rows: Arr.NonEmptyReadonlyArray<Row>): ReadonlyArray<Block> =>
  isProse(Arr.headNonEmpty(rows))
    ? Arr.map(Arr.filter(rows, Row.isAnyOf(["Remark"])), (remark): Block => ({
        _tag: "Prose",
        line: remark.line,
        text: remark.text
      }))
    : card(rows)

export const blocks = (lines: ReadonlyArray<Tokens>, link: Resolve): ReadonlyArray<Block> =>
  pipe(
    Arr.map(lines, (tokens, index): Numbered => ({ line: index + 1, tokens })),
    (numbered) => runs(numbered, (first, second) => isRemark(first.tokens) && isRemark(second.tokens)),
    Arr.map(row(link)),
    Arr.filter(hasText),
    (rows) => runs(rows, (first, second) => isProse(first) === isProse(second)),
    Arr.flatMap(block)
  )
