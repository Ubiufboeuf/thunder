import { sales } from './examples/sales.ts'
console.dir(await sales.query(process.argv.slice(2).join(' ')), { depth: null })
