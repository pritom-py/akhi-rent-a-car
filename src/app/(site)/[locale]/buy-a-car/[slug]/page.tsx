import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Gallery } from '@/components/Gallery'
import { NoPhoto } from '@/components/CarCard'
import { SalesCard, statusClass } from '@/components/sales/SalesCard'
import { SalesInquiryForm } from '@/components/sales/SalesInquiryForm'
import { SectionHead } from '@/components/Blocks'
import { Icon, WhatsAppIcon, type IconName } from '@/components/Icons'
import { JsonLd } from '@/components/JsonLd'
import { getSettings } from '@/lib/data'
import { getRelatedSaleCars, getSaleCar } from '@/lib/sales-data'
import {
  label,
  mileageText,
  SALE_CATEGORIES,
  SALE_CONDITIONS,
  SALE_FUELS,
  SALE_STATUSES,
  SALE_TRANSMISSIONS,
  saleTitle,
  saleWhatsAppText,
} from '@/lib/sales'
import { t, toLocale } from '@/lib/i18n'
import { money } from '@/lib/format'
import { SITE_URL, telHref, whatsappUrl } from '@/lib/site'
import { pageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, ...rest } = await params
  const locale = toLocale(rest.locale)
  const tr = t(locale)
  const [car, s] = await Promise.all([getSaleCar(locale, slug), getSettings(locale)])
  if (!car) notFound()
  const price = car.price ? money(car.price) : tr('sales_price_request')
  return pageMetadata({
    locale,
    path: `/buy-a-car/${car.slug}`,
    title: `${saleTitle(car)} — ${tr('sales_for_sale')}`,
    description: [saleTitle(car), price, car.description].filter(Boolean).join(' · ').slice(0, 300),
    image: car.photo?.url,
    siteName: s.siteName,
  })
}

