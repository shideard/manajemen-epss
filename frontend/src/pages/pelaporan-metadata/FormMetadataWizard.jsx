import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Send,
  Sparkles,
  Check,
  AlertTriangle,
  Lock,
  XCircle,
} from 'lucide-react'
import StepHalamanAwal from './steps/StepHalamanAwal'
import StepBlok1Penyelenggara from './steps/StepBlok1Penyelenggara'
import StepBlok2PenanggungJawab from './steps/StepBlok2PenanggungJawab'
import StepBlok3Perencanaan from './steps/StepBlok3Perencanaan'
import StepBlok4Desain from './steps/StepBlok4Desain'
import StepBlok5DesainSampel from './steps/StepBlok5DesainSampel'
import StepBlok6Pengumpulan from './steps/StepBlok6Pengumpulan'
import StepBlok7Pengolahan from './steps/StepBlok7Pengolahan'
import StepBlok8Diseminasi from './steps/StepBlok8Diseminasi'
import StepRingkasan from './steps/StepRingkasan'
import { BantuanModeProvider } from './components/BantuanModeProvider'
import { INITIAL_METADATA_FORM, STATUS_TERKUNCI } from './metadataData'
import { ROLES } from '../../config/menu'

// Step kondisional: `isVisible(formData)` menentukan apakah step muncul di wizard.
// Blok V hanya berlaku untuk kegiatan Survei, mengikuti alur BPS INDAH.
const STEPS = [
  { id: 'awal', label: 'Halaman Awal' },
  { id: 'blok1', label: 'Blok I' },
  { id: 'blok2', label: 'Blok II' },
  { id: 'blok3', label: 'Blok III' },
  { id: 'blok4', label: 'Blok IV' },
  {
    id: 'blok5',
    label: 'Blok V',
    isVisible: (data) => data.halamanAwal?.caraPengumpulan === 'Survei',
  },
  { id: 'blok6', label: 'Blok VI' },
  { id: 'blok7', label: 'Blok VII' },
  { id: 'blok8', label: 'Blok VIII' },
  { id: 'ringkasan', label: 'Ringkasan' },
]

const getVisibleSteps = (data) => STEPS.filter((step) => !step.isVisible || step.isVisible(data))

