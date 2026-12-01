import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHero, SectionHead } from '@/components/Blocks'
import { SalesBrowser } from '@/components/sales/SalesBrowser'
import { SalesInquiryForm } from '@/components/sales/SalesInquiryForm'
import { Icon, WhatsAppIcon } from '@/components/Icons'
import { getSettings } from '@/lib/data'
import { getSaleCars } from '@/lib/sales-data'
import { saleWhatsAppText } from '@/lib/sales'
import { t, toLocale } from '@/lib/i18n'
import { telHref, whatsappUrl } from '@/lib/site'
import { pageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = toLocale((await params).locale)
  const tr = t(locale)
  const [s, cars] = await Promise.all([getSettings(locale), getSaleCars(locale).catch(() => [])])
  return pageMetadata({
    locale,
    path: '/buy-a-car',
    title: tr('sales_meta_title'),
    description: tr('sales_meta_description'),
    image: cars.find((c) => c.photo)?.photo?.url,
    siteName: s.siteName,
  })
}

export default async function BuyACar({ params }: Props) {
  const locale = toLocale((await params).locale)
  const tr = t(locale)
  const [cars, s] = await Promise.all([getSaleCars(locale), getSettings(locale)])
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())
  const waUrl = whatsappUrl(s.whatsapp, saleWhatsAppText(locale))
  const hasCars = cars.length > 0

  return (
    <>
      <PageHero eyebrow={tr('sales_eyebrow')} title={tr('sales_title')} text={tr('sales_sub')}>
        <nav className="breadcrumbs sales-crumbs" aria-label={tr('breadcrumb')}>
          <ol>
            <li><Link href={`/${locale}`}>{tr('nav_home')}</Link></li>
            <li aria-current="page">{tr('buy_a_car')}</li>
          </ol>
        </nav>
        <div className="sales-hero-actions">
          <a className="btn btn-gold btn-lg" href="#cars-for-sale"><Icon name="search" /> {tr('sales_browse')}</a>
          <Link className="btn btn-outline btn-lg" href={`/${locale}/fleet`}><Icon name="back" /> {tr('sales_back_rental')}</Link>
        </div>
        <Icon name="car" size={260} className="sales-hero-art" strokeWidth={0.6} />
      </PageHero>

      <section id="cars-for-sale" className="container page-body">
        {hasCars ? (
          <>
            <h2 className="sr-only">{tr('sales_list_heading')}</h2>
            <SalesBrowser cars={cars} locale={locale} />
          </>
        ) : (
          <div className="empty sales-coming">
            <span className="sales-coming-icon" aria-hidden="true"><Icon name="car" size={44} /></span>
            <h2>{tr('sales_coming_title')}</h2>
            <p>{tr('sales_coming_text')}</p>
            <div className="empty-actions">
              <a className="btn btn-gold" href="#inquire"><Icon name="chat" /> {tr('sales_contact_us')}</a>
              <a className="btn btn-wa" href={waUrl} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon /> {tr('whatsapp_chat')}
              </a>
              <Link className="btn btn-outline" href={`/${locale}/fleet`}><Icon name="back" /> {tr('sales_back_fleet')}</Link>
            </div>
          </div>
        )}
      </section>

      <section id="inquire" className="container section reserve">
        <SectionHead
          eyebrow={tr('sales_eyebrow')}
          title={tr('sales_general_title')}
          text={tr('sales_general_text')}
          center
        />
        <div>
          <SalesInquiryForm locale={locale} whatsapp={s.whatsapp} today={today} />
          <p className="sales-direct">
            <a className="text-link" href={telHref(s.phone)}><Icon name="phone" /> {s.phone}</a>
            <a className="text-link" href={`mailto:${s.email}`}><Icon name="mail" /> {s.email}</a>
          </p>
        </div>
      </section>
    </>
  )
}
