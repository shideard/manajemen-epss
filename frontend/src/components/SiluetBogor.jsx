import tuguKujang from '../assets/bogor/tugu-kujang.svg'
import istanaBogor from '../assets/bogor/istana-bogor.svg'

// Siluet samar Tugu Kujang, 6/10 terlihat di tepi kiri dan kanan layar (kanan dicerminkan),
// dan Istana Bogor di tengah bawah.
// Induknya wajib `isolate` supaya -z-10 tetap di atas latar halaman tapi di belakang isi.
export default function SiluetBogor() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 hidden items-end justify-between overflow-hidden opacity-10 md:flex">
      {/* 4/10 tugu keluar dari tepi layar */}
      <img src={tuguKujang} alt="" className="h-[95vh] w-auto -translate-x-2/5" />
      <img src={istanaBogor} alt="" className="h-[35vh] w-auto" />
      <img src={tuguKujang} alt="" className="h-[95vh] w-auto translate-x-2/5 -scale-x-100" />
    </div>
  )
}
