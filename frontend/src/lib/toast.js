// Toast: umpan balik singkat setelah tindakan berhasil. Panggil toast('Pesan') dari mana saja;
// <Toaster /> (components/ui.jsx) dipasang sekali di AppLayout dan mendengarkan lewat dengarToast.
const pendengar = new Set()

export function toast(pesan, nada = 'sukses') {
  const t = { id: crypto.randomUUID(), pesan, nada }
  pendengar.forEach((dengar) => dengar(t))
}

export function dengarToast(dengar) {
  pendengar.add(dengar)
  return () => pendengar.delete(dengar)
}
