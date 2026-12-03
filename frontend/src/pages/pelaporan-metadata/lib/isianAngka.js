// Isian nomor telepon/faksimile hanya menerima digit. Huruf, spasi, tanda
// hubung, dan simbol lain dibuang saat diketik, sama seperti isian jumlah
// petugas di Blok VI. `type="text"` tetap dipakai agar angka 0 di depan nomor
// (mis. kode area "0251") tidak hilang.

export function hanyaDigit(nilai) {
  return String(nilai ?? '').replace(/\D/g, '')
}
