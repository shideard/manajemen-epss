// Warna aksen pilihan pengguna, disimpan per browser. Palet tiap tema ada di index.css ([data-tema=...]).
export const DAFTAR_TEMA = [
  { id: 'lime', label: 'Lime' },
  { id: 'pink', label: 'Pink' },
  { id: 'biru', label: 'Biru' },
  { id: 'hijau', label: 'Hijau' },
  { id: 'oranye', label: 'Oranye' },
  { id: 'ungu', label: 'Ungu' },
]
const KUNCI = 'epss.tema'

export function temaTersimpan() {
  const id = localStorage.getItem(KUNCI)
  return DAFTAR_TEMA.some((t) => t.id === id) ? id : 'lime'
}

export function terapkanTema(id) {
  document.documentElement.dataset.tema = id
  localStorage.setItem(KUNCI, id)
}
