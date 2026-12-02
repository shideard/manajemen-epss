import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { TidakTersedia } from '../../components/HalamanGalat'
import { PeriodeFields } from './PengaturanPeriode'
import { useBukti, useInstrumen, usePeriode, useVersiInstrumen } from '../../lib/store'
import { predikat, PREDIKAT_TONE, riwayatIps, validasiPeriode } from '../../lib/epss'
import { toast } from '../../lib/toast'
import { Badge, Memuat, PageHeader } from '../../components/ui'
import { buttonClass } from '../../components/classes'
import { useConfirm } from '../../components/useConfirm'

const formatWaktu = (iso) => new Date(iso).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' }).replace(' ', '   ')

function KonfigurasiPeriode() {
  const { id } = useParams()
  const muat = [usePeriode(), useBukti(id), useVersiInstrumen(), useInstrumen(id)]
  const [{
    periode,
    ubah: ubahPeriode,
    kunci: kunciPeriode,
    aktifkan: aktifkanPeriode,
  }, { bukti }, versiInstrumen, instrumen] = muat
  const [pesan, setPesan] = useState('')
  const [konfirmasi, dialogKonfirmasi] = useConfirm()

  const p = periode.find((item) => item.id === id)
  if (!p && muat.some((d) => d.loading || d.error)) return <Memuat dari={muat} bentuk="detail" />
  if (!p) return <TidakTersedia apa="Periode" kembaliKe="/pengaturan-periode" kembaliLabel="Kembali ke Pengaturan Periode" />

  const lainnya = periode.filter((item) => item.id !== id && item.actual != null)
  const riwayat = riwayatIps(Object.values(bukti), instrumen.indikator)
  const ubah = (perubahan) => ubahPeriode(id, perubahan)

  async function handleSubmit(event) {
    event.preventDefault()

    const { data, error } = validasiPeriode(
      Object.fromEntries(new FormData(event.currentTarget)),
      periode.filter((item) => item.id !== id),
    )

    if (error) {
      setPesan(error)
      return
    }

    try {
      await ubah(data)
      setPesan('')
      toast('Konfigurasi berhasil disimpan.')
    } catch (error) {
      setPesan(error.message || 'Gagal menyimpan konfigurasi.')
    }
  }

  function kunci() {
    konfirmasi({
      title: 'Kunci Periode',
      message: `Kunci periode "${p.nama}"? Data dan skor IPS akan dibekukan dan tidak bisa diubah lagi.`,
      confirmLabel: 'Kunci Periode',
      danger: true,
      onConfirm: async () => {
        try {
          await kunciPeriode(p.id)
          setPesan('')
          toast('Periode berhasil dikunci.')
        } catch (error) {
          setPesan(error.message || 'Gagal mengunci periode.')
        }
      },
    })
  }

  function aktifkan() {
    const terkunci = p.status === 'TERKUNCI'
    konfirmasi({
      title: terkunci ? 'Aktifkan Kembali Periode?' : 'Aktifkan Periode?',
      message: `Apakah kamu yakin ingin ${terkunci ? 'mengaktifkan kembali' : 'mengaktifkan'} periode "${p.nama}"?`,
      confirmLabel: terkunci ? 'Aktifkan Kembali' : 'Aktifkan',
      onConfirm: async () => {
        await aktifkanPeriode(p.id)
        setPesan('')
        toast(terkunci ? 'Periode berhasil diaktifkan kembali.' : 'Periode berhasil diaktifkan.')
      },
    })
  }

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={muat} bentuk="detail" />
      <PageHeader
        back="/pengaturan-periode"
        title="Konfigurasi Periode & Target IPS"
        subtitle="Atur nama, tahun, versi instrumen, dan target IPS periode ini."
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[3fr_2fr]">
        {/* key: form di-reset saat pindah periode */}
        <form key={p.id} onSubmit={handleSubmit} className="flex flex-col gap-6 rounded-lg bg-white p-4 sm:p-6">
          <PeriodeFields
            periode={p}
            versiInstrumen={versiInstrumen}
            disabled={p.terkunci}
            namaAside={
              <Badge
                tone={
                  p.status === 'TERKUNCI'
                    ? 'red'
                    : p.status === 'AKTIF'
                      ? 'green'
                      : 'yellow'
                }
                className="text-small font-normal"
              >
                {p.status === 'TERKUNCI'
                  ? 'Periode terkunci'
                  : p.status === 'AKTIF'
                    ? 'Periode Aktif'
                    : 'Belum Diaktifkan'}
              </Badge>
            }
          />
          {pesan && (
            <p role="status" className="text-small text-grey-200">
              {pesan}
            </p>
          )}
          {!p.terkunci && (
            <div className="mt-auto flex flex-col gap-8">
              <button type="submit" className={buttonClass()}>
                Simpan konfigurasi
              </button>

              {/* Zona berbahaya: dipisah dari Simpan supaya tidak terklik bersamaan; konfirmasinya tetap lewat modal */}
              {p.status === 'AKTIF' && (
                <div className="flex flex-col gap-3 border-t border-grey-75 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-small text-grey-200">
                    <span className="block font-semibold text-red-400">Kunci periode</span>
                    Data periode ini dibekukan dan tidak bisa diubah lagi.
                  </p>
                  <button type="button" onClick={kunci} className={buttonClass('dangerOutline')}>
                    Kunci Periode
                  </button>
                </div>
              )}
            </div>
          )}
          {['DRAFT', 'TERKUNCI'].includes(p.status) && (
            <button
              type="button"
              onClick={aktifkan}
              className={buttonClass()}
            >
              {p.status === 'TERKUNCI' ? 'Aktifkan Kembali Periode' : 'Aktifkan Periode'}
            </button>
          )}
        </form>

        <section className="flex flex-col gap-3 rounded-lg bg-grey-500 px-2 pt-6 pb-2">
          <h2 className="px-3 text-h3 text-lime-300">Skor IPS Tahun Sebelumnya</h2>
          <div className="max-h-[364px] flex-1 overflow-y-auto rounded-md bg-white px-2 py-5">
            <table className="w-full text-center text-body text-grey-500">
              <thead>
                <tr className="border-b border-grey-75 font-semibold">
                  <th className="pb-3">Periode</th>
                  <th className="pb-3">Target Skor</th>
                  <th className="pb-3">Actual Skor</th>
                  <th className="pb-3">Selisih</th>
                </tr>
              </thead>
              <tbody className="font-medium">
                {lainnya.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-grey-200">
                      Belum ada periode yang dikunci.
                    </td>
                  </tr>
                )}
                {lainnya.map((item) => (
                  <tr key={item.id} className="border-b border-grey-75/50 last:border-0">
                    <td className="py-4">
                      {item.tahun1} - {item.tahun2}
                    </td>
                    <td className="py-4">{item.target.toFixed(2)}</td>
                    <td className="py-4">{item.actual.toFixed(2)}</td>
                    <td className="py-4">{(item.actual - item.target).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-3 rounded-lg bg-grey-500 px-2 pt-6 pb-2">
        <div className="flex flex-col gap-2 px-3">
          <h2 className="text-h3 text-lime-300">Riwayat Snapshot Skor IPS</h2>
          <p className="text-grey-50">Log kalkulasi indeks resmi yang terekam setiap kali terjadi verifikasi bukti dan penetapan capaian indikator oleh Walidata.</p>
        </div>
        <div className="overflow-x-auto rounded-md bg-white px-2 py-5">
          <table className="w-full min-w-[640px] text-center text-body text-grey-500">
            <thead>
              <tr className="border-b border-grey-75 font-semibold">
                <th className="pb-3">Waktu Kalkulasi</th>
                <th className="pb-3">Nilai Skor IPS</th>
                <th className="pb-3">Predikat Skor</th>
                <th className="pb-3">Riwayat Perubahan</th>
              </tr>
            </thead>
            <tbody className="font-medium">
              {riwayat.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-10 text-grey-200">
                    Belum ada snapshot. Snapshot terekam setiap ajuan bukti dukung diverifikasi terpenuhi.
                  </td>
                </tr>
              )}
              {riwayat.map((s) => (
                <tr key={s.id} className="border-b border-grey-75/50 last:border-0">
                  <td className="py-3 whitespace-pre">{formatWaktu(s.waktu)}</td>
                  <td className="py-3">{s.nilai.toFixed(2)}</td>
                  <td className="py-3">
                    <Badge tone={PREDIKAT_TONE[predikat(s.nilai)]} className="w-[149px]">
                      {predikat(s.nilai)}
                    </Badge>
                  </td>
                  <td className="py-3">{s.perubahan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {dialogKonfirmasi}
    </div>
  )
}

export default KonfigurasiPeriode
