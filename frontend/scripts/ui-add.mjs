// Instala componentes do shadcn/ui e adapta as classes aos tokens do SIGTI.
//
//   npm run ui:add -- button dialog table   instala e adapta
//   npm run ui:fix                           só adapta src/components/ui/
//
// Por que adaptar: no shadcn, `accent` é o fundo de hover. No SIGTI, `accent` é o
// turquesa da marca. Então, dentro de src/components/ui/, `bg-accent` vira `bg-muted`
// e `text-accent-foreground` vira `text-foreground` (o mesmo visual neutro do shadcn).
// Pode rodar quantas vezes quiser: arquivos já adaptados não mudam.

import { spawnSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const uiDir = join(root, "src", "components", "ui")
const args = process.argv.slice(2)

if (args.length > 0) {
  const result = spawnSync("npx", ["--yes", "shadcn@latest", "add", ...args], {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const replacements = [
  // `bg-accent`, `hover:bg-accent`, `data-[state=open]:bg-accent/50`... mas não `bg-sidebar-accent`
  [/(?<![\w-])bg-accent(?![\w-])/g, "bg-muted"],
  [/(?<![\w-])text-accent-foreground(?![\w-])/g, "text-foreground"],
]

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return walk(path)
    return /\.(tsx|ts)$/.test(entry.name) ? [path] : []
  })
}

if (!existsSync(uiDir)) {
  console.log("Nada para adaptar: src/components/ui/ ainda não existe.")
  if (args.length === 0) console.log("Para instalar componentes: npm run ui:add -- button card")
  process.exit(0)
}

let changedFiles = 0
for (const file of walk(uiDir)) {
  const before = readFileSync(file, "utf8")
  let after = before
  let count = 0
  for (const [pattern, value] of replacements) {
    after = after.replace(pattern, () => {
      count++
      return value
    })
  }
  if (after !== before) {
    writeFileSync(file, after)
    changedFiles++
    console.log(`ajustado: ${relative(root, file)} (${count} classe${count === 1 ? "" : "s"})`)
  }
}

console.log(
  changedFiles === 0
    ? "Componentes já estão nos tokens do SIGTI."
    : `${changedFiles} arquivo${changedFiles === 1 ? "" : "s"} ajustado${changedFiles === 1 ? "" : "s"} aos tokens do SIGTI.`
)
