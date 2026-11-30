// Pola redaksi untuk tiga kolom naratif MS-Ind (Definisi, Interpretasi,
// Metode/Rumus Penghitungan), diambil dari katalog template pada dokumen
// panduan MS-Ind (KB Representasi v1, status "Approved — disetujui pengguna;
// siap diuji" per 10 Nov 2026).
//
// Prinsip:
// - Pola hanya mengusulkan kalimat awal; isian tetap milik pengguna.
// - Slot ber-sumber otomatis (`otomatis: 'nama' | 'satuan' | 'ukuran'`) diisi
//   dari baris indikator yang sedang disunting, selebihnya dikosongkan.
// - `catatan` diambil dari catatan penelaah panduan, ditampilkan apa adanya
//   agar pengguna tahu batasan tiap pola.
// - Template ini bukan definisi resmi istilah; definisi resmi tetap dibaca
//   lewat tooltip `kamusIstilah.js`.

/** Ambil nilai slot otomatis dari baris indikator. */
function nilaiOtomatis(kunci, konteks) {
  if (kunci === 'nama') return (konteks?.nama || '').trim()
  if (kunci === 'satuan') return (konteks?.satuan || '').trim()
  if (kunci === 'ukuran') return (konteks?.ukuran || '').trim()
  return ''
}

/**
 * Bentuk satu entri template dari katalog.
 * `pola.pattern` memakai placeholder `[label]`; di sini diubah menjadi
 * `{key}` supaya bisa disusun oleh `susunTeks`.
 */
function buatTemplate({ id, field, judul, pattern, slot, catatan }) {
  const teks = pattern.replace(/\[([^\]]+)\]/g, (_, label) => {
    const cocok = slot.find((s) => s.label.toLowerCase() === label.toLowerCase())
    return `{${cocok ? cocok.key : label}}`
  })
  return { id, field, judul, teks, slot, catatan }
}

