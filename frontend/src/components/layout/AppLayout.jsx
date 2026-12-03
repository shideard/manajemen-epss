import { useEffect, useRef, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { menuPathsForRole, ROLES } from '../../config/menu'
import { useAuth } from '../../lib/store'
import { wajibGantiPassword } from '../../lib/epss'
import { HakCipta, Memuat, Toaster } from '../ui'
import { AksesDitolak, BatasGalat, Pemeliharaan, SesiBerakhir } from '../HalamanGalat'
import { dengarGalatApi } from '../../lib/api'
import { useConfirm } from '../useConfirm'
import { buttonClass } from '../classes'
import accountIcon from '../../assets/sidebar/account-circle-fill.svg'

// Halaman tanpa menu sidebar yang boleh dibuka semua role
const COMMON_PATHS = ['/notifikasi', '/pilih-periode', '/pelaporan-metadata']
const RINGKAS_KEY = 'epss.sidebar-ringkas'
// Path yang dibuka aplikasi sendiri setelah login/ganti password/"/", bukan dipilih pengguna
const TUJUAN_OTOMATIS = ['/dashboard', '/pilih-periode']

// bare = tanpa sidebar & topbar (halaman Pilih Periode & Pelaporan Metadata)
function AppLayout({ bare = false }) {
  const location = useLocation()
  const auth = useAuth()
  useEffect(() => {
    function cekSesiSaatKembali(event) {
      if (event.persisted) {
        auth.refresh()
      }
    }

    window.addEventListener('pageshow', cekSesiSaatKembali)
    return () => window.removeEventListener('pageshow', cekSesiSaatKembali)
  }, [auth.refresh])
  const { user } = auth
  // Galat yang berlaku untuk seluruh aplikasi dari API: sesi habis (401) → pop-up masuk kembali, pemeliharaan (503) → layar penuh.
  // 401 saat belum ada user (cek sesi awal) bukan sesi yang habis, jadi diabaikan
  const [sesiHabis, setSesiHabis] = useState(false)
  const [pemeliharaan, setPemeliharaan] = useState(false)
  const adaUser = Boolean(user)
  useEffect(
    () =>
      dengarGalatApi((error) => {
        if (error.status === 503) setPemeliharaan(true)
        else if (error.status === 401 && adaUser) setSesiHabis(true)
      }),
    [adaUser],
  )
  const [konfirmasi, dialogKonfirmasi] = useConfirm()
  const [menuMobile, setMenuMobile] = useState(false)
  // Laci hanya ada di bawah lg; layar melebar ke lg → tutup, supaya konten tidak tertinggal inert
  useEffect(() => {
    const lg = window.matchMedia('(min-width: 64rem)')
    const tutup = (e) => e.matches && setMenuMobile(false)
    lg.addEventListener('change', tutup)
    return () => lg.removeEventListener('change', tutup)
  }, [])
  // Laci dibuka → fokus ke menu pertama; ditutup → fokus kembali ke tombol menu (WCAG 2.4.3)
  const tombolMenu = useRef(null)
  const pernahBuka = useRef(false)
  useEffect(() => {
    const laci = document.getElementById('sidebar')
    if (menuMobile) {
      pernahBuka.current = true
      laci?.querySelector('a, button')?.focus()
    } else if (pernahBuka.current && (laci?.contains(document.activeElement) || document.activeElement === document.body)) {
      tombolMenu.current?.focus()
    }
  }, [menuMobile])
  // Panel samping kanan (detail berkas) terbuka → isi halaman menyempit, tidak tertimpa
  const [panelKanan, setPanelKanan] = useState(false)
  // Sidebar lebar (nama menu terlihat) secara default; pilihan ringkas (hanya logo + ikon) diingat per browser
  const [ringkas, setRingkas] = useState(() => {
    try {
      return localStorage.getItem(RINGKAS_KEY) === '1'
    } catch {
      return false
    }
  })

  // Di bawah lg tombol menu membuka laci; di lg ke atas meringkas/melebarkan sidebar
  const toggleMenu = () => {
    if (!window.matchMedia('(min-width: 64rem)').matches) return setMenuMobile(true)
    setRingkas(!ringkas)
    try {
      localStorage.setItem(RINGKAS_KEY, ringkas ? '0' : '1')
    } catch {
      // ponytail: tanpa localStorage pilihan hanya bertahan sampai halaman dimuat ulang
    }
  }

  // Sesi dihapus → render ulang → <Navigate> ke halaman login di bawah
  const logout = () =>
    konfirmasi({
      title: 'Keluar',
      message: 'Keluar dari Sistem Manajemen EPSS?',
      confirmLabel: 'Keluar',
      onConfirm: auth.logout,
    })

  if (pemeliharaan) return <Pemeliharaan />
  // Sesi masih dicek → jangan lempar ke login dulu
  if (!user && (auth.loading || auth.error)) return <Memuat dari={[auth]} layar />

  // Belum login, atau akunnya dinonaktifkan → ke halaman login
  if (!user || user.status_aktif === false) return <Navigate to="/login" replace />
  // Email pemulihan harus terverifikasi dulu, baru alur ganti password
  if (!user.email_verified_at) return <Navigate to="/verifikasi-email" replace />
  // Backend menolak semua menu sampai password diganti
  if (wajibGantiPassword(user)) return <Navigate to="/ganti-password" replace />
  // Halaman di luar menu role ini → ke menu pertama (mis. superadmin → Kelola Pengguna)
  const menuPaths = menuPathsForRole(user.role)
  // Superadmin mengelola pengguna & versi instrumen: tidak bekerja per periode dan tidak menerima pengingat kegiatan
  const superadmin = user.role === ROLES.SUPER_ADMIN_BIDANG
  const allowed = [...menuPaths, ...(superadmin ? [] : COMMON_PATHS)].some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`))
  // Halaman tujuan otomatis (setelah login / buka "/") yang bukan milik role ini → alihkan diam-diam ke berandanya
  // (mis. superadmin tidak punya Dasbor & Pilih Periode). Halaman lain di luar menu → tampilkan Akses Ditolak.
  if (!allowed && TUJUAN_OTOMATIS.includes(location.pathname)) return <Navigate to={menuPaths[0]} replace />
  const isi = allowed ? null : <AksesDitolak home={menuPaths[0]} />

  if (bare) {
    return (
      <main className="group/main relative flex min-h-screen flex-col bg-grey2-100 px-4 py-25.5 font-sans sm:px-10 xl:px-15">
        <div className="stagger relative">
          <BatasGalat>
            {isi ?? <Outlet context={{ user, home: menuPaths[0] }} />}
          </BatasGalat>
        </div>
        <HakCipta className="relative mt-auto pt-16 text-center group-has-[[data-memuat]]/main:invisible" />
        {/* Latar putih + bayangan: tetap terbaca saat halaman digulir dan tombol berada di atas kartu gelap */}
        <button type="button" onClick={logout} className="fixed bottom-[34px] left-[19px] z-40 flex items-center gap-2 rounded-full bg-white py-1 pr-5 pl-1 font-semibold text-grey-500 shadow-md hover:bg-grey2-50">
          <img src={accountIcon} alt="" width={53} height={53} className="brightness-0" />
          Keluar
        </button>
        {dialogKonfirmasi}
        {sesiHabis && <SesiBerakhir onClose={() => setSesiHabis(false)} />}
        <Toaster />
      </main>
    )
  }

  return (
    // Klik tautan internal → gulir ke atas sebelum halaman berganti. Halaman baru dimulai dari atas, dan animasi
    // Motion di sidebar (fixed) tidak mengira menunya ikut berpindah sejauh guliran lalu meluncur naik
    <div className="flex min-h-screen bg-grey2-100" onClickCapture={(e) => e.target.closest('a[href^="/"]') && window.scrollTo(0, 0)}>
      {/* Pintasan keyboard melewati menu sidebar (WCAG 2.4.1); hanya terlihat saat difokus */}
      <a href="#konten" className={`sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 ${buttonClass()}`}>
        Lewati ke konten
      </a>
      <Sidebar user={user} onLogout={logout} ringkas={ringkas} open={menuMobile} onClose={() => setMenuMobile(false)} />
      {/* Laci mobile terbuka → konten di belakangnya tidak bisa difokus/diklik, Tab tetap di laci */}
      <main inert={menuMobile} className={`group/main flex min-w-0 flex-1 flex-col px-4 pt-6.5 pb-24 font-sans transition-[padding] duration-300 ease-out-quint sm:px-6 lg:px-10 ${panelKanan ? 'lg:pr-115' : ''}`}>
        <div data-cetak-sembunyi className="flex items-start gap-2">
          {/* Di bawah lg sidebar disembunyikan dan dibuka sebagai laci lewat tombol ini */}
          <button
            type="button"
            ref={tombolMenu}
            onClick={toggleMenu}
            aria-label="Tampilkan atau ringkas menu"
            aria-controls="sidebar"
            aria-expanded={menuMobile}
            className="grid size-[45px] shrink-0 place-items-center rounded-sm bg-white text-grey-500"
          >
            <Menu size={24} />
          </button>
          {!superadmin && (
            <div className="min-w-0 flex-1">
              <Topbar />
            </div>
          )}
        </div>
        {/* key berubah tiap pindah halaman, jadi animasinya diputar ulang */}
        <div key={location.pathname} id="konten" tabIndex={-1} className="stagger relative mt-7 outline-none">
          {/* Galat satu halaman tidak menghilangkan sidebar; pindah halaman (key berubah) memulihkannya */}
          <BatasGalat>
            {isi ?? <Outlet context={{ user, setPanelKanan }} />}
          </BatasGalat>
        </div>
        {/* mt-auto: selalu di dasar layar. Selama kerangka muat (data-memuat) tampil, disembunyikan tapi tetap memakan tempat */}
        <HakCipta className="mt-auto pt-16 text-center group-has-[[data-memuat]]/main:invisible" />
      </main>
      {dialogKonfirmasi}
      {sesiHabis && <SesiBerakhir onClose={() => setSesiHabis(false)} />}
      <Toaster />
    </div>
  )
}

export default AppLayout
