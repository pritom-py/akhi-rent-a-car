/**
 * Shared, browser-safe definitions for the "Cars for Sale" module.
 * Sales listings are completely separate from the rental fleet.
 */
import type { Locale } from './i18n'
import type { Photo } from './types'

type Labels = Record<string, Record<Locale, string>>

export const SALE_CATEGORIES: Labels = {
  sedan: { en: 'Sedan', bn: 'সেডান' },
  hatchback: { en: 'Hatchback', bn: 'হ্যাচব্যাক' },
  suv: { en: 'SUV / Jeep', bn: 'এসইউভি / জিপ' },
  microbus: { en: 'Microbus / Van', bn: 'মাইক্রোবাস / ভ্যান' },
  luxury: { en: 'Luxury', bn: 'লাক্সারি' },
  pickup: { en: 'Pickup', bn: 'পিকআপ' },
  bus: { en: 'Bus / Coaster', bn: 'বাস / কোস্টার' },
  other: { en: 'Other', bn: 'অন্যান্য' },
}

export const SALE_FUELS: Labels = {
  octane: { en: 'Octane', bn: 'অকটেন' },
  petrol: { en: 'Petrol', bn: 'পেট্রোল' },
  diesel: { en: 'Diesel', bn: 'ডিজেল' },
  hybrid: { en: 'Hybrid', bn: 'হাইব্রিড' },
  cng: { en: 'CNG', bn: 'সিএনজি' },
  lpg: { en: 'LPG', bn: 'এলপিজি' },
  electric: { en: 'Electric', bn: 'ইলেকট্রিক' },
}

export const SALE_TRANSMISSIONS: Labels = {
  auto: { en: 'Automatic', bn: 'অটোমেটিক' },
  manual: { en: 'Manual', bn: 'ম্যানুয়াল' },
}

export const SALE_CONDITIONS: Labels = {
  new: { en: 'Brand new', bn: 'নতুন' },
  reconditioned: { en: 'Reconditioned', bn: 'রিকন্ডিশন্ড' },
  used: { en: 'Used', bn: 'ব্যবহৃত' },
}

export const SALE_STATUSES: Labels = {
  available: { en: 'Available', bn: 'বিক্রির জন্য আছে' },
  reserved: { en: 'Reserved', bn: 'বুকিং দেওয়া' },
  sold: { en: 'Sold', bn: 'বিক্রি হয়ে গেছে' },
}

/** Only these statuses are ever shown to visitors. "draft" and "unpublished" stay in the admin panel. */
export const PUBLIC_SALE_STATUSES = ['available', 'reserved', 'sold'] as const
export type PublicSaleStatus = (typeof PUBLIC_SALE_STATUSES)[number]

export const label = (set: Labels, value: string | null, locale: Locale) =>
  value ? (set[value]?.[locale] ?? value) : ''

/** Admin select options (English). */
export const adminOptions = (set: Labels) => Object.entries(set).map(([value, text]) => ({ value, label: text.en }))

export type SaleCar = {
  id: number
  slug: string
  title: string
  brand: string
  model: string
  modelYear: number | null
  registrationYear: number | null
  category: string
  price: number | null
  mileage: number | null
  engineCc: number | null
  fuel: string | null
  transmission: string | null
  condition: string | null
  color: string | null
  status: PublicSaleStatus
  featured: boolean
  viewingAvailable: boolean
  description: string
  features: string[]
  photo: Photo | null
  gallery: Photo[]
  createdAt: string
  updatedAt: string
}

/** A mileage of zero is real information (a new car), so only "missing" is hidden. */
export const mileageText = (km: number, locale: Locale) =>
  `${km.toLocaleString(locale === 'bn' ? 'bn-BD' : 'en-IN')} ${locale === 'bn' ? 'কিমি' : 'km'}`

export const saleTitle = (car: Pick<SaleCar, 'title' | 'modelYear'>) =>
  car.modelYear && !car.title.includes(String(car.modelYear)) ? `${car.title} (${car.modelYear})` : car.title

export function saleWhatsAppText(locale: Locale, car?: { title: string; url: string }) {
  if (!car) {
    return locale === 'bn'
      ? 'আসসালামু আলাইকুম, আমি গাড়ি কেনার বিষয়ে জানতে চাই।'
      : 'Hello New Akhi Rent-a-Car, I would like to ask about buying a car.'
  }
  return locale === 'bn'
    ? `আসসালামু আলাইকুম, আমি "${car.title}" গাড়িটি কিনতে আগ্রহী।\n${car.url}`
    : `Hello New Akhi Rent-a-Car, I am interested in buying the ${car.title}.\n${car.url}`
}
