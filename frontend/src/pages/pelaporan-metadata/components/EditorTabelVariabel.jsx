import { useMemo, useState } from 'react'
import { ArrowLeft, Check, Eraser, Save } from 'lucide-react'
import IstilahTooltip from './IstilahTooltip'
import BantuanKolom from './BantuanKolom'
import {
  OPSI_AKSES_UMUM,
  OPSI_TIPE_DATA,
  buatKolomVariabel,
  barisDipakai,
} from '../data/variabelData'
import { polaVariabel, slotAwal, susunTeks, teksLengkap } from '../data/templateVariabel'

// Helper pola redaksi untuk kolom MS-Var, dikirim ke BantuanKolom.
const HELPER_TEMPLATE = { susunTeks, slotAwal, teksLengkap }

// Kolom tambahan yang hanya ditampilkan di editor MS-Var (bukan bagian MS-Keg).
const KOLOM_WAJIB = [
  { key: 'tipeData', label: 'Tipe Data', istilah: 'mv-tipe-data', lebar: 'w-40' },
  { key: 'klasifikasiIsian', label: 'Klasifikasi Isian', istilah: 'mv-klasifikasi-isian', lebar: 'w-56' },
  { key: 'aturanValidasi', label: 'Aturan Validasi', istilah: 'mv-aturan-validasi', lebar: 'w-56' },
  { key: 'kalimatPertanyaan', label: 'Kalimat Pertanyaan', istilah: 'mv-kalimat-pertanyaan', lebar: 'w-64', multiline: true },
  { key: 'referensiPemilihan', label: 'Referensi Pemilihan', istilah: 'mv-referensi-pemilihan', lebar: 'w-48' },
]

// Kolom resmi MS-Var yang tidak wajib diisi. "Ukuran" dan "Satuan" tidak ada di
// sini karena formulir resmi MS-Var memang tidak memuat kedua kolom itu
// (keduanya milik MS-Indikator).
const KOLOM_OPSIONAL = [
  { key: 'alias', label: 'Alias', istilah: 'mv-alias', lebar: 'w-32' },
]

// Label untuk ringkasan status baris di bar atas editor.
function labelStatus(terpakai, lengkap) {
  if (!terpakai) return { teks: 'Belum diisi', kelas: 'bg-grey2-75 text-grey-100 border-grey-50' }
  if (lengkap) return { teks: 'Lengkap', kelas: 'bg-emerald-50 text-emerald-700 border-emerald-300' }
  return { teks: 'Perlu dilengkapi', kelas: 'bg-amber-50 text-amber-700 border-amber-300' }
}

