// Initial state & dummy data untuk modul Pelaporan Metadata Statistik Sektoral (MSB)

export const STORAGE_METADATA_KEY = 'epss_metadata_submissions'

// Kerangka satu baris 3.3 Rencana Jadwal Kegiatan.
// `mulaiBulan`/`mulaiTahun` dan `selesaiBulan`/`selesaiTahun` wajib diisi,
// sedangkan `mulai`/`selesai` (tanggal lengkap) bersifat opsional.
export function buatBarisJadwal(id, grup, kode, tahapan, tambahan = {}) {
  return {
    id,
    grup,
    kode,
    tahapan,
    mulaiBulan: '',
    mulaiTahun: '',
    selesaiBulan: '',
    selesaiTahun: '',
    mulai: '',
    selesai: '',
    ...tambahan,
  }
}

// Pilihan tahun untuk dropdown: 5 tahun ke belakang s.d. 1 tahun ke depan.
// Dipakai bersama oleh Tahun Kegiatan (Halaman Awal) dan tahun jadwal tahapan (Blok 3).
export function opsiTahun() {
  const kini = new Date().getFullYear()
  const daftar = []
  for (let t = kini + 1; t >= kini - 5; t -= 1) daftar.push(String(t))
  return daftar
}

export const INITIAL_METADATA_FORM = {
  // Metadata Dasar
  id: '',
  status: 'Draft',
  updatedAt: new Date().toISOString(),

  // Halaman Awal
  halamanAwal: {
    rekomendasiBps: '', // 'Ya' | 'Tidak'
    judulKegiatan: '',
    tahun: '',
    caraPengumpulan: '', // 'Survei' | 'Sensus' | 'Kompilasi Produk Administrasi' | 'Cara Lain Sesuai Perkembangan TI'
    sektorKegiatan: '', // salah satu nilai dari SEKTOR_KEGIATAN
  },

  // Blok I: Penyelenggara
  // Nama instansi memang sudah diketahui; sisanya diisi manual oleh pengguna.
  blok1: {
    instansiPenyelenggara: 'Dinas Komunikasi dan Informatika Kota Bogor',
    alamat: '',
    telepon: '',
    faksimile: '',
    email: '',
  },

  // Blok II: Penanggung Jawab
  blok2: {
    eselon1: '',
    eselon2: '',
    teknisNama: '',
    teknisJabatan: '',
    teknisAlamat: '',
    teknisTelepon: '',
    teknisFaksimile: '',
    teknisEmail: '',
  },

  // Blok III: Perencanaan dan Persiapan
  blok3: {
    latarBelakang: '',
    tujuan: '',
    // Baris tahapan dipertahankan sebagai kerangka (nama tahapan baku),
    // tetapi bulan/tahun dan tanggal dikosongkan agar diisi manual.
    // `grup` + `kode` dipakai untuk mengelompokkan tampilan (A-D) dan
    // menentukan urutan validasi antartahapan.
    // INDAH 3.3: bulan & tahun wajib, tanggal (hari) boleh dikosongkan.
    jadwal: [
      buatBarisJadwal(1, 'A', '1', 'Perencanaan Kegiatan'),
      buatBarisJadwal(2, 'A', '2', 'Desain Instrumen'),
      buatBarisJadwal(3, 'B', '3', 'Pengumpulan Data'),
      buatBarisJadwal(4, 'C', '4', 'Pengolahan Data'),
      buatBarisJadwal(5, 'D', '5', 'Analisis Hasil'),
      buatBarisJadwal(6, 'D', '6', 'Diseminasi Hasil'),
      buatBarisJadwal(7, 'D', '7', 'Evaluasi'),
    ],
    // Satu baris kosong supaya tabel variabel sudah bisa diisi langsung.
    variabel: [
      { id: 1, nama: '', konsep: '', definisi: '', referensiWaktu: '' },
    ],
  },

  // Blok IV: Desain Kegiatan
  blok4: {
    frekuensiKegiatan: '', // 'Hanya Sekali' | 'Berulang'
    // Hanya relevan jika frekuensiKegiatan === 'Berulang'
    frekuensiPenyelenggaraan: '', // 'Harian' | 'Mingguan' | 'Bulanan' | 'Triwulanan' | 'Empat Bulanan' | 'Semesteran' | 'Tahunan' | 'Lebih Dari Dua Tahunan'
    tipePengumpulan: '', // 'Longitudinal Panel' | 'Longitudinal Cross Sectional' | 'Cross Sectional'
    cakupanWilayah: '', // 'Seluruh Wilayah Indonesia' | 'Sebagian Wilayah Indonesia'
    metodePengumpulan: [], // Array of checkboxes
    saranaPengumpulan: [],
    unitPengumpulan: [],
  },

  // Blok V: Desain Sampel (hanya untuk kegiatan Survei)
  blok5: {
    rancanganSampel: '', // 'Single Stage Atau Phase' | 'Multi Stage Atau Phase'
    metodePemilihanSampel: '', // 'Sampel Probabilitas' | 'Sampel Nonprobabilitas'
    metodeSampel: '', // Probabilitas: 'Simple Random Sampling' | 'Systematic Random Sampling' | 'Stratified Random Sampling' | 'Cluster Sampling' | 'Multistage Sampling'
    // Nonprobabilitas: 'Quota Sampling' | 'Accidental Sampling' | 'Purposive Sampling' | 'Snowball Sampling' | 'Saturation Sampling'
    kerangkaSampel: '', // 'List Frame' | 'Area Frame'
    fraksiSampel: '', // teks bebas
    samplingError: '', // teks bebas
    unitSampel: '',
    unitObservasi: '',
  },

  // Blok VI: Pengumpulan Data
  blok6: {
    pilotSurvey: '', // 'Ya' | 'Tidak'
    metodePemeriksaanKualitas: [],
    penyesuaianNonrespon: '', // 'Ya' | 'Tidak'
    petugasPengumpulan: '', // 'Staf Instansi Penyelenggara' | 'Mitra Atau Tenaga Kontrak' | 'Staf Instansi Penyelenggara Dan Mitra Atau Tenaga Kontrak'
    persyaratanPendidikan: '', // 'Kurang Dari Atau Sama Dengan SMP' | 'SMA Atau SMK' | 'Diploma I Atau II Atau III' | 'Diploma IV Atau S1 Atau S2 Atau S3'
    jumlahSupervisor: '', // jumlah dalam satuan Orang
    jumlahEnumerator: '', // jumlah dalam satuan Orang
    pelatihanPetugas: '', // 'Ya' | 'Tidak'
  },

  // Blok VII: Pengolahan dan Analisis
  blok7: {
    tahapanPengolahan: {
      editing: '',
      coding: '',
      dataEntry: '',
      validasi: '',
    },
    metodeAnalisis: '', // 'Deskriptif' | 'Inferensia' | 'Deskriptif Dan Inferensia'
    unitAnalisis: [],
    tingkatPenyajian: [],
  },

  // Blok VIII: Diseminasi Hasil
  blok8: {
    produkUmum: {
      tercetak: '',
      digital: '',
      dataMikro: '',
    },
    // 8.2 Rencana penerbitan publikasi: satu tanggal (format 'YYYY-MM-DD')
    // per produk yang dijawab "Ya" pada 8.1. Produk "Tidak" selalu kosong.
    penerbitan: {
      tercetak: '',
      digital: '',
      dataMikro: '',
    },
  },

  // Catatan rekomendasi historis yang dipilih sendiri oleh pengguna.
  // Hanya berisi kunci field yang direkomendasikan dan memang diterapkan
  // lewat aksi eksplisit. Sistem TIDAK PERNAH mengisi form secara otomatis.
  rekomendasiDiterapkan: [],
}

