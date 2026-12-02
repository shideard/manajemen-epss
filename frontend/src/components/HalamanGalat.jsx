import { Component, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Compass, SearchX, ShieldX, TriangleAlert, Wrench } from 'lucide-react'
import { buttonClass } from './classes'
import { HakCipta } from './ui'
import SiluetBogor from './SiluetBogor'

// Kartu keadaan halaman (galat, tidak ditemukan, tidak tersedia): panel gelap berpola titik lime dengan kode/ikon besar,
// lalu judul, penjelasan, dan aksi di bawahnya. layar = penuh satu layar (di luar layout), selain itu di area konten.
// aksi = [{ label, href | to | onClick }], yang pertama jadi tombol utama.
export function PesanGalat({ kode, Ikon, judul, pesan, aksi, layar = false }) {
  const kartu = (
    <div role="alert" className="mx-auto w-full max-w-[560px] overflow-hidden rounded-xl bg-white shadow-sm motion-safe:animate-rise">
      <div className="relative flex flex-col items-center gap-4 bg-grey-500 px-6 pt-10 pb-8">
        {/* Pola titik seperti kanvas Peta Relasi, memudar ke tepi */}
        <span
          aria-hidden
          className="absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(var(--color-grey-200) 1.2px, transparent 1.2px)',
            backgroundSize: '18px 18px',
            maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
          }}
        />
        <span className="relative grid size-16 place-items-center rounded-lg bg-lime-300 text-grey-500 shadow-md motion-safe:animate-settle">
          <Ikon aria-hidden size={30} strokeWidth={2} />
        </span>
        {kode && <p className="relative text-display-2 font-bold text-lime-300">{kode}</p>}
      </div>
      <div className="flex flex-col gap-8 px-6 pt-8 pb-10 text-center sm:px-14">
        <div className="flex flex-col gap-3">
          <h1 className="text-h2">{judul}</h1>
          <p className="leading-normal text-grey-200">{pesan}</p>
        </div>
        <div className="flex flex-col gap-3">
          {aksi.map(({ label, href, to, onClick }, i) => {
            const cls = `w-full ${buttonClass(i === 0 ? 'primary' : 'outline')}`
            if (onClick)
              return (
                <button key={label} type="button" onClick={onClick} className={cls}>
                  {label}
                </button>
              )
            if (to)
              return (
                <Link key={label} to={to} className={cls}>
                  {label}
                </Link>
              )
            return (
              <a key={label} href={href} className={cls}>
                {label}
              </a>
            )
          })}
        </div>
      </div>
    </div>
  )
  if (!layar) return <div className="py-6">{kartu}</div>
  return (
    <div className="relative isolate flex min-h-screen items-center justify-center bg-grey2-100 p-4 pb-14 font-sans">
      <SiluetBogor />
      <HakCipta className="absolute inset-x-0 bottom-4 text-center" />
      {kartu}
    </div>
  )
}

// Menangkap galat JavaScript saat menampilkan halaman, supaya pengguna melihat pesan, bukan layar kosong.
// Detail teknisnya hanya ke console, tidak ditampilkan ke pengguna.
// Tautan memakai <a> biasa, bukan Link: halaman dimuat ulang sehingga state yang rusak ikut bersih.
export class BatasGalat extends Component {
  state = { galat: false }

  static getDerivedStateFromError() {
    return { galat: true }
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.galat) return this.props.children
    return (
      <PesanGalat
        layar={this.props.layar}
        kode="Ups!"
        Ikon={TriangleAlert}
        judul="Terjadi Kesalahan"
        pesan="Halaman ini tidak dapat ditampilkan. Muat ulang halaman, atau kembali ke beranda. Jika masalah berlanjut, hubungi admin aplikasi."
        aksi={[
          { label: 'Muat Ulang Halaman', onClick: () => window.location.reload() },
          { label: 'Kembali ke Beranda', href: '/' },
        ]}
      />
    )
  }
}

export function TidakDitemukan() {
  return (
    <PesanGalat
      layar
      kode="404"
      Ikon={Compass}
      judul="Halaman Tidak Ditemukan"
      pesan="Alamat yang Anda buka tidak ada atau sudah dipindahkan. Periksa kembali alamatnya, atau kembali ke beranda."
      aksi={[{ label: 'Kembali ke Beranda', href: '/' }]}
    />
  )
}

// Data yang dibuka (kegiatan, periode, ajuan) sudah dihapus atau tidak bisa diakses: tetap di dalam layout,
// dengan jalan kembali ke daftarnya, bukan dialihkan diam-diam
export function TidakTersedia({ apa, kembaliKe, kembaliLabel }) {
  return (
    <PesanGalat
      Ikon={SearchX}
      judul={`${apa} Tidak Tersedia`}
      pesan={`${apa} yang Anda buka sudah dihapus, dipindahkan ke periode lain, atau tidak dapat diakses dengan akun Anda.`}
      aksi={[{ label: kembaliLabel, to: kembaliKe }]}
    />
  )
}

// Backend sedang `php artisan down` (503): satu layar penuh, bukan galat di tiap bagian halaman
export function Pemeliharaan() {
  return (
    <PesanGalat
      layar
      kode="503"
      Ikon={Wrench}
      judul="Sistem Sedang Dalam Pemeliharaan"
      pesan="Kami sedang memperbarui Sistem Manajemen EPSS. Data Anda aman. Silakan coba lagi beberapa saat lagi."
      aksi={[{ label: 'Coba Lagi', onClick: () => window.location.reload() }]}
    />
  )
}

// Sesi habis di tengah pemakaian (API membalas 401). Bisa ditutup dulu supaya isian yang belum disimpan sempat disalin;
// "Masuk Kembali" memuat ulang ke halaman login (sesi lama sudah tidak berlaku)
export function SesiBerakhir({ onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="judul-sesi"
      className="m-auto w-[min(460px,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] rounded-xl bg-white font-sans shadow-lg backdrop:bg-grey-500/40 backdrop:backdrop-blur-xs"
    >
      <div className="flex flex-col gap-5 px-6 pt-8 pb-6 sm:px-8">
        <span className="grid size-12 place-items-center rounded-full bg-lime-100 text-grey-500 ring-8 ring-lime-50">
          <Clock aria-hidden size={22} />
        </span>
        <div className="flex flex-col gap-2">
          <h2 id="judul-sesi" className="text-h3">
            Sesi Anda Berakhir
          </h2>
          <p className="leading-normal text-grey-200">
            Demi keamanan, Anda keluar otomatis setelah lama tidak aktif. Masuk kembali untuk melanjutkan. Isian yang belum disimpan akan hilang, jadi tutup pesan
            ini dulu bila perlu menyalinnya.
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={`min-w-30 max-sm:grow ${buttonClass('outline')}`}>
            Tutup dulu
          </button>
          <a href="/login" className={`min-w-30 max-sm:grow ${buttonClass()}`}>
            Masuk Kembali
          </a>
        </div>
      </div>
    </dialog>
  )
}

// Halaman di luar menu role yang sedang login (mis. operator membuka Verifikasi): di dalam layout, dengan jalan ke berandanya
export function AksesDitolak({ home }) {
  return (
    <PesanGalat
      kode="403"
      Ikon={ShieldX}
      judul="Akses Ditolak"
      pesan="Halaman ini tidak tersedia untuk peran akun Anda. Jika Anda merasa seharusnya bisa membukanya, hubungi admin aplikasi."
      aksi={[{ label: 'Kembali ke Beranda', to: home }]}
    />
  )
}
