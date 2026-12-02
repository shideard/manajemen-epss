// Bantuan bersama halaman Versi Instrumen
import { formatTanggal } from '../../lib/epss'

export const STATUS_VERSI = {
  ACTIVE: { label: 'Aktif', tone: 'green' },
  ARCHIVED: { label: 'Diarsipkan', tone: 'grey' },
}

export const masaBerlaku = (v) => `${formatTanggal(v.berlaku_mulai)} – ${v.berlaku_sampai ? formatTanggal(v.berlaku_sampai) : 'sekarang'}`

export const fmtBobot = (n) => `${Number(Number(n).toFixed(4))}%`

// Pesan validasi Laravel (422) per field, tanpa duplikat; selain itu pesan umumnya
export const daftarPesanError = (err) => (err.errors ? [...new Set(Object.values(err.errors).flat())] : [err.message])

// Simpan isi (teks atau Uint8Array) sebagai berkas unduhan; bawaan .xlsx
export function unduhBerkasLokal(nama, isi, tipe = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
  const url = URL.createObjectURL(new Blob([isi], { type: tipe }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nama })
  a.click()
  URL.revokeObjectURL(url)
}
