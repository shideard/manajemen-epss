import { Link, useNavigate } from 'react-router-dom'
import { FileStack } from 'lucide-react'
import { useKelolaVersiInstrumen } from '../../lib/store'
import { masaBerlaku, STATUS_VERSI } from './versiBantuan'
import { Badge, IkonTema, KeadaanKosong, Memuat, PageHeader } from '../../components/ui'
import { buttonClass } from '../../components/classes'
import addIcon from '../../assets/rencana/add-circle-fill.svg'

// Daftar versi instrumen EPSS; hanya Super Admin Bidang (akses halaman lewat menu, API memeriksa ulang)
function VersiInstrumen() {
  const muat = [useKelolaVersiInstrumen()]
  const [{ daftar }] = muat
  const navigate = useNavigate()

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={muat} bentuk="tabel" />
      <PageHeader title="Versi Instrumen" subtitle="Kelola versi instrumen EPSS: domain, aspek, indikator, kriteria level, dan persyaratan bukti dukung.">
        <Link to="/versi-instrumen/baru" className={buttonClass()}>
          <IkonTema src={addIcon} width={19} height={19} />
          Tambah Versi Instrumen
        </Link>
      </PageHeader>

      <section className="flex flex-col gap-3 rounded-lg bg-grey-500 px-2 pt-6 pb-2">
        <div className="flex flex-col gap-1 px-3">
          <h2 className="text-h3 text-lime-300">Daftar versi</h2>
          <p className="text-small text-white">Versi dipilih verifikator saat membuat periode evaluasi. Klik baris untuk melihat dan menyunting isinya.</p>
        </div>
        <div className="overflow-x-auto rounded-md bg-white px-2 py-3">
          <table className="w-full min-w-[960px] text-left text-body text-grey-500">
            <thead>
              <tr className="border-b border-grey-75 font-semibold">
                <th className="px-4 py-3">Kode Versi</th>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Masa Berlaku</th>
                <th className="px-4 py-3 text-center">Indikator</th>
                <th className="px-4 py-3 text-center">Dipakai Periode</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {daftar.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6">
                    <KeadaanKosong Ikon={FileStack} judul="Belum ada versi instrumen" pesan='Klik "Tambah Versi Instrumen" untuk mengimpor versi dari berkas CSV atau XLSX.' className="border-0" />
                  </td>
                </tr>
              )}
              {daftar.map((v) => {
                const href = `/versi-instrumen/${v.id}`
                return (
                  <tr key={v.id} onClick={() => navigate(href)} className="cursor-pointer border-b border-grey-75/50 transition-colors last:border-0 hover:bg-grey2-200">
                    <td className="px-4 py-3.5 font-semibold">
                      <Link to={href} onClick={(e) => e.stopPropagation()} className="focus-visible:underline">
                        {v.versi}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">{v.nama}</td>
                    <td className="px-4 py-3.5 text-small">{masaBerlaku(v)}</td>
                    <td className="px-4 py-3.5 text-center">{v.jumlah_indikator}</td>
                    <td className="px-4 py-3.5 text-center">{v.jumlah_periode}</td>
                    <td className="px-4 py-3.5 text-center">
                      <Badge tone={STATUS_VERSI[v.status]?.tone ?? 'grey'} className="text-small">{STATUS_VERSI[v.status]?.label ?? v.status}</Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default VersiInstrumen
