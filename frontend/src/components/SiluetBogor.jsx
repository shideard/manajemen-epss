import tuguKujang from '../assets/bogor/tugu-kujang.svg'
import istanaBogor from '../assets/bogor/istana-bogor.svg'

// Siluet samar Tugu Kujang (kiri) dan Istana Bogor (kanan) di bawah layar.
// Induknya wajib `isolate` supaya -z-10 tetap di atas latar halaman tapi di belakang isi.
export default function SiluetBogor() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 hidden items-end justify-between opacity-10 md:flex">
      <img src={tuguKujang} alt="" className="h-[75vh] w-auto" />
      <img src={istanaBogor} alt="" className="h-[75vh] w-auto" />
    </div>
  )
}
