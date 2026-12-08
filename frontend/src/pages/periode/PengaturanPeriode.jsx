import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { usePeriode, useVersiInstrumen } from '../../lib/store'
import { includesText, paginate, validasiPeriode } from '../../lib/epss'
import { Badge, Field, FormError, IkonTema, Input, Memuat, Modal, ModalActions, PageHeader, Pagination, SearchBox, Select } from '../../components/ui'
import { buttonClass } from '../../components/classes'
import { useConfirm } from '../../components/useConfirm'
import addIcon from '../../assets/rencana/add-circle-fill.svg'
import listIcon from '../../assets/icons/list-unordered.svg'
import editIcon from '../../assets/rencana/edit-2-fill.svg'
import { Trash2 } from 'lucide-react'
import { toast } from '../../lib/toast'

const PAGE_SIZE = 7
const tahunIni = new Date().getFullYear()
// Tahun pertama: 5 tahun ke belakang s.d. 10 tahun ke depan, plus tahun periode yang sedang diedit bila di luar rentang itu
const opsiTahun = (tahunPeriode) => {
  const awal = Math.min(tahunIni - 5, Number(tahunPeriode) || tahunIni)
  return Array.from({ length: tahunIni + 10 - awal + 1 }, (_, i) => String(awal + i))
}

