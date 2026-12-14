import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { panelById } from './content'
import { Panel } from './ui/Panel'

const Scene = lazy(() => import('./scene/Scene'))

type Selection = { id: string; at: { x: number; y: number } }

export default function App() {
  const [selected, setSelected] = useState<Selection | null>(null)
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
      <div className="stage" ref={stage} tabIndex={-1} aria-label="3D garden scene">
        <Suspense fallback={<p className="loading">Loading the garden…</p>}>
          <Scene onSelect={select} onMiss={close} />
        </Suspense>
      </div>
      {panel && selected && <Panel panel={panel} anchor={selected.at} onClose={close} />}
    </>
  )
}
