import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/store'
import { wajibGantiPassword } from '../lib/epss'
import { Field, FormError, HakCipta, Input, Memuat, Notice, Spinner } from '../components/ui'
import { buttonClass } from '../components/classes'

const JALUR_VERIFIKASI = '/api/email/verify/'

function Kartu({ judul, children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-grey2-100 p-4 pb-14 font-sans">
      <HakCipta className="absolute inset-x-0 bottom-4 text-center" />
      <div className="flex w-full max-w-[694px] justify-center rounded-xl bg-white px-6 py-10 sm:py-16 motion-safe:animate-rise">
        <div className="flex w-full max-w-[414px] flex-col gap-10">
          <h1 className="text-center text-h1">{judul}</h1>
          {children}
        </div>
      </div>
    </div>
  )
}

// Dibuka dari tautan di email: /verifikasi-email?url=/api/email/verify/... (bisa tanpa login, mis. di perangkat lain)
function HasilTautan({ tautan }) {
  const navigate = useNavigate()
  const auth = useAuth()
  // Hanya jalur verifikasi yang dipanggil, supaya parameter url tidak bisa diarahkan ke endpoint lain
  const sah = tautan.startsWith(JALUR_VERIFIKASI)
  const [hasil, setHasil] = useState(sah ? null : 'gagal')

  useEffect(() => {
    if (!sah) return
    auth.verifikasiTautan(tautan).then(
      () => setHasil('berhasil'),
      () => setHasil('gagal'),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cukup sekali per tautan
  }, [tautan, sah])

  if (!hasil) return <Memuat dari={[{ loading: true }]} layar />

  // Sudah login → /verifikasi-email meneruskan ke langkah berikutnya; belum login → masuk dulu
  const lanjut = () => navigate(auth.user ? '/verifikasi-email' : '/login', { replace: true })

  return (
    <Kartu judul="Verifikasi Email">
      {hasil === 'berhasil' ? (
        <Notice tone="green">Email berhasil diverifikasi. Silakan masuk kembali untuk melanjutkan.</Notice>
      ) : (
        <Notice tone="red" role="alert">
          Tautan verifikasi tidak valid atau sudah kedaluwarsa. Masuk lalu kirim ulang tautan verifikasi.
        </Notice>
      )}
      <button type="button" onClick={lanjut} className={`w-full font-semibold ${buttonClass()}`}>
        {auth.user ? 'Lanjutkan' : 'Masuk'}
      </button>
    </Kartu>
  )
}

// AppLayout mengarahkan ke sini selama email pemulihan belum terverifikasi, sebelum alur Ganti Password
function VerifikasiEmail() {
  const [params] = useSearchParams()
  const tautan = params.get('url')
  return tautan ? <HasilTautan key={tautan} tautan={tautan} /> : <KirimTautan />
}

function KirimTautan() {
  const navigate = useNavigate()
  const auth = useAuth()
  const [terkirim, setTerkirim] = useState('')
  const [error, setError] = useState('')
  const [proses, setProses] = useState('')

  async function kirim(event) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email').trim()
    setProses('kirim')
    setError('')
    try {
      await auth.kirimVerifikasi(email)
      setTerkirim(email)
    } catch (err) {
      setError(
        err.status === 429
          ? 'Terlalu banyak permintaan. Tunggu beberapa menit sebelum mengirim ulang.'
          : err.errors ? Object.values(err.errors).flat().join(' ') : err.message,
      )
    }
    setProses('')
  }

  async function cekStatus() {
    setProses('cek')
    setError('')
    await auth.refresh()
    setProses('')
    // Jika sudah terverifikasi, render ulang mengarahkan ke langkah berikutnya
    setError('Email belum terverifikasi. Buka tautan di email Anda (berlaku 60 menit) atau kirim ulang.')
  }

  async function keluar() {
    await auth.logout()
    navigate('/login', { replace: true })
  }

  const { user } = auth
  if (!user) return auth.loading || auth.error ? <Memuat dari={[auth]} layar /> : <Navigate to="/login" replace />
  if (user.email_verified_at) return <Navigate to={wajibGantiPassword(user) ? '/ganti-password' : '/pilih-periode'} replace />

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-grey2-100 p-4 pb-14 font-sans">
      <HakCipta className="absolute inset-x-0 bottom-4 text-center" />
      <div className="flex w-full max-w-[694px] justify-center rounded-xl bg-white px-6 py-10 sm:py-16 motion-safe:animate-rise">
        <form onSubmit={kirim} className="flex w-full max-w-[414px] flex-col gap-10">
          <div className="flex flex-col gap-3 text-center">
            <h1 className="text-h1">Verifikasi Email</h1>
            <p className="text-grey-300">
              Akun Anda memerlukan email pemulihan yang terverifikasi sebelum melanjutkan.
            </p>
          </div>
          <div className="flex flex-col gap-3.5">
            <Field label="Email">
              <Input name="email" type="email" required autoComplete="email" defaultValue={user.email ?? ''} placeholder="Contoh: ani@kotabogor.go.id" />
            </Field>
            {terkirim && (
              <Notice tone="green">
                Tautan verifikasi dikirim ke <strong className="wrap-anywhere">{terkirim}</strong>. Buka email Anda dan klik tautannya, lalu kembali ke
                sini dan tekan "Saya sudah verifikasi" atau masuk kembali.
              </Notice>
            )}
            <FormError>{error}</FormError>
          </div>
          <div className="flex flex-col gap-3">
            <button type="submit" disabled={!!proses} aria-busy={proses === 'kirim'} className={`w-full font-semibold ${buttonClass()}`}>
              {proses === 'kirim' && <Spinner />}
              {proses === 'kirim' ? 'Mengirim...' : terkirim ? 'Kirim Ulang Tautan' : 'Kirim Tautan Verifikasi'}
            </button>
            <button type="button" onClick={cekStatus} disabled={!!proses} aria-busy={proses === 'cek'} className={`w-full ${buttonClass('outline')}`}>
              {proses === 'cek' && <Spinner />}
              Saya sudah verifikasi
            </button>
            <button type="button" onClick={keluar} disabled={!!proses} className={`w-full ${buttonClass('outline')}`}>
              Keluar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default VerifikasiEmail
