import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The home page title ran to 71 characters in Indonesian and 75 in English, and the
// description to 190 and 209; Google shows about 60 and 155, so the one result that matters
// most was cut mid-phrase. The new title leads with the search term rather than the brand
// and keeps the starting price, which is the first thing anyone wants to know.
//
// Only rows that still hold the old text are touched, so an edit made in /admin before this
// runs is never overwritten.
//
// One statement per execute(): these carry their values as bind parameters, and Postgres
// refuses several commands in one prepared statement. The migrations that do batch their
// statements get away with it because their SQL is all literals.

const ID_TITLE = 'Jasa Pembuatan Website UMKM Mulai Rp 2 Juta | YMS Studio'
const EN_TITLE = 'Web Design & Development in Indonesia | YMS Studio'
const ID_DESC =
  'Jasa pembuatan website profesional untuk UMKM Indonesia. Landing page, company profile, dan toko online mulai Rp 2 juta — bergaransi.'
const EN_DESC =
  'Web design and development from Indonesia: landing pages, company profiles, online stores and custom web apps, from IDR 2 million.'

const OLD_ID_TITLE = 'YMS Studio - Jasa Website UMKM Profesional (Desain Custom & Bergaransi)'
const OLD_EN_TITLE = 'YMS Studio - Professional Website Design & Development for Small Businesses'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`UPDATE "site_settings" SET "seo_title" = ${ID_TITLE} WHERE "seo_title" = ${OLD_ID_TITLE}`)
  await db.execute(sql`UPDATE "site_settings" SET "seo_title_en" = ${EN_TITLE} WHERE "seo_title_en" = ${OLD_EN_TITLE}`)
  await db.execute(sql`UPDATE "site_settings" SET "seo_description" = ${ID_DESC} WHERE length("seo_description") > 160`)
  await db.execute(sql`UPDATE "site_settings" SET "seo_description_en" = ${EN_DESC} WHERE length("seo_description_en") > 160`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`UPDATE "site_settings" SET "seo_title" = ${OLD_ID_TITLE} WHERE "seo_title" = ${ID_TITLE}`)
  await db.execute(sql`UPDATE "site_settings" SET "seo_title_en" = ${OLD_EN_TITLE} WHERE "seo_title_en" = ${EN_TITLE}`)
}
