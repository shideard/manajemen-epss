import { createContext, useContext } from 'react'

/**
 * Context "mode lihat saja" untuk seluruh isi wizard MS-Keg.
 *
 * Saat true (mis. dibuka oleh VERIFIKATOR, SUPER_ADMIN_BIDANG, atau formulir
 * yang sudah terkunci), semua alat bantu tulis disembunyikan sama sekali:
 * panel Bantu tulis (BantuanNarasi), BantuanKolom, PanelRekomendasi, saran
 * instansi (IsianSaran), SaranPill, dan IstilahTooltip. Alasannya, alat itu
 * hanya berfungsi untuk mengubah isian, sehingga percuma ditampilkan bila
 * tidak bisa dipakai.
 *
 * Nama default sengaja huruf kecil agar tidak dianggap komponen React oleh
 * aturan fast-refresh; penyedianya ada di `BantuanModeProvider.jsx`.
 */
const bantuanModeContext = createContext({ hanyaBaca: false })

export function useBantuanMode() {
  return useContext(bantuanModeContext)
}

export default bantuanModeContext
