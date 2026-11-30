import { Component } from 'react'
import { buttonClass } from './classes'
import { HakCipta } from './ui'

// Kartu pesan galat. layar = penuh satu layar (di luar layout), selain itu di dalam area konten.
// Tautan memakai <a> biasa, bukan Link: halaman dimuat ulang sehingga state yang rusak ikut bersih.
function PesanGalat({ judul, pesan, layar, muatUlang }) {
  const kartu = (
    <div role="alert" className="mx-auto flex w-full max-w-[694px] justify-center rounded-xl bg-white px-6 py-16 motion-safe:animate-rise">
      <div className="flex w-full max-w-[414px] flex-col gap-10 text-center">
        <div className="flex flex-col gap-3">
          <h1 className="text-h1">{judul}</h1>
          <p className="text-grey-300">{pesan}</p>
        </div>
        <div className="flex flex-col gap-3">
          {muatUlang && (
            <button type="button" onClick={() => window.location.reload()} className={`w-full font-semibold ${buttonClass()}`}>
              Muat Ulang Halaman
            </button>
          )}
          <a href="/" className={`w-full ${buttonClass(muatUlang ? 'outline' : 'primary')}`}>Kembali ke Beranda</a>
        </div>
      </div>
    </div>
  )
  if (!layar) return kartu
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-grey2-100 p-4 pb-14 font-sans">
      <HakCipta className="absolute inset-x-0 bottom-4 text-center" />
      {kartu}
    </div>
  )
}

// Menangkap galat JavaScript saat menampilkan halaman, supaya pengguna melihat pesan, bukan layar kosong.
// Detail teknisnya hanya ke console, tidak ditampilkan ke pengguna.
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
        muatUlang
        judul="Terjadi Kesalahan"
        pesan="Halaman ini tidak dapat ditampilkan. Muat ulang halaman, atau kembali ke beranda. Jika masalah berlanjut, hubungi admin aplikasi."
      />
    )
  }
}

export function TidakDitemukan() {
  return <PesanGalat layar judul="Halaman Tidak Ditemukan" pesan="Alamat yang Anda buka tidak ada atau sudah dipindahkan. Periksa kembali alamatnya, atau kembali ke beranda." />
}
