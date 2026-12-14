import { useEffect, useRef } from 'react'
import type { Panel as PanelData } from '../content'
import { Inline } from './inline'

function Term({ term }: { term: string }) {
  // "(verify)" after a word means the spelling is still being checked with Steve.
  return term.split(/(\(verify\))/).map((part, i) =>
    part === '(verify)'
      ? <span key={i} className="verify">spelling being verified</span>
      : <span key={i} lang="cay">{part}</span>,
  )
}

export function Panel({ panel, onClose }: { panel: PanelData; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [panel.id, onClose])

  return (
    <aside className="panel" role="dialog" aria-labelledby="panel-title" tabIndex={-1} ref={ref}>
      <button className="close" onClick={onClose} aria-label="Close panel">×</button>
      <h2 id="panel-title">{panel.title}</h2>
      {panel.term && <p className="term"><Term term={panel.term} /></p>}
      {panel.tags.length > 0 && (
        <ul className="tags" aria-label="Evidence">
          {panel.tags.map((t) => <li key={t}>{t}</li>)}
        </ul>
      )}
      {panel.paragraphs.map((p, i) => <p key={i}><Inline text={p} /></p>)}
      {panel.sources.length > 0 && (
        <>
          <h3>Sources</h3>
          <ul className="sources">
            {panel.sources.map((s, i) => <li key={i}><Inline text={s} /></li>)}
          </ul>
        </>
      )}
    </aside>
  )
}
