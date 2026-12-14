// Converts research/site-copy/*.md (private, gitignored) into src/content/panels.json (public).
// Only the "Panel text" and "Sources" sections are kept; "Notes for Michelle" never leaves research/.
// Run: npm run content
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { TERMS } from '../src/content/terms.ts'

const SRC = 'research/site-copy'
const OUT = 'src/content/panels.json'
const field = (text, name) => text.match(new RegExp(`^- \\*\\*${name}:\\*\\*\\s*(.+)$`, 'm'))?.[1].trim()
const none = (v) => !v || v === '—'

// "word (verify; any note (with parens))" -> "word"; the marked words are collected so they can be
// checked against src/content/terms.ts, which drives the "spelling being verified" underline.
const marked = []
function stripVerify(term) {
  let out = ''
  for (let i = 0; i < term.length; ) {
    if (!term.startsWith(' (verify', i)) { out += term[i++]; continue }
    marked.push(out.split(/\s/).pop())
    let depth = 0
    for (i += 1; i < term.length; i++) {
      if (term[i] === '(') depth++
      else if (term[i] === ')' && --depth === 0) { i++; break }
    }
  }
  return out
}

// Intro: the "**Acknowledgment**" label is followed by Cayuga lines (each with its *English* line below),
// then the English paragraphs of the acknowledgment; the rest is the intro text.
// shortcut: assumes exactly two English acknowledgment paragraphs (as in 00-intro.md); mark the end in the copy if that changes.
function acknowledgment(blocks) {
  const at = blocks.findIndex((b) => b.startsWith('**Acknowledgment**'))
  if (at < 0) return { ack: undefined, rest: blocks }
  const lines = []
  let i = at + 1
  for (; i < blocks.length && /\n\*[^*]+\*$/.test(blocks[i]); i++) {
    const [cay, eng] = blocks[i].split('\n')
    lines.push([cay.trim(), eng.trim().slice(1, -1)])
  }
  const paragraphs = blocks.slice(i, i + 2).map(join)
  return { ack: { lines, paragraphs }, rest: [...blocks.slice(0, at), ...blocks.slice(i + 2)] }
}
const join = (p) => p.replace(/\s*\n\s*/g, ' ')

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
  if (/-references\.md$/.test(file)) {
    // References page: every paragraph after the title is one APA entry (the last is a note on personal communications).
    const body = md.replace(/^# .+\n/, '').trim()
    panels.push({ id: 'references', title: 'References', term: null, tags: [], paragraphs: body.split(/\n\s*\n/).map(join), sources: [] })
    continue
  }
  if (!sections['Panel text']) continue
  const sources = Object.entries(sections).find(([k]) => k.startsWith('Sources'))?.[1] ?? ''
  const term = field(md, 'Cayuga term')
  const tags = field(md, 'Evidence tags')
  const { ack, rest } = acknowledgment(sections['Panel text'].split(/\n\s*\n/))
  panels.push({
    id: file.replace(/^\d+-|\.md$/g, ''),
    title: md.match(/^# (.+)$/m)[1].trim(),
    term: none(term) ? null : stripVerify(term),
    tags: none(tags) ? [] : tags.split(' · ').map((t) => t.trim()),
    paragraphs: rest.map(join),
    sources: sources.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()),
    season: seasonVariants(sections['Season variants']),
    ...(ack && { ack }),
  })
}

const json = JSON.stringify(panels, null, 2)
if (/Notes for Michelle/i.test(json)) throw new Error('private notes leaked into panels.json')
for (const p of panels) if (!p.paragraphs.length || !p.paragraphs[0]) throw new Error(`no panel text: ${p.id}`)
const missing = marked.filter((w) => !TERMS.some((t) => t.term === w))
if (missing.length) throw new Error(`terms marked (verify) but not in src/content/terms.ts: ${missing.join(', ')}`)
writeFileSync(OUT, json + '\n')
console.log(`wrote ${panels.length} panels to ${OUT}: ${panels.map((p) => p.id).join(', ')}`)
