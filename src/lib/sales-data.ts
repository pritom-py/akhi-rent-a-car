import 'server-only'
import { getClient, query, toPhoto } from './data'
import { PUBLIC_SALE_STATUSES, type PublicSaleStatus, type SaleCar } from './sales'
import type { Photo } from './types'

const str = (v: unknown) => (typeof v === 'string' ? v : '')
/** Missing stays missing; zero is a real value (e.g. mileage of a new car). */
const optionalNumber = (v: unknown) => (typeof v === 'number' && v >= 0 ? v : null)

function toSaleCar(d: any): SaleCar {
  const title = str(d.title)
  const photo = toPhoto(d.image, title)
  const more = (d.gallery ?? []).map((g: any) => toPhoto(g.image, title)).filter(Boolean) as Photo[]
  // The same picture chosen as primary and again in the gallery is shown once.
  const gallery = [photo, ...more].filter((p, i, all): p is Photo => Boolean(p) && all.findIndex((x) => x?.url === p!.url) === i)
  return {
    id: d.id,
    slug: d.slug,
    title,
    brand: str(d.brand),
    model: str(d.model),
    modelYear: optionalNumber(d.modelYear),
    registrationYear: optionalNumber(d.registrationYear),
    category: str(d.category),
    price: optionalNumber(d.price) || null,
    mileage: optionalNumber(d.mileage),
    engineCc: optionalNumber(d.engineCc) || null,
    fuel: d.fuel || null,
    transmission: d.transmission || null,
    condition: d.condition || null,
    color: d.color || null,
    status: d.status as PublicSaleStatus,
    featured: Boolean(d.featured),
    viewingAvailable: d.viewingAvailable !== false,
    description: str(d.description),
    features: (d.features ?? []).map((f: any) => str(f.label)).filter(Boolean),
    // A listing with only gallery photos still gets a card image.
    photo: photo ?? gallery[0] ?? null,
    gallery,
    createdAt: str(d.createdAt),
    updatedAt: str(d.updatedAt),
  }
}

/** Featured first, then newest; sold cars always last. Drafts and unpublished listings never leave the database. */
export const getSaleCars = query('sales-cars', async (locale) => {
  const res = await (await getClient()).find({
    collection: 'sales-cars',
    locale,
    overrideAccess: false, // visitors' rules apply
    where: { status: { in: [...PUBLIC_SALE_STATUSES] } },
    sort: '-createdAt',
    limit: 500,
    depth: 1,
  })
  const rank = (c: SaleCar) => (c.status === 'sold' ? 2 : c.featured ? 0 : 1)
  return res.docs.map(toSaleCar).sort((a, b) => rank(a) - rank(b))
})

export async function getSaleCar(locale: Parameters<typeof getSaleCars>[0], slug: string) {
  return (await getSaleCars(locale)).find((c) => c.slug === slug) ?? null
}

export async function getRelatedSaleCars(locale: Parameters<typeof getSaleCars>[0], car: SaleCar, limit = 4) {
  const others = (await getSaleCars(locale)).filter((c) => c.id !== car.id && c.status !== 'sold')
  const score = (c: SaleCar) => (c.category === car.category ? 4 : 0) + (c.brand === car.brand ? 2 : 0)
  return others.sort((a, b) => score(b) - score(a)).slice(0, limit)
}
