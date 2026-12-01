// Data modul MS-Var (Metadata Statistik - Variabel).
//
// Opsi A: editor MS-Var TIDAK menyimpan salinan baris variabel. Baris dasar
// tetap bersumber dari `blok3.variabel` pada MS-Keg, sehingga variabel baru
// yang ditambahkan di MS-Keg otomatis muncul di sini. Yang disimpan terpisah
// hanyalah KOLOM TAMBAHAN khas MS-Var, di-join per `vId` (id variabel di Blok 3).
//
// Kolom v1 seperti `nEfektif`, `ciBawah`, dan `pangsaTerbobot` sengaja tidak
// ada di sini: versi tersebut berasal dari tabel saran lama dan tidak menjadi
// bagian formulir MS-Var resmi.
//
// Penyimpanan baris ada di server (tabel `metadata_variabel`); modul ini hanya
// menyediakan kerangka baris, opsi formulir, dan aturan "baris dipakai".

// Pilihan kolom "Tipe Data" mengikuti kebiasaan formulir MS-Var. Isinya sengaja
// memakai istilah yang dipahami operator OPD (bukan tipe data bahasa
// pemrograman), lalu diringkas dalam definisi kamus istilah.
export const OPSI_TIPE_DATA = ['Numerik', 'Numerik/kategori', 'Kategorik', 'Teks']

// Kolom "Akses umum" pada formulir: 1 = Ya, 2 = Tidak.
export const OPSI_AKSES_UMUM = [
  { nilai: '1', label: 'Ya' },
  { nilai: '2', label: 'Tidak' },
]

// Kerangka kolom tambahan untuk satu variabel. `vId` merujuk id baris di
// `blok3.variabel` MS-Keg. Alias boleh diisi "-" sehingga tidak wajib; kolom
// lainnya wajib bila baris variabel benar-benar dipakai. Ukuran & Satuan tidak
// ada di sini karena formulir resmi MS-Var tidak memuatnya (milik MS-Ind).
export function buatKolomVariabel(vId, tambahan = {}) {
  return {
    vId,
    alias: '',
    tipeData: '',
    klasifikasiIsian: '',
    aturanValidasi: '',
    kalimatPertanyaan: '',
    aksesUmum: '',
    referensiPemilihan: '',
    ...tambahan,
  }
}

// Baris dianggap "dipakai" bila pengguna mengisi minimal satu kolom tambahan.
// Baris yang belum disentuh sama sekali tidak ikut divalidasi, sehingga
// variabel MS-Keg yang memang tidak relevan untuk MS-Var bisa dibiarkan kosong.
export function barisDipakai(kolom) {
  if (!kolom) return false
  const isi = { ...kolom }
  delete isi.vId
  return Object.values(isi).some((nilai) => String(nilai ?? '').trim() !== '')
}
