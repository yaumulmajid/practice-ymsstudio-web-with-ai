// Portfolio project: Asahi Forklift (forklift service company website) with its case study.
// Skipped if a project with this URL already exists (e.g. added by hand in the CMS).
import fs from 'fs'
import path from 'path'
import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

const context = { disableRevalidate: true }

const project = {
  client: 'Asahi Berkah Forkindo',
  url: 'https://asahiforklift.com',
  tags: ['Next.js', 'SEO', 'WhatsApp CTA'],
  sortOrder: -1,
  showInHero: false,
  title: 'Asahi Forklift — Service & Rental Forklift',
  titleEn: 'Asahi Forklift — Forklift Service & Rental',
  category: 'Company Profile',
  categoryEn: 'Company Profile',
  description:
    'Website company profile untuk spesialis service forklift di Cikarang: layanan perawatan, jual beli, dan rental unit, halaman per area layanan, serta konsultasi langsung lewat WhatsApp.',
  descriptionEn:
    'Company profile website for a forklift service specialist in Cikarang: maintenance, buy and sell, and rental services, a page for each service area, and direct consultation through WhatsApp.',
  challenge:
    'CV. Asahi Berkah Forkindo menjual jasa yang dicari dalam keadaan mendesak: forklift berhenti berarti operasional pabrik dan gudang ikut berhenti. Calon pelanggan di Jabodetabek, Karawang, dan Purwakarta perlu cepat menemukan teknisi yang datang ke lokasi, dan perlu yakin perusahaannya bisa dipercaya sebelum menelepon. Bisnis ini juga punya tiga layanan berbeda (service, jual beli, rental) yang harus dijelaskan tanpa membingungkan pengunjung.',
  challengeEn:
    'CV. Asahi Berkah Forkindo sells a service people look for in an emergency: when a forklift stops, the factory or warehouse stops with it. Prospects across Jabodetabek, Karawang, and Purwakarta need to find a technician who comes on site quickly, and need to trust the company before they call. The business also has three different services (service, buy and sell, rental) that must be explained without confusing visitors.',
  solution:
    'Kami membangun website bahasa Indonesia yang menaruh service forklift sebagai layanan utama, dengan jual beli dan rental sebagai layanan pendukung. Tombol WhatsApp ada di header dan di setiap halaman dengan pesan yang sudah terisi sesuai konteks. Kuis "Cari Solusi" empat langkah (kebutuhan, jenis layanan, tipe forklift, kapasitas) menyusun pesan WhatsApp otomatis, jadi tim Asahi menerima kebutuhan yang sudah jelas. Setiap kota layanan punya halaman sendiri agar mudah ditemukan di Google, dan logo klien manufaktur dan logistik, rating Google 4,9, serta jaminan pekerjaan ditampilkan di depan sebagai bukti kepercayaan.',
  solutionEn:
    'We built an Indonesian-language website that puts forklift service first, with buy and sell and rental as supporting services. A WhatsApp button sits in the header and on every page, with a prefilled message that fits the context. A four-step "Cari Solusi" quiz (need, service type, forklift type, capacity) builds the WhatsApp message automatically, so the Asahi team receives a clear request. Each service city has its own page to be found on Google, and the manufacturing and logistics client logos, the 4.9 Google rating, and the work warranty are shown up front as proof of trust.',
  result:
    'Website sudah live di asahiforklift.com. Pengunjung bisa melihat layanan, area, dan klien, lalu menghubungi tim lewat WhatsApp atau Form Penawaran dalam satu sentuhan. Halaman rental menjelaskan sewa bulanan dan tahunan, pilihan unit diesel, elektrik, dan gasoline/LPG, serta alur dari konsultasi sampai unit dikirim, sehingga pertanyaan dasar terjawab sebelum tim dihubungi.',
  resultEn:
    'The website is live at asahiforklift.com. Visitors can browse the services, areas, and clients, then reach the team through WhatsApp or the quote form in one tap. The rental page explains monthly and annual rental, the diesel, electric, and gasoline/LPG unit options, and the flow from consultation to delivery, so basic questions are answered before the team is contacted.',
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const existing = await payload.count({
    collection: 'projects',
    where: { url: { like: 'asahiforklift.com' } },
    req,
    overrideAccess: true,
  })
  if (existing.totalDocs > 0) return

  const filePath = path.resolve(process.cwd(), 'public/images/projects/asahi-forklift/image.webp')
  if (!fs.existsSync(filePath)) {
    payload.logger.warn(`Project image not found: ${filePath}, Asahi Forklift skipped.`)
    return
  }
  const media = await payload.create({ collection: 'media', data: { alt: 'Asahi Forklift — mockup' }, filePath, req, context, overrideAccess: true })
  await payload.create({ collection: 'projects', data: { ...project, image: media.id }, req, context, overrideAccess: true })
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // The project is left in place.
}
