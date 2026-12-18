import { createLake } from '@mangufaf/lake'

export interface Action {
  readonly id: string
  readonly phrases: readonly string[]
}

export interface Options<T extends Action, A> {
  actions: readonly T[]
  normalize?: (text: string) => string
  prepare?: (input: string) => { text: string, args: A } | null
  complete?: (action: T, args: A | undefined) => boolean
  minScore?: number
  ambiguityRatio?: number
}

export interface Candidate<T extends Action> {
  action: T
  phrase: string
  /** Raw Lake score. Exact matches bypass Lake. */
  score: number | null
}

export type Result<T extends Action, A> = {
  candidates: Candidate<T>[]
  args: A | undefined
} & (
  | { status: 'none' | 'ambiguous', action: null }
  | { status: 'recognized' | 'suggest' | 'incomplete', action: T }
)

export function normalize (text: string) {
  return text.trim().toLowerCase().normalize('NFC').replace(/\s+/gu, ' ')
}

export function createThunder<const T extends Action, A = undefined> (options: Options<T, A>) {
  const { actions, normalize: key = normalize, prepare, complete, minScore = 0, ambiguityRatio = 0.9 } = options
  if (!Number.isFinite(minScore) || minScore < 0) throw new RangeError('Invalid minScore')
  if (!(ambiguityRatio > 0 && ambiguityRatio <= 1)) throw new RangeError('Invalid ambiguityRatio')
  const exact = new Map<string, Candidate<T>[]>()
  const ids = new Set<string>()
  const rows: { id: string, title: string, candidate: Candidate<T> }[] = []
  for (const action of actions) {
    if (!action.id.trim() || ids.has(action.id)) throw new Error('Invalid or duplicate action id: ' + action.id)
    ids.add(action.id)
    if (!action.phrases.length) throw new Error('Missing phrases: ' + action.id)
    const seen = new Set<string>()
    for (const phrase of action.phrases) {
      const title = key(phrase)
      if (!title.trim()) throw new Error('Empty phrase: ' + action.id)
      if (seen.has(title)) continue
      seen.add(title)
      const candidate = { action, phrase, score: null }
      const group = exact.get(title) ?? []
      group.push(candidate)
      exact.set(title, group)
      rows.push({ id: String(rows.length), title, candidate })
    }
  }
  const lake = rows.length ? createLake({ indexed: [{ origin: 'actions', items: rows }], fields: ['title'] }) : null
  if (rows.length && !lake) throw new Error('Failed to initialize Lake')

  async function query (input: string, { signal }: { signal?: AbortSignal } = {}): Promise<Result<T, A>> {
    signal?.throwIfAborted()
    const parsed = prepare?.(input)
    const args = parsed?.args
    const none: Result<T, A> = { status: 'none', candidates: [], action: null, args }
    const text = parsed === null ? '' : key(parsed?.text ?? input)
    if (!text.trim() || !lake) return none
    const direct = exact.get(text)
    if (direct) {
      const candidates = direct.map(hit => ({ ...hit }))
      if (candidates.length > 1) return { status: 'ambiguous', action: null, candidates, args }
      const action = candidates[0]!.action
      const status = complete && !complete(action, args) ? 'incomplete' : 'recognized'
      return { status, action, candidates, args }
    }

    const hits = await lake.query(text, { signal })
    signal?.throwIfAborted()
    const seen = new Set<string>()
    const candidates: Candidate<T>[] = []
    for (const { item, score } of hits) {
      const candidate = rows[Number(item.id)]!.candidate
      if (seen.has(candidate.action.id)) continue
      seen.add(candidate.action.id)
      candidates.push({ ...candidate, score })
    }
    const [first, second] = candidates
    if (!first || first.score! < minScore) return none
    if (second && second.score! >= first.score! * ambiguityRatio) {
      return { status: 'ambiguous', candidates, action: null, args }
    }
    return { status: 'suggest', action: first.action, candidates, args }
  }
  return { query }
}
