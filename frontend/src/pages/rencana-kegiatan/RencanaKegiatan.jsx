import { useEffect, useRef, useState } from 'react'
import { ArrowDownUp, CalendarX, Check, SearchX, Trash2 } from 'lucide-react'
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import KegiatanForm from './KegiatanForm'
import KalenderKegiatan from './KalenderKegiatan'
import KanbanKegiatan from './KanbanKegiatan'
import { usePeriode, useRencanaKegiatan } from '../../lib/store'
import { formatTanggal, statusOf } from '../../lib/epss'
import { toast } from '../../lib/toast'
import { matches, PILIHAN_URUTAN, urutkanKegiatan } from './kegiatan'
import { bolehUbah } from '../../config/menu'
import { Dropdown, IkonTema, KeadaanKosong, Memuat, PageHeader, Pagination, PeringatanMulai, SearchBox, StatusKegiatan } from '../../components/ui'
import { buttonClass } from '../../components/classes'
import { useConfirm } from '../../components/useConfirm'
import addIcon from '../../assets/rencana/add-circle-fill.svg'
import userIcon from '../../assets/rencana/user-3-fill.svg'
import editIcon from '../../assets/rencana/edit-2-fill.svg'
import eyeIcon from '../../assets/icons/eye-line.svg'
import tableIcon from '../../assets/kanban/table-line.svg'
import kanbanIcon from '../../assets/kanban/layout-column-line.svg'
import filterIcon from '../../assets/kanban/filter-3-fill.svg'

const PAGE_SIZE = 10

function IndikatorTerkait({ kegiatan, detail }) {
  const [hasil, setHasil] = useState(null)
  useEffect(() => {
    let aktif = true
    // shortcut: one detail request per visible row; use list data when the API includes indicators.
    detail(kegiatan.id).then(
      (data) => aktif && setHasil({ sumber: kegiatan, indikator: data.indikator }),
      () => aktif && setHasil({ sumber: kegiatan, error: true }),
    )
    return () => { aktif = false }
  }, [kegiatan, detail])
  // Kerangka chip selama detail dimuat, supaya kolom tidak terlihat seperti teks yang belum selesai
  if (hasil?.sumber !== kegiatan)
    return (
      <span role="status" className="flex flex-col gap-2">
        <span className="sr-only">Memuat indikator…</span>
        <span className="h-6 w-full animate-pulse rounded-sm bg-lime-300/60" />
        <span className="h-6 w-2/3 animate-pulse rounded-sm bg-lime-300/60" />
      </span>
    )
  if (hasil.error) return <span role="alert" className="text-red-500">Gagal memuat indikator.</span>
  if (!hasil.indikator.length) return <span className="text-grey-200">Belum ada indikator terkait.</span>
  return (
    <ul className="flex flex-col gap-2">
      {hasil.indikator.map((indikator) => {
        const label = `${indikator.kode} — ${indikator.nama}`
        return (
          <li key={indikator.id} title={label} className="line-clamp-2 rounded-sm bg-lime-300 px-2.5 py-1 font-medium">
            {label}
          </li>
        )
      })}
    </ul>
  )
}

// Ikon dipakai sebagai mask supaya warnanya ikut teks tab (aktif/tidak)
const TAMPILAN = [
  { value: 'tabel', label: 'Tabel', icon: tableIcon },
  { value: 'kanban', label: 'Kanban', icon: kanbanIcon },
]

// Filter (Tahun, OPD, PIC, Status) disimpan di panel supaya toolbar tetap ringkas.
// Tertutup saat klik di luar atau Esc (fokus kembali ke tombolnya), seperti Dropdown.
function PanelFilter({ jumlahAktif, onReset, children }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const pemicuRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const tutupLuar = (e) => !ref.current.contains(e.target) && setOpen(false)
    const tutupEsc = (e) => {
      if (e.key !== 'Escape' || ref.current.querySelector('[aria-expanded="true"]:is([aria-haspopup], [data-popup])')) return
      setOpen(false)
      pemicuRef.current.focus()
    }
    document.addEventListener('pointerdown', tutupLuar)
    document.addEventListener('keydown', tutupEsc)
    return () => {
      document.removeEventListener('pointerdown', tutupLuar)
      document.removeEventListener('keydown', tutupEsc)
    }
  }, [open])

  return (
    <div ref={ref} className="relative shrink-0 max-sm:static">
      <button
        type="button"
        ref={pemicuRef}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={jumlahAktif ? `Filter, ${jumlahAktif} aktif` : 'Filter'}
        className={`relative grid h-[45px] w-[47px] place-items-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-grey-300 ${
          open ? 'bg-white' : 'bg-grey2-75 hover:bg-white'
        }`}
      >
        <img src={filterIcon} alt="" width={30} height={30} />
        {jumlahAktif > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-grey-300 text-caption font-bold text-lime-300">{jumlahAktif}</span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Filter rencana kegiatan" className="absolute top-full right-0 z-20 mt-2 flex w-[320px] max-w-[calc(100vw-2rem)] flex-col gap-4 rounded-lg bg-white p-5 shadow-lg max-sm:inset-x-0 max-sm:w-auto">
          <p className="font-semibold">Filter</p>
          {children}
          <button type="button" onClick={onReset} disabled={!jumlahAktif} className={buttonClass(jumlahAktif ? 'primary' : 'outline')}>
            Atur Ulang Filter
          </button>
        </div>
      )}
    </div>
  )
}

