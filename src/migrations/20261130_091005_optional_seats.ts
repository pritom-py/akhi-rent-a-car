import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cars" ALTER COLUMN "seats" DROP DEFAULT;
  ALTER TABLE "cars" ALTER COLUMN "seats" DROP NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cars" ALTER COLUMN "seats" SET DEFAULT 4;
  ALTER TABLE "cars" ALTER COLUMN "seats" SET NOT NULL;`)
}
