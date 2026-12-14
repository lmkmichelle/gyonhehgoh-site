import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Panel as PanelData, Season } from '../content'
import { Inline } from './inline'

function Term({ term }: { term: string }) {
  // "(verify)" after a word means the spelling is still being checked with Steve.
  return term.split(/(\(verify\))/).map((part, i) =>
    part === '(verify)'
      ? <span key={i} className="verify">spelling being verified</span>
      : <span key={i} lang="cay">{part}</span>,
  )
}

const GAP = 28, MARGIN = 16
export const SEASON_LABEL: Record<Season, string> = { warming: 'Warming season', cold: 'Cold season' }

// Floating card beside the point that was clicked, flipped and clamped so it stays on screen.
// On phones CSS turns it into a bottom sheet and ignores this position.
export function Panel({ panel, season, anchor, onClose }: {
  panel: PanelData; season: Season; anchor: { x: number; y: number }; onClose: () => void
}) {
  const ref = useRef<HTMLElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)

  useLayoutEffect(() => {
    // offset* ignores the pop-in scale animation, unlike getBoundingClientRect
    const { offsetWidth: width, offsetHeight: height } = ref.current!
    const vw = window.innerWidth, vh = window.innerHeight
    const left = anchor.x + GAP + width < vw - MARGIN ? anchor.x + GAP : Math.max(MARGIN, anchor.x - GAP - width)
    const top = Math.min(Math.max(MARGIN, anchor.y - height / 3), vh - height - MARGIN)
    setPos({ left, top })
  }, [anchor, panel.id, season])
  const extra = panel.season?.[season] ?? []
  const sources = [...panel.sources, ...(extra.length ? panel.season!.sources : [])]

  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [panel.id, onClose])

  return (
    <aside
      className="panel"
      role="dialog"
      aria-labelledby="panel-title"
      tabIndex={-1}
      ref={ref}
      key={panel.id}
      style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden' }}
    >
      <button className="close" onClick={onClose} aria-label="Close panel">×</button>
      <h2 id="panel-title">{panel.title}</h2>
      {panel.term && <p className="term"><Term term={panel.term} /></p>}
      {panel.tags.length > 0 && (
        <ul className="tags" aria-label="Evidence">
          {panel.tags.map((t) => <li key={t}>{t}</li>)}
        </ul>
      )}
      {extra.length > 0 && (
        // first, so the card visibly changes with the season; key replays the fade-in on every switch
        <section className={`season-note ${season}`} key={season}>
          <h3>{SEASON_LABEL[season]}</h3>
          {extra.map((p, i) => <p key={i}><Inline text={p} /></p>)}
        </section>
      )}
      {panel.paragraphs.map((p, i) => <p key={i}><Inline text={p} /></p>)}
      {sources.length > 0 && (
        <>
          <h3>Sources</h3>
          <ul className="sources">
            {sources.map((s, i) => <li key={i}><Inline text={s} /></li>)}
          </ul>
        </>
      )}
    </aside>
  )
}