// Kelompok baku tahapan 3.3 Rencana Jadwal Kegiatan (standar INDAH).
export const JADWAL_GRUP = [
  { kode: 'A', nama: 'Perencanaan' },
  { kode: 'B', nama: 'Pengumpulan' },
  { kode: 'C', nama: 'Pemeriksaan' },
  { kode: 'D', nama: 'Penyebarluasan' },
]

// Draft lama menyimpan jadwal sebagai array datar tanpa id/grup, dan
// menyimpan tanggal lengkap di `mulai`/`selesai` saja. Normalisasi mengisi
// id/grup/kode serta memecah tanggal lama menjadi bulan + tahun agar
// draft lama tidak kehilangan isian. Urutan baris dipertahankan.
export function normalisasiJadwal(jadwal) {
  if (!Array.isArray(jadwal)) return INITIAL_METADATA_FORM.blok3.jadwal
  return jadwal.map((j, idx) => {
    const mulai = j.mulai ?? ''
    const selesai = j.selesai ?? ''
    return {
      ...buatBarisJadwal(
        j.id ?? idx + 1,
        j.grup ?? JADWAL_GRUP[Math.min(Math.floor(idx / 2), JADWAL_GRUP.length - 1)].kode,
        j.kode ?? String(idx + 1),
        j.tahapan ?? ''
      ),
      mulaiBulan: j.mulaiBulan ?? (mulai ? mulai.slice(5, 7) : ''),
      mulaiTahun: j.mulaiTahun ?? (mulai ? mulai.slice(0, 4) : ''),
      selesaiBulan: j.selesaiBulan ?? (selesai ? selesai.slice(5, 7) : ''),
      selesaiTahun: j.selesaiTahun ?? (selesai ? selesai.slice(0, 4) : ''),
      mulai,
      selesai,
      ...(j.indukId ? { indukId: j.indukId } : {}),
    }
  })
}

