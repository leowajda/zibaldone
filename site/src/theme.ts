import type { ThemeRegistration } from "shiki"

const role = (name: string, scope: string[]) => ({ scope, settings: { foreground: `var(--code-${name})` } })

/** The colors of the code: the roles of the OpenCode theme. `site.css` has their colors for light and dark pages. */
export const theme: ThemeRegistration = {
  name: "zibaldone",
  type: "dark",
  colors: { "editor.foreground": "var(--text)", "editor.background": "transparent" },
  settings: [
    role("comment", ["comment", "punctuation.definition.comment"]),
    role("keyword", ["keyword", "storage", "keyword.operator.sizeof", "punctuation.definition.directive"]),
    role("type", ["entity.name.type", "entity.name.class", "entity.other.inherited-class", "storage.type.java", "storage.type.generic.java", "storage.type.object.array.java", "storage.type.built-in.c", "support.type", "support.class"]),
    role("string", ["string", "punctuation.definition.string"]),
    role("constant", ["constant", "variable.language", "keyword.other.unit"]),
    role("attribute", ["storage.type.annotation", "punctuation.definition.annotation"]),
    role("quiet", ["punctuation", "keyword.operator", "keyword.control.ternary", "storage.type.function.arrow", "meta.bracket", "meta.colon"]),
  ],
}
