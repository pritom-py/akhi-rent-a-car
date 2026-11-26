/**
 * Runs before `next build` on Vercel (the "vercel-build" script).
 *
 * Payload never creates tables in production, so without this a new database gives a
 * deployment where every page fails. This script:
 *   - stops the build with a readable reason if the database cannot be used
 *   - creates the tables (migrations) when the database is empty
 *   - applies new migrations to a database that is managed by migrations
 *   - leaves a database that was set up in development untouched
 * It never deletes data and never prints the connection string.
 */
import { config as loadEnv } from 'dotenv'
loadEnv({ path: '.env.local' })
loadEnv()
process.env.PAYLOAD_PUSH = 'false'

const say = (message: string) => console.log(`[database] ${message}`)
const redact = (message: string) => message.replace(/postgres(ql)?:\/\/\S+/gi, '[connection string]')

function stop(reason: string, fix: string): never {
  console.error(`\n[database] BUILD STOPPED: ${reason}\n[database] How to fix: ${fix}\n`)
  process.exit(1)
}

function checkSettings() {
  const url = process.env.POSTGRES_URL || ''
  if (!url) {
    stop(
      'POSTGRES_URL is not set.',
      'Add it in Vercel → Project → Settings → Environment Variables (Production and Preview).' +
        (process.env.DATABASE_URL ? ' DATABASE_URL exists: copy its pooled value into POSTGRES_URL.' : ''),
    )
  }
  if (url !== url.trim() || /^["']|["']$/.test(url)) {
    stop('POSTGRES_URL has quote marks or spaces around it.', 'Paste only the address itself, starting with postgres.')
  }
  if (!/^postgres(ql)?:\/\//.test(url) || url.includes('user:password@host')) {
    stop('POSTGRES_URL is not a real Postgres address.', 'Copy the pooled connection string from Neon.')
  }
  const secret = process.env.PAYLOAD_SECRET || ''
  if (!secret || secret === 'change-me') {
    stop('PAYLOAD_SECRET is not set.', 'Add a long random value in Vercel → Settings → Environment Variables.')
  }
  say(`Server: ${new URL(url).hostname.replace(/^[^.]+/, '***')}`)
}

async function main() {
  checkSettings()
  const { getPayload } = await import('payload')
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })
  const db = payload.db as any
  const rows = async (raw: string): Promise<any[]> => (await db.execute({ drizzle: db.drizzle, raw })).rows

  const tables = (await rows("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")).map(
    (r) => r.table_name as string,
  )
  const hasSchema = tables.includes('users') && tables.includes('cars')

  if (!hasSchema && tables.length > 0 && !tables.includes('payload_migrations')) {
    stop(
      `the database contains ${tables.length} unrelated tables.`,
      'Point POSTGRES_URL at this website’s database, or at a new empty one.',
    )
  }
  const devManaged = tables.includes('payload_migrations') &&
    (await rows('SELECT 1 FROM payload_migrations WHERE batch = -1 LIMIT 1')).length > 0

  if (hasSchema && devManaged) {
    say('Tables already exist (set up in development). Nothing changed.')
  } else {
    say(hasSchema ? 'Checking for new migrations…' : 'Empty database: creating tables…')
    await db.migrate()
  }

  const count = async (collection: 'cars' | 'users') => (await payload.count({ collection })).totalDocs
  const [cars, users] = [await count('cars'), await count('users')]
  say(`Connected. Vehicles: ${cars}. Admin accounts: ${users}.`)
  if (cars === 0) say('WARNING: no vehicles yet. Load them with `npm run seed` against this database (see README).')
  if (users === 0) {
    say('WARNING: no admin account yet. Open /admin right after deploying: whoever gets there first creates it.')
  }
}

// Keeps Node alive while a promise is pending, so a stalled step can never look like success.
setInterval(() => {}, 1000)
const watchdog = setTimeout(
  () => stop('the database did not answer within 90 seconds.', 'Check that the Neon database is running and the address is correct.'),
  90_000,
)

main().then(
  () => {
    clearTimeout(watchdog)
    process.exit(0)
  },
  (error: Error & { cause?: Error }) => {
    stop(
      redact([error.cause?.message, error.message.split('\n')[0]].filter(Boolean).join(' | ')).slice(0, 400),
      'Check POSTGRES_URL in Vercel: the password, the database name, and that it is the pooled Neon address.',
    )
  },
)
