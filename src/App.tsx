import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { panelById, type Season } from './content'
import { Panel, SEASON_LABEL } from './ui/Panel'

const Scene = lazy(() => import('./scene/Scene'))

type Selection = { id: string; at: { x: number; y: number } }

export default function App() {
  const [selected, setSelected] = useState<Selection | null>(null)
  const [season, setSeason] = useState<Season>('warming')
  const stage = useRef<HTMLDivElement>(null)
  const panel = selected ? panelById(selected.id) : undefined
  const select = useCallback((id: string, at: Selection['at']) => setSelected({ id, at }), [])
  const close = useCallback(() => {
    setSelected(null)
    stage.current?.focus()
  }, [])

  return (
    <>
      <header className="site-header">
        <h1>Gyǫnhéhgǫh</h1>
        <p>“our sustenance” — click a glowing marker to learn more.</p>
      </header>
      <div className="season-switch" role="group" aria-label="Season">
        {(['warming', 'cold'] as const).map((s) => (
          <button key={s} className={s} aria-pressed={season === s} onClick={() => setSeason(s)}>
            {SEASON_LABEL[s]}
          </button>
        ))}
      </div>
      <div className="stage" ref={stage} tabIndex={-1} aria-label="3D garden scene">
        <Suspense fallback={<p className="loading">Loading the garden…</p>}>
          <Scene season={season} onSelect={select} onMiss={close} />
        </Suspense>
      </div>
      {panel && selected && <Panel panel={panel} season={season} anchor={selected.at} onClose={close} />}
    </>
  )
}
