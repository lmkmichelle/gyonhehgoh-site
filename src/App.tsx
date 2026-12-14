import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { panelById } from './content'
import { Panel } from './ui/Panel'

const Scene = lazy(() => import('./scene/Scene'))

export default function App() {
  const [selected, setSelected] = useState<string | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const panel = selected ? panelById(selected) : undefined
  const close = useCallback(() => {
    setSelected(null)
    stage.current?.focus()
  }, [])

  return (
    <>
      <header className="site-header">
        <h1>Gyǫnhéhgǫh</h1>
        <p>“our sustenance” — click a plant to learn more.</p>
      </header>
      <div className="stage" ref={stage} tabIndex={-1} aria-label="3D garden scene">
        <Suspense fallback={<p className="loading">Loading the garden…</p>}>
          <Scene onSelect={setSelected} />
        </Suspense>
      </div>
      {panel && <Panel panel={panel} onClose={close} />}
    </>
  )
}
