'use server'
import { getClient, isDbConfigured } from '@/lib/data'
import { PUBLIC_SALE_STATUSES, saleTitle, saleWhatsAppText } from '@/lib/sales'
import { SITE_URL } from '@/lib/site'
import { toLocale, type Key } from '@/lib/i18n'

export type SalesField = 'name' | 'phone' | 'email' | 'viewingDate' | 'message'
export type SalesValues = Partial<
  Record<'name' | 'phone' | 'email' | 'message' | 'contactMethod' | 'viewing' | 'viewingDate', string>
>
export type SalesInquiryState =
  | { status: 'idle' }
  | { status: 'ok'; waText: string }
  | { status: 'error'; message: Key; errors: Partial<Record<SalesField, Key>>; values: SalesValues; attempt: number }

const LIMITS = { name: 120, phone: 40, email: 160, message: 2000, contactMethod: 10, viewing: 3, viewingDate: 10 }

const todayInDhaka = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())

/** A real calendar date, not just the right shape (rejects 2026-13-45). */
const isDate = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T12:00:00Z`).toISOString?.().slice(0, 10) === v

export async function submitSalesInquiry(prev: SalesInquiryState, form: FormData): Promise<SalesInquiryState> {
  // Honeypot: humans never see this field.
  if (String(form.get('website') ?? '').trim()) return { status: 'ok', waText: '' }

  const values = Object.fromEntries(
    (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).map((k) => {
      const raw = form.get(k)
      return [k, typeof raw === 'string' ? raw.trim().slice(0, LIMITS[k]) : '']
    }),
  ) as Required<SalesValues>
  const locale = toLocale(String(form.get('locale') ?? 'en'))
  const rawVehicle = String(form.get('vehicle') ?? '')

  const attempt = prev.status === 'error' ? prev.attempt + 1 : 1
  const fail = (message: Key, errors: Partial<Record<SalesField, Key>> = {}): SalesInquiryState => ({
    status: 'error',
    message,
    errors,
    values,
    attempt,
  })

  const contactMethod = (['phone', 'whatsapp', 'email'] as const).find((m) => m === values.contactMethod) ?? 'phone'
  const errors: Partial<Record<SalesField, Key>> = {}
  const digits = values.phone.replace(/\D/g, '')
  if (values.name.length < 2) errors.name = 'e_name'
  if (!/^[+\d\s()-]+$/.test(values.phone) || digits.length < 10 || digits.length > 15) errors.phone = 'e_phone'
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) errors.email = 'e_email'
  if (!values.email && contactMethod === 'email') errors.email = 'e_email_needed'
  // A general enquiry has no vehicle to describe it, so it needs a few words.
  if (!rawVehicle && values.message.length < 3) errors.message = 'e_message'
  const wantsViewing = Boolean(rawVehicle) && values.viewing === 'yes'
  if (wantsViewing && values.viewingDate) {
    let valid = false
    try {
      valid = isDate(values.viewingDate) && values.viewingDate >= todayInDhaka()
    } catch {
      valid = false
    }
    if (!valid) errors.viewingDate = 'e_viewing_date'
  }
  if (Object.keys(errors).length) return fail('f_error_fields', errors)

  if (!isDbConfigured()) return fail('f_error')

  try {
    const payload = await getClient()
    const since = (ms: number) => ({ createdAt: { greater_than: new Date(Date.now() - ms).toISOString() } })

    // Per-number limit, plus a site-wide ceiling against scripted floods.
    const [mine, everyone] = await Promise.all([
      payload.count({ collection: 'sales-inquiries', where: { and: [{ phone: { equals: values.phone } }, since(10 * 60_000)] } }),
      payload.count({ collection: 'sales-inquiries', where: since(10 * 60_000) }),
    ])
    if (mine.totalDocs >= 3 || everyone.totalDocs >= 60) return fail('f_error_rate')

    let vehicle: any
    if (rawVehicle) {
      const id = Number(rawVehicle)
      vehicle = Number.isInteger(id)
        ? (
            await payload.find({
              collection: 'sales-cars',
              locale,
              where: { and: [{ id: { equals: id } }, { status: { in: [...PUBLIC_SALE_STATUSES] } }] },
              limit: 1,
              depth: 0,
            })
          ).docs[0]
        : undefined
      // Checked at submit time: the car may have been sold or withdrawn since the page was opened.
      if (!vehicle || vehicle.status === 'sold') return fail('sales_gone')
    }
    const viewing = wantsViewing && vehicle?.viewingAvailable !== false
    const title = vehicle ? saleTitle({ title: vehicle.title, modelYear: vehicle.modelYear ?? null }) : ''

    await payload.create({
      collection: 'sales-inquiries',
      overrideAccess: true,
      data: {
        vehicle: vehicle?.id,
        vehicleTitle: title || undefined,
        name: values.name,
        phone: values.phone,
        email: values.email || undefined,
        contactMethod,
        viewingRequested: viewing,
        viewingDate: viewing && values.viewingDate ? `${values.viewingDate}T12:00:00.000Z` : undefined,
        message: values.message || undefined,
        status: 'pending',
      },
    })

    const waText = [
      saleWhatsAppText(locale, vehicle ? { title, url: `${SITE_URL}/${locale}/buy-a-car/${vehicle.slug}` } : undefined),
      `${values.name} (${values.phone})`,
      viewing ? (locale === 'bn' ? 'আমি গাড়িটি দেখতে চাই।' : 'I would like to arrange a viewing.') : '',
      viewing && values.viewingDate ? values.viewingDate : '',
      values.message,
    ]
      .filter(Boolean)
      .join('\n')

    return { status: 'ok', waText }
  } catch (e) {
    console.error('[sales inquiry]', (e as Error).message)
    return fail('f_error')
  }
}
