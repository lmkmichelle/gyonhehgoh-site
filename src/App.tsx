import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { panelById, type Season } from './content'
import { Panel, SEASON_LABEL, SEASON_TERM } from './ui/Panel'
import { Intro } from './ui/Intro'
import { Menu } from './ui/Menu'
import { Term } from './ui/Term'

const Scene = lazy(() => import('./scene/Scene'))

type Selection = { id: string; at: { x: number; y: number } }

export default function App() {
  const [selected, setSelected] = useState<Selection | null>(null)
  const [season, setSeason] = useState<Season>('warming') // what the scene and cards show
  const [want, setWant] = useState<Season>('warming') // what the switch shows; leads `season` during the fade
  const [veil, setVeil] = useState(false)
  const [entered, setEntered] = useState(false)
  const switchTo = (s: Season) => {
    if (s === want) return
    setWant(s)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setSeason(s)
    // fade into haze, swap the scene while it's covered, fade back out (timings match .season-veil in index.css)
    setVeil(true)
    setTimeout(() => {
      setSeason(s)
      setTimeout(() => setVeil(false), 250)
    }, 550)
  }
  const stage = useRef<HTMLDivElement>(null)
  const panel = selected ? panelById(selected.id) : undefined
  const select = useCallback((id: string, at: Selection['at']) => setSelected({ id, at }), [])
  const close = useCallback(() => {
    setSelected(null)
    stage.current?.focus()
  }, [])

  return (
    <>
      <div className={`season-veil ${want}${veil ? ' on' : ''}`} aria-hidden="true">
        <span>{SEASON_LABEL[want]}</span>
      </div>
      <header className="site-header">
        <h1>Gyǫnhéhgǫh</h1>
        <p>“our sustenance” — click a glowing marker to learn more.</p>
      </header>
      <Menu onOpen={select} onIntro={() => { setSelected(null); setEntered(false) }} />
      <div className="season-switch" role="group" aria-label="Season">
        {(['warming', 'cold'] as const).map((s) => (
          <button key={s} className={s} aria-pressed={want === s} onClick={() => switchTo(s)}>
            <Term text={SEASON_TERM[s]} inButton /> · {SEASON_LABEL[s]}
          </button>
        ))}
      </div>
      <div className="stage" ref={stage} tabIndex={-1} aria-label="3D garden scene">
        <Suspense fallback={<p className="loading">Loading the garden…</p>}>
          <Scene season={season} onSelect={select} onMiss={close} />
        </Suspense>
      </div>
      {!entered && <Intro onDone={() => { setEntered(true); stage.current?.focus() }} />}
      {panel && selected && <Panel panel={panel} season={season} anchor={selected.at} onClose={close} />}
    </>
  )
}
