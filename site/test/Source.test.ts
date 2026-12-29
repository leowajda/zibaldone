import { expect } from "bun:test"

import { Arbitrary, Array as Arr, Effect, Record, Schema } from "effect"

import { sources } from "../src/Source.ts"
import { Language } from "../src/Syntax.ts"
import { it } from "./lib/effect.ts"

const Name = Schema.String.pipe(Schema.check(Schema.isPattern(/^[A-Za-z][A-Za-z\d]*$/u)))

const Case = Schema.Struct({
  language: Language,
  book: Name,
  roots: Schema.Array(Name),
  chapter: Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 0, maximum: 99 }))),
  page: Name,
  folders: Schema.Array(Name),
  file: Name
})

const places = (paths: ReadonlyArray<string>): ReadonlyArray<string> =>
  Arr.map(
    sources(Record.fromIterableWith(paths, (path) => [path, ""])),
    ({ book, chapter, language, name, page, path }) => `${language} ${book} ${chapter} ${page} ${name} ${path}`
  )

it.effect("the chapter is the first folder with the chapter prefix, and the page is the name after it", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(Arbitrary.schema(Case), (input) => {
      const { book, chapter, file, folders, language, page, roots } = input
      const path = Arr.join([language, book, ...roots, `ch_${chapter}`, page, ...folders, `${file}.${language}`], "/")
      return (
        Arr.join(places([`../../${path}`]), "") ===
        `${language} ${book} ch_${chapter} ${page} ${file}.${language} ${path}`
      )
    })
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)

it.effect("a file is its own page, and without a chapter folder its folder is the chapter", () =>
  Effect.sync(() => {
    expect(
      places(["../../java/book/src/main/java/app/ch_01/Node.java", "./scala/book/src/main/scala/extra/tree.scala"])
    ).toEqual([
      "java book ch_01 Node Node.java java/book/src/main/java/app/ch_01/Node.java",
      "scala book extra tree tree.scala scala/book/src/main/scala/extra/tree.scala"
    ])
  })
)

it.effect("the sources are in the order of their folders, and a file of another language is no source", () =>
  Effect.sync(() => {
    const ordered = sources({
      "../../scala/cats-effect/src/ch_01/a.scala": "",
      "../../scala/cats/src/ch_01/b.scala": "",
      "../../java/book/src/ch_01/C.java": "",
      "../../c/book/src/ch_01/d.c": ""
    })
    expect(Arr.map(ordered, (source) => source.name)).toEqual(["C.java", "b.scala", "a.scala"])
  })
)
