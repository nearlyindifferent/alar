import { evaluate } from 'mathjs'

const norm = (s: string) =>
  s
    .replace(/\\times|×/g, '*')
    .replace(/\\div|÷/g, '/')
    .replace(/−/g, '-')
    .replace(/²/g, '^2')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^}]*)\}/g, 'sqrt($1)')
    .replace(/\\left|\\right|\\,|\\;/g, '')
    .replace(/(\d)\s*([a-z(])/gi, '$1*$2')
    .replace(/[{}]/g, '')

/**
 * "Check maths": verifies an answer with a real calculator (mathjs), not the AI.
 * 1) If the question had an equation in x and the answer gives x = values, substitute them.
 * 2) Otherwise check plain numeric equalities in the answer like "2 × 3 = 6".
 */
export function checkMaths(question: string, answer: string): string[] {
  const out: string[] = []
  // The equation must not start inside a word or number ("Q1.", "max"); x values may be fractions like 1/8.
  const eq = question.match(/(?<![A-Za-z0-9.])([-+*/^()\d\sx²−.]+)=([-+*/^()\d\sx²−.]+)/)
  const xs = [...answer.matchAll(/\bx\s*=\s*(-?\d+(?:\.\d+)?(?:\s*\/\s*-?\d+(?:\.\d+)?)?)/g)].map((m) => Number(evaluate(m[1])))
  if (eq && /x/.test(eq[1] + eq[2]) && xs.length) {
    for (const x of [...new Set(xs)]) {
      try {
        const diff = evaluate(`(${norm(eq[1])}) - (${norm(eq[2])})`, { x })
        out.push(`x = ${x}: ${Math.abs(diff) < 1e-6 ? 'works' : `does NOT work (gives ${+(+diff).toFixed(4)}, not 0)`}`)
      } catch { /* not checkable */ }
    }
    return out
  }
  const exprs = [...answer.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]).concat(answer.split('\n'))
  for (const e of exprs) {
    const m = e.match(/^\s*([-+*/^().\d\s×÷−\\a-z{}]+?)\s*=\s*(-?[\d.]+)\s*(?:[a-zA-Z/²]+)?\s*\.?$/)
    if (!m || !/[\d)]\s*[-+*/^]\s*\(*-?\d/.test(norm(m[1])) || /[a-wyz]/i.test(m[1].replace(/\\(times|div|d?frac|sqrt)/g, ''))) continue
    try {
      const v = evaluate(norm(m[1]))
      out.push(`${m[1].trim()} = ${m[2]}: ${Math.abs(v - +m[2]) < 1e-6 * Math.max(1, Math.abs(v)) ? 'correct' : `WRONG, it is ${+(+v).toFixed(4)}`}`)
    } catch { /* skip */ }
  }
  return out
}
