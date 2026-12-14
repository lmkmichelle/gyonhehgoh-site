import { Fragment } from 'react'
import { TERMS } from '../content/terms'

const unverified = TERMS.filter((t) => !t.verified).map((t) => t.term)
const split = unverified.length ? new RegExp(`(${unverified.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`) : null

// Cayuga text; any term still marked unverified in content/terms.ts gets a dotted underline and a tooltip.
// Inside a button the term must not be focusable on its own, so `inButton` drops the tabIndex.
export function Term({ text, inButton = false }: { text: string; inButton?: boolean }) {
  const parts = split ? text.split(split) : [text]
  return (
    <span lang="cay">
      {parts.map((part, i) =>
        unverified.includes(part) ? (
          <span key={i} className="unverified" tabIndex={inButton ? undefined : 0} data-tip="Spelling being verified.">
            {part}<span className="sr-only"> (spelling being verified)</span>
          </span>
        ) : <Fragment key={i}>{part}</Fragment>,
      )}
    </span>
  )
}
