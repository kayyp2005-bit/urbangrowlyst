import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const DRAFT_DIRS = ["src/app/wa-marketing-agent-draft", "src/app/wacrm-draft"]

function draftSourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = `${dir}/${name}`
    if (statSync(join(ROOT, rel)).isDirectory()) draftSourceFiles(rel, out)
    else if (rel.endsWith(".tsx") && !rel.endsWith(".test.tsx")) out.push(rel)
  }
  return out
}

describe("draft agent names", () => {
  it("writes WhatsApp Agent and WhatsApp Marketing Agent in full across both drafts", () => {
    const abbreviated: string[] = []
    // \s+ also catches names wrapped across a line break in JSX copy.
    const abbreviatedAgent = /\bWA\s+(?:Marketing\s+)?Agent\b/g
    for (const dir of DRAFT_DIRS) {
      for (const file of draftSourceFiles(dir)) {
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
