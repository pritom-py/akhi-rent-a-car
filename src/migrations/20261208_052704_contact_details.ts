import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "phone" SET DEFAULT '+880 1716-683178';
  ALTER TABLE "site_settings" ALTER COLUMN "whatsapp" SET DEFAULT '8801716683178';
  ALTER TABLE "site_settings_locales" ALTER COLUMN "address" SET DEFAULT 'Gulshan Garage, 2/W, House: CWS (C), 8, South Avenue, Gulshan 1, Dhaka-1212, Bangladesh';
  ALTER TABLE "site_settings_locales" ALTER COLUMN "footer_text" SET DEFAULT 'New Akhi Rent-a-Car offers cars, microbuses, SUVs and pickups on daily and monthly rental from Gulshan, Dhaka.';
  ALTER TABLE "site_settings" ADD COLUMN "map_location" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "contact_person" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "landmark" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "phone" SET DEFAULT '+880 1625-347735';
  ALTER TABLE "site_settings" ALTER COLUMN "whatsapp" SET DEFAULT '8801625347735';
  ALTER TABLE "site_settings_locales" ALTER COLUMN "address" SET DEFAULT '63, Mohakhali, Dhaka-1213, Bangladesh';
  ALTER TABLE "site_settings_locales" ALTER COLUMN "footer_text" SET DEFAULT 'New Akhi Rent-a-Car offers cars, microbuses, SUVs and pickups on daily and monthly rental from Mohakhali, Dhaka.';
  ALTER TABLE "site_settings" DROP COLUMN "map_location";
  ALTER TABLE "site_settings_locales" DROP COLUMN "contact_person";
  ALTER TABLE "site_settings_locales" DROP COLUMN "landmark";`)
}
