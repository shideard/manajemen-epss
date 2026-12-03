// Salin hasil `npm run build` (frontend/dist) ke public Laravel, supaya
// `php artisan serve` bisa menyajikan SPA di alamat yang sama dengan API.
// Tanpa ini, routes/web.php hanya menemukan `public/spa.html` yang tidak ada.
//
// Pemakaian: npm run build:laravel  (dijalankan dari folder frontend)
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

// npm menjalankan skrip dari folder package, jadi cwd = folder frontend.
const disini = process.cwd()
const dist = resolve(disini, 'dist')
const publicLaravel = resolve(disini, '..', 'backend', 'backend-epss', 'public')

const salin = async (dari, ke) => {
  await mkdir(dirname(ke), { recursive: true })
  await cp(dari, ke, { recursive: true })
}

// 1. Aset ber-hash (js, css, gambar) → public/assets/
await salin(join(dist, 'assets'), join(publicLaravel, 'assets'))

// 2. index.html → public/spa.html, dengan rujukan aset absolut /assets/
//    supaya halaman dalam (mis. /pelaporan-metadata) tetap memuat asetnya.
const html = await readFile(join(dist, 'index.html'), 'utf8')
const hasil = html.replaceAll('"./assets/', '"/assets/')
if (!hasil.includes('"/assets/')) {
  throw new Error('index.html tidak memuat rujukan /assets/ - periksa konfigurasi base di vite.config.js.')
}
await writeFile(join(publicLaravel, 'spa.html'), hasil, 'utf8')

console.log(`SPA disalin ke ${join(publicLaravel, 'spa.html')}`)
