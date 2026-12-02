// Akses data Metadata Statistik Sektoral ke backend Laravel.
//
// Sejak formulir dipindahkan dari `localStorage`, seluruh isian (MS-Keg, MS-Var,
// MS-Ind) hidup di server: satu pengajuan = satu `metadata_kegiatan` beserta
// baris variabel & indikatornya. Modul ini adalah satu-satunya tempat yang tahu
// bentuk payload endpoint `/api/metadata-kegiatan`, sehingga komponen tidak
// perlu merakit JSON sendiri.

import { api } from '../../../lib/api'

// Kode tampilan (mis. "MSB-2026-001") dipakai sebagai identitas di UI, bukan
// UUID baris database. UUID tetap disimpan di `uuid` bila kelak dibutuhkan.
export function normalisasiEntri(row) {
  const form = row.form || {}

  return {
    id: row.kode || row.id,
    uuid: row.id,
    judulKegiatan:
      form.halamanAwal?.judulKegiatan || row.judul_kegiatan || row.judulKegiatan || '',
    instansi: form.blok1?.instansiPenyelenggara || row.instansi || '',
    tahun: form.halamanAwal?.tahun || row.tahun || '',
    status: row.status || form.status || 'Draft',
    caraPengumpulan:
      form.halamanAwal?.caraPengumpulan ||
      row.cara_pengumpulan ||
      row.caraPengumpulan ||
      '',
    tanggalPengajuan: row.tanggalPengajuan || '',
    catatan_verifikator: row.catatan_verifikator || '',
    diajukan_pada: row.diajukan_pada || null,
    diverifikasi_pada: row.diverifikasi_pada || null,
    verifikator: row.verifikator || null,
    pembuat: row.pembuat || null,
    // Penanda "pernah memakai saran" hanya untuk tampilan daftar; riwayat
    // penerapan per field tetap berada di dalam form.
    aiAssisted: (form.rekomendasiDiterapkan || []).length > 0,
    form,
    variabel: Array.isArray(row.variabel) ? row.variabel : [],
    indikator: {
      kodeKegiatan: row.indikator?.kodeKegiatan || row.kode_kegiatan || '',
      baris: Array.isArray(row.indikator?.baris) ? row.indikator.baris : [],
    },
  }
}

// Payload simpan: isian wizard apa adanya + baris MS-Var/MS-Ind terkini.
// `kode` wajib ada karena backend memakainya sebagai kunci idempoten.
export function bangunPayload(entri) {
  const form = entri.form || {}

  return {
    kode: entri.id,
    judul_kegiatan: form.halamanAwal?.judulKegiatan || entri.judulKegiatan || '',
    instansi: form.blok1?.instansiPenyelenggara || entri.instansi || '',
    tahun: form.halamanAwal?.tahun || entri.tahun || '',
    cara_pengumpulan:
      form.halamanAwal?.caraPengumpulan || entri.caraPengumpulan || '',
    ajukan: Boolean(entri.ajukan),
    form,
    variabel: Array.isArray(entri.variabel) ? entri.variabel : [],
    indikator: {
      kodeKegiatan: entri.indikator?.kodeKegiatan || '',
      baris: Array.isArray(entri.indikator?.baris) ? entri.indikator.baris : [],
    },
  }
}

export async function muatDaftarMetadata() {
  const response = await api('/api/metadata-kegiatan')
  return (response?.data ?? []).map(normalisasiEntri)
}

// POST dipakai untuk draft baru maupun yang sudah ada: backend mengenali kode
// milik operator yang sama dan mengalihkannya ke pembaruan, jadi klik ganda
// aman dan frontend tidak perlu membedakan create/update.
export async function simpanMetadata(entri) {
  const response = await api('/api/metadata-kegiatan', {
    method: 'POST',
    body: bangunPayload(entri),
  })
  return normalisasiEntri(response.data)
}

export async function putuskanMetadata(uuid, { keputusan, catatan }) {
  const response = await api(`/api/metadata-kegiatan/${uuid}/putusan`, {
    method: 'PATCH',
    body: {
      keputusan,
      catatan: catatan || null,
    },
  })
  return normalisasiEntri(response.data)
}
