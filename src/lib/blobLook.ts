/** What the student dressed Blob in. Owned by the Blob customiser; every LiquidBlob reads it.
 * Each slot holds the id of a cosmetic, or 'none'. Unknown ids from old saves fall back to 'none'. */
export interface BlobLook {
  eyes: string
  glasses: string
  hair: string
  hat: string
  extra: string
}

export const DEFAULT_LOOK: BlobLook = { eyes: 'default', glasses: 'default', hair: 'none', hat: 'none', extra: 'none' }
