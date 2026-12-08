const configured = process.env.NEXT_PUBLIC_SITE_URL || ''
// Vercel sets this on the server. It rescues a deployment where NEXT_PUBLIC_SITE_URL is
// missing or still says localhost, which would break shared links and search listings.
const hosted = process.env.VERCEL_PROJECT_PRODUCTION_URL
const usable = configured && !/\/\/(localhost|127\.0\.0\.1)\b/.test(configured)

export const SITE_URL = (usable ? configured : hosted ? `https://${hosted}` : configured || 'http://localhost:3000').replace(/\/$/, '')

/**
 * Business contact details used only if Site Settings cannot be read, so visitors
 * can still reach the company during a database outage.
 */
export const CONTACT_DEFAULTS = {
  siteName: 'New Akhi Rent-a-Car',
  phone: '+880 1625-347735',
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '8801625347735',
  email: 'akhicarrental77@gmail.com',
  address: 'Gulshan Garage, 2/W, House: CWS (C), 8, South Avenue, Gulshan 1, Dhaka-1212, Bangladesh (Sundarban Courier Service Building)',
}

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

export const whatsappUrl = (phone: string, message?: string) =>
  `https://wa.me/${phone.replace(/\D/g, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`
