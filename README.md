# New Akhi Rent-a-Car (নিউ আখি রেন্ট-এ-কার)

Bilingual (English and বাংলা) car rental website: **Next.js 16, Payload CMS 3 and Postgres (Neon)**.

All content on the website (vehicles, photos, fares, availability, services, facilities, home page and contact details) is stored in the database and edited at `/admin`.

## Local setup

```bash
cp .env.example .env.local   # fill in POSTGRES_URL and PAYLOAD_SECRET
npm install
npm run dev                  # http://localhost:3000  (admin: /admin)
npm run seed                 # loads the fleet, photos and starting content
```

`npm run seed` only adds what is missing. It never overwrites changes made in the admin panel.
If no admin account exists, it creates one from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`; otherwise create the first account at `/admin`.

## Managing vehicles (`/admin` → Vehicles)

| Task | How |
| --- | --- |
| Add a vehicle | **Create New**. Name, brand, type and seats are required. Leave *Slug* empty to generate it. |
| Change fares | *Daily fare* / *Monthly fare*. With both empty the site shows "Price on request". |
| Mark as booked | Untick **Available for booking**. |
| Hide from the website | Set **Status** to *Draft*. |
| Photos | *Main photo* and *Gallery*. JPEG, PNG, WebP or AVIF, up to 8 MB. |
| Home page | Tick **Show on home page** (the first six by *Order* are shown). |
| Bangla text | Switch the *Locale* selector at the top of the page. |
| Delete | Open the vehicle, then **⋮ → Delete**. |

Changes appear on the website immediately. Booking requests arrive under **Leads → Inquiries** (there are no email notifications).

Roles: **Super Admin** manages users and can delete inquiries. **Editor** manages content, vehicles and inquiry status.

**Client photos:** files named `akhi-*.jpg` are the company’s own pictures. `scripts/data/client-photos.json` records which vehicle each one belongs to (`source` is the number of the file as received). The first entry is the main photo.

**Sample photos:** photos named `model-*.jpg` come from Wikimedia Commons and are not the company’s own cars. The site labels them and shows the author and license (`src/lib/photo-credits.json`). To replace one, upload a real photo under a different file name in the admin panel. `npm run seed -- --add-photos` gives photos to existing vehicles that have none.

## Car sales (“Buy a Car”)

A second, smaller service at `/en/buy-a-car`, kept apart from the rental fleet: it has its own collections and its own inquiry list.

| Task | Where in `/admin` → Car Sales |
| --- | --- |
| Add a car | **Sales Vehicles → Create New**. Title, brand, model and type are required. Leave anything unverified empty; it is hidden on the site. |
| Publish | Set **Status** to *Available*. It appears at once, with no redeploy. |
| Reserve / sell | *Reserved* still accepts inquiries. *Sold* shows as Sold and accepts none. |
| Hide or archive | *Draft* or *Unpublished*. **⋮ → Delete** removes it after a confirmation; its inquiries are kept. |
| Purchase inquiries | **Sales Inquiries**: status and internal notes. Rental bookings stay under Leads → Inquiries. |

With no published car, the page shows “Cars for Sale — Coming Soon”. The dashboard shows live counts.
To sell a car that is also rented out, create a separate sales listing for it (the same photos can be reused).

**Testing without touching real data:** set `PAYLOAD_DB_SCHEMA` to a separate Postgres schema prepared from `src/migrations`. Never set it in production.

## Deploying to Vercel

Each Vercel build first runs `scripts/prepare-db.ts`. If the build log shows `[database] BUILD STOPPED`, it gives the reason and the fix. The script creates tables in an empty database and applies new migrations to one that is managed by migrations. It leaves a development database unchanged. It does not load content.

**If every page shows an error:** check that `POSTGRES_URL` on Vercel points to the database you loaded with content, then redeploy. A changed variable has no effect until you redeploy.

1. Add **Neon Postgres** and a **Blob** store to the project. Without Blob (`BLOB_READ_WRITE_TOKEN`), photos cannot be uploaded on Vercel because its file system is read-only.
2. Set `PAYLOAD_SECRET` and `NEXT_PUBLIC_SITE_URL` (the real domain).
3. Set up the database. Payload never creates tables in production, so use one of these:
   - **New, empty database:** run `npm run db:migrate` with `POSTGRES_URL` pointing at it.
   - **The database already used for development:** its tables exist. Do not run migrations on it.
4. Load the content with the production `POSTGRES_URL` and `BLOB_READ_WRITE_TOKEN` set locally:
   - New database: `npm run seed`
   - Database that was seeded without Blob: `npm run seed -- --sync-media`, which uploads the imported photos to Blob. Check the photos afterwards. This path has not been tested.
5. Deploy.

After changing a collection or global, create a migration with `npm run db:migrate:create` and commit it.

**Photo storage without Blob:** files are saved in `public/media/`. The imported photos there are committed to Git so they ship with the site.

## Checks

```bash
npm run typecheck
npm run build
BASE_URL=http://localhost:3000 npm test           # read-only: pages, links, images, SEO, API access
BASE_URL=http://localhost:3000 npm run test:cms   # WRITES temporary records to the database, then removes them
```

Run `test:cms` against a development database, and against a site that uses the same database as `.env.local`.

## Source data

`scripts/data/` holds the client's fare sheet (as data), the original photos and the starting copy. Only the import script reads it; the website never does.
