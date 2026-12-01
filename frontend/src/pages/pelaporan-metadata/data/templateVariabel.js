// Pola redaksi untuk dua kolom naratif MS-Var (Definisi dan Kalimat
// Pertanyaan), diambil dari katalog template pada dokumen panduan MS-Var
// (KB Representasi v1, status "Approved — disetujui pengguna; siap diuji"
// per 10 Nov 2026).
//
// Prinsip:
// - Pola hanya mengusulkan kalimat awal; isian tetap milik pengguna.
// - Slot ber-sumber otomatis (`otomatis: 'nama'`) diisi dari nama variabel
//   pada Blok 3 MS-Keg; selebihnya dikosongkan.
// - `catatan` diambil dari catatan penelaah panduan, ditampilkan apa adanya.
//   Untuk MS-Var, catatan penelaah menegaskan korpus MS-Var belum dikurasi —
//   jangan tampilkan pola ini sebagai sesuatu yang tervalidasi.
// - Bentuk data & helper sengaja disamakan dengan `templateIndikator.js`
//   supaya satu komponen bantuan bisa dipakai untuk kedua editor.

/** Ambil nilai slot otomatis dari konteks baris variabel. */
function nilaiOtomatis(kunci, konteks) {
  if (kunci === 'nama') return (konteks?.nama || '').trim()
  return ''
}

/** Ubah `[label]` gaya lama pada pola menjadi `{key}` (pola sekarang ditulis
 * langsung dengan `{key}`; fungsi ini hanya jaring pengaman). */
function buatTemplate({ id, field, judul, pattern, slot, catatan }) {
  const teks = pattern.replace(/\[([^\]]+)\]/g, (_, label) => {
    const cocok = slot.find((s) => s.label.toLowerCase() === label.toLowerCase())
    return `{${cocok ? cocok.key : label}}`
  })
  return { id, field, judul, teks, slot, catatan }
}

export const TEMPLATE_VARIABEL = [
  // ---- Definisi -----------------------------------------------------------
  buatTemplate({
    id: 'MSVAR-DEF-001',
    field: 'definisi',
    judul: 'Definisi konseptual',
    pattern:
      '{nama} adalah {konsep} yang digunakan untuk menggambarkan {objek}.',
    slot: [
      { key: 'nama', label: 'Nama variabel', otomatis: 'nama' },
      { key: 'konsep', label: 'Pengertian/konsep variabel' },
      { key: 'objek', label: 'Karakteristik/objek yang diamati' },
    ],
    catatan:
      'Formulir MS-Var lama belum dikurasi; pakai sebagai pola redaksi, lalu sesuaikan dengan konsep variabel Anda.',
  }),
  buatTemplate({
    id: 'MSVAR-DEF-002',
    field: 'definisi',
    judul: 'Jumlah objek/unit',
    pattern: '{nama} adalah jumlah {objek} yang {kriteria} di {wilayah} pada {periode}.',
    slot: [
      { key: 'nama', label: 'Nama variabel', otomatis: 'nama' },
      { key: 'objek', label: 'Objek/unit' },
      { key: 'kriteria', label: 'Kriteria/status' },
      { key: 'wilayah', label: 'Wilayah' },
      { key: 'periode', label: 'Periode' },
    ],
    catatan:
      'Pastikan status kepemilikan/penyelenggara dan cakupan wilayah dinyatakan tepat.',
  }),
  buatTemplate({
    id: 'MSVAR-DEF-003',
    field: 'definisi',
    judul: 'Batasan operasional',
    pattern: '{nama} adalah {batasan}, yang dihitung berdasarkan {acuan}.',
    slot: [
      { key: 'nama', label: 'Nama variabel', otomatis: 'nama' },
      { key: 'batasan', label: 'Ukuran/batasan operasional' },
      { key: 'acuan', label: 'Acuan/periode/cara penentuan' },
    ],
    catatan: 'Definisi operasional perlu konsisten dengan instrumen dan pedoman sumber.',
  }),

  // ---- Kalimat Pertanyaan -------------------------------------------------
  buatTemplate({
    id: 'MSVAR-Q-001',
    field: 'kalimatPertanyaan',
    judul: 'Pertanyaan kuantitatif',
    pattern: 'Berapa jumlah {objek} di {wilayah} pada {periode}?',
    slot: [
      { key: 'objek', label: 'Objek/unit' },
      { key: 'wilayah', label: 'Wilayah' },
      { key: 'periode', label: 'Periode' },
    ],
    catatan: 'Pastikan objek yang ditanyakan sama dengan definisi variabel.',
  }),
  buatTemplate({
    id: 'MSVAR-Q-002',
    field: 'kalimatPertanyaan',
    judul: 'Pertanyaan ya/tidak',
    pattern: 'Apakah {subjek} {kondisi} di {wilayah}?',
    slot: [
      { key: 'subjek', label: 'Subjek/objek' },
      { key: 'kondisi', label: 'Kondisi/kriteria' },
      { key: 'wilayah', label: 'Wilayah/periode' },
    ],
    catatan: 'Pilihan jawaban dan kriteria harus jelas serta tidak ambigu.',
  }),
  buatTemplate({
    id: 'MSVAR-Q-003',
    field: 'kalimatPertanyaan',
    judul: 'Pertanyaan kategori',
    pattern: 'Apa {kategori} {subjek} yang {konteks}?',
    slot: [
      { key: 'kategori', label: 'Kategori/karakteristik' },
      { key: 'subjek', label: 'Subjek/objek' },
      { key: 'konteks', label: 'Konteks/batasan' },
    ],
    catatan: 'Pastikan bentuk pertanyaan cocok dengan jenis jawaban yang diharapkan.',
  }),
]

/** Daftar pola untuk satu kolom ('definisi' | 'kalimatPertanyaan'). */
export function polaVariabel(kolom) {
  return TEMPLATE_VARIABEL.filter((t) => t.field === kolom)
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
