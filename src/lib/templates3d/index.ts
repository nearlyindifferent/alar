import { biologyBuilders, bioRequest } from './biology'
import { chem2Builders, chem2Request } from './chem2'
import { chemistryRequest, lattice, molecule } from './chemistry'
import { solid, solidRequest } from './maths'
import type { Example, Request3d } from './parts'
import { atom, cell, dna, field, scienceRequest, shells, wave } from './science'
import { charges, motor, physics2Request, refraction, solar, transformer } from './physics2'
import { composite, maths2Request, net, symmetry } from './maths2'

const builders: Record<string, (input: Request3d) => Example> = {
  molecule, nacl: lattice, diamond: lattice, graphite: lattice, metal: lattice, shells,
  solid, angle_with_plane: solid, field, atom, wave, cell, dna,
  motor, refraction, transformer, solar, charges, composite, net, symmetry,
  ...biologyBuilders, ...chem2Builders,
}
export const templates = Object.keys(builders)

/** Our code builds the model from a template name and a few checked numbers. Anything off is refused, never guessed. */
export function expandTemplate(raw: unknown): Example | { error: string } {
  const input = raw as Request3d | null
  const name = input?.template
  if (typeof name !== 'string' || !Object.hasOwn(builders, name)) return { error: 'Unknown template.' }
  try {
    return builders[name](input!)
  } catch (e) {
    return { error: (e as Error).message }
  }
}

/** Plain-language asks that map straight onto a template, for use with no AI. */
export function templateRequest(question: string): Request3d | undefined {
  return bioRequest(question) ?? chem2Request(question) ?? physics2Request(question) ?? maths2Request(question) ?? scienceRequest(question) ?? chemistryRequest(question) ?? solidRequest(question)
}
