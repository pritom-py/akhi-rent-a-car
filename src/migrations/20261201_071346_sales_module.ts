import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sales_cars_category" AS ENUM('sedan', 'hatchback', 'suv', 'microbus', 'luxury', 'pickup', 'bus', 'other');
  CREATE TYPE "public"."enum_sales_cars_fuel" AS ENUM('octane', 'petrol', 'diesel', 'hybrid', 'cng', 'lpg', 'electric');
  CREATE TYPE "public"."enum_sales_cars_transmission" AS ENUM('auto', 'manual');
  CREATE TYPE "public"."enum_sales_cars_condition" AS ENUM('new', 'reconditioned', 'used');
  CREATE TYPE "public"."enum_sales_cars_status" AS ENUM('draft', 'available', 'reserved', 'sold', 'unpublished');
  CREATE TYPE "public"."enum_sales_inquiries_contact_method" AS ENUM('phone', 'whatsapp', 'email');
  CREATE TYPE "public"."enum_sales_inquiries_status" AS ENUM('pending', 'contacted', 'completed', 'closed');
  CREATE TABLE "sales_cars_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL
  );
  
  CREATE TABLE "sales_cars_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "sales_cars_features_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "sales_cars" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar NOT NULL,
  	"brand" varchar NOT NULL,
  	"model" varchar NOT NULL,
  	"category" "enum_sales_cars_category" NOT NULL,
  	"model_year" numeric,
  	"registration_year" numeric,
  	"price" numeric,
  	"mileage" numeric,
  	"engine_cc" numeric,
  	"color" varchar,
  	"fuel" "enum_sales_cars_fuel",
  	"transmission" "enum_sales_cars_transmission",
  	"condition" "enum_sales_cars_condition",
  	"image_id" integer,
  	"status" "enum_sales_cars_status" DEFAULT 'draft' NOT NULL,
  	"featured" boolean DEFAULT false,
  	"viewing_available" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sales_cars_locales" (
  	"title" varchar NOT NULL,
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "sales_inquiries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"vehicle_id" integer,
  	"vehicle_title" varchar,
  	"name" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"email" varchar,
  	"contact_method" "enum_sales_inquiries_contact_method" DEFAULT 'phone' NOT NULL,
  	"viewing_requested" boolean DEFAULT false,
  	"viewing_date" timestamp(3) with time zone,
  	"message" varchar,
  	"status" "enum_sales_inquiries_status" DEFAULT 'pending' NOT NULL,
  	"internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "sales_cars_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "sales_inquiries_id" integer;
  ALTER TABLE "sales_cars_gallery" ADD CONSTRAINT "sales_cars_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sales_cars_gallery" ADD CONSTRAINT "sales_cars_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sales_cars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sales_cars_features" ADD CONSTRAINT "sales_cars_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sales_cars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sales_cars_features_locales" ADD CONSTRAINT "sales_cars_features_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sales_cars_features"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sales_cars" ADD CONSTRAINT "sales_cars_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sales_cars_locales" ADD CONSTRAINT "sales_cars_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sales_cars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sales_inquiries" ADD CONSTRAINT "sales_inquiries_vehicle_id_sales_cars_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."sales_cars"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "sales_cars_gallery_order_idx" ON "sales_cars_gallery" USING btree ("_order");
  CREATE INDEX "sales_cars_gallery_parent_id_idx" ON "sales_cars_gallery" USING btree ("_parent_id");
  CREATE INDEX "sales_cars_gallery_image_idx" ON "sales_cars_gallery" USING btree ("image_id");
  CREATE INDEX "sales_cars_features_order_idx" ON "sales_cars_features" USING btree ("_order");
  CREATE INDEX "sales_cars_features_parent_id_idx" ON "sales_cars_features" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "sales_cars_features_locales_locale_parent_id_unique" ON "sales_cars_features_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "sales_cars_features_locales_parent_id_idx" ON "sales_cars_features_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "sales_cars_slug_idx" ON "sales_cars" USING btree ("slug");
  CREATE INDEX "sales_cars_brand_idx" ON "sales_cars" USING btree ("brand");
  CREATE INDEX "sales_cars_model_idx" ON "sales_cars" USING btree ("model");
  CREATE INDEX "sales_cars_category_idx" ON "sales_cars" USING btree ("category");
  CREATE INDEX "sales_cars_model_year_idx" ON "sales_cars" USING btree ("model_year");
  CREATE INDEX "sales_cars_registration_year_idx" ON "sales_cars" USING btree ("registration_year");
  CREATE INDEX "sales_cars_price_idx" ON "sales_cars" USING btree ("price");
  CREATE INDEX "sales_cars_image_idx" ON "sales_cars" USING btree ("image_id");
  CREATE INDEX "sales_cars_status_idx" ON "sales_cars" USING btree ("status");
  CREATE INDEX "sales_cars_updated_at_idx" ON "sales_cars" USING btree ("updated_at");
  CREATE INDEX "sales_cars_created_at_idx" ON "sales_cars" USING btree ("created_at");
  CREATE UNIQUE INDEX "sales_cars_locales_locale_parent_id_unique" ON "sales_cars_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "sales_cars_locales_parent_id_idx" ON "sales_cars_locales" USING btree ("_parent_id");
  CREATE INDEX "sales_inquiries_vehicle_idx" ON "sales_inquiries" USING btree ("vehicle_id");
  CREATE INDEX "sales_inquiries_phone_idx" ON "sales_inquiries" USING btree ("phone");
  CREATE INDEX "sales_inquiries_status_idx" ON "sales_inquiries" USING btree ("status");
  CREATE INDEX "sales_inquiries_updated_at_idx" ON "sales_inquiries" USING btree ("updated_at");
  CREATE INDEX "sales_inquiries_created_at_idx" ON "sales_inquiries" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sales_cars_fk" FOREIGN KEY ("sales_cars_id") REFERENCES "public"."sales_cars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sales_inquiries_fk" FOREIGN KEY ("sales_inquiries_id") REFERENCES "public"."sales_inquiries"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_sales_cars_id_idx" ON "payload_locked_documents_rels" USING btree ("sales_cars_id");
  CREATE INDEX "payload_locked_documents_rels_sales_inquiries_id_idx" ON "payload_locked_documents_rels" USING btree ("sales_inquiries_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sales_cars_gallery" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sales_cars_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sales_cars_features_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sales_cars" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sales_cars_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "sales_inquiries" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "sales_cars_gallery" CASCADE;
  DROP TABLE "sales_cars_features" CASCADE;
  DROP TABLE "sales_cars_features_locales" CASCADE;
  DROP TABLE "sales_cars" CASCADE;
  DROP TABLE "sales_cars_locales" CASCADE;
  DROP TABLE "sales_inquiries" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_sales_cars_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_sales_inquiries_fk";
  
  DROP INDEX "payload_locked_documents_rels_sales_cars_id_idx";
  DROP INDEX "payload_locked_documents_rels_sales_inquiries_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "sales_cars_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "sales_inquiries_id";
  DROP TYPE "public"."enum_sales_cars_category";
  DROP TYPE "public"."enum_sales_cars_fuel";
  DROP TYPE "public"."enum_sales_cars_transmission";
  DROP TYPE "public"."enum_sales_cars_condition";
  DROP TYPE "public"."enum_sales_cars_status";
  DROP TYPE "public"."enum_sales_inquiries_contact_method";
  DROP TYPE "public"."enum_sales_inquiries_status";`)
}