// Field form periode, dipakai modal Tambah Periode & halaman Konfigurasi
export function PeriodeFields({ periode = {}, disabled, namaAside, versiInstrumen }) {
  const [versiId, setVersiId] = useState(periode.versi_instrumen_id ?? '')
  const [tahun1, setTahun1] = useState(String(periode.tahun1 ?? tahunIni))
  // Opsi kosong di awal: belum memilih tetap terkirim sebagai '' (sama seperti sebelumnya)
  const opsiVersi = versiInstrumen.daftar.length
    ? [{ value: '', label: 'Pilih versi instrumen' }, ...versiInstrumen.daftar.map((versi) => ({ value: versi.id, label: `${versi.nama} (${versi.versi})` }))]
    : [{ value: '', label: versiInstrumen.loading ? 'Memuat versi instrumen...' : 'Versi instrumen tidak tersedia' }]

  return (
    <>
      <Field label="Nama Periode" aside={namaAside}>
        <Input name="nama" required disabled={disabled} defaultValue={periode.nama} placeholder="Contoh: EPSS Kota Bogor Siklus 2027–2028" />
      </Field>
      {/* grid-cols-1 = minmax(0,1fr): nama versi instrumen yang panjang dipotong, tidak melebarkan form */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field label="Tahun Pertama">
          <Select name="tahun1" disabled={disabled} value={tahun1} onChange={(e) => setTahun1(e.target.value)}>
            {opsiTahun(periode.tahun1).map((tahun) => (
              <option key={tahun}>{tahun}</option>
            ))}
          </Select>
        </Field>
        {/* Siklus selalu 2 tahun: tahun kedua mengikuti tahun pertama, hanya ditampilkan */}
        <Field label="Tahun Kedua">
          <Input disabled value={Number(tahun1) + 1} />
        </Field>
        <Field label="Versi Instrumen">
          {/* Select native seperti Tahun di sebelahnya: satu gaya kontrol dalam satu form (Dropdown untuk filter) */}
          {/* Nilai dikirim lewat input tersembunyi seperti sebelumnya, jadi tetap terkirim walau select-nya nonaktif */}
          <input type="hidden" name="versi_instrumen_id" value={versiId} />
          <Select value={versiId} onChange={(e) => setVersiId(e.target.value)} disabled={disabled || versiInstrumen.loading}>
            {opsiVersi.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Target Skor">
          <Input
            type="number"
            name="target"
            required
            min={1}
            max={5}
            step={0.01}
            disabled={disabled}
            defaultValue={periode.target}
            placeholder="Isi Target (1.00-5.00)"
          />
        </Field>
      </div>
    </>
  )
}

function TambahPeriode({ periode, versiInstrumen, onSave, onClose }) {
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const { data, error } = validasiPeriode(
      Object.fromEntries(new FormData(event.currentTarget)),
      periode
    )

    if (error) return setError(error)

    try {
      await onSave(data)
    } catch (err) {
      setError(err.message || 'Gagal menyimpan periode.')
    }
  }

  return (
    <Modal title="Tambah Periode Penilaian EPSS" onClose={onClose}>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-6 px-4 pt-6 pb-6 sm:px-8.5 sm:pt-7 sm:pb-8"
      >
        <PeriodeFields versiInstrumen={versiInstrumen} />
        {periode.length > 0 && (
          <Field label="Salin Rencana Kegiatan Dari">
            <Select name="salin_kegiatan_dari" defaultValue="">
              <option value="">Tidak, mulai kosong</option>
              {periode.map((p) => (
                <option key={p.id} value={p.id}>{p.nama} ({p.tahun1}–{p.tahun2})</option>
              ))}
            </Select>
            <span className="text-small font-normal text-grey-200">
              Tanggal digeser ke tahun periode baru. Indikator dicocokkan lewat kode; bukti dan berkas tidak ikut disalin.
            </span>
          </Field>
        )}
        <FormError>{error}</FormError>
        <ModalActions onCancel={onClose} />
      </form>
    </Modal>
  )
}

function PengaturanPeriode() {
  const dataHooks = [usePeriode(), useVersiInstrumen()]

  const [{
    periode,
    muat,
    tambah: tambahPeriode,
    hapus: hapusPeriode,
  }] = dataHooks

  const [, versiInstrumen] = dataHooks

  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [tambah, setTambah] = useState(false)
  const [konfirmasi, dialogKonfirmasi] = useConfirm()

  useEffect(() => {
    muat()
  }, [muat])  

  function hapus(p) {
    konfirmasi({
      title: 'Hapus Periode?',
      message: `Apakah kamu yakin ingin menghapus periode "${p.nama}"?`,
      confirmLabel: 'Hapus',
      danger: true,
      berhasil: `Periode "${p.nama}" dihapus.`,
      onConfirm: async () => {
        hapusPeriode(p.id)
      },
    })
  }

  const filtered = periode.filter((p) => includesText([p.nama, p.tahun1, p.tahun2], query))
  const { rows, page: currentPage, pageCount } = paginate(filtered, page, PAGE_SIZE)
  const versiNama = (p) => p.versi_instrumen_nama ?? versiInstrumen.daftar.find((versi) => versi.id === p.versi_instrumen_id)?.nama ?? '-'
  const statusBadge = (p) => (
    <Badge tone={p.status === 'AKTIF' ? 'green' : p.status === 'TERKUNCI' ? 'red' : 'yellow'} className="text-small">
      {p.status === 'AKTIF' ? 'Aktif' : p.status === 'TERKUNCI' ? 'Terkunci' : 'Draf'}
    </Badge>
  )
  // Area klik 32px; Hapus tidak solid supaya tidak lebih menonjol dari Konfigurasi
  const aksiBaris = (p) => (
    <span className="flex justify-center gap-2">
      <Link to={`/pengaturan-periode/${p.id}`} aria-label={`Konfigurasi ${p.nama}`} className="grid size-8 place-items-center rounded-sm bg-lime-300 hover:bg-lime-200">
        <img src={editIcon} alt="" width={22} height={22} />
      </Link>
      <button
        type="button"
        onClick={() => hapus(p)}
        disabled={p.terkunci || periode.length === 1}
        title={p.terkunci ? 'Periode terkunci tidak bisa dihapus' : periode.length === 1 ? 'Minimal harus ada satu periode' : undefined}
        aria-label={`Hapus ${p.nama}`}
        className="grid size-8 place-items-center rounded-sm border border-red-75 text-red-400 enabled:hover:bg-red-50 disabled:opacity-40"
      >
        <Trash2 aria-hidden="true" size={16} />
      </button>
    </span>
  )

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={dataHooks} bentuk="tabel" />
      <PageHeader title="Pengaturan Periode EPSS Biennial" subtitle="Atur siklus penilaian 2 tahunan dan target IPS tiap periode.">
        <button type="button" onClick={() => setTambah(true)} className={buttonClass()}>
          <IkonTema src={addIcon} width={19} height={19} />
          Tambah Periode
        </button>
      </PageHeader>

      <section className="rounded-lg border-5 border-dashed border-lime-500 bg-lime-300 px-2.5 pt-6 pb-2.5 max-sm:border-0 max-sm:bg-transparent max-sm:p-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-5 max-sm:px-0">
          <h2 className="flex items-center gap-2 text-h3">
            <img src={listIcon} alt="" width={32} height={32} className="rounded-xs bg-white" />
            Daftar Periode
          </h2>
          <SearchBox
            variant="grey"
            value={query}
            onChange={(value) => {
              setQuery(value)
              setPage(1)
            }}
            placeholder="Cari Periode..."
          />
        </div>

        {/* Ponsel: tiap periode jadi kartu, tabel hanya md ke atas */}
        <ul className="flex flex-col gap-2.5 md:hidden">
          {rows.length === 0 && <li className="rounded-lg bg-grey2-50 px-5 py-10 text-center text-small text-grey-200">Tidak ada periode yang cocok dengan pencarian.</li>}
          {rows.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 rounded-lg bg-grey2-50 px-4 py-4 text-small">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0">
                  <span className="block text-body font-semibold">{p.nama}</span>
                  {p.tahun1}/{p.tahun2}
                </p>
                {statusBadge(p)}
              </div>
              <p className="text-grey-200">{versiNama(p)}</p>
              <p className="flex gap-4 font-medium">
                <span>Target IPS: {p.target?.toFixed(2) ?? '-'}</span>
                <span>Actual IPS: {p.actual?.toFixed(2) ?? '-'}</span>
              </p>
              <div className="flex justify-end border-t border-grey-75/50 pt-3">{aksiBaris(p)}</div>
            </li>
          ))}
        </ul>
        <div className="overflow-x-auto rounded-lg border border-lime-500 bg-grey2-50 px-3 py-3 max-md:hidden">
          <table className="w-full min-w-[760px] text-center text-body text-grey-500">
            <thead>
              <tr className="border-b border-grey-75 font-semibold">
                <th className="w-[123px] py-4">Periode Penilaian</th>
                <th className="py-4">Nama Siklus</th>
                <th className="py-4">Versi Instrumen</th>
                <th className="py-4">Status</th>
                <th className="py-4">Target IPS</th>
                <th className="py-4">Actual IPS</th>
                <th className="py-4">Aksi</th>
              </tr>
            </thead>
            <tbody className="font-medium">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-16 text-grey-200">
                    Tidak ada periode yang cocok dengan pencarian.
                  </td>
                </tr>
              )}
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-grey-75/50 last:border-0">
                  <td className="py-3.5">
                    {p.tahun1}/{p.tahun2}
                  </td>
                  <td className="px-4 py-3.5">{p.nama}</td>
                  <td className="py-3.5">{versiNama(p)}</td>
                  <td className="py-3.5">
                    {statusBadge(p)}
                  </td>                  
                  <td className="py-3.5">{p.target?.toFixed(2) ?? '-'}</td>
                  <td className="py-3.5">{p.actual?.toFixed(2) ?? '-'}</td>
                  <td className="py-3.5">
                    {aksiBaris(p)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {filtered.length > 0 && <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} />}

      {tambah && (
        <TambahPeriode
          periode={periode}
          versiInstrumen={versiInstrumen}
          onSave={async (data) => {
            await tambahPeriode(data)
            setTambah(false)
            toast(data.salin_kegiatan_dari ? 'Periode ditambahkan beserta salinan rencana kegiatan.' : 'Periode ditambahkan.')
          }}
          onClose={() => setTambah(false)}
        />
      )}
      {dialogKonfirmasi}
    </div>
  )
}

export default PengaturanPeriode
