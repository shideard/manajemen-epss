// Data modul MS-Ind (Metadata Statistik - Indikator).
//
// Berbeda dengan MS-Var (Opsi A, baris bersumber dari Blok 3 MS-Keg), daftar
// indikator TIDAK ada di MS-Keg mana pun. Karena itu editor MS-Ind menyimpan
// baris indikatornya sendiri di sini, satu entri per kegiatan.
//
// Satu entri kegiatan berbentuk { kodeKegiatan, baris: [indikator, ...] }.
// Kode kegiatan adalah kode unik dari BPS sehingga diisi manual oleh petugas
// dan disimpan bersama barisnya.
//
// Kolom (1) nomor urut tidak disimpan (dirakit ulang saat tampil).
// Kolom (10) `indikatorKomposit` menyimpan kode '1' (komposit) / '2' (bukan).
// Bila berkode 2, kolom (11)-(15) tidak diisi (disabled) dan tidak wajib.

export const STORAGE_INDIKATOR_KEY = 'epss_metadata_indikator'

// Pilihan kolom (16) Level Estimasi mengikuti panduan: level terendah dari
// penyajian indikator.
export const OPSI_LEVEL_ESTIMASI = [
  'Nasional',
  'Provinsi',
  'Kabupaten/Kota',
  'Kecamatan',
  'Desa/Kelurahan',
]

// Pilihan kolom (10) Indikator Komposit: 1 = komposit, 2 = bukan.
export const OPSI_KOMPOSIT = [
  { nilai: '1', label: '1 - Komposit' },
  { nilai: '2', label: '2 - Bukan komposit' },
]

// Pilihan kolom (17) Akses Umum: 1 = Ya, 2 = Tidak (pola sama dengan MS-Var).
export const OPSI_AKSES_UMUM = [
  { nilai: '1', label: 'Ya' },
  { nilai: '2', label: 'Tidak' },
]

// Kerangka satu baris indikator.
export function buatIndikator(tambahan = {}) {
  return {
    id: `ind-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    nama: '',
    konsep: '',
    definisi: '',
    interpretasi: '',
    metodeRumus: '',
    ukuran: '',
    satuan: '',
    klasifikasi: '',
    indikatorKomposit: '2',
    publikasiPembangun: '',
    namaIndikatorPembangun: '',
    kegiatanPenghasil: '',
    kodeKegiatanPenghasil: '',
    namaVariabelPembangun: '',
    levelEstimasi: '',
    aksesUmum: '',
    ...tambahan,
  }
}

// Seluruh data MS-Ind berbentuk peta: { [kegiatanId]: { kodeKegiatan, baris } }.
export function muatSemuaIndikator() {
  try {
    const raw = localStorage.getItem(STORAGE_INDIKATOR_KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {
    console.error('Gagal membaca data MS-Ind', e)
  }
  return {}
}

export function muatIndikator(kegiatanId) {
  const semua = muatSemuaIndikator()
  const entri = semua[kegiatanId]
  return {
    kodeKegiatan: entri?.kodeKegiatan || '',
    baris: Array.isArray(entri?.baris) ? entri.baris : [],
  }
}

export function simpanIndikator(kegiatanId, data) {
  const semua = muatSemuaIndikator()
  semua[kegiatanId] = {
    kodeKegiatan: data.kodeKegiatan || '',
    baris: Array.isArray(data.baris) ? data.baris : [],
  }
  try {
    localStorage.setItem(STORAGE_INDIKATOR_KEY, JSON.stringify(semua))
  } catch (e) {
    console.error('Gagal menyimpan data MS-Ind', e)
  }
}

// Baris dianggap "dipakai" bila punya minimal satu isian selain kerangka kosong.
export function barisDipakai(indikator) {
  if (!indikator) return false
  const isi = { ...indikator }
  delete isi.id
  return Object.values(isi).some((nilai) => String(nilai ?? '').trim() !== '')
}

// Indikator komposit (kolom 10 berkode 1) mewajibkan kolom (11)-(15).
export function indikatorKomposit(indikator) {
  return indikator?.indikatorKomposit === '1'
}
