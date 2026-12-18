# @mangufaf/thunder

Motor ESM de reconocimiento de intenciones para TypeScript y JavaScript. Recibe acciones de la aplicación, indexa sus frases con Lake 1.2.0 y devuelve las coincidencias sin ejecutar operaciones.

## Instalación

```sh
bun add -E @mangufaf/thunder@1.1.0
# o
npm install -E @mangufaf/thunder@1.1.0
```

## Uso

```ts
import { createThunder } from '@mangufaf/thunder'

const thunder = createThunder({
  actions: [
    { id: 'price-update', phrases: ['recalcula los precios', 'actualizar precios'], field: 'unitPriceAtMoment' },
    { id: 'quantity-double', phrases: ['duplicar cantidades'], field: 'quantity' }
  ]
})

const result = await thunder.query('recalcula los precios')
console.log(result.status, result.action?.id, result.action?.field)
// recognized price-update unitPriceAtMoment
```

Crea una instancia por catálogo de acciones. Cada acción tiene un id único, una o más frases y cualquier dato adicional. Se devuelve la misma referencia. Trata los datos indexados como inmutables y crea otra instancia al cambiar las definiciones. Los registros de negocio permanecen en la aplicación.

## Contrato

query(input, { signal }) devuelve una promesa con status, action, args y candidates. Una cancelación rechaza la promesa con el motivo de AbortSignal. Los errores de los callbacks se propagan.

| Estado | Significado |
| --- | --- |
| recognized | Coincidencia exacta normalizada que satisface complete, si existe. |
| incomplete | Coincidencia exacta con argumentos incompletos o incompatibles. |
| suggest | Lake propone una acción. Requiere revisión aunque sea la única. |
| ambiguous | Varias acciones comparten frase o puntúan demasiado cerca. action es null. |
| none | Entrada descartada, vacía o sin resultado suficiente. action es null. |

Cada candidato contiene action, phrase y score. La ruta exacta usa un mapa y devuelve score null. La aproximada conserva la mejor frase de cada acción. minScore (0 por defecto) filtra por el puntaje del ganador. ambiguityRatio (0.9 por defecto, mayor que cero y hasta 1) exige aclaración si el segundo alcanza esa fracción del primero. Los puntajes son relativos a Lake y no expresan probabilidades. Ajusta ambos con ejemplos propios.

## Argumentos y reglas

```ts
import { createThunder } from '@mangufaf/thunder'

const engine = createThunder({
  actions: [{ id: 'price-increase', phrases: ['subir precios'] }],
  prepare (input) {
    if (/^no\\s/i.test(input.trim())) return null
    const match = /^(.+?)\\s+(\\d+(?:[.,]\\d+)?)%$/.exec(input.trim())
    return {
      text: match ? match[1]! : input,
      args: { percent: match ? Number(match[2]!.replace(',', '.')) : undefined }
    }
  },
  complete: (_, args) => Number.isFinite(args?.percent)
})

const result = await engine.query('subir precios 2,5%')
console.log(result.status, result.args?.percent) // recognized 2.5
```

prepare recibe el texto original y puede devolver null para excluirlo. normalize se aplica a las frases y al texto preparado. Por defecto usa NFC, minúsculas y espacios simples. La biblioteca desconoce el idioma, las negaciones, la sintaxis de fórmulas y los permisos. Define estas reglas en el consumidor. Una coincidencia nunca otorga autorización. Valida datos, contexto y selección antes de aplicar cambios.

## Desarrollo desde el código fuente

Con Node 24 y npm ejecuta npm ci y npm run check. Para explorar con Bun ejecuta bun intents.ts o bun demo.ts "aumentar presios un 15%". El repositorio incluye ejemplos de ventas y un adaptador para Zenith. El paquete instala solo el núcleo y sus tipos.

## Español opcional (1.1.0)

```ts
import { spanish } from '@mangufaf/thunder/es'

const commands = spanish([
  { id: 'restore', verbs: ['restablecer', 'restaurar'], targets: ['precio', 'precio de venta'], result: 'original' }
])
commands.match('podrías restaurarme los precios')?.action.result // original
```

Indica infinitivos y objetos en singular. Se generan formas regulares de imperativo, voseo, variantes con «me», artículos y plurales sencillos. Usa aliases para frases completas excepcionales. No cubre todas las irregularidades del español. match es síncrono y devuelve null ante empate, argumentos incompatibles o frases desconocidas. Las reglas sin argument requieren la frase completa.

Con argument: 'percent' se devuelve percent como texto sin el signo, conservando la coma decimal. Con argument: 'expression' se devuelve expression sin evaluar tras dos puntos, igual, «según» o «en base a». splitSpanish expone la separación para búsquedas aproximadas. Valida las expresiones y confirma las operaciones en la aplicación.
