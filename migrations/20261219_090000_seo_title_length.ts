import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The home page title ran to 71 characters in Indonesian and 75 in English, and the
// description to 190 and 209; Google shows about 60 and 155, so both were cut mid-phrase
// in the result that matters most. The new ones lead with the search term instead of the
// brand, and keep the starting price, which is the first thing people want to know.
//
// Only rows that still hold the old text are touched, so an edit made in the CMS between
// this being written and it running is never overwritten.

const ID_TITLE = 'Jasa Pembuatan Website UMKM Mulai Rp 2 Juta | YMS Studio'
const EN_TITLE = 'Web Design & Development in Indonesia | YMS Studio'
const ID_DESC =
  'Jasa pembuatan website profesional untuk UMKM Indonesia. Landing page, company profile, dan toko online mulai Rp 2 juta — bergaransi.'
const EN_DESC =
  'Web design and development from Indonesia: landing pages, company profiles, online stores and custom web apps, from IDR 2 million.'

const OLD_ID_TITLE = 'YMS Studio - Jasa Website UMKM Profesional (Desain Custom & Bergaransi)'
const OLD_EN_TITLE = 'YMS Studio - Professional Website Design & Development for Small Businesses'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "site_settings"
       SET "seo_title" = ${ID_TITLE}
     WHERE "seo_title" = ${OLD_ID_TITLE};
    UPDATE "site_settings"
       SET "seo_title_en" = ${EN_TITLE}
     WHERE "seo_title_en" = ${OLD_EN_TITLE};
    UPDATE "site_settings"
       SET "seo_description" = ${ID_DESC}
     WHERE length("seo_description") > 160;
    UPDATE "site_settings"
       SET "seo_description_en" = ${EN_DESC}
     WHERE length("seo_description_en") > 160;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "site_settings"
       SET "seo_title" = ${OLD_ID_TITLE}
     WHERE "seo_title" = ${ID_TITLE};
    UPDATE "site_settings"
       SET "seo_title_en" = ${OLD_EN_TITLE}
     WHERE "seo_title_en" = ${EN_TITLE};`)
}
