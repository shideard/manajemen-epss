import { useId, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, ChevronUp, Sparkles, X } from 'lucide-react'
import { kataKunciCocok, peringkatContoh } from '../lib/narasiHelper'
import { useBantuanMode } from './bantuanModeContext'

// Batas jumlah contoh yang ditampilkan sekaligus; sisanya bisa dibuka sendiri.
const BATAS_AWAL_CONTOH = 4
// Panel dibuka tanpa tab terpilih. Sengaja dibedakan dari null (tab contoh).
const BELUM_DIPILIH = Symbol('belum dipilih')

/**
 * Bantuan penulisan satu kolom naratif pada editor tabel MS-Ind dan MS-Var.
 *
 * Prinsip (sama dengan BantuanNarasi / PanelRekomendasi):
 * - Semua isian berstatus SARAN. Teks hanya masuk textarea setelah pengguna
 *   menekan tombol yang jelas, dan tidak pernah menimpa suntingan tanpa izin.
 * - Pola berasal dari katalog panduan (Approved 10 Nov 2026), BUKAN definisi
 *   resmi istilah dan BUKAN jawaban baku. Definisi resmi tetap lewat tooltip
 *   `kamusIstilah.js`.
 * - Hanya nama variabel/indikator yang diisikan otomatis (dari baris yang
 *   sedang disunting); isian lain disediakan pengguna sendiri.
 *
 * Props:
 * - label      : nama kolom untuk teks antarmuka, mis. "Definisi"
 * - daftarPola : hasil polaIndikator / polaVariabel untuk kolom ini
 * - daftarContoh: contoh formulir lama berstatus "Layak" (opsional)
 * - catatanContoh: catatan tampilan untuk tab contoh (opsional)
 * - konteks    : { nama, ukuran, satuan } dari baris yang disunting
 * - nilai      : isi textarea saat ini
 * - onGanti    : (teksBaru) => void — mengganti seluruh isi textarea
 * - helper     : { susunTeks, slotAwal, teksLengkap } dari file data terkait
 */
