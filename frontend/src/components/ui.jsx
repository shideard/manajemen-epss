// Komponen kecil yang dipakai ulang di banyak halaman. Aturan pemakaiannya ada di frontend/DESIGN.md
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlarmClock, ArrowLeft, Check, CircleCheck, CircleHelp, CloudOff, Eye, EyeOff, TriangleAlert, ShieldX, WifiOff, X } from 'lucide-react'
import { animate, AnimatePresence, motion } from 'motion/react'
import { unduhBerkas } from '../lib/api'
import { dengarToast, toast } from '../lib/toast'
import { KEKUATAN_PASSWORD, kekuatanPassword, SYARAT_PASSWORD } from '../lib/epss'
import closeIcon from '../assets/rencana/close-line.svg'
import triangle from '../assets/rencana/dropdown-triangle.svg'
import arrowDown from '../assets/rencana/arrow-down-s-line.svg'
import searchDark from '../assets/rencana/search-2-line.svg'
import searchLight from '../assets/icons/search-2-line-dark-icon.svg'
import arrowLeft from '../assets/rencana/arrow-drop-left-line.svg'
import activeDot from '../assets/rencana/pagination-dot.svg'
import arrowLime from '../assets/icons/arrow-long-lime.svg'
import timeIcon from '../assets/icons/time-line.svg'
import spamIcon from '../assets/icons/spam-2-line.svg'
import checkCircleIcon from '../assets/icons/checkbox-circle-line.svg'
import logoBogor from '../assets/sidebar/logo-kota-bogor.png'
import closeCircleIcon from '../assets/icons/close-circle-line.svg'
import checkOn from '../assets/icons/check-fill.svg'
import { buttonClass, fieldClass } from './classes'
import { akanMulaiDalam, halamanTerlihat } from '../lib/epss'

export function BackButton({ fallback }) {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <button
      type="button"
      onClick={() => (location.key === 'default' ? navigate(fallback, { replace: true }) : navigate(-1))}
      // Kembali = navigasi, bukan aksi utama: outline kecil supaya tidak bersaing dengan judul dan tombol primary
      className={`self-start ${buttonClass('outline', 'sm')}`}
    >
      <ArrowLeft aria-hidden="true" size={18} strokeWidth={2} />
      Kembali
    </button>
  )
}

// Kepala halaman (h1, satu per halaman) atau kepala bagian (as="h2"); aksi di kanan lewat children
const HEADING = { h1: ['text-h1', 'text-lead'], h2: ['text-h2', 'text-body'] }

export const NAMA_APLIKASI = 'Sistem Manajemen EPSS'

