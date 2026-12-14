import data from './panels.json'

export type Panel = {
  id: string
  title: string
  term: string | null
  tags: string[]
  paragraphs: string[]
  sources: string[]
  /** extra paragraphs shown only in that season, and their sources */
  season?: { warming: string[]; cold: string[]; sources: string[] }
  /** intro only: acknowledgment shown before everything else; lines are [Cayuga, English] */
  ack?: { lines: string[][]; paragraphs: string[] }
}

export type Season = 'warming' | 'cold'

export const panels: Panel[] = data
export const panelById = (id: string) => panels.find((p) => p.id === id)
