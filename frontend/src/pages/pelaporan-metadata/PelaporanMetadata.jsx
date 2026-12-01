import { useState, useEffect } from 'react'
import { flushSync } from 'react-dom'
import DaftarMetadata from './DaftarMetadata'
import FormMetadataWizard from './FormMetadataWizard'
import EditorTabelVariabel from './components/EditorTabelVariabel'
import EditorTabelIndikator from './components/EditorTabelIndikator'
import CetakMetadataLengkap from './components/CetakMetadataLengkap'
import {
  MOCK_METADATA_SUBMISSIONS,
  STORAGE_METADATA_KEY,
  INITIAL_METADATA_FORM,
  normalisasiJadwal,
} from './metadataData'
import {
  muatSemuaVariabel,
  muatVariabel,
  simpanVariabel,
  buatKolomVariabel,
  barisDipakai,
} from './data/variabelData'
import {
  muatSemuaIndikator,
  muatIndikator,
  simpanIndikator,
  buatIndikator,
  barisDipakai as indikatorDipakai,
} from './data/indikatorData'

function loadSavedSubmissions() {
  try {
    const raw = localStorage.getItem(STORAGE_METADATA_KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {
    console.error('Failed to parse saved submissions', e)
  }
  return MOCK_METADATA_SUBMISSIONS
}

// Entri daftar menyimpan isian lengkap di `form`. Entri contoh (mock) tidak
// punya itu, jadi yang dipakai hanya ringkasannya.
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
    // Status di daftar adalah status pengajuan ("Draft", "Sedang diperiksa",
    // ...), bukan status form. Jangan ditimpa.
    status: INITIAL_METADATA_FORM.status,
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
  const [submissions, setSubmissions] = useState(loadSavedSubmissions)
  const [viewMode, setViewMode] = useState('list') // 'list' | 'wizard' | 'variabel'
  const [currentEditData, setCurrentEditData] = useState(null)
  // Kegiatan yang sedang dibuka di editor MS-Var. Disimpan lengkap (bentuk
  // daftar, bukan form) karena baris variabelnya dibaca dari Blok 3 MS-Keg.
  const [currentVariabelKegiatan, setCurrentVariabelKegiatan] = useState(null)
  // Kolom tambahan MS-Var untuk kegiatan tersebut, di-join per `vId`.
  const [kolomVariabel, setKolomVariabel] = useState([])
  const [semuaVariabel, setSemuaVariabel] = useState(muatSemuaVariabel)

  // Kegiatan & data MS-Ind yang sedang dibuka. Daftar indikator berdiri
  // sendiri (tidak bersumber dari MS-Keg), jadi kode kegiatan ikut disimpan.
  const [currentIndikatorKegiatan, setCurrentIndikatorKegiatan] = useState(null)
  const [kodeKegiatan, setKodeKegiatan] = useState('')
  const [barisIndikator, setBarisIndikator] = useState([])
  const [semuaIndikator, setSemuaIndikator] = useState(muatSemuaIndikator)

  // Dokumen cetak gabungan yang sedang disiapkan. Hanya diisi sesaat sebelum
  // window.print(), lalu dikosongkan lagi setelah dialog cetak ditutup.
  const [dokumenCetak, setDokumenCetak] = useState(null)

  // Jumlah variabel terisi per kegiatan, untuk ditampilkan di daftar.
  const jumlahVariabelTerisi = (kegiatanId) =>
    (semuaVariabel[kegiatanId] || []).filter((k) =>
      Object.entries(k)
        .filter(([key]) => key !== 'vId')
        .some(([, nilai]) => String(nilai ?? '').trim() !== '')
    ).length

  // Jumlah indikator terisi per kegiatan.
  const jumlahIndikatorTerisi = (kegiatanId) =>
    (semuaIndikator[kegiatanId]?.baris || []).filter((b) => indikatorDipakai(b)).length

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_METADATA_KEY, JSON.stringify(submissions))
    } catch (e) {
      console.error('Failed to save to localStorage', e)
    }
  }, [submissions])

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
    setKolomVariabel(muatVariabel(submission.id))
    setViewMode('variabel')
  }

  // Satu kolom berubah: gabungkan dengan baris lain untuk kegiatan ini, lalu
  // simpan. Baris yang belum punya entri dibuatkan kerangka di sini.
  const handleUbahKolomVariabel = (vId, field, value) => {
    setKolomVariabel((prev) => {
      const ada = prev.some((k) => k.vId === vId)
      const berikut = ada
        ? prev.map((k) => (k.vId === vId ? { ...k, [field]: value } : k))
        : [...prev, buatKolomVariabel(vId, { [field]: value })]
      simpanVariabel(currentVariabelKegiatan.id, berikut)
      return berikut
    })
  }

  const handleSimpanVariabel = () => {
    simpanVariabel(currentVariabelKegiatan.id, kolomVariabel)
    setSemuaVariabel(muatSemuaVariabel())
    setViewMode('list')
  }

  const handleOpenIndikator = (submission) => {
    const data = muatIndikator(submission.id)
    setCurrentIndikatorKegiatan({ ...rakitFormLengkap(submission), id: submission.id })
    setKodeKegiatan(data.kodeKegiatan)
    // Kegiatan baru belum punya baris: sediakan satu baris kosong agar bisa
    // langsung diisi tanpa harus klik "Tambah Indikator" dulu.
    setBarisIndikator(data.baris.length > 0 ? data.baris : [buatIndikator()])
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

  const handleSimpanIndikator = () => {
    simpanIndikator(currentIndikatorKegiatan.id, { kodeKegiatan, baris: barisIndikator })
    setSemuaIndikator(muatSemuaIndikator())
    setViewMode('list')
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

  // Rakit dokumen cetak dari data tersimpan: MS-Keg (field `form`),
  // MS-Var (`epss_metadata_variabel`), dan MS-Ind (`epss_metadata_indikator`).
  // Seluruh langkah dijalankan sinkron di dalam handler klik: Chrome menentukan
  // nama berkas PDF saat print() dipanggil, jadi judul dokumen dan dokumennya
  // harus sudah terpasang sebelum itu (bukan setelah frame berikutnya).
  const handleCetakPdf = (item) => {
    const form = rakitFormLengkap(item)
    const kolomTersimpan = muatVariabel(item.id)
    const variabelWajib = (form.blok3.variabel || [])
      .map((v) => ({
        variabel: v,
        kolom: kolomTersimpan.find((k) => k.vId === v.id) || {},
      }))
      .filter(({ kolom }) => barisDipakai(kolom))
    const indikator = muatIndikator(item.id).baris.filter(indikatorDipakai)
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

  const handleSaveSuccess = (savedForm) => {
    setSubmissions((prev) => {
      const idx = prev.findIndex((s) => s.id === savedForm.id)
      const submissionEntry = {
        id: savedForm.id,
        judulKegiatan: savedForm.halamanAwal?.judulKegiatan || 'Kegiatan Statistik Baru',
        instansi: savedForm.blok1?.instansiPenyelenggara || 'Diskominfo Kota Bogor',
        tahun: savedForm.halamanAwal?.tahun || new Date().getFullYear().toString(),
        status: savedForm.status,
        caraPengumpulan: savedForm.halamanAwal?.caraPengumpulan || 'Survei',
        tanggalPengajuan: new Date().toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        skorKelengkapan: '100%',
        aiAssisted: (savedForm.rekomendasiDiterapkan || []).length > 0,
        // Isian lengkap ikut disimpan supaya "Simpan Sementara" tidak hilang
        // saat form dibuka lagi, dan Blok 3 (sumber variabel MS-Var) tetap ada.
        form: savedForm,
      }

      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = submissionEntry
        return copy
      }
      return [submissionEntry, ...prev]
    })
    setViewMode('list')
  }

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

      {/* Page Title & Subtitle in EPSS Kota Bogor layout */}
      <div className="flex flex-col gap-[7px] leading-[1.2] text-heading">
        <h1 className="text-[31px] font-bold text-grey-300">
          Pelaporan Metadata Statistik Sektoral
        </h1>
        <p className="text-[18px] font-medium text-grey-100">
          Kelola formulir pengajuan Metadata Statistik Sektoral (MSB) terintegrasi dengan rekomendasi cerdas.
        </p>
      </div>

      {viewMode === 'list' && (
        <DaftarMetadata
          submissions={submissions}
          onOpenCreate={handleOpenCreate}
          onOpenEdit={handleOpenEdit}
          onOpenVariabel={handleOpenVariabel}
          onOpenIndikator={handleOpenIndikator}
          onCetakPdf={handleCetakPdf}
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
          onSimpan={handleSimpanVariabel}
          onBack={() => setViewMode('list')}
        />
      )}
      {viewMode === 'indikator' && currentIndikatorKegiatan && (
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
          onSimpan={handleSimpanIndikator}
          onBack={() => setViewMode('list')}
        />
      )}
    </div>
  )
}

export default PelaporanMetadata
