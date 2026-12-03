import { useState } from 'react'
import { Link } from 'react-router-dom'
import DomainBukti from './DomainBukti'
import { useBukti, useInstrumen, usePeriode, useSemuaKegiatan } from '../../lib/store'
import { formatTanggalWaktu, includesText, paginate } from '../../lib/epss'
import { Inbox } from 'lucide-react'
import { Dropdown, KeadaanKosong, Memuat, PageHeader, Pagination, SearchBox, StatusBukti } from '../../components/ui'

const PAGE_SIZE = 5

function  VerifikasiBukti() {
  const { aktif } = usePeriode()
  const kegiatanData = useSemuaKegiatan(aktif?.id)
  const buktiData = useBukti()
  const instrumenData = useInstrumen(aktif?.id)
  const muat = [kegiatanData, buktiData, instrumenData]
  const { kegiatan } = kegiatanData
  const { bukti } = buktiData
  const { byId: indikatorById } = instrumenData
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [filterIndikator, setFilterIndikator] = useState('semua')

  const namaKegiatan = Object.fromEntries(kegiatan.map((k) => [k.id, k.nama]))
  const levelTarget = Object.fromEntries(kegiatan.map((k) => [k.id, k.levelTarget]))
  const ajuan = Object.values(bukti)
    .filter((b) => b.status === 'menunggu' && namaKegiatan[b.kegiatanId])
    .filter((b) => includesText([indikatorById[b.indikatorId]?.nama, namaKegiatan[b.kegiatanId], b.pengaju], query))
    // Terbaru diajukan di atas
    .sort((a, b) => (b.diajukan ?? '').localeCompare(a.diajukan ?? ''))
  const { rows, page: currentPage, pageCount } = paginate(ajuan, page, PAGE_SIZE)

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={muat} bentuk="daftar" />
      <PageHeader title="Verifikasi Bukti Dukung" subtitle="Periksa ajuan level indikator dari operator, lalu setujui atau kirim revisi." />
      <PageHeader as="h2" title="Ajuan Terbaru">
        <SearchBox
          value={query}
          onChange={(value) => {
            setQuery(value)
            setPage(1)
          }}
          placeholder="Cari indikator..."
          className="w-full sm:w-[330px]"
        />
      </PageHeader>

      <ul className="flex flex-col gap-4">
        {rows.length === 0 && (
          <li>
            <KeadaanKosong Ikon={Inbox} judul={query ? 'Tidak ada ajuan yang cocok' : 'Semua ajuan sudah diperiksa'} pesan={query ? 'Coba kata kunci indikator yang lain.' : 'Tidak ada ajuan yang menunggu verifikasi. Ajuan baru dari operator akan muncul di sini.'} />
          </li>
        )}
        {rows.map((b) => {
          const indikator = indikatorById[b.indikatorId]
          if (!indikator) return null
          return (
            <li key={`${b.kegiatanId}:${b.indikatorId}`}>
              <Link
                to={`/verifikasi-bukti-dukung/${b.kegiatanId}/${b.indikatorId}`}
                // Tidak wrap: teks panjang turun baris di kolom kiri, status selalu di kanan
                className="flex items-center justify-between gap-4 rounded-lg bg-white px-4 py-4 transition duration-300 ease-out-quint hover:-translate-y-0.5 hover:shadow-md sm:px-7"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="font-semibold">
                    Indikator {indikator.nomor}: {indikator.nama} · Level {levelTarget[b.kegiatanId]?.[b.indikatorId] ?? 1}
                  </span>
                  <span className="flex flex-col gap-x-4 gap-y-1 font-light text-grey-200 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-y-0">
                    <span>
                      Pengaju: <span className="font-medium">{b.pengaju}</span>
                    </span>
                    <span aria-hidden className="hidden text-grey-75 sm:inline">
                      |
                    </span>
                    <span>
                      Kegiatan : <span className="font-medium">{namaKegiatan[b.kegiatanId]}</span>
                    </span>
                  </span>
                </span>
                <span className="flex max-w-40 shrink-0 flex-col items-end gap-1.5 text-right sm:max-w-none">
                  <StatusBukti status="menunggu" className="text-small" />
                  <span className="text-small font-light text-grey-200">Diajukan pada {formatTanggalWaktu(b.diajukan)}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>

      {ajuan.length > 0 && <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} />}

      <PageHeader as="h2" title="Status per Indikator">
        <Dropdown
          label="Filter indikator"
          value={filterIndikator}
          onChange={setFilterIndikator}
          options={[
            { value: 'semua', label: 'Semua indikator' },
            { value: 'terverifikasi', label: 'Sudah punya level terverifikasi' },
            { value: 'menunggu', label: 'Ada ajuan menunggu' },
            { value: 'belum', label: 'Belum ada level terverifikasi' },
          ]}
          className="w-full sm:w-[260px]"
        />
      </PageHeader>
      <div className="flex flex-col gap-6">
        <DomainBukti filterIndikator={filterIndikator} verifikator />
      </div>
    </div>
  )
}

export default VerifikasiBukti
