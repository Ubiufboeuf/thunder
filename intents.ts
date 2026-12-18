import { strictEqual } from 'node:assert'
import { sales } from './examples/sales.ts'

async function intent (text: string) {
  return (await sales.query(text)).action?.id ?? null
}

const cases: [string, string | null][] = [
  ['restablece los precios', 'price-reset'],
  ['podrías restaurarme los precios', 'price-reset'],
  ['no restablecer precios', null],
  ['recalcula los precios', 'price-update'],
  ['recalculame todos los precios', 'price-update'],
  ['actualziar precios', 'price-update'],
  ['actualizar precios', 'price-update'],
  ['Por favor, actualiza los precios en base a: compra * 1.22', 'price-update'],
  ['cambiar los precios de venta', 'price-update'],
  ['subir los precios un 10%', 'price-increase'],
  ['aumentar presios un 15%', 'price-increase'],
  ['bajar precios en un 2,5%', 'price-decrease'],
  ['reducir precios 5%', 'price-decrease'],
  ['duplica las cantidades', 'quantity-double'],
  ['dupicar cantidades', 'quantity-double'],
  ['triplicar cantidades', 'quantity-triple'],
  ['aplicar descuento por artículo del 10%', 'discount-item'],
  ['aplicar descuento general 12%', 'discount-general'],
  ['precios', null],
  ['aplicar descuento del 10%', null],
  ['no subir precios un 10%', null],
  ['¿cómo duplicar cantidades?', null],
  ['buscar: duplicar cantidades', null],
  ['Ryzen 5 5600', null],
  ['123456', null],
  ['', null]
]

if (import.meta.main) {
  const input = process.argv.slice(2).join(' ')
  if (process.argv.length > 2) {
    console.log(await intent(input))
  } else {
    for (const [text, expected] of cases) {
      const actual = await intent(text)
      console.log(JSON.stringify(text) + ' → ' + actual)
      strictEqual(actual, expected, text)
    }
    console.log(cases.length + ' pruebas correctas')
  }
}
