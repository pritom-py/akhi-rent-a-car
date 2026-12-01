'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { SalesCard } from './SalesCard'
import { Icon } from '../Icons'
import { t, type Key, type Locale } from '@/lib/i18n'
import {
  label,
  SALE_CATEGORIES,
  SALE_CONDITIONS,
  SALE_FUELS,
  SALE_STATUSES,
  SALE_TRANSMISSIONS,
  type SaleCar,
} from '@/lib/sales'

const SORTS = ['newest', 'price-asc', 'price-desc', 'year-desc', 'year-asc'] as const
type Sort = (typeof SORTS)[number]
const FILTERS = ['q', 'brand', 'model', 'year', 'min', 'max', 'category', 'fuel', 'transmission', 'condition', 'status'] as const
type Filter = (typeof FILTERS)[number]

const distinct = <T,>(values: T[]) => [...new Set(values.filter(Boolean))]
const toAmount = (v: string) => (/^\d+$/.test(v) ? Number(v) : null)

/** Filters live in the address bar, so results can be shared, bookmarked and linked to. */
export function SalesBrowser({ cars, locale }: { cars: SaleCar[]; locale: Locale }) {
  const tr = t(locale)
  const params = useSearchParams()
  const value = Object.fromEntries(FILTERS.map((k) => [k, params.get(k) ?? ''])) as Record<Filter, string>
  const sort: Sort = SORTS.find((s) => s === params.get('sort')) ?? 'newest'

  // Typed fields keep their own state so the cursor never jumps.
  const [typed, setTyped] = useState({ q: value.q, min: value.min, max: value.max })
  useEffect(() => {
    setTyped((now) => (now.q.trim() === value.q && now.min === value.min && now.max === value.max ? now : { q: value.q, min: value.min, max: value.max }))
  }, [value.q, value.min, value.max])

  const sheet = useRef<HTMLDialogElement>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  useEffect(() => {
    // The bottom sheet only exists on phones; close it if the window grows.
    const wide = window.matchMedia('(min-width: 721px)')
    const close = () => wide.matches && sheet.current?.close()
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [])

  function update(changes: Partial<Record<Filter | 'sort', string>>) {
    const next = new URLSearchParams(window.location.search)
    for (const [key, v] of Object.entries(changes)) {
      if (v) next.set(key, v)
      else next.delete(key)
    }
    window.history.replaceState(null, '', `${window.location.pathname}${next.size ? `?${next}` : ''}`)
  }
  const reset = () => {
    setTyped({ q: '', min: '', max: '' })
    update(Object.fromEntries([...FILTERS, 'sort'].map((k) => [k, ''])))
  }

  const words = value.q.toLowerCase().split(/\s+/).filter(Boolean)
  const min = toAmount(value.min)
  const max = toAmount(value.max)
  const results = cars.filter((c) => {
    if (value.brand && c.brand !== value.brand) return false
    if (value.model && c.model !== value.model) return false
    if (value.year && String(c.modelYear ?? '') !== value.year) return false
    // A car without a price cannot be said to fit a price range.
    if ((min !== null || max !== null) && c.price === null) return false
    if (min !== null && c.price! < min) return false
    if (max !== null && c.price! > max) return false
    for (const key of ['category', 'fuel', 'transmission', 'condition', 'status'] as const) {
      if (value[key] && c[key] !== value[key]) return false
    }
    const haystack = `${c.title} ${c.brand} ${c.model} ${c.modelYear ?? ''}`.toLowerCase()
    return words.every((w) => haystack.includes(w))
  })

  // Cars missing the sorted value always go last.
  const by = (pick: (c: SaleCar) => number | null, direction: 1 | -1) => (a: SaleCar, b: SaleCar) => {
    const x = pick(a)
    const y = pick(b)
    if (x === null || y === null) return Number(x === null) - Number(y === null)
    return (x - y) * direction
  }
  if (sort === 'price-asc') results.sort(by((c) => c.price, 1))
  else if (sort === 'price-desc') results.sort(by((c) => c.price, -1))
  else if (sort === 'year-desc') results.sort(by((c) => c.modelYear, -1))
  else if (sort === 'year-asc') results.sort(by((c) => c.modelYear, 1))
  // "newest" keeps the server order: featured, then recently added, sold last.

  const activeCount = FILTERS.filter((k) => k !== 'q' && value[k]).length
  const filtered = activeCount > 0 || Boolean(value.q)

  // Each list offers only what the published cars actually have.
  const brands = distinct(cars.map((c) => c.brand)).sort()
  const models = distinct(cars.filter((c) => !value.brand || c.brand === value.brand).map((c) => c.model)).sort()
  const years = distinct(cars.map((c) => c.modelYear)).sort((a, b) => b! - a!).map(String)
  const choices = (set: Parameters<typeof label>[0], values: (string | null)[]) =>
    Object.keys(set)
      .filter((k) => values.includes(k))
      .map((k) => ({ value: k, text: label(set, k, locale) }))
  const plain = (values: string[]) => values.map((v) => ({ value: v, text: v }))

  const select = (key: Filter, name: Key, options: { value: string; text: string }[]) =>
    options.length > 0 && (
      <label className="field">
        <span>{tr(name)}</span>
        <select
          value={value[key]}
          onChange={(e) => update(key === 'brand' ? { brand: e.target.value, model: '' } : { [key]: e.target.value })}
        >
          <option value="">{tr('sales_any')}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.text}</option>)}
        </select>
      </label>
    )

  const amount = (key: 'min' | 'max', name: Key) => (
    <label className="field">
      <span>{tr(name)}</span>
      <input
        inputMode="numeric"
        value={typed[key]}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 10)
          setTyped((now) => ({ ...now, [key]: digits }))
          update({ [key]: digits })
        }}
        placeholder="৳"
      />
    </label>
  )

  const fields = (
    <>
      {select('brand', 'brand_label', plain(brands))}
      {select('model', 'sales_model', plain(models))}
      {select('year', 'model_year', plain(years))}
      {cars.some((c) => c.price !== null) && (
        <>
          {amount('min', 'sales_min_price')}
          {amount('max', 'sales_max_price')}
        </>
      )}
      {select('category', 'category_label', choices(SALE_CATEGORIES, cars.map((c) => c.category)))}
      {select('fuel', 'fuel', choices(SALE_FUELS, cars.map((c) => c.fuel)))}
      {select('transmission', 'gearbox', choices(SALE_TRANSMISSIONS, cars.map((c) => c.transmission)))}
      {select('condition', 'sales_condition', choices(SALE_CONDITIONS, cars.map((c) => c.condition)))}
      {select('status', 'sales_availability', choices(SALE_STATUSES, cars.map((c) => c.status)))}
    </>
  )

  return (
    <div className="sales-browser">
      <div className="fleet-controls">
        <div className="fleet-top">
          <div className="fleet-search">
            <Icon name="search" />
            <input
              type="search"
              value={typed.q}
              onChange={(e) => {
                setTyped((now) => ({ ...now, q: e.target.value }))
                update({ q: e.target.value.trim() })
              }}
              placeholder={tr('sales_search')}
              aria-label={tr('sales_search')}
            />
          </div>
          <button
            type="button"
            className="btn btn-outline filter-toggle"
            onClick={() => {
              setSheetOpen(true)
              sheet.current?.showModal()
            }}
            aria-haspopup="dialog"
          >
            <Icon name="filter" /> {tr('filters')}
            {activeCount > 0 && <span className="count">{activeCount}</span>}
          </button>
          <label className="sales-sort">
            <span className="sr-only">{tr('sort_by')}</span>
            <select value={sort} onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
              <option value="newest">{tr('sales_sort_newest')}</option>
              <option value="price-asc">{tr('sales_sort_price_low')}</option>
              <option value="price-desc">{tr('sales_sort_price_high')}</option>
              <option value="year-desc">{tr('sales_sort_year_new')}</option>
              <option value="year-asc">{tr('sales_sort_year_old')}</option>
            </select>
          </label>
        </div>
        <div className="sales-filters">{fields}</div>
      </div>

      <dialog
        ref={sheet}
        className="filter-sheet"
        aria-label={tr('filters')}
        onClose={() => setSheetOpen(false)}
        onClick={(e) => e.target === e.currentTarget && sheet.current?.close()}
      >
        {sheetOpen && (
          <div className="filter-sheet-in">
            <div className="filter-sheet-head">
              <h2>{tr('filters')}</h2>
              <button type="button" onClick={() => sheet.current?.close()} aria-label={tr('menu_close')}>
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="filter-sheet-fields">{fields}</div>
            <div className="filter-sheet-foot">
              <button type="button" className="btn btn-outline" onClick={reset}>{tr('reset')}</button>
              <button type="button" className="btn btn-gold" onClick={() => sheet.current?.close()}>
                {tr('sales_show_results', { n: results.length })}
              </button>
            </div>
          </div>
        )}
      </dialog>

      <div className="fleet-status">
        <p aria-live="polite">{tr('showing', { n: results.length, total: cars.length })}</p>
        {filtered && <button type="button" className="text-link" onClick={reset}>{tr('reset')}</button>}
      </div>

      {results.length === 0 ? (
        <div className="empty">
          <h2>{tr('no_results')}</h2>
          <p>{tr('no_results_sub')}</p>
          <div className="empty-actions">
            <button type="button" className="btn btn-gold" onClick={reset}>{tr('reset')}</button>
          </div>
        </div>
      ) : (
        <div className="sales-grid">
          {results.map((car, i) => <SalesCard key={car.id} car={car} locale={locale} eager={i < 4} />)}
        </div>
      )}
    </div>
  )
}
