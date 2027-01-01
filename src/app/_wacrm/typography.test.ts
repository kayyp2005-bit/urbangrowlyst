import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const PUBLIC_DIRS = [
  "src/marketing",
  "src/app/(marketing)",
  "src/app/wacrm",
  "src/app/whatsapp-marketing-agent",
]

// Hand-set rem sizes used on the public website before the scale bump, and the 20%
// larger value (rounded to three decimals) each one must now carry.
const SCALED_SMALL_SIZES = [
  "0.576", // was 0.48
  "0.6", // was 0.5
  "0.624", // was 0.52
  "0.66", // was 0.55
  "0.672", // was 0.56
  "0.696", // was 0.58
  "0.72", // was 0.6
  "0.744", // was 0.62
  "0.768", // was 0.64
  "0.78", // was 0.65
  "0.816", // was 0.68
  "0.84", // was 0.7
  "0.96", // was 0.8
  "0.984", // was 0.82
  "1.176", // was 0.98
  "1.224", // was 1.02
  "1.26", // was 1.05
]

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8")
}

function publicSourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = `${dir}/${name}`
    if (statSync(join(ROOT, rel)).isDirectory()) publicSourceFiles(rel, out)
    else if (rel.endsWith(".tsx") && !rel.endsWith(".test.tsx")) out.push(rel)
  }
  return out
}

describe("public website typography scale", () => {
  it("applies the larger body and small text to every public page, main site included", () => {
    const css = read("src/app/globals.css")
    const base = css.match(/\.marketing-site\s*\{([^}]*)\}/)
    expect(base, "missing .marketing-site block in globals.css").not.toBeNull()
    const body = base?.[1] ?? ""

    expect(body).toMatch(/--text-xs:\s*0\.9rem;/) // 12px -> 14.4px
    expect(body).toMatch(/--text-sm:\s*1\.05rem;/) // 14px -> 16.8px
    expect(body).toMatch(/--text-base:\s*1\.2rem;/) // 16px -> 19.2px
    expect(body).toMatch(/--text-lg:\s*1\.35rem;/) // 18px -> 21.6px
    expect(body).toMatch(/(?<!-)\bfont-size:\s*1\.2rem;/) // inherited body copy
    expect(css).not.toMatch(/--text-(?:xl|2xl|3xl|4xl|5xl):/) // display headings stay put

    // One shared scale for the main website and both product sites; no separate
    // product-only override remains.
    expect(css).not.toContain("product-type")
    expect(read("src/marketing/components/layout/marketing-shell.tsx")).not.toContain("product-type")
    expect(read("src/app/wacrm/layout.tsx")).not.toContain("product-type")
    expect(read("src/app/whatsapp-marketing-agent/layout.tsx")).not.toContain("product-type")
  })

  it("scales the shared label, stamp and button text with the rest of the site", () => {
    const css = read("src/app/globals.css")

    expect(css).toMatch(/\.marketing-site \.label\s*\{[^}]*font-size:\s*0\.825rem;/) // 11px -> 13.2px
    expect(css).toMatch(/\.marketing-site \.stamp\s*\{[^}]*font-size:\s*0\.825rem;/) // 11px -> 13.2px
    expect(css).toMatch(/\.marketing-site \.btn-primary\s*\{[^}]*font-size:\s*1\.2rem;/) // 16px -> 19.2px
    expect(css).toMatch(/\.marketing-site \.btn-ghost\s*\{[^}]*font-size:\s*0\.9rem;/) // 12px -> 14.4px
  })

  it("gives every hand-set small text size on public pages its 20% larger value", () => {
    const offenders: string[] = []
    let checked = 0
    for (const dir of PUBLIC_DIRS) {
      for (const file of publicSourceFiles(dir)) {
        for (const match of read(file).matchAll(/text-\[(\d*\.?\d+)rem\]/g)) {
          const value = Number(match[1])
          if (value >= 1.3) continue // display headings stay as designed
          checked += 1
          if (!SCALED_SMALL_SIZES.includes(match[1])) offenders.push(`${file}: text-[${match[1]}rem]`)
        }
      }
    }
    expect(checked).toBeGreaterThan(180)
    expect(offenders).toEqual([])
  })
})
