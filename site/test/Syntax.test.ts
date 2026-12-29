import { expect } from "bun:test"

import { Arbitrary, Array as Arr, Effect, Schema } from "effect"

import { Language, lines } from "../src/Syntax.ts"
import { it } from "./lib/effect.ts"

const Case = Schema.Struct({ language: Language, rows: Schema.NonEmptyArray(Schema.String) })

const roles = (code: string, language: Language): ReadonlyArray<ReadonlyArray<string>> =>
  Arr.map(lines(code, language), (line) => Arr.map(line, (token) => `${token.role}:${token.text}`))

const text = (code: string, language: Language): string =>
  Arr.join(
    Arr.map(lines(code, language), (line) =>
      Arr.join(
        Arr.map(line, (token) => token.text),
        ""
      )
    ),
    "\n"
  )

it.effect("the tokens of a line give the text of the line again", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(
      Arbitrary.schema(Case),
      ({ language, rows }) => text(Arr.join(rows, "\n"), language) === Arr.join(rows, "\n")
    )
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)

it.effect("a token has the role of its scope: marker, comment, block comment, string or code", () =>
  Effect.sync(() => {
    expect(roles('  String s = "a"; // b', "java")).toEqual([
      [
        "code:  ",
        "code:String",
        "code: ",
        "code:s",
        "code: ",
        "code:=",
        "code: ",
        'string:"',
        "string:a",
        'string:"',
        "code:;",
        "code: ",
        "marker://",
        "comment: b"
      ]
    ])
    expect(roles("/**\n * a\n */\nval b = 1", "scala")).toEqual([
      ["marker:/**"],
      ["block: * a"],
      ["block: ", "marker:*/"],
      ["code:val", "code: ", "code:b", "code: ", "code:=", "code: ", "code:1"]
    ])
  })
)

it.effect("a token has the color of the theme as a custom property", () =>
  Effect.sync(() => {
    const [line = []] = lines("class A {}", "java")
    expect(Arr.map(line, (token) => token.color)).toContain("var(--code-token-keyword)")
  })
)
