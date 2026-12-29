import { expect } from "bun:test"

import { Arbitrary, Array as Arr, Effect, Option, Schema } from "effect"

import { resolver } from "../src/Links.ts"
import { it } from "./lib/effect.ts"

const Case = Schema.Struct({
  packages: Schema.NonEmptyArray(Schema.String.pipe(Schema.check(Schema.isPattern(/^[a-z][a-z\d]*$/u)))),
  type: Schema.String.pipe(Schema.check(Schema.isPattern(/^[A-Z][A-Za-z\d]*$/u)))
})

const docs = {
  java: "https://docs.example/java/",
  "java.sql": "https://docs.example/sql/",
  cats: "https://docs.example/cats/",
  "cats.Monoid": "https://docs.example/cats/kernel/Monoid.html",
  "org.mockito": "https://docs.example/mockito/",
  "org.mockito.junit.jupiter": ""
}

const targets = [
  { path: "java/book/src/main/java/app/ch_01/Node.java", href: "/java/book/ch_01/Node/#Node.java" },
  { path: "java/book/src/main/java/app/ch_01/Tree.java", href: "/java/book/ch_01/Tree/#Tree.java" },
  { path: "java/book/src/main/java/app/ch_01/utils.java", href: "/java/book/ch_01/utils/#utils.java" },
  { path: "java/book/src/main/java/cats/ch_02/Graph.java", href: "/java/book/ch_02/Graph/#Graph.java" }
]

const addresses = (text: ReadonlyArray<string>, names: ReadonlyArray<string>): ReadonlyArray<string> => {
  const resolve = resolver(targets, docs)("java/book/src/main/java/app/ch_01/Tree.java", Arr.join(text, "\n"))
  return Arr.map(names, (name) => Option.getOrElse(resolve(name), () => "none"))
}

it.effect("a name that the file imports has the entry of the name, or the page under its longest package", () =>
  Effect.sync(() => {
    const text = [
      "import java.util.List;",
      "import java.sql.Connection;",
      "import java.util.Map.Entry;",
      "import static java.util.stream.Collectors.toList;",
      "  import cats.Monoid",
      "import org.mockito.Mock;"
    ]
    expect(addresses(text, ["List", "Connection", "Entry", "toList", "Monoid", "Mock"])).toEqual([
      "https://docs.example/java/java/util/List.html",
      "https://docs.example/sql/java/sql/Connection.html",
      "https://docs.example/java/java/util/Map.Entry.html",
      "https://docs.example/java/java/util/stream/Collectors.html",
      "https://docs.example/cats/kernel/Monoid.html",
      "https://docs.example/mockito/org/mockito/Mock.html"
    ])
  })
)

it.effect("a name has no address without an import by name, a known package or a type", () =>
  Effect.sync(() => {
    const text = [
      "import java.util.*;",
      "import cats.{Eval, Foldable}",
      "import unknown.Type;",
      "import cats.syntax.flatMap",
      "import org.mockito.junit.jupiter.MockitoExtension;"
    ]
    expect(addresses(text, ["Set", "Eval", "Type", "flatMap", "MockitoExtension", "import"])).toEqual(
      Arr.makeBy(6, () => "none")
    )
  })
)

it.effect("a file of the repository has its own address: by import, or by its name in the same folder", () =>
  Effect.sync(() => {
    expect(addresses(["import cats.ch_02.Graph;"], ["Graph", "Node", "Tree", "utils"])).toEqual([
      "/java/book/ch_02/Graph/#Graph.java",
      "/java/book/ch_01/Node/#Node.java",
      "none",
      "none"
    ])
  })
)

it.effect("an import of a type under a known package gives the page of the type", () =>
  Effect.gen(function* () {
    const result = yield* Arbitrary.checkEffect(Arbitrary.schema(Case), ({ packages, type }) => {
      const resolve = resolver([], { [Arr.headNonEmpty(packages)]: "https://docs.example/" })(
        "",
        `import ${Arr.join(packages, ".")}.${type};`
      )
      return Option.contains(resolve(type), `https://docs.example/${Arr.join(packages, "/")}/${type}.html`)
    })
    expect(Arbitrary.formatCheckFailure(result)).toBeUndefined()
  })
)
