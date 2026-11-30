import tuguKujang from '../assets/bogor/tugu-kujang.svg'

// Siluet samar Tugu Kujang di kiri dan kanan bawah layar (kanan dicerminkan).
// Induknya wajib `isolate` supaya -z-10 tetap di atas latar halaman tapi di belakang isi.
export default function SiluetBogor() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 hidden items-end justify-between opacity-10 md:flex">
      <img src={tuguKujang} alt="" className="h-[75vh] w-auto" />
      <img src={tuguKujang} alt="" className="h-[75vh] w-auto -scale-x-100" />
    </div>
  )
}
