import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const PRODUCT_DIRS = ["src/app/whatsapp-marketing-agent", "src/app/wacrm"]

function productSourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = `${dir}/${name}`
    if (statSync(join(ROOT, rel)).isDirectory()) productSourceFiles(rel, out)
    else if (rel.endsWith(".tsx") && !rel.endsWith(".test.tsx")) out.push(rel)
  }
  return out
}

describe("product agent names", () => {
  it("writes WhatsApp Agent and WhatsApp Marketing Agent in full across both product sites", () => {
    const abbreviated: string[] = []
    // \s+ also catches names wrapped across a line break in JSX copy.
    const abbreviatedAgent = /\bWA\s+(?:Marketing\s+)?Agent\b/g
    for (const dir of PRODUCT_DIRS) {
      for (const file of productSourceFiles(dir)) {
        const source = readFileSync(join(ROOT, file), "utf8")
        for (const match of source.matchAll(abbreviatedAgent)) {
          const line = source.slice(0, match.index).split(/\r?\n/).length
          abbreviated.push(`${file}:${line}: ${match[0].replace(/\s+/g, " ")}`)
        }
      }
    }
    expect(abbreviated).toEqual([])
  })
})
