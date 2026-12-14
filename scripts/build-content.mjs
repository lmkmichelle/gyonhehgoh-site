// Converts research/site-copy/*.md (private, gitignored) into src/content/panels.json (public).
// Only the "Panel text" and "Sources" sections are kept; "Notes for Michelle" never leaves research/.
// Run: npm run content
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const SRC = 'research/site-copy'
const OUT = 'src/content/panels.json'
const field = (text, name) => text.match(new RegExp(`^- \\*\\*${name}:\\*\\*\\s*(.+)$`, 'm'))?.[1].trim()
const none = (v) => !v || v === '—'

// "Season variants": paragraphs after **Warming season:** / **Cold season:** up to the next bold label.
// "(nothing extra)" and other parenthesised notes mean no extra text for that season.
function seasonVariants(text) {
  if (!text) return undefined
  const blocks = text.split(/\n\s*\n/).map((b) => b.replace(/\s*\n\s*/g, ' ').trim())
  const out = { warming: [], cold: [], sources: [] }
  let into = null
  for (const b of blocks) {
    const label = b.match(/^\*\*(.+?):\*\*\s*(.*)$/)
    if (label) {
      const [, name, rest] = label
      into = name === 'Warming season' ? out.warming : name === 'Cold season' ? out.cold : null
      if (name.startsWith('Sources')) out.sources.push(`Season text: ${rest}`)
      if (into && rest && !rest.startsWith('(')) into.push(rest)
    } else if (into) into.push(b)
  }
  return out.warming.length || out.cold.length ? out : undefined
}

const panels = []
for (const file of readdirSync(SRC).filter((f) => /^\d+-.+\.md$/.test(f)).sort()) {
  const md = readFileSync(`${SRC}/${file}`, 'utf8')
  const sections = Object.fromEntries(
    md.split(/^## /m).slice(1).map((s) => {
      const nl = s.indexOf('\n')
      return [s.slice(0, nl).trim(), s.slice(nl + 1).trim()]
    }),
  )
  if (!sections['Panel text']) continue // e.g. 14-references: handled in step 4
  const sources = Object.entries(sections).find(([k]) => k.startsWith('Sources'))?.[1] ?? ''
  const term = field(md, 'Cayuga term')
  const tags = field(md, 'Evidence tags')
  panels.push({
    id: file.replace(/^\d+-|\.md$/g, ''),
    title: md.match(/^# (.+)$/m)[1].trim(),
    term: none(term) ? null : term,
    tags: none(tags) ? [] : tags.split(' · ').map((t) => t.trim()),
    paragraphs: sections['Panel text'].split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ')),
    sources: sources.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()),
    season: seasonVariants(sections['Season variants']),
  })
}

const json = JSON.stringify(panels, null, 2)
if (/Notes for Michelle/i.test(json)) throw new Error('private notes leaked into panels.json')
for (const p of panels) if (!p.paragraphs.length || !p.paragraphs[0]) throw new Error(`no panel text: ${p.id}`)
writeFileSync(OUT, json + '\n')
console.log(`wrote ${panels.length} panels to ${OUT}: ${panels.map((p) => p.id).join(', ')}`)
