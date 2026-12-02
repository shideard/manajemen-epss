import { useMemo, useState } from 'react'
import { ArrowLeft, Check, Plus, Save, Trash2, X } from 'lucide-react'
import IstilahTooltip from './IstilahTooltip'
import BantuanKolom from './BantuanKolom'
import {
  OPSI_AKSES_UMUM,
  OPSI_KOMPOSIT,
  OPSI_LEVEL_ESTIMASI,
  barisDipakai,
  indikatorKomposit,
} from '../data/indikatorData'
import { polaIndikator, slotAwal, susunTeks, teksLengkap } from '../data/templateIndikator'
import { CONTOH_INDIKATOR } from '../data/contohIndikator'

// Helper pola redaksi untuk kolom MS-Ind. Dikirim ke BantuanKolom supaya
// modul data tetap murni (tanpa impor React).
const HELPER_TEMPLATE = { susunTeks, slotAwal, teksLengkap }

// Kolom yang punya pola redaksi dari katalog panduan.
const KOLOM_BANTUAN = { definisi: 'Definisi', interpretasi: 'Interpretasi', metodeRumus: 'Metode/Rumus Penghitungan' }

// Kolom yang punya contoh korpus berstatus "Layak".
const KOLOM_CONTOH = {
  definisi:
    'Contoh dari formulir MS-Indikator lama yang lolos kurasi. Yang dinilai layak umumnya hanya nama indikator, bukan kalimat definisi utuh.',
  interpretasi:
    'Contoh dari formulir MS-Indikator lama yang lolos kurasi. Kebanyakan masih berupa nama indikator, bukan uraian makna — ubah sendiri sesuai kegiatannya.',
}

// Definisi kolom tabel MS-Ind. Urutan di sini = urutan kolom (2)-(17) pada
// formulir; kolom (1) nomor urut dirakit otomatis.
// `pembangun: true` menandai kolom (11)-(15) yang hanya wajib bila indikator
// komposit (kolom 10 berkode 1).
const KOLOM = [
  { key: 'nama', label: 'Nama Indikator', istilah: 'mi-nama-indikator', lebar: 220, wajib: true },
  { key: 'konsep', label: 'Konsep', istilah: 'mi-konsep', lebar: 180, wajib: true },
  { key: 'definisi', label: 'Definisi', istilah: 'mi-definisi', lebar: 200, wajib: true, panjang: true },
  { key: 'interpretasi', label: 'Interpretasi', istilah: 'mi-interpretasi', lebar: 180, wajib: true, panjang: true },
  { key: 'metodeRumus', label: 'Metode/Rumus Penghitungan', istilah: 'mi-metode-rumus', lebar: 180, wajib: true, panjang: true },
  { key: 'ukuran', label: 'Ukuran', istilah: 'mi-ukuran', lebar: 120, wajib: true },
  { key: 'satuan', label: 'Satuan', istilah: 'mi-satuan', lebar: 110, wajib: true },
  { key: 'klasifikasi', label: 'Klasifikasi', istilah: 'mi-klasifikasi', lebar: 170, wajib: true, panjang: true },
  {
    key: 'indikatorKomposit',
    label: 'Indikator Komposit',
    istilah: 'mi-komposit',
    lebar: 150,
    wajib: true,
    pilih: OPSI_KOMPOSIT,
  },
  {
    key: 'publikasiPembangun',
    label: 'Publikasi Ketersediaan Indikator Pembangun',
    istilah: 'mi-publikasi-pembangun',
    lebar: 200,
    pembangun: true,
    panjang: true,
  },
  { key: 'namaIndikatorPembangun', label: 'Nama Indikator Pembangun', istilah: 'mi-nama-indikator-pembangun', lebar: 180, pembangun: true },
  { key: 'kegiatanPenghasil', label: 'Kegiatan Penghasil Variabel Pembangun', istilah: 'mi-kegiatan-penghasil', lebar: 190, pembangun: true },
  {
    key: 'kodeKegiatanPenghasil',
    label: 'Kode Kegiatan Penghasil Variabel Pembangun',
    istilah: 'mi-kode-kegiatan-penghasil',
    lebar: 170,
    pembangun: true,
  },
  { key: 'namaVariabelPembangun', label: 'Nama Variabel Pembangun', istilah: 'mi-nama-variabel-pembangun', lebar: 170, pembangun: true },
  {
    key: 'levelEstimasi',
    label: 'Level Estimasi',
    istilah: 'mi-level-estimasi',
    lebar: 140,
    wajib: true,
    pilih: OPSI_LEVEL_ESTIMASI.map((nilai) => ({ nilai, label: nilai })),
  },
  {
    key: 'aksesUmum',
    label: 'Dapat Diakses Umum',
    istilah: 'mi-akses-umum',
    lebar: 140,
    wajib: true,
    pilih: OPSI_AKSES_UMUM,
  },
]

