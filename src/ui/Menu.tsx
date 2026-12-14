import { useEffect, useRef, useState } from 'react'
import { panelById } from '../content'

// Plain list of every panel: the keyboard / screen-reader route through the site, and the fallback on phones.
const GROUPS = [
  { name: 'In the garden', ids: ['corn', 'beans', 'squash', 'tobacco', 'strawberries', 'maple', 'forest-edge', 'storage'] },
  { name: 'More to read', ids: ['seasons', 'who-did-the-work', '1779', 'today', 'about', 'references'] },
]

export function Menu({ onOpen, onIntro }: { onOpen: (id: string, at: { x: number; y: number }) => void; onIntro: () => void }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    list.current?.querySelector('button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      setOpen(false)
      toggle.current?.focus()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [open])

  const choose = (id: string) => {
    const r = toggle.current!.getBoundingClientRect()
    setOpen(false)
    onOpen(id, { x: r.left + 220, y: window.innerHeight / 2 }) // card opens right of the menu column, clear of the title
  }

  return (
    <div className="menu">
      <button ref={toggle} className="menu-toggle" aria-expanded={open} aria-controls="menu-list" onClick={() => setOpen(!open)}>
        <span aria-hidden="true">☰</span> Contents
      </button>
      <nav id="menu-list" ref={list} aria-label="All panels" hidden={!open}>
        <button className="menu-intro" onClick={() => { setOpen(false); onIntro() }}>Introduction</button>
        {GROUPS.map((g) => (
          <section key={g.name}>
            <h2>{g.name}</h2>
            <ul>
              {g.ids.map((id) => (
                <li key={id}><button onClick={() => choose(id)}>{panelById(id)?.title ?? id}</button></li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </div>
  )
}
