import { useEffect, useRef, useState } from 'react'
import { panelById } from '../content'
import { Inline } from './inline'
import { Term } from './Term'

const intro = panelById('intro')!

// Opening screen over the garden: the acknowledgment first, then the intro text ("Three Sisters"), then the scene.
export function Intro({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<'ack' | 'intro'>(intro.ack ? 'ack' : 'intro')
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => button.current?.focus(), [step])

  return (
    <div className="intro" role="dialog" aria-modal="true" aria-labelledby="intro-title">
      <div className="intro-card" key={step}>
        {step === 'ack' && intro.ack ? (
          <>
            <h2 id="intro-title" className="sr-only">Acknowledgment</h2>
            {intro.ack.lines.map(([cay, eng], i) => (
              <p key={i} className="ack-line">
                <Term text={cay} />
                <em lang="en">{eng}</em>
              </p>
            ))}
            {intro.ack.paragraphs.map((p, i) => <p key={i}><Inline text={p} /></p>)}
            <button ref={button} className="intro-go" onClick={() => setStep('intro')}>Continue</button>
          </>
        ) : (
          <>
            <h2 id="intro-title">{intro.title}</h2>
            {intro.term && <p className="term"><Term text={intro.term} /></p>}
            {intro.paragraphs.map((p, i) => <p key={i}><Inline text={p} /></p>)}
            <button ref={button} className="intro-go" onClick={onDone}>Enter the garden</button>
            <ul className="tags" aria-label="Evidence">
              {intro.tags.map((t) => <li key={t}>{t}</li>)}
            </ul>
            <ul className="sources" aria-label="Sources">
              {intro.sources.map((s, i) => <li key={i}><Inline text={s} /></li>)}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
