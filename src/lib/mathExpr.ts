type Expression = (x: number, y: number, t: number) => number

const functions: Record<string, (a: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log: Math.log10, floor: Math.floor,
}
const variables: Record<string, Expression> = { x: x => x, y: (_, y) => y, t: (_, __, t) => t }
const number = /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/
const token = new RegExp(number.source + '|^(?:' + Object.keys(functions).join('|') + '|pi|[exyt()+*/^\\-])')

/** Parse once, sample many times. Each node is a closure over numeric operations only.
 * Powers bind more tightly than signs and associate to the right, including in 2^-x^2. */
export function mathExpr(source: unknown, allowed: 'xy' | 't' | 'xyt' = 'xyt'): Expression | null {
  if (typeof source !== 'string' || source.length > 256) return null
  let rest = source.toLowerCase().replace(/π/g, 'pi').replace(/²/g, '^2').replace(/³/g, '^3')
    .replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').trim()
  const tokens: string[] = []
  while (rest) {
    const value = rest.match(token)?.[0]
    if (!value || tokens.length >= 128) return null
    tokens.push(value)
    rest = rest.slice(value.length).trimStart()
  }
  let i = 0
  function primary(): Expression {
    const a = tokens[i++]
    if (!a) throw Error()
    if (number.test(a)) {
      const n = Number(a)
      if (!Number.isFinite(n) || number.test(tokens[i])) throw Error()
      return () => n
    }
    if (a === 'e') return () => Math.E
    if (a === 'pi') return () => Math.PI
    if (Object.hasOwn(variables, a) && allowed.includes(a)) return variables[a]
    const fn = Object.hasOwn(functions, a) ? functions[a] : null
    if (a !== '(' && (!fn || tokens[i++] !== '(')) throw Error()
    const inner = sum()
    if (tokens[i++] !== ')') throw Error()
    return fn ? (x, y, t) => fn(inner(x, y, t)) : inner
  }
  function signed(): Expression {
    if (tokens[i] === '-' || tokens[i] === '+') {
      const negative = tokens[i++] === '-'
      const arg = signed()
      return negative ? (x, y, t) => -arg(x, y, t) : arg
    }
    const base = primary()
    if (tokens[i] !== '^') return base
    i++
    const exponent = signed()
    return (x, y, t) => base(x, y, t) ** exponent(x, y, t)
  }
  function product(): Expression {
    let result = signed()
    while (i < tokens.length && !['+', '-', ')'].includes(tokens[i])) {
      const op = tokens[i]
      if (op === '*' || op === '/') i++ // adjacent factors also multiply
      const a = result, b = signed()
      result = op === '/' ? (x, y, t) => a(x, y, t) / b(x, y, t) : (x, y, t) => a(x, y, t) * b(x, y, t)
    }
    return result
  }
  function sum(): Expression {
    let result = product()
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++], a = result, b = product()
      result = op === '+' ? (x, y, t) => a(x, y, t) + b(x, y, t) : (x, y, t) => a(x, y, t) - b(x, y, t)
    }
    return result
  }
  try {
    const result = sum()
    return i === tokens.length ? result : null
  } catch {
    return null
  }
}
