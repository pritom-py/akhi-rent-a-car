import Image from 'next/image'
import Link from 'next/link'
import { Icon, type IconName } from '../Icons'
import { NoPhoto } from '../CarCard'
import { t, type Locale } from '@/lib/i18n'
import { money } from '@/lib/format'
import {
  label,
  mileageText,
  SALE_CATEGORIES,
  SALE_CONDITIONS,
  SALE_FUELS,
  SALE_STATUSES,
  SALE_TRANSMISSIONS,
  saleTitle,
  type SaleCar,
} from '@/lib/sales'

export const statusClass = (status: SaleCar['status']) =>
  status === 'available' ? 'tag-ok' : status === 'reserved' ? 'tag-warn' : 'tag-off'

export function SalesCard({ car, locale, eager = false }: { car: SaleCar; locale: Locale; eager?: boolean }) {
  const tr = t(locale)
  const href = `/${locale}/buy-a-car/${car.slug}`

  // Only details the company has entered are listed.
  const specs = (
    [
      ['wheel', car.mileage !== null ? mileageText(car.mileage, locale) : ''],
      ['fuel', label(SALE_FUELS, car.fuel, locale)],
      ['gear', label(SALE_TRANSMISSIONS, car.transmission, locale)],
      ['car', car.engineCc ? `${car.engineCc} cc` : ''],
      ['shield', label(SALE_CONDITIONS, car.condition, locale)],
      ['calendar', car.registrationYear ? `${tr('sales_reg_short')} ${car.registrationYear}` : ''],
    ] as [IconName, string][]
  ).filter(([, text]) => text)

  return (
    <article className={`car-card sales-card${car.status === 'sold' ? ' is-sold' : ''}`}>
      <Link href={href} className="car-media" tabIndex={-1} aria-hidden="true">
        {car.photo ? (
          <Image
            src={car.photo.card}
            alt=""
            fill
            sizes="(max-width: 899px) 50vw, (max-width: 1099px) 33vw, 290px"
            loading={eager ? 'eager' : 'lazy'}
          />
        ) : (
          <NoPhoto brand={car.brand} label={tr('photo_on_request')} />
        )}
      </Link>
      <div className="car-flags">
        {car.featured && car.status !== 'sold' ? <span className="ribbon">{tr('featured_tag')}</span> : <span />}
        <span className={`tag ${statusClass(car.status)}`}>{label(SALE_STATUSES, car.status, locale)}</span>
      </div>

      <div className="car-body">
        <p className="car-brand">
          {car.brand} {car.model}
          {car.modelYear && <span className="car-years">{car.modelYear}</span>}
        </p>
        <h3 className="car-name">
          <Link href={href}>{car.title}</Link>
        </h3>
        <p className="sales-category">{label(SALE_CATEGORIES, car.category, locale)}</p>
        {specs.length > 0 && (
          <ul className="car-specs">
            {specs.map(([icon, text]) => (
              <li key={icon}><Icon name={icon} size={15} /> {text}</li>
            ))}
          </ul>
        )}
        <p className="sales-price">
          {car.price ? <b>{money(car.price)}</b> : <span>{tr('sales_price_request')}</span>}
        </p>
        <div className="car-actions">
          {car.status === 'sold' ? (
            <span className="btn btn-outline btn-sm sales-sold-note">{label(SALE_STATUSES, 'sold', locale)}</span>
          ) : (
            <Link href={`${href}#inquire`} className="btn btn-gold btn-sm">
              {tr('sales_inquire')}
              <span className="sr-only">: {saleTitle(car)}</span>
            </Link>
          )}
          <Link href={href} className="car-more">
            {tr('view_details')}
            <span className="sr-only">: {saleTitle(car)}</span>
          </Link>
        </div>
      </div>
    </article>
  )
}