function FormMetadataWizard({ initialData, onBack, onSaveSuccess }) {
  const { user } = useOutletContext()
  const isOperator = user?.role === ROLES.OPERATOR

  const [currentStepId, setCurrentStepId] = useState('awal')
  const [formData, setFormData] = useState(initialData || INITIAL_METADATA_FORM)
  const [toastMessage, setToastMessage] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [galatSimpan, setGalatSimpan] = useState('')
  const [idForm, setIdForm] = useState(initialData?.id)

  const statusSaatIni = formData.status || 'Draft'
  const statusTerkunci = STATUS_TERKUNCI.includes(statusSaatIni)
  const hanyaBaca = !isOperator || statusTerkunci

  // Wizard dipakai ulang untuk draft berbeda tanpa di-unmount. Kalau id data
  // awal berganti, semua state lokal direset supaya tidak ada isian atau
  // posisi step yang terbawa dari draft sebelumnya.
  if (initialData && initialData.id !== idForm) {
    setIdForm(initialData.id)
    setFormData(initialData)
    setCurrentStepId('awal')
    setToastMessage(null)
    setIsSubmitting(false)
    setGalatSimpan('')
  }

  // Posisi step disimpan sebagai id agar tidak bergeser saat step kondisional
  // (mis. Blok V) muncul atau hilang. Jika id aktif jadi tidak terlihat,
  // posisi di-clamp ke step terdekat yang masih berlaku.
  const visibleSteps = getVisibleSteps(formData)
  const activeIndex = (() => {
    const found = visibleSteps.findIndex((step) => step.id === currentStepId)
    if (found !== -1) return found
    const lastIndex = STEPS.findIndex((step) => step.id === currentStepId)
    const fallback = STEPS.slice(0, Math.max(lastIndex, 0))
      .reverse()
      .find((step) => visibleSteps.some((s) => s.id === step.id))
    return fallback ? visibleSteps.findIndex((s) => s.id === fallback.id) : 0
  })()
  const currentStep = visibleSteps[activeIndex]
  const isLastStep = activeIndex === visibleSteps.length - 1

  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type })
    setTimeout(() => setToastMessage(null), 3500)
  }

  // State Updaters
  const updateHalamanAwal = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      halamanAwal: { ...prev.halamanAwal, [field]: val },
    }))
  }

  const updateBlok1 = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      blok1: { ...prev.blok1, [field]: val },
    }))
  }

  const updateBlok2 = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      blok2: { ...prev.blok2, [field]: val },
    }))
  }

  const updateBlok3 = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      blok3: { ...prev.blok3, [field]: val },
    }))
  }

  const updateBlok4 = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      blok4: { ...prev.blok4, [field]: val },
    }))
  }

  const updateBlok5 = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      blok5: { ...(prev.blok5 || {}), [field]: val },
    }))
  }

  const updateBlok6 = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      blok6: { ...prev.blok6, [field]: val },
    }))
  }

  const updateBlok7 = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      blok7: { ...prev.blok7, [field]: val },
    }))
  }

  // `tambahan` opsional dipakai saat satu aksi mengubah lebih dari satu
  // sub-field blok8 sekaligus (mis. mengganti 8.1 ke "Tidak" sekaligus
  // mengosongkan tanggal di 8.2). Semua digabung dalam satu objek karena
  // pemanggilan beruntun akan saling menimpa nilai yang dikirim.
  const updateBlok8 = (field, val, tambahan = {}) => {
    setFormData((prev) => ({
      ...prev,
      blok8: { ...prev.blok8, ...tambahan, [field]: val },
    }))
  }

  // Rekomendasi tidak pernah mengisi form secara massal. Fungsi ini hanya
  // menulis SATU field ketika pengguna menekan "Terapkan" pada panel
  // rekomendasi, lalu mencatat field tersebut agar bisa ditandai di UI.
  const terapkanRekomendasi = (blok, fieldKey, nilai, label) => {
    setFormData((prev) => {
      const keyRekomendasi = `${blok}.${fieldKey}`
      const sudahTercatat = (prev.rekomendasiDiterapkan || []).includes(keyRekomendasi)

      return {
        ...prev,
        [blok]: { ...prev[blok], [fieldKey]: nilai },
        rekomendasiDiterapkan: sudahTercatat
          ? prev.rekomendasiDiterapkan
          : [...(prev.rekomendasiDiterapkan || []), keyRekomendasi],
      }
    })

    showToast(`Rekomendasi "${label}" diterapkan. Silakan periksa kembali kesesuaiannya.`, 'success')
  }

  const updateHalamanAwalDariRekomendasi = (fieldKey, nilai, label) =>
    terapkanRekomendasi('halamanAwal', fieldKey, nilai, label)

  // Simpan ke server bisa gagal (mis. sesi habis atau validasi backend).
  // Pesan kegagalan ditahan di state agar terlihat di wizard yang masih terbuka.
  const handleSaveDraft = async () => {
    if (hanyaBaca) return
    setIsSubmitting(true)
    const saved = {
      ...formData,
      id: formData.id || `MSB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      ajukan: false,
      updatedAt: new Date().toISOString(),
    }
    setGalatSimpan('')
    try {
      const hasil = onSaveSuccess ? await onSaveSuccess(saved) : null
      const idBaru = hasil?.id || saved.id
      setIdForm(idBaru)
      setFormData((prev) => ({
        ...prev,
        id: idBaru,
        status: hasil?.status || prev.status,
        catatan_verifikator: hasil?.catatan_verifikator ?? prev.catatan_verifikator,
      }))
      showToast('Formulir berhasil disimpan!', 'success')
    } catch (e) {
      setGalatSimpan(e.message || 'Gagal menyimpan formulir ke server.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmitForm = async () => {
    if (hanyaBaca) return
    setIsSubmitting(true)
    setGalatSimpan('')
    const submitted = {
      ...formData,
      id: formData.id || `MSB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      ajukan: true,
      updatedAt: new Date().toISOString(),
    }
    try {
      const hasil = onSaveSuccess ? await onSaveSuccess(submitted) : null
      const idBaru = hasil?.id || submitted.id
      setIdForm(idBaru)
      setFormData((prev) => ({
        ...prev,
        id: idBaru,
        status: hasil?.status || 'Sedang diperiksa',
        catatan_verifikator: hasil?.catatan_verifikator ?? '',
      }))
      showToast('Laporan Metadata Berhasil Disubmit ke Verifikator!', 'success')
    } catch (e) {
      setGalatSimpan(e.message || 'Gagal mengirim laporan ke server.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const goToStep = (id) => {
    setCurrentStepId(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const nextStep = () => {
    const next = visibleSteps[activeIndex + 1]
    if (next) goToStep(next.id)
  }

  const prevStep = () => {
    const prev = visibleSteps[activeIndex - 1]
    if (prev) goToStep(prev.id)
  }

  return (
    <div id="cetak-metadata" className="flex flex-col gap-6">
      {/* Toast Notification with Progress Bar */}
      {toastMessage && (
        <div data-cetak-sembunyi className="fixed top-6 right-6 z-50 overflow-hidden rounded-2xl bg-grey-300 text-white shadow-2xl border border-lime-300/80 max-w-md">
          <div className="flex items-start gap-3 px-5 py-3.5">
            <Sparkles size={19} className="text-lime-300 shrink-0 mt-0.5" />
            <span className="text-[13px] font-medium leading-snug">{toastMessage.msg}</span>
          </div>
          <div className="h-1 w-full bg-grey-200/80">
            <div className="h-full bg-lime-300 animate-[toast-progress_3500ms_linear_forwards]" />
          </div>
        </div>
      )}

      {/* Top Header Card */}
      <div data-cetak-sembunyi className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 border border-grey-50 shadow-xs">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            data-cetak-sembunyi
            className="flex size-10 items-center justify-center rounded-xl bg-grey2-75 text-grey-200 hover:bg-grey-50 hover:text-black transition"
            title="Kembali ke Daftar"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[22px] font-bold text-grey-300">Lapor Metadata Kegiatan Baru</h1>
              <span className="rounded-full bg-grey-50 px-2.5 py-0.5 text-[11px] font-bold text-grey-200 border border-grey-75/40">
                Status: {formData.status || 'Draft'}
              </span>
            </div>
            <p className="text-[13px] text-grey-100">
              Harap baca panduan terlebih dahulu, agar pelaporan kegiatan statistik Anda dapat menjadi lebih mudah.
            </p>
          </div>
        </div>

        {!hanyaBaca && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSubmitting}
              className="flex items-center gap-1.5 rounded-full border border-grey-75 bg-white px-4 py-2 text-[13px] font-semibold text-grey-300 hover:bg-grey2-75 transition disabled:opacity-50"
            >
              <Save size={16} />
              Simpan Sementara
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isLastStep) {
                  goToStep(visibleSteps[visibleSteps.length - 1].id)
                } else {
                  handleSubmitForm()
                }
              }}
              disabled={isSubmitting}
              className="flex items-center gap-1.5 rounded-full bg-grey-300 px-5 py-2 text-[13px] font-bold text-lime-300 shadow hover:bg-grey-500 transition disabled:opacity-50"
            >
              <Send size={16} />
              {isLastStep ? 'Submit Laporan' : 'Periksa & Submit'}
            </button>
          </div>
        )}
      </div>

      {/* Banner catatan verifikator untuk status Perlu perbaikan / Ditolak */}
      {(statusSaatIni === 'Perlu perbaikan' || statusSaatIni === 'Ditolak') && formData.catatan_verifikator && (
        <div
          data-cetak-sembunyi
          role="status"
          className={`flex items-start gap-3 rounded-2xl border px-5 py-4 text-[13px] ${
            statusSaatIni === 'Ditolak'
              ? 'border-red-300 bg-red-50 text-red-800'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          {statusSaatIni === 'Ditolak' ? (
            <XCircle size={20} className="shrink-0 mt-0.5 text-red-600" />
          ) : (
            <AlertTriangle size={20} className="shrink-0 mt-0.5 text-amber-600" />
          )}
          <div className="flex flex-col gap-1">
            <p className="font-bold">
              {statusSaatIni === 'Ditolak'
                ? 'Pengajuan Ditolak Verifikator (Final)'
                : 'Catatan Perbaikan dari Verifikator'}
              {formData.verifikator ? ` â€” ${formData.verifikator}` : ''}
            </p>
            <p className="whitespace-pre-wrap leading-relaxed">{formData.catatan_verifikator}</p>
          </div>
        </div>
      )}

      {/* Banner penguncian saat status Sedang diperiksa / Diterima / Ditolak atau bukan operator */}
      {(statusTerkunci || !isOperator) && (
        <div
          data-cetak-sembunyi
          className="flex items-center gap-3 rounded-2xl border border-grey-75/70 bg-grey2-75 px-5 py-3.5 text-[13px] text-grey-200"
        >
          <Lock size={17} className="shrink-0 text-grey-100" />
          <span>
            {statusSaatIni === 'Sedang diperiksa'
              ? 'Pengajuan ini sedang diperiksa oleh verifikator dan tidak dapat diubah.'
              : statusSaatIni === 'Diterima'
              ? 'Pengajuan ini sudah diterima oleh verifikator dan terkunci.'
              : statusSaatIni === 'Ditolak'
              ? 'Pengajuan ini ditolak secara final dan tidak dapat diubah. Buat pengajuan baru bila diperlukan.'
              : 'Mode lihat saja: hanya operator pemilik pengajuan yang dapat mengubah dan mengirim formulir.'}
          </span>
        </div>
      )}

      {/* Kegagalan simpan ke server; wizard tetap terbuka agar isian tidak hilang. */}
      {galatSimpan && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700"
        >
          {galatSimpan}
        </div>
      )}

      {/* Modern Stepper Tabs */}
      <div data-cetak-sembunyi className="flex overflow-x-auto gap-2 p-1.5 rounded-2xl bg-grey2-75 border border-grey-50 no-scrollbar">
        {visibleSteps.map((step, idx) => {
          const isActive = idx === activeIndex
          const isPassed = idx < activeIndex

          return (
            <button
              key={step.id}
              type="button"
              onClick={() => goToStep(step.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold transition ${
                isActive
                  ? 'bg-grey-300 text-lime-300 shadow-sm'
                  : isPassed
                  ? 'bg-white text-grey-300 hover:bg-grey-50'
                  : 'text-grey-100 hover:text-grey-300 hover:bg-white/60'
              }`}
            >
              <span
                className={`flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${
                  isActive
                    ? 'bg-lime-300 text-grey-500'
                    : isPassed
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-grey-50 text-grey-100'
                }`}
              >
                {isPassed ? <Check size={12} /> : idx + 1}
              </span>
              <span>{step.label}</span>
            </button>
          )
        })}
      </div>

      {/* Main Step Body: seluruh isian blok dinonaktifkan lewat <fieldset> saat
          form terkunci, supaya semua input/textarea/select/tombol ikut mati
          tanpa perlu menambahkan prop `hanyaBaca` satu per satu. */}
      <BantuanModeProvider hanyaBaca={hanyaBaca}>
        <fieldset disabled={hanyaBaca} className="m-0 min-h-[460px] min-w-0 border-0 p-0">
          {currentStep?.id === 'awal' && (
            <StepHalamanAwal
              formData={formData}
              updateHalamanAwal={updateHalamanAwal}
              terapkanRekomendasi={updateHalamanAwalDariRekomendasi}
            />
          )}
          {currentStep?.id === 'blok1' && (
            <StepBlok1Penyelenggara formData={formData} updateBlok1={updateBlok1} />
          )}
          {currentStep?.id === 'blok2' && (
            <StepBlok2PenanggungJawab formData={formData} updateBlok2={updateBlok2} />
          )}
          {currentStep?.id === 'blok3' && (
            <StepBlok3Perencanaan formData={formData} updateBlok3={updateBlok3} />
          )}
          {currentStep?.id === 'blok4' && (
            <StepBlok4Desain
              formData={formData}
              updateBlok4={updateBlok4}
              caraPengumpulan={formData.halamanAwal?.caraPengumpulan}
              onTerapkanRekomendasi={(fieldKey, nilai, label) =>
                terapkanRekomendasi('blok4', fieldKey, nilai, label)
              }
            />
          )}
          {currentStep?.id === 'blok5' && (
            <StepBlok5DesainSampel formData={formData} updateBlok5={updateBlok5} />
          )}
          {currentStep?.id === 'blok6' && (
            <StepBlok6Pengumpulan
              formData={formData}
              updateBlok6={updateBlok6}
              caraPengumpulan={formData.halamanAwal?.caraPengumpulan}
              onTerapkanRekomendasi={(fieldKey, nilai, label) =>
                terapkanRekomendasi('blok6', fieldKey, nilai, label)
              }
            />
          )}
          {currentStep?.id === 'blok7' && (
            <StepBlok7Pengolahan
              formData={formData}
              updateBlok7={updateBlok7}
              caraPengumpulan={formData.halamanAwal?.caraPengumpulan}
              onTerapkanRekomendasi={(fieldKey, nilai, label) =>
                terapkanRekomendasi('blok7', fieldKey, nilai, label)
              }
            />
          )}
          {currentStep?.id === 'blok8' && (
            <StepBlok8Diseminasi
              formData={formData}
              updateBlok8={updateBlok8}
              caraPengumpulan={formData.halamanAwal?.caraPengumpulan}
              onTerapkanRekomendasi={(fieldKey, nilai, label) =>
                terapkanRekomendasi('blok8', fieldKey, nilai, label)
              }
            />
          )}
          {currentStep?.id === 'ringkasan' && (
            <StepRingkasan
              formData={formData}
              onSaveDraft={handleSaveDraft}
              onSubmitForm={handleSubmitForm}
              isSubmitting={isSubmitting}
              hanyaBaca={hanyaBaca}
            />
          )}
        </fieldset>
      </BantuanModeProvider>

      {/* Bottom Navigation Buttons */}
      <div data-cetak-sembunyi className="flex items-center justify-between border-t border-grey-50 pt-5 mt-2">
        <button
          type="button"
          onClick={prevStep}
          disabled={activeIndex === 0}
          className="flex items-center gap-2 rounded-full border border-grey-75 bg-white px-5 py-2.5 text-[13px] font-bold text-grey-300 hover:bg-grey2-75 transition disabled:opacity-40 disabled:pointer-events-none"
        >
          <ArrowLeft size={16} />
          Sebelumnya
        </button>

        <span className="text-[13px] text-grey-100 font-medium">
          Langkah <strong className="text-grey-300">{activeIndex + 1}</strong> dari {visibleSteps.length}
        </span>

        {!isLastStep ? (
          <button
            type="button"
            onClick={nextStep}
            className="flex items-center gap-2 rounded-full bg-grey-300 px-6 py-2.5 text-[13px] font-bold text-lime-300 shadow hover:bg-grey-500 transition"
          >
            Selanjutnya
            <ArrowRight size={16} />
          </button>
        ) : !hanyaBaca ? (
          <button
            type="button"
            onClick={handleSubmitForm}
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-full bg-grey-300 px-6 py-2.5 text-[13px] font-bold text-lime-300 shadow-md hover:bg-grey-500 transition disabled:opacity-50"
          >
            <Send size={16} />
            {isSubmitting ? 'Mengirim...' : 'Submit Laporan'}
          </button>
        ) : (
          <span className="w-[140px]" aria-hidden />
        )}
      </div>
    </div>
  )
}

export default FormMetadataWizard
