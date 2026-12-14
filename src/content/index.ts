import data from './panels.json'

export type Panel = {
  id: string
  title: string
  term: string | null
  tags: string[]
  paragraphs: string[]
  sources: string[]
}

export const panels: Panel[] = data
export const panelById = (id: string) => panels.find((p) => p.id === id)