// Draft lama menulis frekuensi penyelenggaraan mingguan sebagai 'Minggu'.
// Label di formulir resmi adalah 'Mingguan', jadi nilai lama diselaraskan agar
// radio yang sesuai tetap tercentang.
export function normalisasiBlok4(blok4) {
  if (!blok4 || blok4.frekuensiPenyelenggaraan !== 'Minggu') return blok4
  return { ...blok4, frekuensiPenyelenggaraan: 'Mingguan' }
}

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

// Label ringkas untuk tampilan: "Maret 2026" atau "12 Maret 2026".
export function formatBulanTahun(bulan, tahun, tanggal) {
  if (tanggal) {
    const [y, m, d] = tanggal.split('-')
    const nama = NAMA_BULAN[Number(m) - 1]
    if (nama) return `${Number(d)} ${nama} ${y}`
  }
  if (!bulan || !tahun) return ''
  const nama = NAMA_BULAN[Number(bulan) - 1]
  return nama ? `${nama} ${tahun}` : ''
}

// Minimal panjang judul kegiatan sebelum rekomendasi boleh ditampilkan.
export const MIN_JUDUL_REKOMENDASI = 3

// 22 Sektor Kegiatan sesuai panduan Metadata Statistik (urutan nomor panduan).
// Nilai disimpan apa adanya sebagai teks, jadi isi form dan cetak PDF tidak
// berubah; hanya daftar pilihannya yang diseragamkan dengan panduan.
export const SEKTOR_KEGIATAN = [
  'Pertanian dan Perikanan',
  'Demografi dan Kependudukan',
  'Pembangunan',
  'Proyeksi Ekonomi',
  'Pendidikan dan Pelatihan',
  'Lingkungan',
  'Keuangan',
  'Globalisasi',
  'Kesehatan',
  'Industri dan Jasa',
  'Teknologi Informasi dan Komunikasi',
  'Perdagangan Internasional dan Neraca Perdagangan',
  'Ketenagakerjaan',
  'Neraca Nasional',
  'Indikator Ekonomi Bulanan',
  'Produktivitas',
  'Harga dan Paritas Daya Beli',
  'Sektor Publik, Perpajakan, dan Regulasi Pasar',
  'Perwilayahan dan Perkotaan',
  'Ilmu Pengetahuan dan Hak Paten',
  'Perlindungan Sosial dan Kesejahteraan',
  'Transportasi',
]

