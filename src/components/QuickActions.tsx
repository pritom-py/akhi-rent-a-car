'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Icon, WhatsAppIcon } from './Icons'
import { t, type Locale } from '@/lib/i18n'
import { telHref, whatsappUrl } from '@/lib/site'
import { greetingUrl } from '@/lib/format'
import { saleWhatsAppText } from '@/lib/sales'

/**
 * Call and WhatsApp stay one tap away: a bottom bar on phones, a floating button on larger screens.
 * On the car sales pages they talk about buying, so a purchase never lands in the rental booking form.
 */
export function QuickActions({ locale, phone, whatsapp }: { locale: Locale; phone: string; whatsapp: string }) {
  const tr = t(locale)
  const pathname = usePathname()
  const selling = pathname.startsWith(`/${locale}/buy-a-car`)
  const wa = selling ? whatsappUrl(whatsapp, saleWhatsAppText(locale)) : greetingUrl(whatsapp, locale)
  return (
    <>
      <nav className="action-bar" aria-label={tr('footer_contact')}>
        <a href={telHref(phone)}><Icon name="phone" /> {tr('call_now')}</a>
        <a href={wa} className="is-wa" target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> {tr('whatsapp')}</a>
        {selling ? (
          <a href="#inquire" className="is-gold"><Icon name="chat" /> {tr('sales_inquire')}</a>
        ) : (
          <Link href={`/${locale}/contact`} className="is-gold"><Icon name="calendar" /> {tr('book_now')}</Link>
        )}
      </nav>
      <a className="wa-fab" href={wa} target="_blank" rel="noopener noreferrer" aria-label={tr('whatsapp_chat')}>
        <WhatsAppIcon size={28} />
      </a>
      {!selling && <BuyShortcut key={pathname} href={`/${locale}/buy-a-car`} text={tr('buy_a_car')} />}
    </>
  )
}

/**
 * Compact shortcut above the WhatsApp button. It steps aside whenever a form or the
 * footer is on screen, and on phones while the visitor is scrolling down.
 */
function BuyShortcut({ href, text }: { href: string; text: string }) {
  const [blocked, setBlocked] = useState(false)
  const [scrollingDown, setScrollingDown] = useState(false)

  useEffect(() => {
    const visible = new Set<Element>()
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      setBlocked(visible.size > 0)
    })
    document.querySelectorAll('main form, .searchbar, .footer').forEach((el) => observer.observe(el))

    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 8) return
      setScrollingDown(y > last && y > 160)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <Link href={href} className={`buy-fab${blocked ? ' is-blocked' : ''}${scrollingDown ? ' is-scrolling' : ''}`}>
      <Icon name="tag" size={17} /> {text}
    </Link>
  )
}