export const TEMPLATE_INDIKATOR = [
  // ---- Definisi -----------------------------------------------------------
  buatTemplate({
    id: 'MSIND-DEF-001',
    field: 'definisi',
    judul: 'Definisi ringkas',
    pattern:
      '[Nama indikator] adalah [konsep/ukuran] yang digunakan untuk [tujuan atau aspek yang diukur].',
    slot: [
      { key: 'nama', label: 'Nama indikator', otomatis: 'nama' },
      { key: 'konsep', label: 'Konsep/ukuran' },
      { key: 'tujuan', label: 'Tujuan/aspek yang diukur' },
    ],
    catatan: 'Contoh historis bervariasi; pastikan definisi sesuai konsep resmi indikator.',
  }),
  buatTemplate({
    id: 'MSIND-DEF-002',
    field: 'definisi',
    judul: 'Ukuran/indeks penilaian',
    pattern:
      '[Nama indikator] merupakan [ukuran/indeks] untuk menilai [kondisi, kualitas, tingkat, atau kinerja] [subjek/objek].',
    slot: [
      { key: 'nama', label: 'Nama indikator', otomatis: 'nama' },
      { key: 'jenis', label: 'Jenis ukuran (ukuran/indeks)' },
      { key: 'konstruk', label: 'Kondisi/kualitas/kinerja yang dinilai' },
      { key: 'subjek', label: 'Subjek/objek yang dinilai' },
    ],
    catatan: 'Jangan mengasumsikan indikator selalu berupa indeks; sesuaikan istilahnya.',
  }),
  buatTemplate({
    id: 'MSIND-DEF-003',
    field: 'definisi',
    judul: 'Konsep dan cakupan',
    pattern: '[Nama konsep/variabel] adalah [pengertian atau batasan konsep], yang mencakup [cakupan/komponen utama].',
    slot: [
      { key: 'nama', label: 'Nama konsep/indikator', otomatis: 'nama' },
      { key: 'pengertian', label: 'Pengertian/batasan konsep' },
      { key: 'cakupan', label: 'Cakupan/komponen utama' },
    ],
    catatan:
      'Contoh sumber tidak seluruhnya definisi indikator; gunakan sebagai pola redaksi, bukan rujukan substansi.',
  }),

  // ---- Interpretasi -------------------------------------------------------
  buatTemplate({
    id: 'MSIND-INT-001',
    field: 'interpretasi',
    judul: 'Arah positif umum',
    pattern:
      'Semakin tinggi nilai [nama_indikator], semakin baik [aspek/kondisi yang diukur] di [wilayah].',
    slot: [
      { key: 'nama', label: 'Nama indikator', otomatis: 'nama' },
      { key: 'aspek', label: 'Aspek/kondisi yang diukur' },
      { key: 'wilayah', label: 'Wilayah (jika relevan)' },
    ],
    catatan: 'Saran umum, bukan validasi kebenaran. Sesuaikan arah interpretasi indikator Anda.',
  }),
  buatTemplate({
    id: 'MSIND-INT-002',
    field: 'interpretasi',
    judul: 'Proporsi/cakupan',
    pattern:
      'Semakin tinggi [persentase/nilai indikator], semakin besar [jumlah/proporsi] [populasi atau objek] yang [memenuhi kondisi/akses/partisipasi tertentu].',
    slot: [
      { key: 'nama', label: 'Persentase/nilai indikator', otomatis: 'nama' },
      { key: 'jumlah', label: 'Jumlah/proporsi' },
      { key: 'populasi', label: 'Populasi/objek' },
      { key: 'kondisi', label: 'Kondisi/akses/partisipasi yang dihitung' },
    ],
    catatan: 'Pastikan interpretasi sesuai pembilang, penyebut, dan unit analisis.',
  }),
  buatTemplate({
    id: 'MSIND-INT-003',
    field: 'interpretasi',
    judul: 'Indeks/skor',
    pattern:
      'Nilai [nama_indikator] yang lebih tinggi menunjukkan [kondisi/kapasitas/kinerja] [subjek] yang lebih [baik/tinggi].',
    slot: [
      { key: 'nama', label: 'Nama indikator', otomatis: 'nama' },
      { key: 'konstruk', label: 'Kondisi/kapasitas/kinerja' },
      { key: 'subjek', label: 'Subjek' },
      { key: 'arah', label: 'Arah (baik/tinggi)' },
    ],
    catatan: 'Tidak semua indeks memiliki arah positif; sesuaikan dengan karakteristik indikator.',
  }),
  buatTemplate({
    id: 'MSIND-INT-004',
    field: 'interpretasi',
    judul: 'Rentang dan kategori',
    pattern:
      'Nilai [nama_indikator] berada pada rentang [nilai minimum]–[nilai maksimum], dengan kategori [kategori/klasifikasi] sebagai berikut: [rincian kategori].',
    slot: [
      { key: 'nama', label: 'Nama indikator', otomatis: 'nama' },
      { key: 'minimum', label: 'Nilai minimum' },
      { key: 'maksimum', label: 'Nilai maksimum' },
      { key: 'kategori', label: 'Nama kategori/klasifikasi' },
      { key: 'rincian', label: 'Rincian kategori' },
    ],
    catatan: 'Angka dan label kategori harus sesuai dengan pedoman indikator terkait.',
  }),
  buatTemplate({
    id: 'MSIND-INT-005',
    field: 'interpretasi',
    judul: 'Tingkat/intensitas fenomena',
    pattern:
      'Semakin tinggi nilai [nama_indikator], semakin tinggi [fenomena/komponen] yang diukur oleh indikator tersebut.',
    slot: [
      { key: 'nama', label: 'Nama indikator', otomatis: 'nama' },
      { key: 'fenomena', label: 'Fenomena/komponen yang diukur' },
    ],
    catatan: 'Kenaikan fenomena tidak otomatis berarti kondisi lebih baik; gunakan bahasa netral.',
  }),
  buatTemplate({
    id: 'MSIND-INT-006',
    field: 'interpretasi',
    judul: 'Kinerja/capaian',
    pattern:
      'Semakin tinggi [nilai/persentase] [nama_indikator], semakin baik [kinerja/tingkat pencapaian] [instansi/objek] dalam [tujuan/fungsi yang diukur].',
    slot: [
      { key: 'bentuk', label: 'Bentuk nilai (nilai/persentase)' },
      { key: 'nama', label: 'Nama indikator', otomatis: 'nama' },
      { key: 'kinerja', label: 'Kinerja/tingkat pencapaian' },
      { key: 'instansi', label: 'Instansi/objek' },
      { key: 'tujuan', label: 'Tujuan/fungsi yang diukur' },
    ],
    catatan: 'Hindari menyimpulkan efektivitas/keberhasilan jika indikator hanya mengukur output.',
  }),

  // ---- Metode/Rumus Penghitungan -----------------------------------------
  buatTemplate({
    id: 'MSIND-MET-001',
    field: 'metodeRumus',
    judul: 'Rasio/persentase',
    pattern: '[Jumlah pembilang] dibagi [jumlah penyebut], kemudian dikalikan [faktor pengali]%.',
    slot: [
      { key: 'pembilang', label: 'Jumlah pembilang' },
      { key: 'penyebut', label: 'Jumlah penyebut' },
      { key: 'pengali', label: 'Faktor pengali' },
    ],
    catatan: 'Pastikan pembilang dan penyebut sesuai definisi; faktor pengali tidak selalu 100.',
  }),
  buatTemplate({
    id: 'MSIND-MET-002',
    field: 'metodeRumus',
    judul: 'Persentase cakupan',
    pattern:
      '[Jumlah/total komponen yang memenuhi kriteria] dibagi [jumlah/total populasi atau objek yang menjadi dasar penghitungan], dikali 100%.',
    slot: [
      { key: 'komponen', label: 'Komponen yang memenuhi kriteria' },
      { key: 'populasi', label: 'Populasi/objek dasar' },
    ],
    catatan: 'Tentukan unit analisis dan periode pengukuran dengan jelas.',
  }),
  buatTemplate({
    id: 'MSIND-MET-003',
    field: 'metodeRumus',
    judul: 'Penilaian/agregasi komponen',
    pattern:
      'Nilai [nama indikator] dihitung berdasarkan [komponen/variabel penilaian] sesuai [pedoman/metode/sumber penilaian].',
    slot: [
      { key: 'nama', label: 'Nama indikator', otomatis: 'nama' },
      { key: 'komponen', label: 'Komponen/variabel penilaian' },
      { key: 'pedoman', label: 'Pedoman/metode/sumber penilaian' },
    ],
    catatan: 'Perlu mencantumkan pedoman atau metode yang benar-benar digunakan.',
  }),
]

