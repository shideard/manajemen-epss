import tuguKujang from '../assets/bogor/tugu-kujang.svg'

// Siluet samar Tugu Kujang, separuh terlihat di tepi kiri dan kanan layar (kanan dicerminkan).
// Induknya wajib `isolate` supaya -z-10 tetap di atas latar halaman tapi di belakang isi.
export default function SiluetBogor() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 hidden items-end justify-between overflow-hidden opacity-10 md:flex">
      {/* Separuh tugu keluar dari tepi layar */}
      <img src={tuguKujang} alt="" className="h-[95vh] w-auto -translate-x-1/2" />
      <img src={tuguKujang} alt="" className="h-[95vh] w-auto translate-x-1/2 -scale-x-100" />
    </div>
  )
}