function BantuanKolom({
  label,
  daftarPola,
  daftarContoh = [],
  catatanContoh = '',
  konteks,
  nilai,
  onGanti,
  helper,
}) {
  const { hanyaBaca } = useBantuanMode()
  const [terbuka, setTerbuka] = useState(false)
  const [polaAktif, setPolaAktif] = useState(BELUM_DIPILIH)
  const [nilaiSlot, setNilaiSlot] = useState({})
  // Dialog konfirmasi muncul bila textarea sudah berisi teks lain.
  const [teksMenunggu, setTeksMenunggu] = useState(null)
  const [pratinjau, setPratinjau] = useState(true)
  const [semuaContoh, setSemuaContoh] = useState(false)
  const wadahRef = useRef(null)
  const idDasar = useId()

  const template = useMemo(
    () => daftarPola.find((p) => p.id === polaAktif) || null,
    [daftarPola, polaAktif],
  )
  const kalimat = template ? helper.susunTeks(template, nilaiSlot) : ''
  const sudahLengkap = template ? helper.teksLengkap(template, nilaiSlot) : false

  // Tab contoh: urutkan contoh formulir lama sesuai nama indikator/variabel
  // yang sedang disunting. `polaAktif === null` = tab contoh yang dipilih;
  // BELUM_DIPILIH = belum ada tab yang dipilih.
  const contohUrut = useMemo(
    () => peringkatContoh(daftarContoh, konteks?.nama),
    [daftarContoh, konteks?.nama],
  )
  const kataCocok = useMemo(
    () => kataKunciCocok(daftarContoh, konteks?.nama),
    [daftarContoh, konteks?.nama],
  )
  const tampilContoh = polaAktif === null && daftarContoh.length > 0
  // Daftar contoh yang dirender: dibatasi bila contohnya banyak.
  const contohTampil = semuaContoh ? contohUrut : contohUrut.slice(0, BATAS_AWAL_CONTOH)
  const sisaContoh = contohUrut.length - contohTampil.length

  function bukaPola(id) {
    if (polaAktif === id) {
      setPolaAktif(BELUM_DIPILIH)
      setPratinjau(true)
      return
    }
    const t = daftarPola.find((p) => p.id === id)
    setNilaiSlot(helper.slotAwal(t, konteks))
    setPolaAktif(id)
    setPratinjau(true)
  }

  /** Kirim teks ke textarea: langsung bila kosong, konfirmasi bila sudah berisi. */
  function ajukanTeks(teks) {
    const isiSekarang = (nilai || '').trim()
    if (isiSekarang === '') {
      onGanti(teks)
      return
    }
    if (isiSekarang !== teks.trim()) setTeksMenunggu(teks)
  }

  // Mode lihat saja: alat bantu tulis disembunyikan karena isian terkunci.
  if (hanyaBaca) return null

  // Tidak ada pola dan tidak ada contoh untuk kolom ini: jangan tampilkan apa pun.
  if (daftarPola.length === 0 && daftarContoh.length === 0) return null

  const labelKecil = label.toLowerCase()

  return (
    <div
      ref={wadahRef}
      className="mt-1.5 rounded-lg border border-lime-300/70 bg-lime-100/30"
    >
      {/* Pememicu — ringkas agar tidak memenuhi sel tabel. */}
      <button
        type="button"
        onClick={() => setTerbuka((prev) => !prev)}
        aria-expanded={terbuka}
        aria-label={`Bantu tulis ${labelKecil}`}
        className="flex w-full items-center justify-between gap-2 px-2 py-1 text-left"
      >
        <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-grey-200">
          <Sparkles size={12} className="shrink-0 text-lime-500" />
          Bantu tulis
        </span>
        {terbuka ? (
          <ChevronUp size={13} className="shrink-0 text-grey-200" />
        ) : (
          <ChevronDown size={13} className="shrink-0 text-grey-200" />
        )}
      </button>

      <AnimatePresence initial={false}>
        {terbuka && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-lime-300/60"
          >
            <div className="px-2.5 py-2">
              <p className="mb-2 text-[11px] leading-snug text-grey-100">
                Nilai awal yang bisa Anda ubah — bukan jawaban otomatis maupun definisi resmi.
              </p>

              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={`Pilih pola ${labelKecil}`}>
                {daftarPola.map((pola) => {
                  const aktif = polaAktif === pola.id
                  return (
                    <button
                      key={pola.id}
                      type="button"
                      role="tab"
                      aria-selected={aktif}
                      onClick={() => bukaPola(pola.id)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        aktif
                          ? 'border-lime-400 bg-lime-300 text-grey-300'
                          : 'border-grey-75 bg-white text-grey-200 hover:border-lime-400 hover:text-grey-300'
                      }`}
                    >
                      {pola.judul}
                    </button>
                  )
                })}
                {daftarContoh.length > 0 && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tampilContoh}
                    onClick={() => setPolaAktif(tampilContoh ? BELUM_DIPILIH : null)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      tampilContoh
                        ? 'border-lime-400 bg-lime-300 text-grey-300'
                        : 'border-grey-75 bg-white text-grey-200 hover:border-lime-400 hover:text-grey-300'
                    }`}
                  >
                    Contoh dari OPD lain ({daftarContoh.length})
                  </button>
                )}
              </div>

              {polaAktif === BELUM_DIPILIH && (
                <p className="mt-2 rounded-lg border border-dashed border-grey-75 bg-white/60 px-2.5 py-2 text-[11px] leading-snug text-grey-100">
                  Pilih pola atau tab contoh di atas untuk melihat isinya.
                </p>
              )}

              {tampilContoh && (
                <div className="mt-2 flex flex-col gap-1.5">
                  {kataCocok.length > 0 && (
                    <p className="text-[11px] text-grey-100">
                      Kata yang mirip dengan indikator Anda:{' '}
                      <span className="font-semibold text-grey-200">{kataCocok.join(', ')}</span>
                    </p>
                  )}
                  <p className="text-[11px] leading-snug text-grey-100">{catatanContoh}</p>
                  {contohTampil.map((contoh) => (
                    <div key={contoh.id} className="rounded-lg border border-grey-50 bg-white p-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[11px] font-semibold text-grey-200">
                          {contoh.opd}
                          {contoh.jumlahOpd > 1 && (
                            <span className="ml-1 font-normal text-grey-100">
                              ({contoh.jumlahOpd} OPD memakai isian serupa)
                            </span>
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={() => ajukanTeks(contoh.teks)}
                          className="shrink-0 rounded-md border border-lime-400 px-2 py-0.5 text-[10.5px] font-bold text-lime-500 transition hover:bg-lime-75"
                          aria-label={`Salin contoh dari ${contoh.opd} ke isian ${labelKecil}`}
                        >
                          Salin
                        </button>
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-grey-300">{contoh.teks}</p>
                    </div>
                  ))}
                  {sisaContoh > 0 && (
                    <button
                      type="button"
                      onClick={() => setSemuaContoh(true)}
                      className="self-start rounded-md border border-grey-75 bg-white px-2.5 py-1 text-[11px] font-semibold text-grey-200 transition hover:text-grey-300"
                    >
                      Tampilkan {sisaContoh} contoh lainnya
                    </button>
                  )}
                </div>
              )}

              {template && (
                <div className="mt-2 rounded-lg border border-grey-50 bg-white p-2.5">
                  <p className="text-[11px] text-grey-100">
                    Isi bagian yang kosong, lalu pakai kalimatnya:
                  </p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {template.slot.map((slot) => (
                      <div key={slot.key}>
                        <label
                          htmlFor={`${idDasar}-${slot.key}`}
                          className="mb-0.5 block text-[11px] font-semibold text-grey-200"
                        >
                          {slot.label}
                          {slot.otomatis && (nilaiSlot[slot.key] || '').trim() !== '' && (
                            <span className="ml-1 font-normal text-lime-500">terisi otomatis</span>
                          )}
                        </label>
                        <input
                          id={`${idDasar}-${slot.key}`}
                          type="text"
                          value={nilaiSlot[slot.key] || ''}
                          onChange={(e) =>
                            setNilaiSlot((prev) => ({ ...prev, [slot.key]: e.target.value }))
                          }
                          className="w-full rounded-md border border-grey-75/60 px-2 py-1 text-[12px] text-grey-300 outline-none transition focus:border-grey-300"
                        />
                      </div>
                    ))}
                  </div>

                  {pratinjau && (
                    <p className="mt-2 rounded-md bg-lime-75 px-2 py-1.5 text-[12px] leading-relaxed text-grey-300">
                      {kalimat}
                    </p>
                  )}

                  <p className="mt-1.5 text-[11px] leading-snug text-grey-100">{template.catatan}</p>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!sudahLengkap}
                      onClick={() => ajukanTeks(kalimat)}
                      className="rounded-md bg-lime-500 px-2.5 py-1 text-[11px] font-bold text-white transition enabled:hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Pakai kalimat ini
                    </button>
                    <button
                      type="button"
                      onClick={() => setPratinjau((prev) => !prev)}
                      className="rounded-md border border-grey-75 bg-white px-2.5 py-1 text-[11px] font-semibold text-grey-200 transition hover:text-grey-300"
                    >
                      {pratinjau ? 'Sembunyikan pratinjau' : 'Tampilkan pratinjau'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Konfirmasi: textarea sudah berisi teks lain. */}
      {teksMenunggu !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Konfirmasi ganti isi ${labelKecil}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-grey-300/40 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-grey-50 bg-white p-5 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[13.5px] font-bold text-grey-300">Ganti isi {label}?</p>
              <button
                type="button"
                onClick={() => setTeksMenunggu(null)}
                aria-label="Tutup dialog"
                className="shrink-0 text-grey-100 transition hover:text-grey-300"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-grey-200">
              Kolom ini sudah berisi teks lain. Pilih apakah teks bantuan di bawah akan
              menggantikannya atau ditambahkan di akhir.
            </p>
            <p className="mt-2 max-h-28 overflow-y-auto rounded-lg bg-lime-75 px-3 py-2 text-[12.5px] leading-relaxed text-grey-300">
              {teksMenunggu}
            </p>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setTeksMenunggu(null)}
                className="rounded-lg border border-grey-75 bg-white px-3 py-1.5 text-[12px] font-semibold text-grey-200 transition hover:text-grey-300"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onGanti(`${(nilai || '').trim()}\n${teksMenunggu}`)
                  setTeksMenunggu(null)
                }}
                className="rounded-lg border border-lime-400 bg-white px-3 py-1.5 text-[12px] font-bold text-lime-500 transition hover:bg-lime-75"
              >
                Tambahkan di akhir
              </button>
              <button
                type="button"
                onClick={() => {
                  onGanti(teksMenunggu)
                  setTeksMenunggu(null)
                }}
                className="rounded-lg bg-lime-500 px-3.5 py-1.5 text-[12px] font-bold text-white transition hover:opacity-90"
              >
                Ganti isi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BantuanKolom