/** Daftar pola untuk satu kolom ('definisi' | 'interpretasi' | 'metodeRumus'). */
export function polaIndikator(kolom) {
  return TEMPLATE_INDIKATOR.filter((t) => t.field === kolom)
}

/**
 * Susun kalimat utuh dari pola + nilai slot.
 * Slot kosong ditandai [label] agar terlihat apa yang belum diisi.
 */
export function susunTeks(template, nilaiSlot) {
  return template.teks.replace(/\{([^}]+)\}/g, (_, kunci) => {
    const isi = (nilaiSlot[kunci] || '').trim()
    if (isi) return isi
    const slot = template.slot.find((s) => s.key === kunci)
    return `[${slot ? slot.label : kunci}]`
  })
}

/** Nilai awal slot: slot ber-sumber otomatis diisi dari konteks baris. */
export function slotAwal(template, konteks) {
  const hasil = {}
  for (const slot of template.slot) {
    hasil[slot.key] = slot.otomatis ? nilaiOtomatis(slot.otomatis, konteks) : ''
  }
  return hasil
}

/** True bila semua slot sudah terisi sehingga tombol "Pakai kalimat ini" berguna. */
export function teksLengkap(template, nilaiSlot) {
  return template.slot.every((slot) => (nilaiSlot[slot.key] || '').trim() !== '')
}
