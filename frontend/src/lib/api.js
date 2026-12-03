// Laravel menaruh token CSRF di cookie XSRF-TOKEN; dikirim balik lewat header X-XSRF-TOKEN
function xsrfToken() {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

// FormData (unggah berkas) dikirim apa adanya; browser yang mengisi Content-Type multipart beserta boundary-nya
async function send(path, method, body) {
  const form = body instanceof FormData
  return fetch(path, {
    method,
    cache: 'no-store',
    headers: { Accept: 'application/json', ...(!form && { 'Content-Type': 'application/json' }), 'X-XSRF-TOKEN': xsrfToken() },
    body: form ? body : body && JSON.stringify(body),
  })
}

// Unduh berkas dari endpoint terlindungi (cookie sesi ikut terkirim) → Blob
export async function unduh(path) {
  const res = await fetch(path).catch(() => {
    throw Object.assign(new Error(PESAN_STATUS[0]), { status: 0 })
  })
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    const pesan = data?.message && !PESAN_BAWAAN.test(data.message) ? data.message : PESAN_STATUS[res.status]
    throw Object.assign(new Error(pesan ?? 'Gagal mengunduh berkas.'), { status: res.status })
  }
  return res.blob()
}

// Buka berkas terlindungi di tab baru (pratinjau); URL dicabut setelah tab sempat memuatnya.
// PDF dan gambar tampil langsung; Word/Excel diunduh browser karena tidak bisa dirender
export async function bukaBerkas(path) {
  const url = URL.createObjectURL(await unduh(path))
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

// Unduh lalu simpan ke perangkat dengan nama berkas tertentu
export async function unduhBerkas(path, nama) {
  const url = URL.createObjectURL(await unduh(path))
  Object.assign(document.createElement('a'), { href: url, download: nama }).click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

// Galat yang berlaku untuk seluruh aplikasi (sesi habis, pemeliharaan) diumumkan ke pendengar (AppLayout),
// selain tetap dilempar ke pemanggilnya seperti biasa
const pendengarGalat = new Set()
export function dengarGalatApi(dengar) {
  pendengarGalat.add(dengar)
  return () => pendengarGalat.delete(dengar)
}

// Pesan bawaan Laravel/browser (Inggris, tidak menjelaskan apa-apa) diganti pesan per status.
// Pesan lain dari backend (validasi, aturan bisnis) tetap dipakai apa adanya.
const PESAN_BAWAAN = /^(Unauthenticated.|This action is unauthorized.|Forbidden|Service Unavailable|Server Error|Not Found)$/
export const PESAN_STATUS = {
  0: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.',
  401: 'Sesi Anda sudah berakhir. Silakan masuk kembali.',
  403: 'Anda tidak memiliki akses untuk membuka atau mengubah data ini.',
  404: 'Data yang diminta tidak ditemukan.',
  500: 'Terjadi kesalahan di server. Coba lagi beberapa saat lagi.',
  503: 'Sistem sedang dalam pemeliharaan. Coba lagi beberapa saat lagi.',
}

// fetch hanya gagal (TypeError "Failed to fetch") saat jaringan putus / server tidak bisa dihubungi: status 0
async function kirim(path, method, body) {
  try {
    return await send(path, method, body)
  } catch {
    throw Object.assign(new Error(PESAN_STATUS[0]), { status: 0 })
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  if (method !== 'GET' && !xsrfToken()) await fetch('/sanctum/csrf-cookie').catch(() => {})

  let res = await kirim(path, method, body)
  // 419 = token CSRF kedaluwarsa; ambil token baru lalu coba sekali lagi
  if (res.status === 419) {
    await fetch('/sanctum/csrf-cookie').catch(() => {})
    res = await kirim(path, method, body)
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    const fieldMessage = data?.errors && Object.values(data.errors).flat()[0]
    const pesanBackend = data?.message && !PESAN_BAWAAN.test(data.message) ? data.message : null
    const error = new Error(fieldMessage ?? pesanBackend ?? PESAN_STATUS[res.status] ?? 'Terjadi kesalahan, coba lagi.')
    error.status = res.status
    error.errors = data?.errors
    if ([401, 503].includes(res.status)) pendengarGalat.forEach((dengar) => dengar(error))
    throw error
  }
  return data
}
