import assert from 'node:assert/strict'
import { spanish, splitSpanish } from '../src/es.ts'

const reset = { id: 'reset', verbs: ['restablecer', 'restaurar', 'recuperar'], targets: ['precio', 'precio de venta'] }
const engine = spanish([
  reset,
  { id: 'double', verbs: ['duplicar'], targets: ['cantidad'] },
  { id: 'up', verbs: ['subir'], targets: ['precio'], argument: 'percent' },
  { id: 'edit', verbs: ['cambiar'], targets: ['precio'], argument: 'expression' }
])
for (const text of ['restablece los precios', 'restablecé todos los precios', 'restaura el precio de venta', 'quiero recuperar los precios', 'podrías restaurarme los precios', 'por favor, recuperá los precios']) {
  assert.equal(engine.match(text)?.action, reset)
}
for (const text of ['no restablecer precios', 'buscar: restaurar precios', 'restaura precios de Samsung', 'restaurar precios 5%', '¿restaurar precios?', 'si restauro los precios', 'restaurar', 'subir precios', 'restaurar precios y duplicar cantidades']) {
  assert.equal(engine.match(text), null)
}
assert.equal(engine.match('duplicame todas las cantidades')?.action.id, 'double')
assert.equal(engine.match('subí los precios un 2,5%')?.percent, '2,5')
assert.equal(engine.match('cambiá los precios: Max(A, B) sin IVA')?.expression, 'Max(A, B) sin IVA')
assert.equal(spanish([reset, { ...reset, id: 'other' }]).match('restaurar precios'), null)
assert.throws(() => spanish([reset, reset]))
assert.equal(splitSpanish('nunca bajar precios 10%'), null)
console.log('Español OK')
