// Usage: node scripts/subframe-write.mjs <savedToolResultFile> <outDir> [fileNameOverride]
// Extracts files[].contents from a saved Subframe get_page_info / get_component_info result.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const [src, outDir, override] = process.argv.slice(2)
let raw = readFileSync(src, 'utf8').trim()
const tryParse = (s) => { try { return JSON.parse(s) } catch { return undefined } }
let data = tryParse(raw)
const unwrap = (d) => {
  if (Array.isArray(d)) {
    for (const item of d) {
      const t = item && typeof item.text === 'string' ? tryParse(item.text) : undefined
      if (t) return unwrap(t)
    }
  }
  if (d && typeof d === 'object' && !d.files && typeof d.text === 'string') return unwrap(tryParse(d.text))
  if (d && typeof d === 'object' && !d.files && d.result) return unwrap(typeof d.result === 'string' ? tryParse(d.result) : d.result)
  return d
}
if (!data) {
  const start = raw.indexOf('{')
  data = tryParse(raw.slice(start))
}
data = unwrap(data)
if (!data || !Array.isArray(data.files)) {
  console.error('No files[] found in', src)
  process.exit(1)
}
mkdirSync(outDir, { recursive: true })
data.files.forEach((f, i) => {
  const name = i === 0 && override ? override : f.fileName
  writeFileSync(join(outDir, name), f.contents)
  console.log('wrote', join(outDir, name), f.contents.length)
})
