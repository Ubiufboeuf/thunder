import { createThunder } from '../src/index.ts'

interface Example {
  id: string
  title: string
  query: string
  saleOnly: boolean
  aliases?: string[]
}

// Construir una vez con commandExamples de Zenith.
export function createZenithSuggestions (examples: readonly Example[]) {
  function build (sale: boolean) {
    return createThunder({
      actions: examples.filter(item => sale || !item.saleOnly).map(item => ({
        id: item.id,
        phrases: [item.title, item.query, ...(item.aliases ?? [])],
        example: item
      })),
      normalize: text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/gu, ' ')
    })
  }

  const sale = build(true)
  const global = build(false)

  // Solo para la rama search de searchThunder. La selección completa el input.
  return async (text: string, inSale: boolean, signal?: AbortSignal) => {
    const input = text.trim()
    if (input.length < 3 || /^(?:buscar\s*:|(?:no|sin|si|nunca|c[oó]mo)\b)|[¿?]/i.test(input)) return []
    const engine = inSale ? sale : global
    const result = await engine.query(input, { signal })
    return result.candidates.map(({ action }) => action.example)
  }
}
