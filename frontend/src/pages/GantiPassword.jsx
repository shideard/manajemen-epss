import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/store'
import { wajibGantiPassword } from '../lib/epss'
import { Field, FormError, HakCipta, Memuat, PasswordBaru, PasswordInput, Spinner } from '../components/ui'
import { buttonClass } from '../components/classes'

// Akun baru, akun yang direset, atau password berumur 1 tahun diarahkan ke sini oleh AppLayout:
// backend menolak semua menu (403 PASSWORD_CHANGE_REQUIRED) sampai password diganti
function GantiPassword() {
  const navigate = useNavigate()
  const auth = useAuth()
  const [error, setError] = useState('')
  const [mengirim, setMengirim] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setMengirim(true)
    setError('')
    try {
      await auth.gantiPassword(Object.fromEntries(new FormData(event.currentTarget)))
      navigate('/pilih-periode', { replace: true })
    } catch (err) {
      setError(err.errors ? Object.values(err.errors).flat().join(' ') : err.message)
      setMengirim(false)
    }
  }

  async function keluar() {
    await auth.logout()
    navigate('/login', { replace: true })
  }

  if (!auth.user) return auth.loading || auth.error ? <Memuat dari={[auth]} layar /> : <Navigate to="/login" replace />
  if (!auth.user.email_verified_at) return <Navigate to="/verifikasi-email" replace />

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-grey2-100 p-4 pb-14 font-sans">
      <HakCipta className="absolute inset-x-0 bottom-4 text-center" />
      <div className="flex w-full max-w-[694px] justify-center rounded-xl bg-white px-6 py-16 motion-safe:animate-rise">
        <form onSubmit={handleSubmit} className="flex w-full max-w-[414px] flex-col gap-10">
          <div className="flex flex-col gap-3 text-center">
            <h1 className="text-h1">Ganti Kata Sandi</h1>
            {wajibGantiPassword(auth.user) && (
              <p className="text-grey-300">Kata sandi Anda harus diganti sebelum melanjutkan.</p>
            )}
          </div>
          <div className="flex flex-col gap-3.5">
            <Field label="Kata sandi saat ini">
              <PasswordInput name="current_password" required autoComplete="current-password" />
            </Field>
            <PasswordBaru />
            <Field label="Ulangi kata sandi baru">
              <PasswordInput name="password_confirmation" required autoComplete="new-password" />
            </Field>
            <FormError>{error}</FormError>
          </div>
          <div className="flex flex-col gap-3">
            <button type="submit" disabled={mengirim} aria-busy={mengirim} className={`w-full font-semibold ${buttonClass()}`}>
              {mengirim && <Spinner />}
              {mengirim ? 'Memproses...' : 'Simpan Kata Sandi'}
            </button>
            <button type="button" onClick={keluar} disabled={mengirim} className={`w-full ${buttonClass('outline')}`}>
              Keluar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default GantiPassword