export default async function SaleCarPage({ params }: Props) {
  const { slug, ...rest } = await params
  const locale = toLocale(rest.locale)
  const tr = t(locale)
  const car = await getSaleCar(locale, slug)
  if (!car) notFound()
  const [related, s] = await Promise.all([getRelatedSaleCars(locale, car), getSettings(locale)])

  const title = saleTitle(car)
  const url = `${SITE_URL}/${locale}/buy-a-car/${car.slug}`
  const waUrl = whatsappUrl(s.whatsapp, saleWhatsAppText(locale, { title, url }))
  const sold = car.status === 'sold'
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())
  const category = label(SALE_CATEGORIES, car.category, locale)

  const specs = (
    [
      ['tag', tr('brand_label'), car.brand],
      ['car', tr('sales_model'), car.model],
      ['calendar', tr('model_year'), car.modelYear ? String(car.modelYear) : ''],
      ['grid', tr('category_label'), category],
      ['wheel', tr('sales_mileage'), car.mileage !== null ? mileageText(car.mileage, locale) : ''],
      ['gear', tr('sales_engine'), car.engineCc ? `${car.engineCc} cc` : ''],
      ['fuel', tr('fuel'), label(SALE_FUELS, car.fuel, locale)],
      ['gear', tr('gearbox'), label(SALE_TRANSMISSIONS, car.transmission, locale)],
      ['palette', tr('color'), car.color ?? ''],
      ['shield', tr('sales_condition'), label(SALE_CONDITIONS, car.condition, locale)],
      ['clipboard', tr('sales_reg_year'), car.registrationYear ? String(car.registrationYear) : ''],
    ] as [IconName, string, string][]
  ).filter(([, , v]) => v)

  return (
    <div className="container detail sales-detail">
      <nav className="breadcrumbs" aria-label={tr('breadcrumb')}>
        <ol>
          <li><Link href={`/${locale}`}>{tr('nav_home')}</Link></li>
          <li><Link href={`/${locale}/buy-a-car`}>{tr('buy_a_car')}</Link></li>
          <li aria-current="page">{title}</li>
        </ol>
      </nav>

      <div className="detail-grid">
        <div className="detail-media">
          {car.gallery.length ? (
            <Gallery photos={car.gallery} locale={locale} />
          ) : (
            <div className="gallery-stage"><NoPhoto brand={car.brand} label={tr('photo_on_request')} /></div>
          )}
        </div>

        <div className="detail-info">
          <div className="detail-tags">
            <span className="tag">{tr('sales_for_sale')}</span>
            <span className={`tag ${statusClass(car.status)}`}>{label(SALE_STATUSES, car.status, locale)}</span>
          </div>
          <p className="car-brand">
            {car.brand} {car.model}
            {car.modelYear && <span>{car.modelYear}</span>}
          </p>
          <h1>{car.title}</h1>

          <div className="price-panel">
            <p className="sales-price is-large">
              <small>{tr('sales_selling_price')}</small>
              {car.price ? <b>{money(car.price)}</b> : <span>{tr('sales_price_request')}</span>}
            </p>
            {car.status === 'reserved' && <p className="muted small">{tr('sales_reserved_note')}</p>}
            {sold ? (
              <>
                {/* Target of the "Inquire" buttons; a sold car has no form. */}
                <span id="inquire" />
                <p className="muted">{tr('sales_sold_note')}</p>
                <Link className="btn btn-gold btn-lg" href={`/${locale}/buy-a-car`}>{tr('sales_other_cars')}</Link>
              </>
            ) : (
              <>
                <div className="price-actions">
                  <a className="btn btn-gold btn-lg" href={telHref(s.phone)}>
                    <Icon name="phone" /> {tr('sales_contact_seller')}
                  </a>
                  <a className="btn btn-wa btn-lg" href={waUrl} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon /> {tr('sales_whatsapp')}
                  </a>
                </div>
                {car.viewingAvailable && (
                  <a className="btn btn-outline" href="#request-viewing">
                    <Icon name="calendar" /> {tr('sales_request_viewing')}
                  </a>
                )}
                <a className="text-link" href="#inquire">{tr('sales_send_inquiry')} <Icon name="arrow" /></a>
              </>
            )}
          </div>

          <h2 className="subheading">{tr('specs_title')}</h2>
          <dl className="spec-grid">
            {specs.map(([icon, name, v]) => (
              <div key={name}>
                <dt><Icon name={icon} /> {name}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          {car.description && (
            <>
              <h2 className="subheading">{tr('about_vehicle')}</h2>
              <p className="muted prose">{car.description}</p>
            </>
          )}

          {car.features.length > 0 && (
            <>
              <h2 className="subheading">{tr('features_title')}</h2>
              <ul className="ticks">
                {car.features.map((f) => <li key={f}><Icon name="check" /> {f}</li>)}
              </ul>
            </>
          )}

          <div className="note">
            <h2>{tr('sales_before_title')}</h2>
            <p>{tr('sales_before_text')}</p>
          </div>
          <p className="sales-switch">
            <Link className="text-link" href={`/${locale}/fleet`}><Icon name="back" /> {tr('sales_back_rental')}</Link>
          </p>
        </div>
      </div>

      {!sold && (
        <section id="inquire" className="section reserve">
          {/* Lets "Request a viewing" scroll here even before the script that ticks the box has loaded. */}
          {car.viewingAvailable && <span id="request-viewing" />}
          <SectionHead eyebrow={tr('sales_eyebrow')} title={tr('sales_form_title')} text={tr('sales_form_text')} center />
          <div>
            <SalesInquiryForm
              locale={locale}
              whatsapp={s.whatsapp}
              today={today}
              vehicle={{ id: car.id, title, viewingAvailable: car.viewingAvailable }}
            />
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section">
          <SectionHead
            title={tr('sales_related')}
            action={{ href: `/${locale}/buy-a-car`, label: tr('view_all') }}
          />
          <div className="sales-grid">
            {related.map((c) => <SalesCard key={c.id} car={c} locale={locale} />)}
          </div>
        </section>
      )}

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Car',
          name: title,
          brand: { '@type': 'Brand', name: car.brand },
          model: car.model,
          vehicleModelDate: car.modelYear ? String(car.modelYear) : undefined,
          description: car.description || undefined,
          color: car.color || undefined,
          mileageFromOdometer:
            car.mileage !== null ? { '@type': 'QuantitativeValue', value: car.mileage, unitCode: 'KMT' } : undefined,
          image: car.gallery.map((p) => new URL(p.url, SITE_URL).href),
          url,
          offers: car.price
            ? {
                '@type': 'Offer',
                priceCurrency: 'BDT',
                price: car.price,
                availability: `https://schema.org/${sold ? 'SoldOut' : car.status === 'reserved' ? 'LimitedAvailability' : 'InStock'}`,
              }
            : undefined,
        }}
      />
    </div>
  )
}