function EditorTabelVariabel({
  identitas,
  daftarVariabel,
  kolomTambahan,
  onUbahKolom,
  onSimpan,
  onBack,
  hanyaBaca = false,
}) {
  // Field yang sudah disentuh, kuncinya `${vId}.${field}`. Pola sama dengan
  // Blok 3: peringatan wajib tidak muncul serentak saat editor baru dibuka.
  const [touched, setTouched] = useState({})
  const [divalidasi, setDivalidasi] = useState(false)

  const petaKolom = useMemo(() => {
    const peta = {}
    kolomTambahan.forEach((k) => {
      peta[k.vId] = k
    })
    return peta
  }, [kolomTambahan])

  // Baris dasar = daftar variabel dari MS-Keg. Variabel yang baru ditambahkan
  // di MS-Keg otomatis muncul karena kolom tambahannya belum ada (kosong).
  const baris = useMemo(
    () =>
      daftarVariabel.map((v, idx) => {
        const kolom = petaKolom[v.id] || buatKolomVariabel(v.id)
        return { nomor: idx + 1, variabel: v, kolom }
      }),
    [daftarVariabel, petaKolom]
  )

  const barisTerpakai = baris.filter((b) => barisDipakai(b.kolom))

  const isiKurang = (kolom) =>
    KOLOM_WAJIB.filter((k) => String(kolom[k.key] ?? '').trim() === '').map((k) => k.key)

  const handleChange = (vId, field, value) => {
    setTouched((prev) => {
      const kunci = `${vId}.${field}`
      return prev[kunci] ? prev : { ...prev, [kunci]: true }
    })
    onUbahKolom(vId, field, value)
  }

  // Tumis nilai baris ini saja. Variabel di MS-Keg tetap utuh; yang terhapus
  // hanya isian tambahan MS-Var untuk baris tersebut.
  const handleKosongkan = (vId) => {
    setTouched((prev) => {
      const copy = { ...prev }
      Object.keys(copy)
        .filter((k) => k.startsWith(`${vId}.`))
        .forEach((k) => delete copy[k])
      return copy
    })
    const kosong = buatKolomVariabel(vId)
    Object.keys(kosong)
      .filter((key) => key !== 'vId')
      .forEach((key) => onUbahKolom(vId, key, ''))
  }

  const jumlahKurang = barisTerpakai.filter((b) => isiKurang(b.kolom).length > 0).length
  const adaVariabel = daftarVariabel.length > 0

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
          <h2 className="text-[22px] font-bold text-grey-300">Metadata Statistik Variabel (MS-Var)</h2>
          <p className="mt-1 text-[13px] text-grey-100">
            Lengkapi karakteristik setiap variabel yang dikumpulkan pada kegiatan ini. Daftar variabel
            diambil dari Blok 3 formulir kegiatan, sehingga variabel baru yang ditambahkan di sana otomatis
            muncul di sini.
          </p>
        </div>
      </div>

      {/* Identitas kegiatan: dibaca dari MS-Keg, tidak dapat diubah di sini. */}
      <div className="rounded-2xl border border-grey-50 bg-white p-7 shadow-xs">
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <dt className="text-[12px] font-medium text-grey-100">Nama Kegiatan</dt>
            <dd className="text-[15px] font-semibold text-grey-300">{identitas.namaKegiatan || '-'}</dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-grey-100">Penyelenggara</dt>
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
            <dt className="text-[12px] font-medium text-grey-100">Kode Kegiatan</dt>
            <dd className="text-[14px] italic text-grey-75">
              Belum tersedia - diisi oleh petugas BPS setelah kegiatan dilaporkan.
            </dd>
          </div>
        </dl>
      </div>

      {/* Editor tabel variabel */}
      <div className="rounded-2xl border border-grey-50 bg-white p-7 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-grey-300">Tabel Variabel</h3>
            <p className="mt-1 text-[12px] text-grey-100">
              Kolom Nama Variabel, Konsep, Definisi, dan Referensi Waktu diisi di Blok 3 formulir kegiatan.
              Kolom lain diisi di sini. Baris baru dianggap terpakai setelah salah satu kolom diisi.
              Alias boleh dikosongkan atau diisi tanda &quot;-&quot;. Kolom Ukuran dan Satuan tidak ada
              di formulir MS-Var; keduanya diisi pada formulir MS-Indikator.
            </p>
          </div>
          {!hanyaBaca && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDivalidasi(true)}
                className="rounded-lg border border-grey-75 bg-white px-3 py-1.5 text-[12px] font-semibold text-grey-300 hover:bg-grey2-75 transition"
              >
                Periksa kelengkapan
              </button>
              <button
                type="button"
                onClick={onSimpan}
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
            {baris.length} variabel
          </span>
          <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
            {barisTerpakai.length - jumlahKurang} lengkap
          </span>
          {divalidasi && jumlahKurang > 0 && (
            <span className="font-semibold text-amber-700">
              {jumlahKurang} variabel masih perlu dilengkapi.
            </span>
          )}
          {divalidasi && jumlahKurang === 0 && barisTerpakai.length > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
              <Check size={13} />
              Semua variabel yang diisi sudah lengkap.
            </span>
          )}
        </div>

        {!adaVariabel ? (
          <div className="mt-4 rounded-xl border border-dashed border-grey-75 bg-grey2-75/40 p-6 text-center text-[13px] text-grey-100">
            Belum ada variabel pada kegiatan ini. Tambahkan variabel di Blok 3 formulir kegiatan
            terlebih dahulu; baris akan otomatis muncul di sini.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-grey-50">
            <table className="text-left text-[13px]">
              <thead className="bg-grey2-75 text-grey-300 font-semibold border-b border-grey-50">
                <tr>
                  <th className="py-2.5 px-3 w-12 text-center">No</th>
                  <th className="py-2.5 px-3 min-w-[180px]">Nama Variabel</th>
                  <th className="py-2.5 px-3 min-w-[160px]">Konsep</th>
                  <th className="py-2.5 px-3 min-w-[180px]">Definisi</th>
                  <th className="py-2.5 px-3 min-w-[140px]">Referensi Waktu</th>
                  {KOLOM_OPSIONAL.map((kolom) => (
                    <th key={kolom.key} className={`py-2.5 px-3 ${kolom.lebar}`}>
                      <span className="inline-flex items-center gap-1">
                        {kolom.label}
                        {kolom.istilah && <IstilahTooltip id={kolom.istilah} />}
                      </span>
                    </th>
                  ))}
                  {KOLOM_WAJIB.map((kolom) => (
                    <th key={kolom.key} className={`py-2.5 px-3 ${kolom.lebar}`}>
                      <span className="inline-flex items-center gap-1">
                        {kolom.label}
                        <span className="text-red-500">*</span>
                        <IstilahTooltip id={kolom.istilah} />
                      </span>
                    </th>
                  ))}
                  <th className="py-2.5 px-3 w-40">
                    <span className="inline-flex items-center gap-1">
                      Akses Umum <IstilahTooltip id="mv-akses-umum" align="right" />
                    </span>
                  </th>
                  <th className="py-2.5 px-3 w-24">Status</th>
                  {!hanyaBaca && <th className="py-2.5 px-3 w-16 text-center">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-grey-50">
                {baris.map(({ nomor, variabel, kolom }) => {
                  const terpakai = barisDipakai(kolom)
                  const kurang = isiKurang(kolom)
                  const status = labelStatus(terpakai, kurang.length === 0)

                  const inputKelas = (key) => {
                    const wajibKurang =
                      (Boolean(touched[`${variabel.id}.${key}`]) || divalidasi) &&
                      kurang.includes(key)
                    return `w-full rounded-lg border px-2 py-1.5 text-[13px] text-grey-300 outline-none ${
                      wajibKurang ? 'border-red-400' : 'border-grey-75/50 focus:border-grey-300'
                    }`
                  }

                  return (
                    <tr key={variabel.id} className="hover:bg-grey2-75/40 align-top">
                      <td className="py-2 px-3 text-center font-medium text-grey-100">{nomor}</td>
                      {/* Kolom dari MS-Keg: hanya baca. */}
                      <td className="py-2 px-3">
                        <span className="font-medium text-grey-300">
                          {variabel.nama?.trim() || <span className="italic text-grey-75">(belum diisi di Blok 3)</span>}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-grey-200">{variabel.konsep?.trim() || '-'}</td>
                      <td className="py-2 px-3 text-grey-200">{variabel.definisi?.trim() || '-'}</td>
                      <td className="py-2 px-3 text-grey-200">{variabel.referensiWaktu?.trim() || '-'}</td>

                      {/* Kolom tambahan MS-Var. */}
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          placeholder='mis. "-" atau B1R12'
                          aria-label={`Alias variabel nomor ${nomor}`}
                          value={kolom.alias}
                          onChange={(e) => handleChange(variabel.id, 'alias', e.target.value)}
                          disabled={hanyaBaca}
                          className={`${inputKelas('alias')} disabled:bg-grey2-75/50 disabled:text-grey-200`}
                        />
                      </td>

                      <td className="py-2 px-3">
                        <select
                          aria-label={`Tipe data variabel nomor ${nomor}`}
                          value={kolom.tipeData}
                          onChange={(e) => handleChange(variabel.id, 'tipeData', e.target.value)}
                          disabled={hanyaBaca}
                          className={`${inputKelas('tipeData')} bg-white disabled:bg-grey2-75/50 disabled:text-grey-200`}
                        >
                          <option value="">Pilih tipe</option>
                          {OPSI_TIPE_DATA.map((opsi) => (
                            <option key={opsi} value={opsi}>
                              {opsi}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <textarea
                          rows={2}
                          placeholder="Daftar kode/domain nilai"
                          aria-label={`Klasifikasi isian variabel nomor ${nomor}`}
                          value={kolom.klasifikasiIsian}
                          onChange={(e) => handleChange(variabel.id, 'klasifikasiIsian', e.target.value)}
                          disabled={hanyaBaca}
                          className={`${inputKelas('klasifikasiIsian')} disabled:bg-grey2-75/50 disabled:text-grey-200`}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <textarea
                          rows={2}
                          placeholder="Syarat isian atau batas nilai"
                          aria-label={`Aturan validasi variabel nomor ${nomor}`}
                          value={kolom.aturanValidasi}
                          onChange={(e) => handleChange(variabel.id, 'aturanValidasi', e.target.value)}
                          disabled={hanyaBaca}
                          className={`${inputKelas('aturanValidasi')} disabled:bg-grey2-75/50 disabled:text-grey-200`}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <textarea
                          rows={2}
                          placeholder="Pertanyaan pada instrumen"
                          aria-label={`Kalimat pertanyaan variabel nomor ${nomor}`}
                          value={kolom.kalimatPertanyaan}
                          onChange={(e) => handleChange(variabel.id, 'kalimatPertanyaan', e.target.value)}
                          disabled={hanyaBaca}
                          className={`${inputKelas('kalimatPertanyaan')} disabled:bg-grey2-75/50 disabled:text-grey-200`}
                        />
                        {!hanyaBaca && (
                          <BantuanKolom
                            label="Kalimat Pertanyaan"
                            daftarPola={polaVariabel('kalimatPertanyaan')}
                            konteks={{ nama: variabel.nama }}
                            nilai={kolom.kalimatPertanyaan}
                            onGanti={(teks) =>
                              handleChange(variabel.id, 'kalimatPertanyaan', teks)
                            }
                            helper={HELPER_TEMPLATE}
                          />
                        )}
                      </td>
                      <td className="py-2 px-3">
                        <textarea
                          rows={2}
                          placeholder="Sumber rujukan"
                          aria-label={`Referensi pemilihan variabel nomor ${nomor}`}
                          value={kolom.referensiPemilihan}
                          onChange={(e) => handleChange(variabel.id, 'referensiPemilihan', e.target.value)}
                          disabled={hanyaBaca}
                          className={`${inputKelas('referensiPemilihan')} disabled:bg-grey2-75/50 disabled:text-grey-200`}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <select
                          aria-label={`Akses umum variabel nomor ${nomor}`}
                          value={kolom.aksesUmum}
                          onChange={(e) => handleChange(variabel.id, 'aksesUmum', e.target.value)}
                          disabled={hanyaBaca}
                          className={`${inputKelas('aksesUmum')} bg-white disabled:bg-grey2-75/50 disabled:text-grey-200`}
                        >
                          <option value="">Pilih</option>
                          {OPSI_AKSES_UMUM.map((opsi) => (
                            <option key={opsi.nilai} value={opsi.nilai}>
                              {opsi.label}
                            </option>
                          ))}
                        </select>
                      </td>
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
                            onClick={() => handleKosongkan(variabel.id)}
                            disabled={!terpakai}
                            aria-label={`Kosongkan isian MS-Var variabel nomor ${nomor}`}
                            title="Kosongkan isian MS-Var untuk baris ini (variabel di Blok 3 tidak terhapus)"
                            className="inline-flex items-center justify-center rounded-lg border border-grey-75/60 px-2 py-1 text-grey-100 hover:border-grey-300 hover:text-grey-300 disabled:opacity-40 disabled:hover:border-grey-75/60 disabled:hover:text-grey-100 transition"
                          >
                            <Eraser size={14} />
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
            Menambah atau menghapus variabel dilakukan di Blok 3 formulir kegiatan agar MS-Keg dan MS-Var
            tetap konsisten.
          </p>
          {!hanyaBaca && (
            <button
              type="button"
              onClick={() => {
                setDivalidasi(true)
                onSimpan(jumlahKurang === 0)
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-grey-300 px-5 py-2.5 text-[13px] font-bold text-lime-300 hover:bg-grey-500 transition"
            >
              <Save size={15} />
              Simpan Data Variabel
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default EditorTabelVariabel
