import credits from './photo-credits.json'

/**
 * Vehicles without the company's own pictures use openly licensed photos of the same
 * model, stored as "model-<slug>.jpg". They are labelled on the site and credited.
 * Uploading a real photo in the admin panel removes both.
 */
export type PhotoCredit = { author: string; license: string; licenseUrl: string; source: string }

const table: Record<string, PhotoCredit> = credits

export function sampleCredit(filename: string): PhotoCredit | null {
  const key = filename.replace(/.[a-z]+$/i, '')
  return table[key] ?? null
}
