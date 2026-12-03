import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useOutletContext } from 'react-router-dom'
import { usePeriode } from '../lib/store'
import { paginate } from '../lib/epss'
import { Badge, IkonTema, Memuat, Notice, PageHeader, Pagination } from '../components/ui'
import { buttonClass } from '../components/classes'
import { ROLES } from '../config/menu'
import arrowBlack from '../assets/icons/arrow-long-black.svg'
import arrowLime from '../assets/icons/arrow-long-lime.svg'
import addIcon from '../assets/rencana/add-circle-fill.svg'
import emptyIcon from '../assets/icons/file-3-fill.svg'
import calendarIcon from '../assets/rencana/calendar-2-fill-header.svg'
import metadataIcon from '../assets/sidebar/file-spreadsheet-line.svg'
import SiluetBogor from '../components/SiluetBogor'

const PAGE_SIZE = 6

// Ditampilkan setelah login (tanpa sidebar), sebelum masuk dashboard
function PilihPeriode() {
  const { user, home } = useOutletContext()
  const navigate = useNavigate()

  const { periode, aktif, setAktifId, muatPilihan } = usePeriode()

  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function ambilPeriode() {
      try {
        setLoading(true)
        await muatPilihan()
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    ambilPeriode()
  }, [muatPilihan])

  // Superadmin tidak bekerja per periode
  if (user.role === ROLES.SUPER_ADMIN_BIDANG) return <Navigate to={home} replace />

  // Periode aktif di depan, terkunci di belakang
  const urut = [...periode].sort((a, b) => a.terkunci - b.terkunci)
  const { rows, page: currentPage, pageCount } = paginate(urut, page, PAGE_SIZE)

  function pilih(id) {
    setAktifId(id)
    navigate(home)
  }

  return (
    // isolate: siluet -z-10 tetap di atas latar halaman tapi di belakang kartu
    <div className="relative isolate flex w-full flex-col gap-8">
      <div className="rounded-lg bg-white p-6">
        <PageHeader
          penuh
          title="Pilih Periode Penilaian"
          subtitle="Pilih periode penilaian yang akan digunakan untuk mengelola dan melakukan evaluasi penyelenggaraan statistik sektoral."
        />
      </div>

      {loading ? (
        <Memuat dari={[{ loading }]} bentuk="kartu" />
      ) : error ? (
        <Notice tone="red" role="alert">
          Gagal memuat periode: {error}
        </Notice>
      ) : periode.length === 0 ? (
        <section className="flex min-h-[280px] flex-col items-center justify-center gap-5 rounded-lg border border-grey-75 bg-white px-6 py-10 text-center">
          <div className="grid size-16 place-items-center rounded-full bg-lime-300">
            <img src={emptyIcon} alt="" width={32} height={32} />
          </div>
          <div className="flex max-w-[520px] flex-col gap-2">
            <h2 className="text-h3">Belum ada periode penilaian</h2>
            <p className="text-body text-grey-200">Buat periode baru untuk mulai mengelola dan melakukan evaluasi penyelenggaraan statistik sektoral.</p>
          </div>
          {user.role === ROLES.VERIFIKATOR && (
            <Link to="/pengaturan-periode" className={buttonClass()}>
              <IkonTema src={addIcon} width={19} height={19} />
              Buat Periode Baru
            </Link>
          )}
        </section>
      ) : (
        <section className="flex flex-col gap-6 rounded-lg bg-white p-6">
          <div className="grid w-full gap-6 md:grid-cols-2 2xl:grid-cols-3">
            {rows.map((p) => (
              <article
                key={p.id}
                className="flex flex-col gap-5 rounded-lg bg-grey-300 p-6 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid size-12 shrink-0 place-items-center rounded-md bg-lime-300">
                    <img src={calendarIcon} alt="" width={24} height={24} />
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    {/* Beberapa periode bisa sama-sama aktif: tandai yang sedang dipakai sesi ini */}
                    {p.id === aktif?.id && <Badge tone="blue">Sedang dipakai</Badge>}
                    <Badge tone={p.terkunci ? 'red' : 'green'}>{p.terkunci ? 'Periode Terkunci' : 'Periode Aktif'}</Badge>
                  </div>
                </div>

                <h3 className="text-h3 text-white">{p.nama}</h3>

                <dl className="grid grid-cols-2 gap-4 border-t border-grey-200 pt-4">
                  <div className="flex flex-col gap-1">
                    <dt className="text-small text-grey-50">Tahun Penilaian</dt>
                    <dd className="font-semibold text-lime-300">
                      {p.tahun1}–{p.tahun2}
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-small text-grey-50">Target IPS</dt>
                    <dd className="font-semibold text-lime-300">{p.target ?? '-'}</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => pilih(p.id)}
                  className={`mt-auto justify-between! ${buttonClass('secondary')}`}
                >
                  Pilih Periode
                  <img src={arrowBlack} alt="" width={29} height={15} />
                </button>
              </article>
            ))}
          </div>

          <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} />
        </section>
      )}

      {/* Layanan di luar EPSS dan tidak bergantung periode; kartunya mengikuti kartu periode di atas */}
      {/* Blok judul sama dengan "Pilih Periode Penilaian" di atas; h2 karena h1 halaman sudah dipakai */}
      <div className="rounded-lg bg-white p-6">
        <div className="flex flex-col gap-2">
          <h2 id="layanan-lain" className="text-h1">Layanan Lain</h2>
          <p className="text-lead text-grey-200">Layanan pendukung statistik sektoral di luar penilaian EPSS. Tidak perlu memilih periode untuk membukanya.</p>
        </div>
      </div>
      <section aria-labelledby="layanan-lain" className="flex flex-col gap-6 rounded-lg bg-white p-6">
        {/* Dibalik dari kartu periode (terang, bukan gelap) supaya jelas ini layanan lain, bukan periode.
            Satu kartu selebar kotak: di layar lebar ikon, teks, dan tombol berjajar dalam satu baris */}
        <article className="flex flex-col gap-5 rounded-lg border border-grey-75 bg-lime-100 p-6 transition hover:-translate-y-0.5 hover:shadow-md md:flex-row md:items-center">
          <div className="grid size-12 shrink-0 place-items-center rounded-md bg-grey-300">
            <img src={metadataIcon} alt="" width={24} height={24} />
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <h3 className="text-h3 text-grey-500">Pelaporan Metadata Statistik Sektoral</h3>
            <p className="text-small text-grey-200">Isi dan verifikasi formulir metadata kegiatan, variabel, dan indikator. Tidak terikat periode penilaian.</p>
          </div>
          <Link to="/pelaporan-metadata" className={`justify-between! ${buttonClass('primary')}`}>
            Buka Layanan
            <IkonTema src={arrowLime} width={29} height={15} />
          </Link>
        </article>
      </section>

      {/* Siluet khas Bogor, samar di kiri & kanan bawah; elemen terakhir supaya urutan animasi kartu tidak bergeser */}
      <SiluetBogor />
    </div>
  )
}

export default PilihPeriode
