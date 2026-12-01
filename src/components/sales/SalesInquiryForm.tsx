'use client'
import { useActionState, useEffect, useRef, useState } from 'react'
import { submitSalesInquiry, type SalesField, type SalesInquiryState } from '@/app/sales-actions'
import { Icon, WhatsAppIcon } from '../Icons'
import { t, type Locale } from '@/lib/i18n'
import { whatsappUrl } from '@/lib/site'

type Props = {
  locale: Locale
  whatsapp: string
  /** yyyy-mm-dd in Dhaka, the earliest viewing date offered */
  today: string
  /** Left out for general enquiries */
  vehicle?: { id: number; title: string; viewingAvailable: boolean }
}

export function SalesInquiryForm(props: Props) {
  // A new key gives a completely fresh form after a successful request.
  const [round, setRound] = useState(0)
  return <Form key={round} {...props} onAgain={() => setRound((r) => r + 1)} />
}

function Form({ locale, whatsapp, today, vehicle, onAgain }: Props & { onAgain: () => void }) {
  const tr = t(locale)
  const [state, action, pending] = useActionState<SalesInquiryState, FormData>(submitSalesInquiry, { status: 'idle' })
  const root = useRef<HTMLDivElement>(null)
  const failed = state.status === 'error' ? state : null
  const [viewing, setViewing] = useState(false)
  const [method, setMethod] = useState('phone')

  // "Request a viewing" links add this flag, so the box is already ticked.
  useEffect(() => {
    const fromHash = () => {
      if (window.location.hash === '#request-viewing') {
        setViewing(true)
        document.getElementById('inquire')?.scrollIntoView()
      }
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [])

  useEffect(() => {
    if (state.status === 'idle') return
    const target = root.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"], [role="status"]')
    target?.focus()
  }, [state])

  if (state.status === 'ok') {
    return (
      <div className="form form-done" ref={root}>
        <div role="status" tabIndex={-1}>
          <span className="done-mark"><Icon name="check" size={28} /></span>
          <h3>{tr('sales_sent_title')}</h3>
          <p>{tr('sales_sent_text')}</p>
        </div>
        <div className="form-done-actions">
          {state.waText && (
            <a className="btn btn-wa" href={whatsappUrl(whatsapp, state.waText)} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon /> {tr('f_whatsapp')}
            </a>
          )}
          <button type="button" className="btn btn-outline" onClick={onAgain}>{tr('f_again')}</button>
        </div>
      </div>
    )
  }

  const value = (k: keyof NonNullable<typeof failed>['values'], fallback = '') => failed?.values[k] ?? fallback
  const invalid = (k: SalesField) =>
    failed?.errors[k] ? { 'aria-invalid': true as const, 'aria-describedby': `sales-err-${k}` } : {}
  const errorText = (k: SalesField) =>
    failed?.errors[k] ? <small className="field-error" id={`sales-err-${k}`}>{tr(failed.errors[k]!)}</small> : null
  const optional = <em> ({tr('f_optional')})</em>

  return (
    <div ref={root}>
      {/* The key re-applies the submitted values after React resets the form. */}
      <form key={failed?.attempt ?? 0} action={action} className="form sales-form">
        {failed && <p className="form-alert" role="alert" tabIndex={-1}>{tr(failed.message)}</p>}
        <input type="hidden" name="locale" value={locale} />
        {vehicle && <input type="hidden" name="vehicle" value={vehicle.id} />}
        {vehicle && (
          <p className="sales-selected">
            <span>{tr('sales_selected')}</span>
            <b>{vehicle.title}</b>
          </p>
        )}
        <div className="form-grid">
          <label className="field">
            <span>{tr('f_name')}</span>
            <input name="name" required minLength={2} maxLength={120} autoComplete="name" defaultValue={value('name')} {...invalid('name')} />
            {errorText('name')}
          </label>
          <label className="field">
            <span>{tr('f_phone')}</span>
            <input name="phone" type="tel" required maxLength={40} autoComplete="tel" placeholder="01XXXXXXXXX" defaultValue={value('phone')} {...invalid('phone')} />
            {errorText('phone')}
          </label>
          <label className="field">
            <span>{tr('f_email')}{method !== 'email' && optional}</span>
            <input name="email" type="email" required={method === 'email'} maxLength={160} autoComplete="email" defaultValue={value('email')} {...invalid('email')} />
            {errorText('email')}
          </label>
          <label className="field">
            <span>{tr('sales_contact_method')}</span>
            <select name="contactMethod" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="phone">{tr('sales_method_phone')}</option>
              <option value="whatsapp">{tr('whatsapp')}</option>
              <option value="email">{tr('f_email')}</option>
            </select>
          </label>
          {vehicle?.viewingAvailable && (
            <>
              <label className="sales-check is-wide">
                <input type="checkbox" name="viewing" value="yes" checked={viewing} onChange={(e) => setViewing(e.target.checked)} />
                <span>{tr('sales_viewing_check')}</span>
              </label>
              {viewing && (
                <label className="field">
                  <span>{tr('sales_viewing_date')}{optional}</span>
                  <input name="viewingDate" type="date" min={today} defaultValue={value('viewingDate')} {...invalid('viewingDate')} />
                  {errorText('viewingDate')}
                </label>
              )}
            </>
          )}
          <label className="field is-wide">
            <span>{tr('f_message')}{vehicle && optional}</span>
            <textarea name="message" rows={4} required={!vehicle} maxLength={2000} defaultValue={value('message')} {...invalid('message')} />
            {errorText('message')}
          </label>
        </div>
        {/* Spam trap, hidden from people and assistive technology. */}
        <div className="hp" aria-hidden="true">
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <button className="btn btn-gold btn-lg" type="submit" disabled={pending}>
          {pending ? tr('f_sending') : tr('sales_send')}
        </button>
      </form>
    </div>
  )
}
