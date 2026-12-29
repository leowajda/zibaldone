import { Array as Arr, identity, Option, Order, pipe, Predicate, Record, Schema, String as Str } from "effect"
import { createCssVariablesTheme, createHighlighterCoreSync } from "shiki/core"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"
import java from "shiki/langs/java.mjs"
import scala from "shiki/langs/scala.mjs"

export const Language = Schema.Literals(["java", "scala"])
export type Language = typeof Language.Type

export const Token = Schema.Struct({
  text: Schema.String,
  color: Schema.String,
  role: Schema.Literals(["marker", "block", "comment", "string", "code"])
})
export interface Token extends Schema.Schema.Type<typeof Token> {}

export interface Source {
  readonly language: Language
  readonly book: string
  readonly chapter: string
  readonly page: string
  readonly name: string
  readonly path: string
  readonly text: string
}

const theme = "css-variables"

const scopes = [
  ["marker", "punctuation.definition.comment"],
  ["block", "comment.block"],
  ["comment", "comment"],
  ["string", "string"]
] as const

const highlighter = createHighlighterCoreSync({
  themes: [createCssVariablesTheme({ name: theme, variablePrefix: "--code-" })],
  langs: [java, scala],
  engine: createJavaScriptRegexEngine()
})

const role = (names: ReadonlyArray<string>): Token["role"] =>
  pipe(
    Arr.findFirst(scopes, ([, scope]) => Arr.some(names, Str.startsWith(scope))),
    Option.match({ onNone: () => "code", onSome: ([name]) => name })
  )

export const lines = (code: string, language: Language): ReadonlyArray<ReadonlyArray<Token>> =>
  Arr.map(highlighter.codeToTokensBase(code, { lang: language, theme, includeExplanation: "scopeName" }), (line) =>
    Arr.flatMap(line, (token) =>
      Arr.map(token.explanation ?? [], (part) => ({
        text: part.content,
        color: token.color ?? "inherit",
        role: role(Arr.map(part.scopes, (scope) => scope.scopeName))
      }))
    )
  )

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
