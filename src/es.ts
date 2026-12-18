export interface SpanishAction {
  readonly id: string
  readonly verbs: readonly string[]
  readonly targets: readonly string[]
  readonly aliases?: readonly string[]
  readonly argument?: 'percent' | 'expression'
}

export function normalizeSpanish (text: string) {
  return text.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ')
    .replace(/[áéíóú]/g, letter => 'aeiou'['áéíóú'.indexOf(letter)]!)
}

function forms (verb: string) {
  const [first, ...tail] = normalizeSpanish(verb).split(' ')
  if (!first || !/[aei]r$/.test(first)) throw new Error('Se esperaba un infinitivo: ' + verb)
  const stem = first.slice(0, -2)
  const irregular: Record<string, string> = { volver: 'vuelve', poner: 'pon', hacer: 'haz', decir: 'di', disminuir: 'disminuye' }
  const imperative = irregular[first] ?? stem + (first.endsWith('ar') ? 'a' : 'e')
  const words = new Set([first, imperative, first.slice(0, -1)])
  return [...words].flatMap(word => [word, word + 'me']).map(word => [word, ...tail].join(' '))
}

function plural (target: string) {
  return target.split(' ').map((word, i, words) => {
    if (words.slice(0, i + 1).some(w => ['de', 'del', 'por', 'con', 'sin'].includes(w))) return word
    if (word.endsWith('z')) return word.slice(0, -1) + 'ces'
    return word + (/[aeiou]$/.test(word) ? 's' : 'es')
  }).join(' ')
}

export function spanishHead (input: string) {
  return normalizeSpanish(input)
    .replace(/^por favor,? /, '')
    .replace(/^(?:quiero|me gustaria|podrias|podes|puedes) /, '')
    .replace(/,? por favor$/, '')
    .replace(/ (?:todos los|todas las|los|las|el|la) /g, ' ')
}

export function splitSpanish (input: string) {
  const raw = input.trim()
  const formula = /^(.+?)(?:\s+en base a\b\s*:?\s*|\s*[:=]\s*|\s+seg[uú]n\s+)(.+)$/iu.exec(raw)
  const percent = /^(.+?)\s+(?:(?:en|del|de)\s+)?(?:un\s+)?(\d+(?:[.,]\d+)?)\s*%$/i.exec(raw)
  const text = spanishHead(formula?.[1] ?? percent?.[1] ?? raw)
  if (!text || /[¿?]/.test(raw) || /\b(?:no|nunca|sin|si|como|buscar)\b/.test(text)) return null
  return { text, expression: formula?.[2], percent: formula ? undefined : percent?.[2] }
}

// Índice de coincidencias completas. Las aproximaciones quedan en createThunder.
export function spanish<const T extends SpanishAction> (actions: readonly T[]) {
  const index = new Map<string, T[]>()
  const ids = new Set<string>()
  for (const action of actions) {
    if (!action.id.trim() || ids.has(action.id) || !action.verbs.length || !action.targets.length) {
      throw new Error('Acción inválida o duplicada: ' + action.id)
    }
    ids.add(action.id)
    const keys = new Set((action.aliases ?? []).map(spanishHead))
    for (const target of action.targets) {
      const singular = normalizeSpanish(target)
      if (!singular) throw new Error('Objeto vacío: ' + action.id)
      for (const verb of action.verbs.flatMap(forms)) {
        for (const noun of [singular, plural(singular)]) keys.add(spanishHead(verb + ' ' + noun))
      }
    }
    for (const key of keys) {
      if (!key) throw new Error('Frase vacía: ' + action.id)
      const group = index.get(key) ?? []
      group.push(action)
      index.set(key, group)
    }
  }

  function match (input: string) {
    const args = splitSpanish(input)
    if (!args) return null
    const kind = args.expression !== undefined ? 'expression' : args.percent !== undefined ? 'percent' : undefined
    const hits = index.get(args.text)?.filter(action => action.argument === kind)
    if (hits?.length !== 1) return null
    return { action: hits[0]!, ...args }
  }

  return { match }
}
