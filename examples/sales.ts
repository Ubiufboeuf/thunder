import { spanish, splitSpanish } from '../src/es.ts'
import { createThunder } from '../src/index.ts'

const language = spanish([
  { id: 'price-reset', verbs: ['restablecer', 'restaurar', 'recuperar', 'reiniciar', 'resetear'], targets: ['precio', 'precio de venta', 'precio original'], aliases: ['volvé a poner los precios originales', 'volver a los precios originales'], phrase: 'restablecer precios' },
  { id: 'price-increase', verbs: ['subir', 'aumentar'], targets: ['precio'], argument: 'percent', phrase: 'subir precios' },
  { id: 'price-decrease', verbs: ['bajar', 'reducir'], targets: ['precio'], argument: 'percent', phrase: 'bajar precios' },
  { id: 'price-update', verbs: ['actualizar', 'cambiar', 'recalcular'], targets: ['precio'], argument: 'expression', phrase: 'actualizar precios' }
])

export const actions = [
  { id: 'price-reset', phrases: ['restablecer precios', 'restaurar precios', 'recuperar precios'], requires: 'none', result: { expression: 'original' } },
  { id: 'price-update', phrases: ['actualizar precios', 'actualiza precios', 'recalcular precios', 'recalcula precios', 'cambiar precios de venta'], requires: 'expression' },
  { id: 'price-increase', phrases: ['subir precios', 'aumentar precios'], requires: 'percent' },
  { id: 'price-decrease', phrases: ['bajar precios', 'reducir precios'], requires: 'percent' },
  { id: 'quantity-double', phrases: ['duplicar cantidades', 'duplica cantidades'], requires: 'none' },
  { id: 'quantity-triple', phrases: ['triplicar cantidades'], requires: 'none' },
  { id: 'discount-item', phrases: ['aplicar descuento por artículo', 'aplicar descuento individual'], requires: 'percent' },
  { id: 'discount-general', phrases: ['aplicar descuento general'], requires: 'percent' }
] as const

interface Args { expression?: string, percent?: number }

function prepare (input: string): { text: string, args: Args } | null {
  const parsed = splitSpanish(input)
  if (!parsed) return null
  const hit = language.match(input)
  const args: Args = {}
  if (parsed.expression) args.expression = parsed.expression
  if (parsed.percent) {
    args.percent = Number(parsed.percent.replace(',', '.'))
    if (!Number.isFinite(args.percent)) return null
  }
  return { text: hit?.action.phrase ?? parsed.text, args }
}

export const sales = createThunder({
  actions, prepare,
  normalize: text => text.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase().replace(/\s+/gu, ' '),
  complete (action, args) {
    if (action.requires === 'expression') return Boolean(args?.expression)
    if (action.requires === 'percent') return args?.percent !== undefined
    return args?.expression === undefined && args?.percent === undefined
  }
})
