import { Array as Arr, Option, Order, pipe, Record, Schema, String as Str } from "effect"

export const Docs = Schema.Record(Schema.String, Schema.String)
export type Docs = typeof Docs.Type

const Target = Schema.Struct({ path: Schema.String, href: Schema.String })
interface Target extends Schema.Schema.Type<typeof Target> {}

const Name = Schema.String.pipe(Schema.check(Schema.isPattern(/^[\w.]+$/u)))

const Import = Schema.Union([
  Schema.TemplateLiteralParser(["import static ", Name, ";"]),
  Schema.TemplateLiteralParser(["import ", Name, ";"]),
  Schema.TemplateLiteralParser(["import ", Name])
])

const longestFirst = Order.mapInput(Order.flip(Order.Number), ([prefix]: readonly [string, string]) => prefix.length)

const isType = (segment: string): boolean => Str.capitalize(segment) === segment

const folder = (path: string): string => Arr.join(Arr.initNonEmpty(Str.split(path, "/")), "/")

const stem = (path: string): string => Arr.headNonEmpty(Str.split(Arr.lastNonEmpty(Str.split(path, "/")), "."))

const imports = (text: string): ReadonlyArray<string> =>
  pipe(
    Str.split(text, "\n"),
    Arr.map((line) => Schema.decodeUnknownOption(Import)(Str.trim(line))),
    Arr.getSomes,
    Arr.map(([, name]) => name)
  )

const page = (base: string, name: string): Option.Option<string> => {
  const [packages, rest] = Arr.splitWhere(Str.split(name, "."), isType)
  return Arr.match(Arr.takeWhile(rest, isType), {
    onEmpty: () => Option.none(),
    onNonEmpty: (types) => Option.some(`${base}${Arr.join(packages, "/")}/${Arr.join(types, ".")}.html`)
  })
}

const documentation = (docs: Docs, name: string): Option.Option<string> =>
  Option.orElse(Record.get(docs, name), () =>
    pipe(
      Arr.sort(
        Arr.filter(Record.toEntries(docs), ([prefix]) => Str.startsWith(`${prefix}.`)(name)),
        longestFirst
      ),
      Arr.head,
      Option.filter(([, base]) => Str.isNonEmpty(base)),
      Option.flatMap(([, base]) => page(base, name))
    )
  )

const own = (targets: ReadonlyArray<Target>, name: string): Option.Option<string> => {
  const file = `/${Str.replaceAll(".", "/")(name)}.`
  return Option.map(
    Arr.findFirst(targets, (target) => Str.includes(file)(target.path)),
    (target) => target.href
  )
}

export const resolver =
  (targets: ReadonlyArray<Target>, docs: Docs) =>
  (path: string, text: string): ((name: string) => Option.Option<string>) => {
    const names = {
      ...Record.fromIterableWith(
        Arr.filter(
          targets,
          (target) => target.path !== path && folder(target.path) === folder(path) && isType(stem(target.path))
        ),
        (target) => [stem(target.path), target.href]
      ),
      ...Record.getSomes(
        Record.fromIterableWith(imports(text), (name) => [
          Arr.lastNonEmpty(Str.split(name, ".")),
          Option.orElse(own(targets, name), () => documentation(docs, name))
        ])
      )
    }
    return (name) => Record.get(names, name)
  }
