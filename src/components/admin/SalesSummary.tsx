import type { ServerProps } from 'payload'

/** Car sales figures on the admin dashboard, counted live from the database. */
export async function SalesSummary({ payload, user }: ServerProps) {
  if (!user) return null
  try {
    const cars = async (status?: string) =>
      (await payload.count({ collection: 'sales-cars', ...(status ? { where: { status: { equals: status } } } : {}) }))
        .totalDocs
    const [total, available, reserved, sold, pending] = await Promise.all([
      cars(),
      cars('available'),
      cars('reserved'),
      cars('sold'),
      payload
        .count({ collection: 'sales-inquiries', where: { status: { equals: 'pending' } } })
        .then((r) => r.totalDocs),
    ])
    const admin = payload.config.routes.admin
    const list = (slug: string, status?: string) =>
      `${admin}/collections/${slug}${status ? `?where[status][equals]=${status}` : ''}`
    const tiles = [
      { label: 'Total sales listings', value: total, href: list('sales-cars') },
      { label: 'Available', value: available, href: list('sales-cars', 'available') },
      { label: 'Reserved', value: reserved, href: list('sales-cars', 'reserved') },
      { label: 'Sold', value: sold, href: list('sales-cars', 'sold') },
      { label: 'Pending purchase inquiries', value: pending, href: list('sales-inquiries', 'pending') },
    ]
    return (
      <section aria-label="Car sales summary" style={{ marginBottom: 32 }}>
        <h2 style={{ marginBottom: 12 }}>Car Sales</h2>
        <ul
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, margin: 0, padding: 0, listStyle: 'none' }}
        >
          {tiles.map((tile) => (
            <li key={tile.label}>
              <a
                href={tile.href}
                style={{ display: 'block', height: '100%', padding: 16, border: '1px solid var(--theme-elevation-150)', borderRadius: 8, background: 'var(--theme-elevation-50)', textDecoration: 'none' }}
              >
                <span style={{ display: 'block', fontSize: 28, fontWeight: 600, lineHeight: 1.2 }}>{tile.value}</span>
                <span style={{ display: 'block', color: 'var(--theme-elevation-600)' }}>{tile.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    )
  } catch (e) {
    console.error('[sales summary]', (e as Error).message.split('\n')[0])
    return <p style={{ marginBottom: 24 }}>Car sales figures could not be loaded.</p>
  }
}
