import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Plus,
  Search,
  FileSpreadsheet,
  Layers,
  Database,
  Sparkles,
  ChevronRight,
  Filter,
  Gauge,
  Printer,
  Lightbulb,
  ClipboardCheck,
} from 'lucide-react'
import { ROLES } from '../../config/menu'
import { Badge, Field, FormError, Modal } from '../../components/ui'
import { buttonClass, fieldClass } from '../../components/classes'

// Status pelaporan metadata -> nada badge bersama. Draft memakai nada netral
// `grey` supaya status awal tidak terbaca sebagai peringatan.
const STATUS_TONE = {
  Draft: 'grey',
  'Sedang diperiksa': 'blue',
  'Perlu perbaikan': 'yellow',
  Ditolak: 'red',
  Diterima: 'green',
}

function MetricCard({ title, value, subtitle, icon: Icon, colorClass }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-grey-50 bg-white p-6 shadow-xs">
      <div>
        <p className="text-small font-medium text-grey-200">{title}</p>
        <p className="mt-1 text-h1 font-bold text-grey-300 leading-none">{value}</p>
        <p className="mt-2 text-small text-grey-75">{subtitle}</p>
      </div>
      <div className={`flex size-13 items-center justify-center rounded-2xl ${colorClass}`}>
        <Icon size={26} />
      </div>
    </div>
  )
}