// penuh = teks boleh selebar kotaknya (dipakai Pilih Periode); bawaannya dibatasi max-w-4xl supaya baris tetap enak dibaca
export function PageHeader({ as: Judul = 'h1', title, subtitle, back, penuh = false, children }) {
  const [judul, sub] = HEADING[Judul]
  // Judul tab browser mengikuti h1, jadi pembaca layar tahu halamannya berganti (WCAG 2.4.2)
  useEffect(() => {
    if (Judul !== 'h1' || typeof title !== 'string') return
    document.title = `${title} · ${NAMA_APLIKASI}`
    return () => {
      document.title = NAMA_APLIKASI
    }
  }, [Judul, title])
  return (
    <div className="flex flex-col items-start gap-4">
      {back && <BackButton fallback={back} />}
      <div className="flex w-full flex-wrap items-center justify-between gap-4">
        <div className={`flex flex-col gap-2 ${penuh ? '' : 'max-w-4xl'}`}>
          <Judul className={judul}>{title}</Judul>
          {subtitle && <p className={`${sub} text-grey-200`}>{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}

// Pesan berkotak (error, peringatan, info) dengan warna status yang sama dengan Badge
export function Notice({ tone, role = 'status', children, className = '' }) {
  return (
    <p role={role} className={`rounded-md border px-5 py-3 ${TONES[tone]} ${className}`}>
      {children}
    </p>
  )
}

// Toast (lihat lib/toast.js): muncul di bawah tengah, maksimal 3 sekaligus, hilang sendiri setelah 4 detik

export function Toaster() {
  const [daftar, setDaftar] = useState([])
  useEffect(() => {
    const tutup = (id) => setDaftar((l) => l.filter((t) => t.id !== id))
    const dengar = (t) => {
      setDaftar((l) => [...l.slice(-2), t])
      setTimeout(() => tutup(t.id), 4000)
    }
    return dengarToast(dengar)
  }, [])
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4">
      {daftar.map((t) => (
        <div key={t.id} role="status" className="pointer-events-auto flex max-w-md items-center gap-3 rounded-lg bg-grey-500 py-3 pr-3 pl-4 text-white shadow-lg motion-safe:animate-rise">
          {t.nada === 'gagal' ? <TriangleAlert aria-hidden size={20} className="shrink-0 text-red-100" /> : <CircleCheck aria-hidden size={20} className="shrink-0 text-lime-300" />}
          <span className="text-small">{t.pesan}</span>
          <button type="button" onClick={() => setDaftar((l) => l.filter((x) => x.id !== t.id))} aria-label="Tutup pesan" className="grid size-8 shrink-0 place-items-center rounded-sm hover:bg-grey-300">
            <X aria-hidden size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}

// Banner di atas layar selama browser offline; hilang sendiri saat koneksi kembali. Dipasang sekali di App
const dengarJaringan = (berubah) => {
  window.addEventListener('online', berubah)
  window.addEventListener('offline', berubah)
  return () => {
    window.removeEventListener('online', berubah)
    window.removeEventListener('offline', berubah)
  }
}
export function BannerLuring() {
  const online = useSyncExternalStore(dengarJaringan, () => navigator.onLine)
  if (online) return null
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-red-400 px-4 py-2 text-center text-small font-medium text-white motion-safe:animate-drop">
      <WifiOff aria-hidden size={16} className="shrink-0" />
      Anda sedang offline. Data tidak bisa dimuat atau disimpan sampai koneksi kembali.
    </div>
  )
}

// Keadaan kosong / gagal di dalam halaman: ikon dalam kotak, judul, penjelasan, dan (opsional) satu aksi.
// nada "netral" (lime) untuk data kosong, "merah" untuk gagal. aksi = { label, onClick | to }
const NADA_KOSONG = { netral: 'bg-lime-100 text-grey-500', merah: 'bg-red-50 text-red-400' }
export function KeadaanKosong({ Ikon, judul, pesan, aksi, nada = 'netral', role = 'status', className = '' }) {
  const cls = `mt-2 ${buttonClass(nada === 'merah' ? 'outline' : 'primary', 'sm')}`
  return (
    <div role={role} className={`flex flex-col items-center gap-3 rounded-lg border border-dashed border-grey-75 bg-white px-6 py-12 text-center motion-safe:animate-rise ${className}`}>
      <span className={`grid size-14 place-items-center rounded-lg ${NADA_KOSONG[nada]}`}>
        <Ikon aria-hidden size={26} strokeWidth={1.75} />
      </span>
      <p className="text-h3 font-semibold">{judul}</p>
      {pesan && <p className="max-w-md leading-normal text-grey-200">{pesan}</p>}
      {aksi &&
        (aksi.to ? (
          <Link to={aksi.to} className={cls}>
            {aksi.label}
          </Link>
        ) : (
          <button type="button" onClick={aksi.onClick} className={cls}>
            {aksi.label}
          </button>
        ))}
    </div>
  )
}

// Pesan error di bawah form; tidak merender apa pun jika kosong
export function FormError({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="text-small text-red-400">
      {children}
    </p>
  )
}

export function Field({ label, aside, children, className = '' }) {
  return (
    <label className={`flex flex-col gap-2 text-body font-semibold text-grey-500 ${className}`}>
      <span className="flex items-center justify-between gap-2">
        {label}
        {aside}
      </span>
      {children}
    </label>
  )
}

export function Input({ className = '', ...props }) {
  return <input className={`h-[45px] ${fieldClass} ${className}`} {...props} />
}

// Input password dengan tombol mata untuk menampilkan/menyembunyikan isinya
export function PasswordInput({ className = '', ...props }) {
  const [tampil, setTampil] = useState(false)
  return (
    <span className={`relative block ${className}`}>
      <Input {...props} type={tampil ? 'text' : 'password'} className="pr-12" />
      <button
        type="button"
        onClick={() => setTampil((v) => !v)}
        aria-label={tampil ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        aria-pressed={tampil}
        className="absolute inset-y-0 right-3 flex items-center justify-center text-grey-300 hover:text-grey-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grey-500"
      >
        {tampil ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </span>
  )
}

// Hak cipta di setiap halaman (standar aplikasi Pemkot Bogor): atas nama Pemerintah Kota Bogor + tahun pembangunan
export const TAHUN_PEMBANGUNAN = 2026
export function HakCipta({ className = '' }) {
  return <p className={`text-small text-grey-200 ${className}`}>Hak Cipta © {TAHUN_PEMBANGUNAN} Pemerintah Kota Bogor</p>
}

// Meter 4 ruas di bawah field password baru; warna ikut tingkat kekuatannya
const WARNA_KEKUATAN = ['', 'bg-red-300', 'bg-yellow-300', 'bg-green-400', 'bg-green-500']
const TEKS_KEKUATAN = ['', 'text-red-400', 'text-yellow-500', 'text-green-600', 'text-green-600']
function MeterKekuatan({ password }) {
  const tingkat = kekuatanPassword(password)
  return (
    <div className="flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((ruas) => (
          <span key={ruas} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${ruas <= tingkat ? WARNA_KEKUATAN[tingkat] : 'bg-grey-50'}`} />
        ))}
      </div>
      <span className={`w-24 text-right text-small font-medium ${tingkat ? TEKS_KEKUATAN[tingkat] : 'text-grey-200'}`}>
        <span className="sr-only">Kekuatan kata sandi: </span>
        {KEKUATAN_PASSWORD[tingkat] || 'Belum diisi'}
      </span>
    </div>
  )
}

// Field password baru + daftar syarat yang diperbarui saat mengetik.
// Abu = belum diisi, merah = belum terpenuhi, hijau = terpenuhi
export function PasswordBaru({ label = 'Kata sandi baru', name = 'password', ...props }) {
  const [password, setPassword] = useState('')
  return (
    <div className="flex flex-col gap-2.5">
      <Field label={label}>
        <PasswordInput name={name} required minLength={8} autoComplete="new-password" aria-describedby={`${name}-syarat`} value={password} onChange={(e) => setPassword(e.target.value)} {...props} />
      </Field>
      <MeterKekuatan password={password} />
      <p id={`${name}-syarat-judul`} className="text-small font-medium text-grey-500">Kata sandi harus:</p>
      <ul id={`${name}-syarat`} aria-labelledby={`${name}-syarat-judul`} className="-mt-1.5 flex flex-col gap-1 text-small">
        {SYARAT_PASSWORD.map(([teks, cek]) => {
          const ok = cek(password)
          const warna = ok ? 'text-green-600' : password ? 'text-red-400' : 'text-grey-300'
          return (
            <li key={teks} className={`flex items-center gap-1.5 ${warna}`}>
              {ok ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
              {teks}
              <span className="sr-only">{ok ? '(terpenuhi)' : '(belum)'}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// Opsi kosong yang terpilih tampil seperti placeholder
export function Select({ className = '', children, ...props }) {
  return (
    <span className={`relative block ${className}`}>
      <select
        className={`h-[45px] ${fieldClass} appearance-none pr-12 has-[option[value=""]:checked]:font-light has-[option[value=""]:checked]:text-grey-200`}
        {...props}
      >
        {children}
      </select>
      <img src={triangle} alt="" width={17} height={11} className="pointer-events-none absolute top-1/2 right-5 -translate-y-1/2 -scale-y-100" />
    </span>
  )
}

// Dropdown filter (di atas kotak lime/peta) dengan daftar opsi bergaya aplikasi, bukan daftar native browser.
// options = [{ value, label }]; opsi value "" (mis. "Semua tahun") tampil seperti placeholder saat terpilih.
// Dengan icon, di mobile daftarnya selebar induk `relative` terdekat: beri className `max-sm:static` dan jadikan toolbar-nya `relative`.
// className = wadah (lebar), tombolClass = tambahan class kotak pemicunya (mis. garis tepi)
export function Dropdown({ value, options, onChange, label, className = '', tombolClass = '', suffix = '', children, icon, dots = false, size = 'medium' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const pemicuRef = useRef(null)
  const terpilih = options.find((o) => o.value === value) ?? options[0]
  const ukuran = size === 'small'
    ? { pemicu: 'h-9 px-3 text-small', opsi: 'px-3 py-2 text-small' }
    : { pemicu: 'h-[45px] px-3.5 text-body', opsi: 'px-3.5 py-3 text-body' }

  // Tertutup saat klik di luar atau tekan Esc (fokus kembali ke tombolnya)
  useEffect(() => {
    if (!open) return
    const tutupLuar = (e) => !ref.current.contains(e.target) && setOpen(false)
    const tutupEsc = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      pemicuRef.current.focus()
    }
    document.addEventListener('pointerdown', tutupLuar)
    document.addEventListener('keydown', tutupEsc)
    return () => {
      document.removeEventListener('pointerdown', tutupLuar)
      document.removeEventListener('keydown', tutupEsc)
    }
  }, [open])

  function pilih(option) {
    if (option.disabled) return
    onChange(option.value)
    setOpen(false)
    pemicuRef.current.focus()
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        ref={pemicuRef}
        onClick={() => setOpen((o) => !o)}
        data-popup
        aria-expanded={open}
        aria-label={`${label}: ${terpilih.label}${suffix}`}
        className={`flex w-full items-center gap-3 rounded-md bg-grey2-75 text-left focus-visible:outline-2 focus-visible:outline-grey-300 ${ukuran.pemicu} ${
          value ? 'text-grey-500' : 'font-light text-grey-200 italic'
        } ${tombolClass}`}
      >
        {icon || <span className="flex-1 truncate">{terpilih.label}{suffix}</span>}
        {/* Kotak abunya diam, hanya panah putih di dalamnya yang berputar */}
        <span className={`shrink-0 rounded-xs bg-grey-300 ${icon ? 'hidden' : ''}`}>
          <img src={arrowDown} alt="" width={24} height={24} className={`block transition-transform duration-300 ease-out-quint ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute top-full z-20 mt-2 flex max-h-96 origin-top flex-col gap-1 overflow-y-auto rounded-lg bg-white p-2 shadow-lg ${icon ? 'right-0 w-[300px] max-w-[calc(100vw-2rem)] max-sm:inset-x-0 max-sm:w-auto' : 'left-0 w-full'}`}
          >
            {options.map((o) => {
              const dipilih = o.value === value
              return (
                <li key={o.value}>
                  <button
                    type="button"
                    onClick={() => pilih(o)}
                    disabled={o.disabled}
                    aria-pressed={dipilih}
                    className={`w-full rounded-sm text-left text-grey-500 disabled:cursor-not-allowed disabled:opacity-40 ${ukuran.opsi} ${dipilih ? 'bg-lime-300 font-semibold' : 'hover:bg-grey2-100'}`}
                  >
                    {dots && dipilih && <span aria-hidden className="mr-3 inline-block size-2 rounded-full bg-yellow-300" />}
                    {o.label}
                  </button>
                </li>
              )
            })}
            {children && <li className="mt-1 border-t border-dashed border-grey-75 pt-2">{children}</li>}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

// Kepala gelap semua pop-up (Modal, form Rencana Kegiatan, panel Daftar Indikator)
export function DialogHeader({ title, onClose, closeLabel = 'Tutup', className = '' }) {
  return (
    <header className={`flex min-h-16 shrink-0 items-center justify-between gap-4 bg-grey-500 px-4 py-4 sm:px-8.5 ${className}`}>
      <h2 className="min-w-0 text-h3 text-white">{title}</h2>
      <button type="button" onClick={onClose} aria-label={closeLabel} className="shrink-0 max-sm:-m-2 max-sm:p-2">
        <img src={closeIcon} alt="" width={24} height={24} />
      </button>
    </header>
  )
}

// Modal pakai <dialog> bawaan browser: Esc, fokus, dan backdrop sudah ditangani.
// Ditutup dengan meng-unmount (onClose dari parent), jadi tidak perlu dialog.close()
export function Modal({ title, width = 833, onClose, children }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    dialogRef.current.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      style={{ width: `min(${width}px, calc(100vw - 2rem))` }}
      className="m-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-lg bg-white font-sans shadow-lg backdrop:bg-grey-500/40"
    >
      <DialogHeader title={title} onClose={onClose} className="sticky top-0 z-10" />
      {children}
    </dialog>
  )
}

// Di mobile kedua tombol berbagi lebar pop-up sama rata
export function ModalActions({ onCancel, submitLabel = 'Simpan' }) {
  return (
    <div className="flex justify-end gap-4 pt-6">
      <button type="button" onClick={onCancel} className={`min-w-30 max-sm:flex-1 ${buttonClass('secondary')}`}>
        Batal
      </button>
      <button type="submit" className={`min-w-30 max-sm:flex-1 ${buttonClass()}`}>
        {submitLabel}
      </button>
    </div>
  )
}

export function Spinner({ className = 'size-4' }) {
  return <span aria-hidden className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} />
}

// Status muat dari hook data (useKegiatan, useBukti, ...); tidak merender apa pun saat semuanya siap.
// Muat pertama: kerangka (skeleton) menutupi area halaman (induknya relative, lihat AppLayout).
// Muat ulang setelah pernah siap (ganti filter/halaman tabel): hanya penanda kecil, isi halaman tetap terlihat.
// layar = sebelum layout ada (cek sesi): layar penuh dengan spinner.
// bentuk = kerangka yang mirip tata letak halaman: dashboard, tabel, daftar, kartu, detail, peta, kanban
export function Memuat({ dari, layar = false, bentuk = 'dashboard' }) {
  const [pernahSiap, setPernahSiap] = useState(false)
  const error = dari.find((d) => d.error)?.error
  const loading = dari.some((d) => d.loading)
  if (!loading && !error && !pernahSiap) setPernahSiap(true)

  // Galat menutupi isi halaman seperti kerangka muat, supaya angka kosong di belakangnya (mis. IPS 0.00) tidak terbaca sebagai data
  if (error)
    return (
      <div data-memuat className={layar ? 'fixed inset-0 z-50 grid place-items-center bg-grey2-100 p-4 font-sans' : 'absolute inset-x-0 top-0 z-10 min-h-full bg-grey2-100'}>
      <KeadaanKosong
        role="alert"
        className={layar ? "w-full max-w-[694px]" : ""}
        // Judul & ikon mengikuti penyebabnya: tanpa koneksi, akses ditolak, atau galat lain
        Ikon={error.status === 0 ? WifiOff : error.status === 403 ? ShieldX : CloudOff}
        nada="merah"
        judul={error.status === 0 ? 'Tidak ada koneksi' : error.status === 403 ? 'Akses ditolak' : 'Data gagal dimuat'}
        pesan={error.message ?? 'Periksa koneksi internet Anda, lalu coba lagi.'}
        // ponytail: muat ulang seluruh halaman; ganti dengan refetch per hook kalau hook punya refresh
        aksi={error.status === 403 ? { label: 'Kembali ke Beranda', to: '/' } : { label: 'Coba lagi', onClick: () => window.location.reload() }}
      />
      </div>
    )
  if (!loading) return null
  if (layar)
    return (
      // Layar muat bermerek: logo, nama aplikasi, dan bilah muat lime tanpa persentase
      <div role="status" aria-live="polite" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-grey2-100 font-sans text-grey-500">
        <div className="flex items-center gap-3 motion-safe:animate-rise">
          <img src={logoBogor} alt="" width={45} height={45} className="size-[45px] object-cover" />
          <span className="flex flex-col">
            <span className="text-h3 font-semibold">{NAMA_APLIKASI}</span>
            <span className="text-small text-grey-200">Diskominfo Kota Bogor</span>
          </span>
        </div>
        <span aria-hidden className="relative h-1.5 w-56 overflow-hidden rounded-full bg-grey-50">
          <span className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-grey-500 motion-safe:animate-muat" />
        </span>
        <span className="sr-only">Memuat…</span>
      </div>
    )
  if (pernahSiap)
    return (
      <div role="status" aria-live="polite" className="fixed top-6 left-1/2 z-50 -translate-x-1/2 flex animate-none items-center gap-2.5 rounded-full bg-grey-500 px-4 py-2.5 text-small text-white shadow-lg">
        <Spinner />
        Memuat data…
      </div>
    )
  const kanban = bentuk === 'kanban'
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      // Penanda untuk layout: selama kerangka ini ada, hak cipta disembunyikan (lihat AppLayout)
      data-memuat
      className={`absolute inset-x-0 top-0 z-10 flex min-h-full animate-none flex-col gap-8 ${kanban ? 'rounded-lg bg-white p-4' : 'bg-grey2-100'}`}
    >
      <span className="sr-only">Memuat data…</span>
      {!kanban && (
        <div className="flex flex-col gap-3">
          {bentuk === 'detail' && <Tulang className="mb-1 h-11 w-32" />}
          <Tulang className="h-9 w-2/5" />
          <Tulang className="h-6 w-3/5" />
        </div>
      )}
      {KERANGKA[bentuk]}
    </div>
  )
}

const ulang = (n, el) => Array.from({ length: n }, (_, i) => <Tulang key={i} className={el} />)

const KERANGKA = {
  dashboard: (
    <>
      <Tulang className="h-40 w-full" />
      <div className="grid gap-6 sm:grid-cols-3">{ulang(3, 'h-28')}</div>
      <Tulang className="h-72 w-full" />
    </>
  ),
  tabel: (
    <div className="flex flex-col gap-3 rounded-lg bg-white p-5">
      <div className="mb-3 flex justify-between gap-4">
        <Tulang className="h-11 w-1/4" />
        <Tulang className="h-11 w-1/3" />
      </div>
      {ulang(6, 'h-10 w-full')}
    </div>
  ),
  daftar: (
    <>
      <div className="flex flex-wrap gap-2">{ulang(3, 'h-11 w-28')}</div>
      <div className="flex flex-col gap-4">{ulang(4, 'h-20 w-full')}</div>
    </>
  ),
  kartu: <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6">{ulang(6, 'h-44')}</div>,
  detail: (
    <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <Tulang className="h-96" />
      <Tulang className="h-64" />
    </div>
  ),
  peta: <Tulang className="h-120 w-full" />,
  kanban: <div className="grid min-w-[920px] grid-cols-4 gap-3">{ulang(4, 'h-64')}</div>,
}

// Kerangka muat: kilau bergerak dari kanan ke kiri (diam bila pengguna memilih gerak dikurangi)
function Tulang({ className }) {
  return <div className={`rounded-lg bg-grey-50 bg-linear-to-r from-grey-50 via-grey2-50 to-grey-50 bg-size-[200%_100%] motion-safe:animate-shimmer ${className}`} />
}

// berhasil = pesan toast setelah onConfirm sukses (opsional)
export function ConfirmDialog({ title, message, confirmLabel = 'Ya, lanjutkan', danger = false, berhasil, onConfirm, onClose }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const dialogRef = useRef(null)

  useEffect(() => {
    dialogRef.current.showModal()
  }, [])

  async function lanjut() {
    setLoading(true)
    setError('')
    try {
      await onConfirm()
      onClose()
      if (berhasil) toast(berhasil)
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  // Selama proses berjalan tombol Tutup/Batal diabaikan (Esc tetap menyembunyikan pop-up, prosesnya tetap selesai)
  const tutup = loading ? () => {} : onClose
  return (
    // Pop-up konfirmasi ringkas: ikon sesuai sifat tindakan, judul, penjelasan, lalu Batal + aksi
    <dialog
      ref={dialogRef}
      onClose={tutup}
      aria-labelledby="judul-konfirmasi"
      className="m-auto w-[min(460px,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] rounded-xl bg-white font-sans shadow-lg backdrop:bg-grey-500/40 backdrop:backdrop-blur-xs"
    >
      <div className="flex flex-col gap-5 px-6 pt-8 pb-6 sm:px-8">
        <span className={`grid size-12 place-items-center rounded-full ring-8 ${danger ? 'bg-red-50 text-red-400 ring-red-50/50' : 'bg-lime-100 text-grey-500 ring-lime-50'}`}>
          {danger ? <TriangleAlert aria-hidden size={22} /> : <CircleHelp aria-hidden size={22} />}
        </span>
        <div className="flex flex-col gap-2">
          <h2 id="judul-konfirmasi" className="text-h3">
            {title}
          </h2>
          <p className="leading-normal text-grey-200">{message}</p>
        </div>
        <FormError>{error}</FormError>
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button type="button" onClick={tutup} disabled={loading} className={`min-w-30 max-sm:grow ${buttonClass('outline')}`}>
            Batal
          </button>
          <button
            type="button"
            onClick={lanjut}
            disabled={loading}
            aria-busy={loading}
            className={`min-w-30 max-sm:grow ${buttonClass(danger ? 'danger' : 'primary')}`}
          >
            {loading && <Spinner />}
            {loading ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}

const TONES = {
  red: 'border-red-500 bg-red-50 text-red-500',
  yellow: 'border-yellow-500 bg-yellow-50 text-yellow-500',
  blue: 'border-blue-500 bg-blue-50 text-blue-500',
  green: 'border-green-500 bg-green-50 text-green-600',
  // Netral: belum ada data (mis. 0 dari 0), bukan status
  grey: 'border-grey-75 bg-white text-grey-200',
}

// Contoh berkas satu output yang ditargetkan: bisa diunduh bila berkasnya sudah diunggah, selain itu hanya namanya
export function ContohOutput({ kegiatanId, output, label = 'Contoh' }) {
  const [error, setError] = useState('')
  if (!output.contoh) return null
  if (!output.contoh.berkas) return <span className="truncate text-small text-grey-200">{label}: {output.contoh.nama}</span>
  return (
    <>
      <button
        type="button"
        onClick={() => unduhBerkas(`/api/rencana-kegiatan/${kegiatanId}/output-diharapkan/${output.id}/contoh`, output.contoh.nama).then(() => setError(''), (err) => setError(err.message))}
        className="max-w-full self-start truncate text-small text-grey-200 underline"
      >
        {label}: {output.contoh.nama}
      </button>
      {error && <span role="alert" className="text-small text-red-500">{error}</span>}
    </>
  )
}

export function Badge({ tone, icon, children, className = '' }) {
  return (
    <span className={`inline-flex items-center justify-center gap-2.5 rounded-sm border px-4 py-1.5 whitespace-nowrap ${TONES[tone]} ${className}`}>
      {icon && <img src={icon} alt="" width={15} height={15} className="shrink-0" />}
      {children}
    </span>
  )
}

// Status ajuan bukti dukung; label "draft" beda untuk operator & verifikator
const STATUS_BUKTI = {
  draft: { tone: 'yellow', icon: timeIcon, label: 'Belum Unggah' },
  menunggu: { tone: 'yellow', icon: timeIcon, label: 'Menunggu Verifikasi' },
  perbaikan: { tone: 'red', icon: spamIcon, label: 'Perlu Perbaikan' },
  terverifikasi: { tone: 'green', icon: checkCircleIcon, label: 'Terverifikasi' },
}

export function StatusBukti({ status = 'draft', label, className = '' }) {
  const { tone, icon, label: defaultLabel } = STATUS_BUKTI[status]
  return (
    <Badge tone={tone} icon={icon} className={className}>
      {label ?? defaultLabel}
    </Badge>
  )
}

// Status jadwal rencana kegiatan (hasil statusOf): satu warna di tabel, dasbor, dan detail
const STATUS_KEGIATAN = {
  'Belum Mulai': { tone: 'red', icon: closeCircleIcon },
  Berjalan: { tone: 'yellow', icon: timeIcon },
  Selesai: { tone: 'green', icon: checkCircleIcon },
}

export function StatusKegiatan({ status, className = '' }) {
  return (
    <Badge {...STATUS_KEGIATAN[status]} className={`text-small ${className}`}>
      {status}
    </Badge>
  )
}

// Peringatan merah untuk kegiatan yang mulai dalam 1–7 hari ke depan; di luar rentang itu tidak tampil
export function PeringatanMulai({ kegiatan, today, className = '' }) {
  const hari = akanMulaiDalam(kegiatan, today)
  if (hari == null) return null
  return (
    <p className={`flex items-center gap-1 text-small font-medium text-red-400 ${className}`}>
      <AlarmClock aria-hidden size={14} className="shrink-0" />
      {hari === 1 ? 'Kegiatan akan mulai besok' : `Kegiatan akan mulai dalam ${hari} hari`}
    </p>
  )
}

// variant "white" untuk latar abu-abu halaman, "grey" untuk di dalam kotak lime
export function SearchBox({ value, onChange, placeholder, variant = 'white', className = 'w-[330px]' }) {
  const white = variant === 'white'
  return (
    <label className={`relative flex h-[45px] max-w-full items-center ${className}`}>
      <span className="sr-only">{placeholder}</span>
      <img
        src={white ? searchLight : searchDark}
        alt=""
        width={31}
        height={31}
        className={`pointer-events-none absolute left-2 rounded-sm ${white ? 'bg-white' : 'bg-grey-300'}`}
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`size-full rounded-md pr-4 pl-13 placeholder:font-light placeholder:text-grey-200 placeholder:italic focus:outline-2 focus:outline-grey-300 ${
          white ? 'bg-white' : 'bg-grey2-75'
        }`}
      />
    </label>
  )
}

export function Pagination({ page, pageCount, onChange }) {
  // Satu halaman saja → tidak ada yang bisa dipilih, jangan tampilkan
  if (pageCount <= 1) return null
  // Hanya halaman pertama, aktif, dan terakhir; sisanya diringkas jadi '…'
  const numbers = halamanTerlihat(page, pageCount)
  return (
    <nav aria-label="Halaman" className="mx-auto flex h-[40px] w-[331px] max-w-full items-center justify-between overflow-hidden rounded-lg bg-grey-300">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Halaman sebelumnya" className="cursor-pointer disabled:opacity-40">
        <IkonTema src={arrowLeft} width={40} height={40} />
      </button>
      <div className="flex items-center gap-1">
        {numbers.map((n, i) =>
          n === '…' ? (
            <span key={`celah-${i}`} aria-hidden className="grid size-[25px] place-items-center font-medium text-lime-300">
              …
            </span>
          ) : (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
            className={`relative grid size-[25px] cursor-pointer place-items-center font-medium ${n === page ? 'text-grey-500' : 'text-lime-300'}`}
          >
            {n === page && <img src={activeDot} alt="" width={37} height={37} className="absolute inset-0" />}
            <span className="relative">{n}</span>
          </button>
          ),
        )}
      </div>
      <button type="button" onClick={() => onChange(page + 1)} disabled={page === pageCount} aria-label="Halaman berikutnya" className="cursor-pointer disabled:opacity-40">
        <IkonTema src={arrowLeft} width={40} height={40} className="-scale-x-100 text-lime-300" />
      </button>
    </nav>
  )
}

// Angka yang "berputar" dari nilai sebelumnya ke nilai baru (0 saat pertama tampil).
// Teks ditulis langsung ke DOM supaya tidak re-render React tiap frame.
export function CountUp({ value, format = String }) {
  const ref = useRef(null)
  const shown = useRef(0)

  // Layout effect: jalan sebelum paint, jadi nilai akhir tidak sempat berkedip
  useLayoutEffect(() => {
    const el = ref.current
    const show = (v) => {
      shown.current = v
      el.textContent = format(v)
    }
    if (value == null || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(value)
      return
    }
    // Mulai dari angka yang sedang tampil, jadi perubahan di tengah animasi tetap mulus
    const controls = animate(shown.current ?? 0, value, { duration: 1.2, ease: [0.22, 1, 0.36, 1], onUpdate: show })
    return () => controls.stop()
  }, [value, format])

  return (
    <span ref={ref} className="tabular-nums">
      {format(value)}
    </span>
  )
}

// Ikon SVG satu warna yang ikut warna tema: SVG jadi mask, warnanya dari class text-* (bawaan aksen lime).
// <img> tidak bisa karena warna di dalam berkas SVG tertanam dan tidak membaca variabel CSS
export function IkonTema({ src, width, height, className = 'text-lime-300' }) {
  return <span aria-hidden className={`inline-block shrink-0 bg-current ${className}`} style={{ width, height, mask: `url("${src}") center / contain no-repeat` }} />
}

// Tombol gelap "Lihat ..." dengan panah panjang
export function ArrowLink({ to, children, className = 'w-[211px]' }) {
  return (
    <Link to={to} className={`group justify-between! gap-4! ${buttonClass()} ${className}`}>
      {children}
      <IkonTema src={arrowLime} width={25} height={15} className="text-lime-300 transition-transform duration-300 ease-out-quint group-hover:translate-x-1" />
    </Link>
  )
}

// Baris checklist syarat bukti dukung (checkbox asli disembunyikan, tampilan sesuai desain)
export function ChecklistItem({ checked, onChange, disabled, children }) {
  return (
    <label className={`flex min-h-[45px] items-center gap-4 rounded-sm border border-dashed border-grey-500 px-3.5 py-2 ${disabled ? '' : 'cursor-pointer'}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={disabled} className="peer sr-only" />
      <span className={`grid size-6 shrink-0 place-items-center rounded-xs peer-focus-visible:outline-2 peer-focus-visible:outline-grey-500 ${checked ? 'bg-grey-300' : 'bg-grey-100'}`}>
        {checked && <IkonTema src={checkOn} width={24} height={24} />}
      </span>
      <span className="text-small font-semibold text-grey-500">{children}</span>
    </label>
  )
}

// Buka/tutup dengan tinggi beranimasi (grid-rows 0fr ↔ 1fr, tanpa mengukur tinggi pakai JS), dua arah.
// Isi tetap ter-render saat tertutup; `inert` mencegah fokus/klik ke isi yang tersembunyi
export function Collapse({ open, children }) {
  return (
    <div
      inert={!open}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out-quint motion-reduce:transition-none ${
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

// Kartu domain: header gelap + isi putih (Pedoman, Verifikasi, Repositori)
export function DomainPanel({ title, aside, children, onHeaderClick }) {
  return (
    <section className="overflow-hidden rounded-lg bg-grey-500">
      {/* Klik header hanya pintasan mouse; keyboard & pembaca layar memakai tombol buka/tutup di `aside`,
          jadi header tidak dijadikan tombol (tombol di dalam tombol, h2 hilang dari daftar heading) */}
      <header
        onClick={onHeaderClick}
        className={`flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-4 ${onHeaderClick ? 'cursor-pointer' : ''}`}
      >
        <h2 className="flex flex-wrap items-center gap-4 text-h3 text-lime-300">{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  )
}
