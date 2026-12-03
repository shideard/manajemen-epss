import { useState, useEffect, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import { flushSync } from 'react-dom'
import DaftarMetadata from './DaftarMetadata'
import FormMetadataWizard from './FormMetadataWizard'
import EditorTabelVariabel from './components/EditorTabelVariabel'
import EditorTabelIndikator from './components/EditorTabelIndikator'
import { BantuanModeProvider } from './components/BantuanModeProvider'
import CetakMetadataLengkap from './components/CetakMetadataLengkap'
import {
  INITIAL_METADATA_FORM,
  STATUS_TERKUNCI,
  normalisasiBlok4,
  normalisasiJadwal,
} from './metadataData'
import { buatKolomVariabel, barisDipakai } from './data/variabelData'
import {
  buatIndikator,
  barisDipakai as indikatorDipakai,
} from './data/indikatorData'
import {
  muatDaftarMetadata,
  putuskanMetadata,
  simpanMetadata,
} from './data/metadataApi'
import { ROLES } from '../../config/menu'
import { PageHeader } from '../../components/ui'
import { toast } from '../../lib/toast'

// Entri daftar menyimpan isian lengkap di `form`. Entri lama tanpa `form`
// (mis. data fitur lain) hanya dipakai ringkasannya.
function ambilSumberForm(submission) {
  return submission.form || submission
}

// Rakit ulang data form dari entri daftar di ATAS kerangka kosong, supaya field
// yang tidak tersimpan tetap kosong, bukan terisi default.
function rakitFormLengkap(submission) {
  const sumber = ambilSumberForm(submission)
  const tanpaForm = { ...sumber }
  delete tanpaForm.form
  const { halamanAwal, blok1, ...sisa } = tanpaForm

  return {
    ...INITIAL_METADATA_FORM,
    ...sisa,
    id: submission.id || sisa.id || '',
    // Status di daftar adalah status pengajuan ("Draft", "Sedang diperiksa",
    // ...) dari server, dipakai wizard untuk mengunci form & menampilkan banner.
    status: submission.status || INITIAL_METADATA_FORM.status,
    catatan_verifikator: submission.catatan_verifikator || '',
    verifikator: submission.verifikator || null,
    diverifikasi_pada: submission.diverifikasi_pada || null,
    // Penanda "dengan rekomendasi" di daftar bukan riwayat penerapan per
    // field, jadi tidak dibawa ke form.
    aiAssisted: undefined,
    halamanAwal: {
      ...INITIAL_METADATA_FORM.halamanAwal,
      ...halamanAwal,
      rekomendasiBps: halamanAwal?.rekomendasiBps ?? '',
      judulKegiatan: halamanAwal?.judulKegiatan ?? submission.judulKegiatan ?? '',
      tahun: halamanAwal?.tahun ?? submission.tahun ?? '',
      caraPengumpulan: halamanAwal?.caraPengumpulan ?? submission.caraPengumpulan ?? '',
      sektorKegiatan: halamanAwal?.sektorKegiatan ?? '',
    },
    blok3: {
      ...INITIAL_METADATA_FORM.blok3,
      ...sisa.blok3,
      jadwal: normalisasiJadwal(sisa.blok3?.jadwal),
    },
    blok4: normalisasiBlok4({
      ...INITIAL_METADATA_FORM.blok4,
      ...sisa.blok4,
    }),
    blok1: {
      ...INITIAL_METADATA_FORM.blok1,
      ...blok1,
      instansiPenyelenggara:
        blok1?.instansiPenyelenggara ??
        submission.instansi ??
        INITIAL_METADATA_FORM.blok1.instansiPenyelenggara,
    },
  }
}

function PelaporanMetadata() {
  const { user } = useOutletContext()
  const isOperator = user?.role === ROLES.OPERATOR

  // Daftar pengajuan dari server. Setiap entri sudah membawa isian wizard
  // (`form`) beserta baris MS-Var (`variabel`) dan MS-Ind (`indikator`), jadi
  // satu permintaan cukup untuk seluruh tampilan.
  const [submissions, setSubmissions] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [galat, setGalat] = useState('')
  const [viewMode, setViewMode] = useState('list') // 'list' | 'wizard' | 'variabel' | 'indikator'
  const [currentEditData, setCurrentEditData] = useState(null)
  // Kegiatan yang sedang dibuka di editor MS-Var. Disimpan lengkap (bentuk
  // daftar, bukan form) karena baris variabelnya dibaca dari Blok 3 MS-Keg.
  const [currentVariabelKegiatan, setCurrentVariabelKegiatan] = useState(null)
  // Kolom tambahan MS-Var untuk kegiatan tersebut, di-join per `vId`.
  const [kolomVariabel, setKolomVariabel] = useState([])

  // Kegiatan & data MS-Ind yang sedang dibuka. Daftar indikator berdiri
  // sendiri (tidak bersumber dari MS-Keg), jadi kode kegiatan ikut disimpan.
  const [currentIndikatorKegiatan, setCurrentIndikatorKegiatan] = useState(null)
  const [kodeKegiatan, setKodeKegiatan] = useState('')
  const [barisIndikator, setBarisIndikator] = useState([])

  // Dokumen cetak gabungan yang sedang disiapkan. Hanya diisi sesaat sebelum
  // window.print(), lalu dikosongkan lagi setelah dialog cetak ditutup.
  const [dokumenCetak, setDokumenCetak] = useState(null)

  // Pemuatan ulang manual (tombol "Coba lagi" & setelah simpan).
  const muatDaftar = async () => {
    setMemuat(true)
    setGalat('')
    try {
      setSubmissions(await muatDaftarMetadata())
    } catch (e) {
      setGalat(e.message || 'Gagal memuat daftar metadata dari server.')
    } finally {
      setMemuat(false)
    }
  }

  // Pemuatan awal. Perubahan state baru terjadi setelah respons server tiba,
  // jadi effect ini tidak memicu render berantai. Hasil yang datang setelah
  // komponen dilepas diabaikan.
  useEffect(() => {
    let aktif = true
    ;(async () => {
      try {
        const data = await muatDaftarMetadata()
        if (aktif) setSubmissions(data)
      } catch (e) {
        if (aktif) {
          setGalat(e.message || 'Gagal memuat daftar metadata dari server.')
        }
      } finally {
        if (aktif) setMemuat(false)
      }
    })()
    return () => {
      aktif = false
    }
  }, [])

  // Peta baris per kegiatan, diturunkan dari daftar agar tidak ada salinan
  // state yang bisa berbeda dengan data server.
  const semuaVariabel = useMemo(
    () => Object.fromEntries(submissions.map((s) => [s.id, s.variabel || []])),
    [submissions]
  )
  const semuaIndikator = useMemo(
    () =>
      Object.fromEntries(
        submissions.map((s) => [
          s.id,
          s.indikator || { kodeKegiatan: '', baris: [] },
        ])
      ),
    [submissions]
  )

  // Jumlah variabel terisi per kegiatan, untuk ditampilkan di daftar.
  const jumlahVariabelTerisi = (kegiatanId) =>
    (semuaVariabel[kegiatanId] || []).filter((k) =>
      Object.entries(k)
        .filter(([key]) => key !== 'vId')
        .some(([, nilai]) => String(nilai ?? '').trim() !== '')
    ).length

  // Jumlah indikator terisi per kegiatan.
  const jumlahIndikatorTerisi = (kegiatanId) =>
    (semuaIndikator[kegiatanId]?.baris || []).filter((b) => indikatorDipakai(b))
      .length

  const handleOpenCreate = () => {
    // Form baru selalu dimulai dari keadaan kosong: tidak ada isian yang
    // dibawa dari draft sebelumnya maupun dari data contoh.
    setCurrentEditData({
      ...INITIAL_METADATA_FORM,
      id: `MSB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
    })
    setViewMode('wizard')
  }

  const handleOpenEdit = (submission) => {
    setCurrentEditData(rakitFormLengkap(submission))
    setViewMode('wizard')
  }

  // Baris variabel MS-Keg untuk kegiatan yang sedang dibuka di editor MS-Var.
  const daftarVariabelKegiatan = currentVariabelKegiatan?.blok3?.variabel ?? []

  const handleOpenVariabel = (submission) => {
    setCurrentVariabelKegiatan({ ...rakitFormLengkap(submission), id: submission.id })
    setKolomVariabel(submission.variabel || [])
    setViewMode('variabel')
  }

  // Satu kolom berubah: gabungkan dengan baris lain untuk kegiatan ini.
  // Perubahan hanya disimpan di state sampai pengguna menekan "Simpan".
  const handleUbahKolomVariabel = (vId, field, value) => {
    setKolomVariabel((prev) => {
      const ada = prev.some((k) => k.vId === vId)
      return ada
        ? prev.map((k) => (k.vId === vId ? { ...k, [field]: value } : k))
        : [...prev, buatKolomVariabel(vId, { [field]: value })]
    })
  }

  const gantiEntri = (entri) => {
    setSubmissions((prev) => {
      const idx = prev.findIndex((s) => s.id === entri.id)
      if (idx === -1) return [entri, ...prev]
      const copy = [...prev]
      copy[idx] = entri
      return copy
    })
  }

  const simpanVariabel = async () => {
    const entri = submissions.find((s) => s.id === currentVariabelKegiatan.id)
    if (!entri) return
    setGalat('')
    try {
      await simpanMetadata({ ...entri, variabel: kolomVariabel })
      await muatDaftar()
      setViewMode('list')
      toast('Data variabel (MS-Var) berhasil disimpan.')
    } catch (e) {
      setGalat(e.message || 'Gagal menyimpan data variabel.')
    }
  }

  const handleOpenIndikator = (submission) => {
    const data = submission.indikator || { kodeKegiatan: '', baris: [] }
    setCurrentIndikatorKegiatan({ ...rakitFormLengkap(submission), id: submission.id })
    setKodeKegiatan(data.kodeKegiatan || '')
    // Kegiatan baru belum punya baris: sediakan satu baris kosong agar bisa
    // langsung diisi tanpa harus klik "Tambah Indikator" dulu.
    setBarisIndikator(data.baris?.length > 0 ? data.baris : [buatIndikator()])
    setViewMode('indikator')
  }

  const handleTambahIndikator = () => {
    setBarisIndikator((prev) => [...prev, buatIndikator()])
  }

  const handleUbahBarisIndikator = (id, field, value) => {
    setBarisIndikator((prev) =>
      prev.map((b) => (b.id === id ? { ...b, [field]: value } : b))
    )
  }

  const handleHapusIndikator = (id) => {
    setBarisIndikator((prev) => prev.filter((b) => b.id !== id))
  }

  const simpanIndikator = async () => {
    const entri = submissions.find((s) => s.id === currentIndikatorKegiatan.id)
    if (!entri) return
    setGalat('')
    try {
      await simpanMetadata({
        ...entri,
        indikator: { kodeKegiatan, baris: barisIndikator },
      })
      await muatDaftar()
      setViewMode('list')
      toast('Data indikator (MS-Ind) berhasil disimpan.')
    } catch (e) {
      setGalat(e.message || 'Gagal menyimpan data indikator.')
    }
  }

  // Judul dokumen dipakai browser sebagai nama file PDF saat "Simpan sebagai PDF".
  // Karakter terlarang pada nama berkas dibuang.
  const judulCetak = (item) => {
    const judul = item.form?.halamanAwal?.judulKegiatan || item.judulKegiatan || 'Kegiatan'
    const tahun = item.form?.halamanAwal?.tahun || item.tahun || ''
    return `Rekapitulasi Data Statistik Kegiatan - ${judul}${tahun ? ` ${tahun}` : ''}`
      .replace(/[\\/:*?"<>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }

  // Rakit dokumen cetak dari data di memori: MS-Keg (field `form`),
  // MS-Var (`variabel`), dan MS-Ind (`indikator`).
  // Seluruh langkah dijalankan sinkron di dalam handler klik: Chrome menentukan
  // nama berkas PDF saat print() dipanggil, jadi judul dokumen dan dokumennya
  // harus sudah terpasang sebelum itu (bukan setelah frame berikutnya).
  const handleCetakPdf = (item) => {
    const form = rakitFormLengkap(item)
    const kolomTersimpan = item.variabel || []
    const variabelWajib = (form.blok3.variabel || [])
      .map((v) => ({
        variabel: v,
        kolom: kolomTersimpan.find((k) => k.vId === v.id) || {},
      }))
      .filter(({ kolom }) => barisDipakai(kolom))
    const indikator = (item.indikator?.baris || []).filter(indikatorDipakai)
    const judul = judulCetak(item)

    // Judul <title> dipakai browser sebagai nama berkas saat "Simpan sebagai PDF".
    document.title = judul

    // flushSync: dokumen wajib sudah ada di DOM sebelum dialog cetak dibuka.
    flushSync(() => {
      setDokumenCetak({ form, variabelWajib, indikator, judul })
    })
    document.documentElement.classList.add('mode-cetak-dokumen')
    window.print()
  }

  // Pulihkan keadaan setelah dialog cetak ditutup (browser lama tidak selalu
  // mengirim `afterprint`; Escape saat dialog terbuka tetap memicu `focus`).
  useEffect(() => {
    if (!dokumenCetak) return undefined
    const pulihkan = () => {
      // Jangan ubah DOM selagi print() berjalan: cukup kembalikan kelas & judul.
      document.title = 'Sistem Manajemen EPSS'
      document.documentElement.classList.remove('mode-cetak-dokumen')
      setDokumenCetak(null)
    }
    window.addEventListener('afterprint', pulihkan, { once: true })
    window.addEventListener('focus', pulihkan, { once: true })
    return () => {
      window.removeEventListener('afterprint', pulihkan)
      window.removeEventListener('focus', pulihkan)
    }
  }, [dokumenCetak])

  // Simpan ke server lalu perbarui daftar dari respons. Baris MS-Var & MS-Ind
  // yang sudah ada dibawa kembali agar simpan formulir tidak menghapusnya.
  // Error dilempar lagi supaya wizard bisa menampilkan pesan gagal.
  const handleSaveSuccess = async (savedForm) => {
    const lama = submissions.find((s) => s.id === savedForm.id)
    const { ajukan, ...formBersih } = savedForm
    delete formBersih.catatan_verifikator
    delete formBersih.verifikator
    delete formBersih.diverifikasi_pada
    const hasil = await simpanMetadata({
      id: savedForm.id,
      form: formBersih,
      judulKegiatan: savedForm.halamanAwal?.judulKegiatan || 'Kegiatan Statistik Baru',
      instansi: savedForm.blok1?.instansiPenyelenggara || 'Diskominfo Kota Bogor',
      tahun: savedForm.halamanAwal?.tahun || new Date().getFullYear().toString(),
      ajukan: Boolean(ajukan),
      caraPengumpulan: savedForm.halamanAwal?.caraPengumpulan || 'Survei',
      variabel: lama?.variabel || [],
      indikator: lama?.indikator || { kodeKegiatan: '', baris: [] },
    })
    gantiEntri(hasil)
    setViewMode('list')
    return hasil
  }

  const handlePutuskan = async (item, { keputusan, catatan }) => {
    const hasil = await putuskanMetadata(item.uuid, { keputusan, catatan })
    gantiEntri(hasil)
    toast(`Keputusan verifikasi disimpan: ${keputusan}.`)
    return hasil
  }

  const isEditor = viewMode === 'variabel' || viewMode === 'indikator'

  return (
    <div
      className={`flex flex-col gap-8 font-sans${dokumenCetak ? ' mode-cetak-dokumen' : ''}`}
    >
      {/* Dokumen cetak gabungan; tersembunyi di layar, hanya tampil saat print.
          Diletakkan sebagai anak langsung kontainer supaya aturan print
          (`> *:not(.cetak-dokumen)` disembunyikan) berlaku untuk semua UI. */}
      {dokumenCetak && (
        <CetakMetadataLengkap
          form={dokumenCetak.form}
          variabelWajib={dokumenCetak.variabelWajib}
          indikator={dokumenCetak.indikator}
        />
      )}

      {/* Dibuka dari Pilih Periode (layout tanpa sidebar), jadi Kembali mengarah ke sana */}
      <div className="rounded-lg bg-white p-6">
        <PageHeader
          back="/pilih-periode"
          title="Pelaporan Metadata Statistik Sektoral"
          subtitle="Kelola formulir pengajuan Metadata Statistik Sektoral (MSB) terintegrasi dengan rekomendasi cerdas."
        />
      </div>

      {galat && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-small text-red-500">
          <span>{galat}</span>
          <button
            type="button"
            onClick={muatDaftar}
            className="shrink-0 rounded-full border border-red-300 bg-white px-3 py-1 font-semibold hover:bg-red-100"
          >
            Coba lagi
          </button>
        </div>
      )}

      {viewMode === 'list' && (
        <DaftarMetadata
          submissions={submissions}
          memuat={memuat}
          onOpenCreate={handleOpenCreate}
          onOpenEdit={handleOpenEdit}
          onOpenVariabel={handleOpenVariabel}
          onOpenIndikator={handleOpenIndikator}
          onCetakPdf={handleCetakPdf}
          onPutuskan={handlePutuskan}
          jumlahVariabelTerisi={jumlahVariabelTerisi}
          jumlahIndikatorTerisi={jumlahIndikatorTerisi}
        />
      )}
      {viewMode === 'wizard' && (
        <FormMetadataWizard
          initialData={currentEditData}
          onBack={() => setViewMode('list')}
          onSaveSuccess={handleSaveSuccess}
        />
      )}
      {viewMode === 'variabel' && currentVariabelKegiatan && (
        <BantuanModeProvider
          hanyaBaca={!isOperator || STATUS_TERKUNCI.includes(currentVariabelKegiatan.status)}
        >
          <EditorTabelVariabel
            identitas={{
              namaKegiatan:
                currentVariabelKegiatan.halamanAwal?.judulKegiatan ||
                currentVariabelKegiatan.judulKegiatan ||
                '',
              penyelenggara:
                currentVariabelKegiatan.blok1?.instansiPenyelenggara ||
                currentVariabelKegiatan.instansi ||
                '',
              unitKerja: currentVariabelKegiatan.blok2?.eselon2 || '',
              caraPengumpulan:
                currentVariabelKegiatan.halamanAwal?.caraPengumpulan ||
                currentVariabelKegiatan.caraPengumpulan ||
                '',
            }}
            daftarVariabel={daftarVariabelKegiatan}
            kolomTambahan={kolomVariabel}
            onUbahKolom={handleUbahKolomVariabel}
            onSimpan={simpanVariabel}
            onBack={() => setViewMode('list')}
            hanyaBaca={!isOperator || STATUS_TERKUNCI.includes(currentVariabelKegiatan.status)}
          />
        </BantuanModeProvider>
      )}
      {viewMode === 'indikator' && currentIndikatorKegiatan && (
        <BantuanModeProvider
          hanyaBaca={!isOperator || STATUS_TERKUNCI.includes(currentIndikatorKegiatan.status)}
        >
          <EditorTabelIndikator
            identitas={{
              namaKegiatan:
                currentIndikatorKegiatan.halamanAwal?.judulKegiatan ||
                currentIndikatorKegiatan.judulKegiatan ||
                '',
              penyelenggara:
                currentIndikatorKegiatan.blok1?.instansiPenyelenggara ||
                currentIndikatorKegiatan.instansi ||
                '',
              unitKerja: currentIndikatorKegiatan.blok2?.eselon2 || '',
              caraPengumpulan:
                currentIndikatorKegiatan.halamanAwal?.caraPengumpulan ||
                currentIndikatorKegiatan.caraPengumpulan ||
                '',
            }}
            kodeKegiatan={kodeKegiatan}
            baris={barisIndikator}
            onUbahKodeKegiatan={setKodeKegiatan}
            onTambah={handleTambahIndikator}
            onUbahBaris={handleUbahBarisIndikator}
            onHapus={handleHapusIndikator}
            onSimpan={simpanIndikator}
            onBack={() => setViewMode('list')}
            hanyaBaca={!isOperator || STATUS_TERKUNCI.includes(currentIndikatorKegiatan.status)}
          />
        </BantuanModeProvider>
      )}
      {/* Galat di editor tetap ditampilkan agar pengguna tahu simpan gagal. */}
      {isEditor && galat && (
        <p className="text-small text-red-500">{galat}</p>
      )}
    </div>
  )
}

export default PelaporanMetadata