function DaftarMetadata({
  submissions,
  memuat,
  onOpenCreate,
  onOpenEdit,
  onOpenVariabel,
  onOpenIndikator,
  onCetakPdf,
  onPutuskan,
  jumlahVariabelTerisi,
  jumlahIndikatorTerisi,
}) {
  const { user } = useOutletContext()
  const isOperator = user?.role === ROLES.OPERATOR
  const isVerifikator = user?.role === ROLES.VERIFIKATOR

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [targetPutusan, setTargetPutusan] = useState(null)
  const [keputusan, setKeputusan] = useState('Diterima')
  const [catatan, setCatatan] = useState('')
  const [galatPutusan, setGalatPutusan] = useState('')
  const [memprosesPutusan, setMemprosesPutusan] = useState(false)

  const bukaDialogPutusan = (item) => {
    setTargetPutusan(item)
    setKeputusan('Diterima')
    setCatatan('')
    setGalatPutusan('')
  }

  const tutupDialogPutusan = () => {
    if (memprosesPutusan) return
    setTargetPutusan(null)
    setGalatPutusan('')
  }

  const kirimPutusan = async (e) => {
    e.preventDefault()
    if (!targetPutusan) return

    if ((keputusan === 'Perlu perbaikan' || keputusan === 'Ditolak') && !catatan.trim()) {
      setGalatPutusan('Catatan verifikator wajib diisi untuk keputusan Perlu perbaikan atau Ditolak.')
      return
    }

    setMemprosesPutusan(true)
    setGalatPutusan('')
    try {
      await onPutuskan?.(targetPutusan, {
        keputusan,
        catatan: catatan.trim() || null,
      })
      setTargetPutusan(null)
    } catch (err) {
      setGalatPutusan(err.message || 'Gagal menyimpan keputusan verifikasi.')
    } finally {
      setMemprosesPutusan(false)
    }
  }

  // Metrik ringkas dihitung dari baris yang benar-benar terisi di server,
  // bukan dari perkiraan per pengajuan.
  const totalVariabel = submissions.reduce(
    (jumlah, item) => jumlah + (jumlahVariabelTerisi?.(item.id) || 0),
    0
  )
  const totalIndikator = submissions.reduce(
    (jumlah, item) => jumlah + (jumlahIndikatorTerisi?.(item.id) || 0),
    0
  )
  // Persentase pengajuan yang memakai saran formulir historis.
  const persenDenganSaran = submissions.length
    ? Math.round(
        (submissions.filter((s) => s.aiAssisted).length / submissions.length) * 100
      )
    : 0

  const filtered = submissions.filter((item) => {
    const matchQuery =
      item.judulKegiatan?.toLowerCase().includes(query.toLowerCase()) ||
      item.instansi?.toLowerCase().includes(query.toLowerCase()) ||
      item.id?.toLowerCase().includes(query.toLowerCase())
    const matchStatus = statusFilter === 'Semua' || item.status === statusFilter
    return matchQuery && matchStatus
  })

  // Status counters for summary
  const statusCounts = {
    Draft: submissions.filter((s) => s.status === 'Draft').length,
    'Sedang diperiksa': submissions.filter((s) => s.status === 'Sedang diperiksa').length,
    'Perlu perbaikan': submissions.filter((s) => s.status === 'Perlu perbaikan').length,
    Ditolak: submissions.filter((s) => s.status === 'Ditolak').length,
    Diterima: submissions.filter((s) => s.status === 'Diterima').length,
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Metadata Statistik Kegiatan"
          value={submissions.length}
          subtitle="Kegiatan terdaftar di Kota Bogor"
          icon={FileSpreadsheet}
          colorClass="bg-lime-100 text-grey-300"
        />
        <MetricCard
          title="Metadata Statistik Variabel"
          value={totalVariabel}
          subtitle="Karakteristik data terstandar"
          icon={Database}
          colorClass="bg-green-50 text-green-600"
        />
        <MetricCard
          title="Metadata Statistik Indikator"
          value={totalIndikator}
          subtitle="Output capaian statistik"
          icon={Layers}
          colorClass="bg-blue-50 text-blue-500"
        />
        <MetricCard
          title="Pengajuan Memakai Saran"
          value={`${persenDenganSaran}%`}
          subtitle="Berbantuan formulir historis"
          icon={Lightbulb}
          colorClass="bg-grey-300 text-lime-300"
        />
      </div>

      {/* Main Table Card */}
      <div className="rounded-2xl border border-grey-50 bg-white p-7 shadow-xs flex flex-col gap-5">
        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-grey-75"
            />
            <input
              type="text"
              placeholder="Cari judul kegiatan, instansi, atau ID..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border border-grey-75/60 py-2.5 pl-10 pr-4 text-small text-grey-300 placeholder:text-grey-200 focus:border-grey-300 focus:ring-1 focus:ring-grey-300 outline-none transition"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-grey-200" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-grey-75/60 bg-white px-3 py-2 text-small text-grey-300 focus:border-grey-300 outline-none transition"
              >
                <option value="Semua">Semua Status</option>
                <option value="Draft">Draft</option>
                <option value="Sedang diperiksa">Sedang Diperiksa</option>
                <option value="Perlu perbaikan">Perlu Perbaikan</option>
                <option value="Ditolak">Ditolak</option>
                <option value="Diterima">Diterima</option>
              </select>
            </div>

            {isOperator && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="flex shrink-0 items-center gap-2 rounded-full bg-grey-300 px-5 py-2.5 text-small font-bold text-lime-300 shadow hover:bg-grey-500 transition"
              >
                <Plus size={16} />
                Lapor Metadata Baru
              </button>
            )}
          </div>
        </div>

        {/* Table of Submissions */}
        <div className="overflow-x-auto rounded-xl border border-grey-50">
          <table className="w-full text-left text-small">
            <thead className="bg-grey2-75 text-grey-300 font-semibold border-b border-grey-50">
              <tr>
                <th className="py-3 px-4">ID & Judul Kegiatan</th>
                <th className="py-3 px-4">Instansi Penyelenggara</th>
                <th className="py-3 px-4">Tahun</th>
                <th className="py-3 px-4">Cara Pengumpulan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Bantuan Saran</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-grey-50">
              {memuat && submissions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-grey-200">
                    Memuat daftar pengajuan metadata…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-grey-200">
                    {submissions.length === 0
                      ? 'Belum ada pelaporan metadata tersimpan. Mulai dengan "Lapor Metadata Baru".'
                      : 'Tidak ada pelaporan metadata yang cocok dengan pencarian.'}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-grey2-75/40 transition">
                    <td className="py-3.5 px-4">
                      <span className="text-small font-mono text-grey-200 block">{item.id}</span>
                      <strong className="text-body text-grey-300 block font-semibold leading-snug">
                        {item.judulKegiatan}
                      </strong>
                    </td>
                    <td className="py-3.5 px-4 text-grey-200">{item.instansi}</td>
                    <td className="py-3.5 px-4 font-medium text-grey-300">{item.tahun}</td>
                    <td className="py-3.5 px-4 text-grey-200">{item.caraPengumpulan}</td>
                    <td className="py-3.5 px-4">
                      <Badge tone={STATUS_TONE[item.status] || 'grey'} className="px-3! py-0.5! text-small font-bold">
                        {item.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      {item.aiAssisted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-lime-100 px-2 py-0.5 text-caption font-bold text-grey-300 border border-lime-300">
                          <Sparkles size={11} className="text-lime-500" />
                          Dengan rekomendasi
                        </span>
                      ) : (
                        <span className="text-small text-grey-75">Manual</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenVariabel(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-grey-75/60 px-3 py-1 text-small font-semibold text-grey-300 hover:border-grey-300 hover:bg-white transition"
                          title="Buka Metadata Statistik Variabel untuk kegiatan ini"
                        >
                          <Database size={13} />
                          <span>Variabel</span>
                          {jumlahVariabelTerisi && jumlahVariabelTerisi(item.id) > 0 && (
                            <span className="rounded-full bg-green-50 px-1.5 text-caption font-bold text-green-600 border border-green-300">
                              {jumlahVariabelTerisi(item.id)}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenIndikator(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-grey-75/60 px-3 py-1 text-small font-semibold text-grey-300 hover:border-grey-300 hover:bg-white transition"
                          title="Buka Metadata Statistik Indikator untuk kegiatan ini"
                        >
                          <Gauge size={13} />
                          <span>Indikator</span>
                          {jumlahIndikatorTerisi && jumlahIndikatorTerisi(item.id) > 0 && (
                            <span className="rounded-full bg-green-50 px-1.5 text-caption font-bold text-green-600 border border-green-300">
                              {jumlahIndikatorTerisi(item.id)}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCetakPdf(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-grey-75/60 px-3 py-1 text-small font-semibold text-grey-300 hover:border-grey-300 hover:bg-white transition"
                          title="Cetak PDF dokumen lengkap: formulir kegiatan, rekap variabel, dan rekap indikator"
                        >
                          <Printer size={13} />
                          <span>PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEdit(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-grey-75/60 px-3 py-1 text-small font-semibold text-grey-300 hover:border-grey-300 hover:bg-white transition"
                        >
                          <span>Buka Form</span>
                          <ChevronRight size={14} />
                        </button>
                        {isVerifikator && item.status === 'Sedang diperiksa' && (
                          <button
                            type="button"
                            onClick={() => bukaDialogPutusan(item)}
                            className="inline-flex items-center gap-1 rounded-lg bg-grey-300 px-3 py-1 text-small font-bold text-lime-300 hover:bg-grey-500 transition"
                          >
                            <ClipboardCheck size={13} />
                            <span>Putuskan</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Ringkasan Status Progres ala INDAH BPS */}
        <div className="mt-2 rounded-xl border border-grey-50 bg-grey2-75/50 p-4">
          <p className="text-small font-bold text-grey-300 mb-2">
            Status Ringkasan Pelaporan (Monitoring Walidata):
          </p>
          <div className="flex flex-wrap gap-3">
            {Object.entries(statusCounts).map(([status, count]) => (
              <div
                key={status}
                className="flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 border border-grey-50 text-small"
              >
                <span className="text-grey-200 font-medium">{status}:</span>
                <span className="font-bold text-grey-300">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {targetPutusan && (
        <Modal
          title={`Putuskan Pengajuan (${targetPutusan.id})`}
          width={560}
          onClose={tutupDialogPutusan}
        >
          <form onSubmit={kirimPutusan} className="flex flex-col gap-5 px-4 pt-6 pb-6 sm:px-8.5 sm:pt-7 sm:pb-8">
            <div className="rounded-lg border border-grey-50 bg-grey2-75/60 p-4 text-small">
              <p className="font-bold text-grey-300">{targetPutusan.judulKegiatan || '-'}</p>
              <p className="mt-1 text-grey-200">
                {targetPutusan.instansi || '-'}
                {targetPutusan.pembuat ? ` • Pengaju: ${targetPutusan.pembuat}` : ''}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-body font-semibold text-grey-500">Keputusan Verifikasi</span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  { nilai: 'Diterima', label: 'Diterima', kelasAktif: 'border-green-500 bg-green-50 text-green-600' },
                  { nilai: 'Perlu perbaikan', label: 'Perlu perbaikan', kelasAktif: 'border-yellow-500 bg-yellow-50 text-yellow-500' },
                  { nilai: 'Ditolak', label: 'Ditolak (Final)', kelasAktif: 'border-red-500 bg-red-50 text-red-500' },
                ].map((opsi) => {
                  const aktif = keputusan === opsi.nilai
                  return (
                    <button
                      key={opsi.nilai}
                      type="button"
                      disabled={memprosesPutusan}
                      onClick={() => {
                        setKeputusan(opsi.nilai)
                        setGalatPutusan('')
                      }}
                      aria-pressed={aktif}
                      className={`rounded-md border px-3 py-2.5 text-small font-semibold transition ${
                        aktif
                          ? opsi.kelasAktif
                          : 'border-grey-75 bg-white text-grey-200 hover:border-grey-200'
                      }`}
                    >
                      {opsi.label}
                    </button>
                  )
                })}
              </div>
              {keputusan === 'Ditolak' && (
                <p className="text-small text-red-500">
                  Status Ditolak bersifat final: operator tidak dapat merevisi pengajuan ini dan harus membuat pengajuan baru.
                </p>
              )}
            </div>

            <Field
              label={
                keputusan === 'Diterima'
                  ? 'Catatan Verifikator (opsional)'
                  : 'Catatan Verifikator (wajib)'
              }
            >
              <textarea
                rows={4}
                value={catatan}
                disabled={memprosesPutusan}
                onChange={(e) => {
                  setCatatan(e.target.value)
                  setGalatPutusan('')
                }}
                placeholder={
                  keputusan === 'Diterima'
                    ? 'Tambahkan catatan bila diperlukan...'
                    : 'Tuliskan bagian yang perlu diperbaiki atau alasan penolakan...'
                }
                className={`${fieldClass} py-3`}
              />
            </Field>

            <FormError>{galatPutusan}</FormError>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={tutupDialogPutusan}
                disabled={memprosesPutusan}
                className={buttonClass('secondary')}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={memprosesPutusan}
                className={buttonClass(keputusan === 'Ditolak' ? 'danger' : 'primary')}
              >
                {memprosesPutusan ? 'Menyimpan...' : 'Simpan Keputusan'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default DaftarMetadata