function RencanaKegiatan() {
  const { user } = useOutletContext()
  const navigate = useNavigate()
  const { aktif } = usePeriode()
  const [tampilan, setTampilan] = useState('tabel')
  // Hanya verifikator yang mengelola rencana; operator melihat & membuka repositori buktinya
  const kelola = bolehUbah(user, 'kelolaRencana', aktif)
  const [query, setQuery] = useState('')
  const [tahun, setTahun] = useState('')
  const [opd, setOpd] = useState('')
  const [pic, setPic] = useState('')
  // ?status=Berjalan (dari ringkasan di Dasbor) langsung memasang filter status
  const [searchParams] = useSearchParams()
  const [statusFilter, setStatusFilter] = useState(() => {
    const awal = searchParams.get('status')
    return ['Belum Mulai', 'Berjalan', 'Selesai'].includes(awal) ? awal : ''
  })
  const [page, setPage] = useState(1)
  const [urutan, setUrutan] = useState('status')
  const [arahUrutan, setArahUrutan] = useState('asc')
  const statusApi = { 'Belum Mulai': 'BELUM_MULAI', Berjalan: 'BERJALAN', Selesai: 'SELESAI' }
  const rencana = useRencanaKegiatan(aktif?.id, { semua: true, q: query, tahun, opd_id: opd, pic_user_id: pic, status: statusApi[statusFilter] })
  const kegiatan = rencana.kegiatan
  const muat = [rencana]
  const [editing, setEditing] = useState(null) // null = form tertutup, {} = tambah baru
  const [kegiatanBaruId, setKegiatanBaruId] = useState(null)
  const [formLoadError, setFormLoadError] = useState('')
  const [konfirmasi, dialogKonfirmasi] = useConfirm()

  const years = aktif ? [String(aktif.tahun1), String(aktif.tahun2)] : []
  const filtered = urutkanKegiatan(kegiatan, `${urutan}-${arahUrutan}`)
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const kosong =
    kegiatan.length === 0
      ? kelola
        ? 'Belum ada rencana kegiatan. Klik "Tambah Rencana Kegiatan" untuk menambahkan.'
        : 'Belum ada rencana kegiatan dari verifikator.'
      : 'Tidak ada rencana kegiatan yang cocok dengan pencarian.'

  // Aksi per kegiatan (tabel & kartu ponsel). Area klik 32px; Hapus tidak solid supaya tidak lebih menonjol dari Lihat/Ubah
  const AKSI = 'grid size-8 place-items-center rounded-sm'
  const aksiBaris = (k) => (
    <span className="flex justify-center gap-2">
      <Link to={`/rencana-kegiatan/${k.id}`} aria-label={`Lihat detail ${k.nama}`} className={`${AKSI} bg-lime-300 hover:bg-lime-200`}>
        <img src={eyeIcon} alt="" width={16} height={16} />
      </Link>
      {kelola && (
        <>
          <button type="button" onClick={() => buka(k)} aria-label={`Ubah ${k.nama}`} className={`${AKSI} bg-lime-300 hover:bg-lime-200`}>
            <img src={editIcon} alt="" width={22} height={22} />
          </button>
          <button type="button" onClick={() => hapus(k)} aria-label={`Hapus ${k.nama}`} className={`${AKSI} border border-red-75 text-red-400 hover:bg-red-50`}>
            <Trash2 aria-hidden="true" size={16} />
          </button>
        </>
      )}
    </span>
  )

  async function save(data) {
    const kegiatanBaru = !editing.id
    const saved = await rencana.simpan(editing.id, data)
    setEditing(null)
    if (kegiatanBaru) setKegiatanBaruId(saved.id)
    toast(kegiatanBaru ? 'Rencana kegiatan ditambahkan.' : 'Perubahan kegiatan disimpan.')
  }

  async function buka(k) {
    if (!kelola) return navigate(`/rencana-kegiatan/${k.id}`)
    try {
      setFormLoadError('')
      setEditing(await rencana.detail(k.id))
    } catch (error) {
      setFormLoadError(error.message || 'Gagal memuat detail kegiatan.')
    }
  }

  function hapus(k) {
    konfirmasi({
      title: 'Hapus Rencana Kegiatan?',
      message: `Hapus "${k.nama}"? Kegiatan akan dihapus dari daftar. Dokumen bukti yang sudah tersimpan tetap ada.`,
      confirmLabel: 'Hapus Kegiatan',
      danger: true,
      berhasil: `"${k.nama}" dihapus.`,
      onConfirm: async () => {
        await rencana.hapus(k.id)
        if (rows.length === 1 && page > 1) setPage(page - 1)
      },
    })
  }

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={muat} bentuk="tabel" />
      <PageHeader
        title="Rencana Kegiatan Statistik Sektoral"
        subtitle={kelola ? 'Kelola agenda statistik sektoral OPD dalam siklus evaluasi biennial 2 tahunan.' : 'Agenda statistik sektoral OPD dalam siklus evaluasi biennial 2 tahunan.'}
      >
        {kelola && (
          <button type="button" onClick={() => setEditing({})} className={buttonClass()}>
            <IkonTema src={addIcon} width={19} height={19} />
            Tambah Rencana Kegiatan
          </button>
        )}
      </PageHeader>
      {formLoadError && <p role="alert" className="text-small text-red-500">{formLoadError}</p>}

      <section className="rounded-lg border-5 border-dashed border-lime-500 bg-lime-300 px-2.5 pt-6 pb-2.5 max-sm:border-0 max-sm:bg-transparent max-sm:p-0">
        {/* relative: di mobile panel filter & urutan dibuka selebar toolbar ini supaya tidak keluar layar */}
        <div className="relative mb-6 flex flex-wrap items-center gap-3 px-5 max-sm:px-0">
          <div role="group" aria-label="Tampilan" className="flex shrink-0 gap-1 rounded-md bg-grey2-75 p-1">
            {TAMPILAN.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setTampilan(t.value)}
                aria-pressed={tampilan === t.value}
                className={`flex items-center gap-2 rounded-sm px-3.5 py-2 font-medium transition-colors ${
                  tampilan === t.value ? 'bg-grey-300 text-lime-300' : 'text-grey-200 hover:bg-white'
                }`}
              >
                <span aria-hidden className="size-4.5 bg-current" style={{ mask: `url("${t.icon}") center / contain no-repeat` }} />
                {t.label}
              </button>
            ))}
          </div>
          <SearchBox
            variant="grey"
            value={query}
            onChange={(value) => {
              setQuery(value)
              setPage(1)
            }}
            placeholder="Cari Rencana Kegiatan..."
            className="ml-auto w-[330px]"
          />
          {tampilan === 'tabel' && (
            <Dropdown
              label="Urutkan berdasarkan"
              value={urutan}
              onChange={(value) => {
                setUrutan(value)
                setPage(1)
              }}
              options={PILIHAN_URUTAN}
              suffix={` - ${arahUrutan === 'asc' ? 'Naik' : 'Turun'}`}
              className="w-[47px] shrink-0 max-sm:static"
              tombolClass="justify-center px-0!"
              icon={<ArrowDownUp aria-hidden size={24} />}
              dots
            >
              <fieldset className="flex flex-col gap-1">
                <legend className="sr-only">Arah urutan</legend>
                {[
                  { value: 'asc', label: 'Naik' },
                  { value: 'desc', label: 'Turun' },
                ].map((arah) => (
                  <label key={arah.value} className="flex cursor-pointer items-center gap-3 rounded-sm px-3.5 py-3 hover:bg-grey2-100 has-focus-visible:outline-2 has-focus-visible:outline-grey-300">
                    <input
                      type="radio"
                      className="sr-only"
                      name="arah-urutan"
                      value={arah.value}
                      checked={arahUrutan === arah.value}
                      onChange={() => {
                        setArahUrutan(arah.value)
                        setPage(1)
                      }}
                    />
                    {arahUrutan === arah.value && <span aria-hidden className="size-2 rounded-full bg-yellow-300" />}
                    {arah.label}
                  </label>
                ))}
              </fieldset>
            </Dropdown>
          )}
          <PanelFilter
            jumlahAktif={[tahun, opd, pic, statusFilter].filter(Boolean).length}
            onReset={() => {
              setTahun('')
              setOpd('')
              setPic('')
              setStatusFilter('')
              setPage(1)
            }}
          >
            <Dropdown
              label="Tahun kegiatan"
              value={tahun}
              onChange={(value) => {
                setTahun(value)
                setPage(1)
              }}
              options={[{ value: '', label: 'Semua Tahun Kegiatan' }, ...years.map((y) => ({ value: y, label: y }))]}
              className="w-full"
            />
            <Dropdown
              label="OPD"
              value={opd}
              onChange={(value) => {
                setOpd(value)
                setPage(1)
              }}
              options={[{ value: '', label: 'Semua OPD' }, ...rencana.opds.map((value) => ({ value: value.id, label: value.nama }))]}
              className="w-full"
            />
            <Dropdown
              label="PIC"
              value={pic}
              onChange={(value) => {
                setPic(value)
                setPage(1)
              }}
              options={[{ value: '', label: 'Semua PIC' }, ...rencana.pics.map((value) => ({ value: value.id, label: value.name }))]}
              className="w-full"
            />
            <Dropdown
              label="Status"
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
              options={[
                { value: '', label: 'Semua Status' },
                { value: 'Berjalan', label: 'Berjalan' },
                { value: 'Belum Mulai', label: 'Belum Mulai' },
                { value: 'Selesai', label: 'Selesai' },
              ]}
              className="w-full"
            />
          </PanelFilter>
        </div>

        {tampilan === 'kanban' ? (
          <KanbanKegiatan
            periodeId={aktif?.id}
            cocok={(k) =>
              matches(k, query) &&
              (!tahun || k.tahun === tahun) &&
              (!opd || String(k.opd_id) === String(opd)) &&
              (!pic || String(k.pic_user_id) === String(pic)) &&
              (!statusFilter || statusOf(k) === statusFilter)
            }
            hrefOf={(k) => `/rencana-kegiatan/${k.id}`}
          />
        ) : (
        <>
        {/* Ponsel: tabel 1200px tidak muat, jadi tiap kegiatan jadi kartu (pola sama dengan Kegiatan Terdekat di Dasbor) */}
        <ul className="flex flex-col gap-2.5 md:hidden">
          {rows.length === 0 && (
            <li>
              <KeadaanKosong Ikon={kegiatan.length ? SearchX : CalendarX} judul={kegiatan.length ? 'Tidak ada yang cocok' : 'Belum ada rencana kegiatan'} pesan={kosong} />
            </li>
          )}
          {/* Operator hanya bisa melihat detail, jadi seluruh kartu menjadi tautan tanpa baris aksi */}
          {rows.map((k) => {
            const Kartu = kelola ? 'div' : Link
            return (
            <li key={k.id}>
            <Kartu
              {...(kelola ? {} : { to: `/rencana-kegiatan/${k.id}` })}
              className={`flex flex-col gap-3 rounded-lg bg-grey2-50 px-4 py-4 text-small ${kelola ? '' : 'transition-colors hover:bg-grey2-200'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 text-body font-semibold">{k.nama}</p>
                <StatusKegiatan status={statusOf(k)} />
              </div>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium">{formatTanggal(k.mulai)} – {formatTanggal(k.selesai)}</span>
                <span className="flex items-center gap-1">
                  <img src={userIcon} alt="" width={15} height={15} />
                  {k.pic}
                </span>
              </p>
              <PeringatanMulai kegiatan={k} />
              <span className="w-fit max-w-full truncate rounded-sm bg-grey-200 px-2.5 py-1 font-medium text-white">{k.opd}</span>
              {kelola && (
                <div className="flex justify-end border-t border-grey-75/50 pt-3">
                  {aksiBaris(k)}
                </div>
              )}
            </Kartu>
            </li>
            )
          })}
        </ul>
        <div className="overflow-x-auto rounded-lg bg-grey2-50 px-5 py-3 max-md:hidden">
          <table className="w-full min-w-[1200px] table-fixed text-left text-grey-500">
            <thead>
              <tr className="border-b border-grey-75 text-body font-semibold">
                {/* Tanpa kolom Aksi (operator), lebar dibagi ulang dalam persen supaya tabel tetap penuh */}
                <th className="w-[4%] py-5 text-center">No.</th>
                <th className={`${kelola ? 'w-[18%]' : 'w-[23%]'} py-5`}>Informasi Kegiatan</th>
                <th className={`${kelola ? 'w-[14%]' : 'w-[18%]'} py-5`}>Indikator terkait</th>
                <th className={`${kelola ? 'w-[15%]' : 'w-[16%]'} py-5`}>OPD</th>
                <th className={`${kelola ? 'w-[10%]' : 'w-[12%]'} py-5`}>PIC</th>
                <th className="w-[14%] py-5">Jadwal Kegiatan</th>
                <th className={`${kelola ? 'w-[140px]' : 'w-[13%]'} py-5`}>Status</th>
                {kelola && <th className="w-[140px] py-5 text-center">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={kelola ? 8 : 7} className="py-6">
                    <KeadaanKosong Ikon={kegiatan.length ? SearchX : CalendarX} judul={kegiatan.length ? 'Tidak ada yang cocok' : 'Belum ada rencana kegiatan'} pesan={kosong} className="border-0" />
                  </td>
                </tr>
              )}
              {rows.map((k) => {
                const status = statusOf(k)
                const href = `/rencana-kegiatan/${k.id}`
                // Operator: kolom Aksi (hanya ikon mata) diganti baris yang bisa diklik ke detail kegiatan
                return (
                  <tr
                    key={k.id}
                    onClick={kelola ? undefined : () => navigate(href)}
                    className={`border-b border-grey-75/50 align-top text-small last:border-0 ${kelola ? '' : 'cursor-pointer transition-colors hover:bg-grey2-200'}`}
                  >
                    <td className="py-5 text-center font-medium">{(currentPage - 1) * PAGE_SIZE + rows.indexOf(k) + 1}</td>
                    <td className="py-5 pr-4">
                      {kelola ? (
                        <p className="text-body font-semibold">{k.nama}</p>
                      ) : (
                        // Tautan tetap ada supaya baris bisa dibuka lewat keyboard & pembaca layar
                        <Link to={href} onClick={(e) => e.stopPropagation()} className="block text-body font-semibold focus-visible:underline">
                          {k.nama}
                        </Link>
                      )}
                      {k.deskripsi && <p title={k.deskripsi} className="mt-2 line-clamp-3 font-light">{k.deskripsi}</p>}
                    </td>
                    <td className="py-5 pr-4">
                      <IndikatorTerkait kegiatan={k} detail={rencana.detail} />
                    </td>
                    <td className="py-5 pr-4">
                      <span title={k.opd} className="line-clamp-2 w-fit rounded-sm bg-grey-200 px-2.5 py-1 font-medium text-white">{k.opd}</span>
                    </td>
                    <td className="py-5 pr-4">
                      <p className="flex items-center gap-1">
                        <img src={userIcon} alt="" width={17} height={17} />
                        <span className="font-medium">{k.pic}</span>
                      </p>
                    </td>
                    <td className="py-5 pr-4 font-medium">
                      <p>
                        <span className="font-light">Mulai:</span> {formatTanggal(k.mulai)}
                      </p>
                      <p className="mt-2">
                        <span className="font-light">Selesai:</span> {formatTanggal(k.selesai)}
                      </p>
                      <PeringatanMulai kegiatan={k} className="mt-2" />
                    </td>
                    <td className="py-5 pr-4">
                      <StatusKegiatan status={status} />
                    </td>
                    {kelola && (
                      <td className="py-5 text-center">
                        {aksiBaris(k)}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        </>
        )}
      </section>

      {tampilan === 'tabel' && filtered.length > 0 && <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} />}

      <hr className="border-grey-75" />

      <PageHeader as="h2" title="Kalender Kegiatan" subtitle="Pantau dan kelola jadwal kegiatan secara terstruktur dalam satu kalender." />
      <KalenderKegiatan kegiatan={kegiatan} onOpen={buka} />

      {editing && (
        <KegiatanForm
          kegiatan={editing}
          indikator={editing.indikator ?? []}
          opds={rencana.opds}
          pics={rencana.pics}
          indikatorPilihan={rencana.indikator}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
      {dialogKonfirmasi}
      {kegiatanBaruId && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-grey-500/40 px-4" role="dialog" aria-modal="true" aria-labelledby="kegiatan-berhasil-title">
          <div className="flex w-full max-w-lg flex-col items-center gap-5 rounded-xl bg-white px-6 py-8 text-center shadow-xl sm:px-8 sm:py-9">
            <span className="grid size-16 place-items-center rounded-full bg-green-50 text-green-600">
              <Check size={34} strokeWidth={3} aria-hidden="true" />
            </span>
            <p id="kegiatan-berhasil-title" className="text-h3 font-semibold">Rencana kegiatan berhasil dibuat</p>
            <div className="flex w-full flex-col justify-center gap-3 sm:flex-row">
              <button type="button" onClick={() => setKegiatanBaruId(null)} className={buttonClass('secondary')}>
                Kembali
              </button>
              <button type="button" onClick={() => navigate(`/rencana-kegiatan/${kegiatanBaruId}`)} className={buttonClass()}>
                Lihat Kegiatan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RencanaKegiatan