// Preset rekomendasi berdasarkan kata kunci pada judul kegiatan.
// Bersifat SARAN saja: nilai tidak pernah ditulis ke form tanpa aksi pengguna.
export const AI_PREDICTION_PRESETS = [
  {
    keywordMatch: ['kepuasan', 'masyarakat', 'layanan', 'survei'],
    predictions: {
      caraPengumpulan: 'Survei',
      sektorKegiatan: 'Perlindungan Sosial dan Kesejahteraan',
      frekuensiKegiatan: 'Berulang',
      tipePengumpulan: 'Cross Sectional',
      cakupanWilayah: 'Sebagian Wilayah Indonesia',
      metodePengumpulan: ['Wawancara', 'Mengisi Kuesioner Sendiri'],
      saranaPengumpulan: ['Computer Aided Web Interviewing (CAWI)', 'Computer-assisted Personal Interviewing (CAPI)'],
      unitPengumpulan: ['Individu'],
      pilotSurvey: 'Ya',
      metodePemeriksaanKualitas: ['Supervisi'],
      penyesuaianNonrespon: 'Ya',
      tahapanPengolahan: { editing: 'Ya', coding: 'Ya', dataEntry: 'Ya', validasi: 'Ya' },
      metodeAnalisis: 'Deskriptif Dan Inferensia',
      unitAnalisis: ['Individu'],
      tingkatPenyajian: ['Kabupaten/Kota'],
      produkUmum: { tercetak: 'Ya', digital: 'Ya', dataMikro: 'Tidak' },
    },
  },
  {
    keywordMatch: ['kompilasi', 'produk', 'administrasi', 'data statistik'],
    predictions: {
      caraPengumpulan: 'Kompilasi Produk Administrasi',
      sektorKegiatan: 'Teknologi Informasi dan Komunikasi',
      frekuensiKegiatan: 'Berulang',
      tipePengumpulan: 'Cross Sectional',
      cakupanWilayah: 'Sebagian Wilayah Indonesia',
      metodePengumpulan: ['Pengumpulan Data Sekunder'],
      saranaPengumpulan: ['Computer Aided Web Interviewing (CAWI)'],
      unitPengumpulan: ['Usaha/Perusahaan', 'Lainnya'],
      pilotSurvey: 'Tidak',
      metodePemeriksaanKualitas: ['Supervisi', 'Task Force'],
      penyesuaianNonrespon: 'Tidak',
      tahapanPengolahan: { editing: 'Ya', coding: 'Tidak', dataEntry: 'Ya', validasi: 'Ya' },
      metodeAnalisis: 'Deskriptif',
      unitAnalisis: ['Usaha/Perusahaan', 'Lainnya'],
      tingkatPenyajian: ['Kabupaten/Kota'],
      produkUmum: { tercetak: 'Tidak', digital: 'Ya', dataMikro: 'Tidak' },
    },
  },
  {
    keywordMatch: ['umkm', 'usaha', 'ekonomi', 'pedagang', 'industri'],
    predictions: {
      caraPengumpulan: 'Survei',
      sektorKegiatan: 'Industri dan Jasa',
      frekuensiKegiatan: 'Hanya Sekali',
      tipePengumpulan: 'Cross Sectional',
      cakupanWilayah: 'Sebagian Wilayah Indonesia',
      metodePengumpulan: ['Wawancara', 'Pengamatan'],
      saranaPengumpulan: ['Computer-assisted Personal Interviewing (CAPI)', 'Paper-assisted Personal Interviewing (PAPI)'],
      unitPengumpulan: ['Usaha/Perusahaan'],
      pilotSurvey: 'Ya',
      metodePemeriksaanKualitas: ['Kunjungan Kembali', 'Supervisi'],
      penyesuaianNonrespon: 'Ya',
      tahapanPengolahan: { editing: 'Ya', coding: 'Ya', dataEntry: 'Ya', validasi: 'Ya' },
      metodeAnalisis: 'Deskriptif',
      unitAnalisis: ['Usaha/Perusahaan'],
      tingkatPenyajian: ['Kabupaten/Kota'],
      produkUmum: { tercetak: 'Ya', digital: 'Ya', dataMikro: 'Ya' },
    },
  },
]

// Daftar pengajuan TIDAK lagi memakai data contoh: isinya selalu dibaca dari
// server lewat `data/metadataApi.js`, dan keadaan awal daftar adalah kosong.

export const STATUS_TERKUNCI = ['Sedang diperiksa', 'Diterima', 'Ditolak']
