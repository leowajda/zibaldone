import { Array as Arr, Option, pipe, Schema, String as Str } from "effect"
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
