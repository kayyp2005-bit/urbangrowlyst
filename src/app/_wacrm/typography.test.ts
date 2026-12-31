import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const PRODUCT_DIRS = ["src/app/whatsapp-marketing-agent", "src/app/wacrm"]

// Hand-set rem sizes used in the product pages before the scale bump, and the 10% larger
// value (rounded to three decimals) each one must now carry.
const SCALED_SMALL_SIZES = [
  "0.55", // was 0.5
  "0.572", // was 0.52
  "0.605", // was 0.55
  "0.616", // was 0.56
  "0.638", // was 0.58
  "0.66", // was 0.6
  "0.682", // was 0.62
  "0.704", // was 0.64
  "0.715", // was 0.65
  "0.748", // was 0.68
  "1.078", // was 0.98
]

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8")
}

function productSourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = `${dir}/${name}`
    if (statSync(join(ROOT, rel)).isDirectory()) productSourceFiles(rel, out)
    else if (rel.endsWith(".tsx") && !rel.endsWith(".test.tsx")) out.push(rel)
  }
  return out
}

describe("product page typography scale", () => {
  it("opts both product sites into the slightly larger body and small text", () => {
    for (const dir of PRODUCT_DIRS) {
      const layout = read(`${dir}/layout.tsx`)
      expect(layout, `${dir}/layout.tsx should enable product-type`).toMatch(
        /className="[^"]*\bmarketing-site\b[^"]*\bproduct-type\b[^"]*"/,
      )
    }
    expect(read("src/marketing/components/layout/marketing-shell.tsx")).not.toContain("product-type")
  })

  it("scales body and small text styles only, leaving headings and the main site untouched", () => {
    const css = read("src/app/globals.css")
    const scale = css.match(/\.marketing-site\.product-type\s*\{([^}]*)\}/)
    expect(scale, "missing .marketing-site.product-type block in globals.css").not.toBeNull()
    const body = scale?.[1] ?? ""

    expect(body).toMatch(/--text-xs:\s*0\.825rem;/) // 12px -> 13.2px
    expect(body).toMatch(/--text-sm:\s*0\.9625rem;/) // 14px -> 15.4px
    expect(body).toMatch(/--text-base:\s*1\.1rem;/) // 16px -> 17.6px
    expect(body).toMatch(/--text-lg:\s*1\.2375rem;/) // 18px -> 19.8px
    expect(body).toMatch(/(?<!-)\bfont-size:\s*1\.1rem;/) // inherited body copy
    expect(body).not.toMatch(/--text-(?:xl|2xl|3xl|4xl|5xl):/) // headings stay put

    // Shared defaults stay untouched for the main website.
    expect(css).toMatch(/\.marketing-site \.label\s*\{[^}]*font-size:\s*0\.6875rem;/)
    expect(css).toMatch(/\.marketing-site \.btn-primary\s*\{[^}]*font-size:\s*1rem;/)

    // Product-only bumps for the shared label, stamp and button classes.
    expect(css).toMatch(
      /\.marketing-site\.product-type \.label,\s*\.marketing-site\.product-type \.stamp\s*\{[^}]*font-size:\s*0\.75625rem;/,
    )
    expect(css).toMatch(/\.marketing-site\.product-type \.btn-primary\s*\{[^}]*font-size:\s*1\.1rem;/)
    expect(css).toMatch(/\.marketing-site\.product-type \.btn-ghost\s*\{[^}]*font-size:\s*0\.825rem;/)
  })

  it("gives every hand-set small text size in both product sites its 10% larger value", () => {
    const offenders: string[] = []
    let checked = 0
    for (const dir of PRODUCT_DIRS) {
      for (const file of productSourceFiles(dir)) {
        for (const match of read(file).matchAll(/text-\[(\d*\.?\d+)rem\]/g)) {
          const value = Number(match[1])
          if (value >= 1.2) continue // display headings stay as designed
          checked += 1
          if (!SCALED_SMALL_SIZES.includes(match[1])) offenders.push(`${file}: text-[${match[1]}rem]`)
        }
      }
    }
    expect(checked).toBeGreaterThan(70)
    expect(offenders).toEqual([])
  })
})