function labelStatus(terpakai, lengkap) {
  if (!terpakai) return { teks: 'Belum diisi', kelas: 'bg-grey2-75 text-grey-100 border-grey-50' }
  if (lengkap) return { teks: 'Lengkap', kelas: 'bg-emerald-50 text-emerald-700 border-emerald-300' }
  return { teks: 'Perlu dilengkapi', kelas: 'bg-amber-50 text-amber-700 border-amber-300' }
}

function EditorTabelIndikator({
  identitas,
  kodeKegiatan,
  baris,
  onUbahKodeKegiatan,
  onTambah,
  onUbahBaris,
  onHapus,
  onSimpan,
  onBack,
  hanyaBaca = false,
}) {
  const [touched, setTouched] = useState({})
  const [divalidasi, setDivalidasi] = useState(false)
  const [hapusTarget, setHapusTarget] = useState(null)

  // Kolom yang wajib untuk sebuah baris: kolom wajib umum + kolom pembangun
  // bila indikatornya komposit.
  const kolomWajib = (indikator) => {
    const wajib = KOLOM.filter((k) => k.wajib).map((k) => k.key)
    if (indikatorKomposit(indikator)) {
      KOLOM.filter((k) => k.pembangun).forEach((k) => wajib.push(k.key))
    }
    return wajib
  }

  const isiKurang = (indikator) =>
    kolomWajib(indikator).filter((key) => String(indikator[key] ?? '').trim() === '')

  const barisTerpakai = useMemo(() => baris.filter((b) => barisDipakai(b)), [baris])
  const jumlahKurang = barisTerpakai.filter((b) => isiKurang(b).length > 0).length

  const handleChange = (id, field, value) => {
    setTouched((prev) => {
      const kunci = `${id}.${field}`
      return prev[kunci] ? prev : { ...prev, [kunci]: true }
    })
    onUbahBaris(id, field, value)
  }

  const handleSimpan = () => {
    setDivalidasi(true)
    if (jumlahKurang > 0) return
    onSimpan()
  }

  const konfirmasiHapus = () => {
    if (!hapusTarget) return
    onHapus(hapusTarget.id)
    setHapusTarget(null)
  }

  // Satu sel. Jenis input ditentukan oleh definisi kolom.
  const renderSel = (indikator, kolom, nomor) => {
    const kurang = isiKurang(indikator).includes(kolom.key)
    const tampilSalah = (Boolean(touched[`${indikator.id}.${kolom.key}`]) || divalidasi) && kurang
    const kelas = `w-full rounded-lg border px-2 py-1.5 text-[13px] text-grey-300 outline-none ${
      tampilSalah ? 'border-red-400' : 'border-grey-75/50 focus:border-grey-300'
    }`
    const aria = `${kolom.label} indikator nomor ${nomor}`
    // Kolom (11)-(15) dinonaktifkan bila indikator bukan komposit.
    const nonaktif = kolom.pembangun && !indikatorKomposit(indikator)

    if (nonaktif) {
      return (
        <span className="block px-1 py-1.5 text-[12px] italic text-grey-75">
          Tidak diisi karena kolom (10) berkode 2
        </span>
      )
    }

    if (kolom.pilih) {
      return (
        <select
          aria-label={aria}
          value={indikator[kolom.key]}
          onChange={(e) => handleChange(indikator.id, kolom.key, e.target.value)}
          disabled={hanyaBaca}
          className={`${kelas} bg-white disabled:bg-grey2-75/50 disabled:text-grey-200`}
        >
          <option value="">Pilih</option>
          {kolom.pilih.map((opsi) => (
            <option key={opsi.nilai} value={opsi.nilai}>
              {opsi.label}
            </option>
          ))}
        </select>
      )
    }

    if (kolom.panjang) {
      const tombolBantuan = KOLOM_BANTUAN[kolom.key]
      return (
        <>
          <textarea
            rows={2}
            aria-label={aria}
            value={indikator[kolom.key]}
            onChange={(e) => handleChange(indikator.id, kolom.key, e.target.value)}
            disabled={hanyaBaca}
            className={`${kelas} disabled:bg-grey2-75/50 disabled:text-grey-200`}
          />
          {tombolBantuan && !hanyaBaca && (
            <BantuanKolom
              label={tombolBantuan}
              daftarPola={polaIndikator(kolom.key)}
              daftarContoh={CONTOH_INDIKATOR[kolom.key] || []}
              catatanContoh={KOLOM_CONTOH[kolom.key] || ''}
              konteks={{
                nama: indikator.nama,
                ukuran: indikator.ukuran,
                satuan: indikator.satuan,
              }}
              nilai={indikator[kolom.key]}
              onGanti={(teks) => handleChange(indikator.id, kolom.key, teks)}
              helper={HELPER_TEMPLATE}
            />
          )}
        </>
      )
    }

    return (
      <input
        type="text"
        aria-label={aria}
        value={indikator[kolom.key]}
        onChange={(e) => handleChange(indikator.id, kolom.key, e.target.value)}
        disabled={hanyaBaca}
        className={`${kelas} disabled:bg-grey2-75/50 disabled:text-grey-200`}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex w-fit items-center gap-1.5 text-[13px] font-semibold text-grey-100 hover:text-grey-300 transition"
        >
          <ArrowLeft size={15} />
          Kembali ke daftar metadata
        </button>
        <div>
          <h2 className="text-[22px] font-bold text-grey-300">Metadata Statistik Indikator (MS-Ind)</h2>
          <p className="mt-1 text-[13px] text-grey-100">
            Tuliskan indikator yang dihasilkan kegiatan ini beserta penjelasannya. Setiap indikator
            diisi pada satu baris. Kolom (11)-(15) hanya diisi bila indikator merupakan indikator
            komposit.
          </p>
        </div>
      </div>

      {/* Identitas kegiatan. Nama & penyelenggara dibaca dari MS-Keg; kode
          kegiatan diisi manual karena diberikan BPS setelah pelaporan. */}
      <div className="rounded-2xl border border-grey-50 bg-white p-7 shadow-xs">
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <dt className="text-[12px] font-medium text-grey-100">Nama Kegiatan</dt>
            <dd className="text-[15px] font-semibold text-grey-300">{identitas.namaKegiatan || '-'}</dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-grey-100">
              <span className="inline-flex items-center gap-1">
                Penyelenggara
              </span>
            </dt>
            <dd className="text-[14px] text-grey-300">
              {identitas.penyelenggara || '-'}
              {identitas.unitKerja ? `, ${identitas.unitKerja}` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-grey-100">Cara Pengumpulan Data</dt>
            <dd className="text-[14px] text-grey-300">{identitas.caraPengumpulan || '-'}</dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-grey-100">
              <span className="inline-flex items-center gap-1">
                Kode Kegiatan
                <IstilahTooltip id="mi-kode-kegiatan" />
              </span>
            </dt>
            <dd>
              <input
                type="text"
                aria-label="Kode kegiatan statistik"
                placeholder="Diisi setelah kegiatan dilaporkan ke BPS"
                value={kodeKegiatan}
                onChange={(e) => onUbahKodeKegiatan(e.target.value)}
                disabled={hanyaBaca}
                className="mt-1 w-full max-w-xs rounded-lg border border-grey-75/50 px-2 py-1.5 text-[13px] text-grey-300 outline-none focus:border-grey-300 disabled:bg-grey2-75/50 disabled:text-grey-200"
              />
            </dd>
          </div>
        </dl>
      </div>

      {/* Tabel indikator */}
      <div className="rounded-2xl border border-grey-50 bg-white p-7 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-grey-300">Tabel Indikator</h3>
            <p className="mt-1 text-[12px] text-grey-100">
              Kolom bertanda <span className="text-red-500">*</span> wajib diisi untuk setiap indikator
              yang ditambahkan. Baris tanpa isian sama sekali diabaikan.
            </p>
          </div>
          {!hanyaBaca && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onTambah}
                className="inline-flex items-center gap-1.5 rounded-lg border border-grey-75 bg-white px-3 py-1.5 text-[12px] font-semibold text-grey-300 hover:bg-grey2-75 transition"
              >
                <Plus size={14} />
                Tambah Indikator
              </button>
              <button
                type="button"
                onClick={() => setDivalidasi(true)}
                className="rounded-lg border border-grey-75 bg-white px-3 py-1.5 text-[12px] font-semibold text-grey-300 hover:bg-grey2-75 transition"
              >
                Periksa kelengkapan
              </button>
              <button
                type="button"
                onClick={handleSimpan}
                className="inline-flex items-center gap-1.5 rounded-full bg-grey-300 px-4 py-2 text-[12px] font-bold text-lime-300 hover:bg-grey-500 transition"
              >
                <Save size={14} />
                Simpan
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
          <span className="rounded-full border border-grey-50 bg-grey2-75 px-2.5 py-0.5 font-semibold text-grey-200">
            {baris.length} indikator
          </span>
          <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
            {barisTerpakai.length - jumlahKurang} lengkap
          </span>
          {divalidasi && jumlahKurang > 0 && (
            <span className="font-semibold text-amber-700">
              {jumlahKurang} indikator masih perlu dilengkapi.
            </span>
          )}
          {divalidasi && jumlahKurang === 0 && barisTerpakai.length > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
              <Check size={13} />
              Semua indikator yang diisi sudah lengkap.
            </span>
          )}
        </div>

        {baris.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-grey-75 bg-grey2-75/40 p-6 text-center text-[13px] text-grey-100">
            {hanyaBaca ? (
              <>Belum ada indikator pada kegiatan ini.</>
            ) : (
              <>
                Belum ada indikator pada kegiatan ini. Klik <strong>Tambah Indikator</strong> untuk mulai
                mengisi.
              </>
            )}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-grey-50">
            <table className="text-left text-[13px]">
              <thead className="bg-grey2-75 text-grey-300 font-semibold border-b border-grey-50">
                <tr>
                  <th className="py-2.5 px-3 w-12 text-center">No</th>
                  {KOLOM.map((kolom) => (
                    <th key={kolom.key} className="py-2.5 px-3 align-bottom" style={{ minWidth: kolom.lebar }}>
                      <span className="inline-flex items-start gap-1">
                        <span>
                          {kolom.label}
                          {kolom.wajib && <span className="text-red-500"> *</span>}
                        </span>
                        <IstilahTooltip id={kolom.istilah} />
                      </span>
                    </th>
                  ))}
                  <th className="py-2.5 px-3 w-24">Status</th>
                  {!hanyaBaca && <th className="py-2.5 px-3 w-16 text-center">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-grey-50">
                {baris.map((indikator, idx) => {
                  const nomor = idx + 1
                  const terpakai = barisDipakai(indikator)
                  const status = labelStatus(terpakai, isiKurang(indikator).length === 0)

                  return (
                    <tr key={indikator.id} className="hover:bg-grey2-75/40 align-top">
                      <td className="py-2 px-3 text-center font-medium text-grey-100">{nomor}</td>
                      {KOLOM.map((kolom) => (
                        <td key={kolom.key} className="py-2 px-3">
                          {renderSel(indikator, kolom, nomor)}
                        </td>
                      ))}
                      <td className="py-2 px-3">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${status.kelas}`}
                        >
                          {status.teks}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center">
                        {!hanyaBaca && (
                          <button
                            type="button"
                            onClick={() => setHapusTarget(indikator)}
                            aria-label={`Hapus indikator nomor ${nomor}`}
                            title="Hapus indikator ini"
                            className="inline-flex items-center justify-center rounded-lg border border-grey-75/60 px-2 py-1 text-grey-100 hover:border-red-400 hover:text-red-500 transition"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-grey-50 pt-4">
          <p className="text-[12px] text-grey-75">
            Menghapus indikator berlaku permanen untuk kegiatan ini karena daftar indikator tidak
            berasal dari formulir kegiatan.
          </p>
          {!hanyaBaca && (
            <button
              type="button"
              onClick={handleSimpan}
              className="inline-flex items-center gap-1.5 rounded-full bg-grey-300 px-5 py-2.5 text-[13px] font-bold text-lime-300 hover:bg-grey-500 transition"
            >
              <Save size={15} />
              Simpan Data Indikator
            </button>
          )}
        </div>
      </div>

      {/* Dialog konfirmasi hapus indikator. */}
      {hapusTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-grey-300/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus indikator"
        >
          <div className="w-full max-w-md rounded-2xl border border-grey-50 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-[16px] font-bold text-grey-300">Hapus indikator ini?</h3>
              <button
                type="button"
                onClick={() => setHapusTarget(null)}
                aria-label="Tutup"
                className="shrink-0 text-grey-100 transition hover:text-grey-300"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-2 text-[13px] text-grey-200">
              {hapusTarget.nama?.trim()
                ? `Indikator "${hapusTarget.nama}" akan dihapus.`
                : 'Indikator yang belum diberi nama ini akan dihapus.'}{' '}
              Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHapusTarget(null)}
                className="rounded-lg border border-grey-75 bg-white px-4 py-2 text-[13px] font-semibold text-grey-300 hover:bg-grey2-75 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={konfirmasiHapus}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-4 py-2 text-[13px] font-bold text-white hover:bg-red-600 transition"
              >
                <Trash2 size={14} />
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EditorTabelIndikator
