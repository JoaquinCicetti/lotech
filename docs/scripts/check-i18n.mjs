// Every page must exist in both languages: Spanish at docs/<path>.md, English at docs/en/<path>.md.
// Run with `pnpm check:i18n`. CI runs it before building the site.
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const skip = new Set(['node_modules', '.vitepress', 'public', 'scripts', 'en'])

/** Markdown pages under a folder, as paths relative to it */
const pages = (folder, top = folder) =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name)
    if (statSync(path).isDirectory()) return folder === root && skip.has(name) ? [] : pages(path, top)
    return name.endsWith('.md') ? [relative(top, path)] : []
  })

const spanish = new Set(pages(root).filter((page) => !page.startsWith('README')))
const english = new Set(pages(join(root, 'en')))
const missing = [
  ...[...spanish].filter((page) => !english.has(page)).map((page) => `en/${page}`),
  ...[...english].filter((page) => !spanish.has(page))
]

if (missing.length) {
  console.error(`These pages exist in only one language. Add:\n${missing.map((m) => `  docs/${m}`).join('\n')}`)
  process.exit(1)
}
console.log(`All ${spanish.size} pages are in Spanish and English.`)
