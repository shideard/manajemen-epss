import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { useDetailVersiInstrumen } from '../../lib/store'
import { buatXlsx, instrumenKeBaris, LEBAR_KOLOM } from '../../lib/instrumenImpor'
import { Badge, Field, FormError, Input, Memuat, Modal, ModalActions, Notice, PageHeader, Select } from '../../components/ui'
import { TidakTersedia } from '../../components/HalamanGalat'
import { buttonClass, fieldClass } from '../../components/classes'
import { toast } from '../../lib/toast'
import { daftarPesanError, fmtBobot, masaBerlaku, STATUS_VERSI, unduhBerkasLokal } from './versiBantuan'

const pesanError = (err) => daftarPesanError(err).join(' ')
const NAMA_LEVEL = ['Rintisan', 'Terkelola', 'Terstandarisasi', 'Terpadu', 'Optimum']

function VersiForm({ versi, onSave, onClose }) {
  const [error, setError] = useState('')
  const [mengirim, setMengirim] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setMengirim(true)
    setError('')
    try {
      await onSave({ ...data, berlaku_sampai: data.berlaku_sampai || null })
    } catch (err) {
      setError(pesanError(err))
      setMengirim(false)
    }
  }

  return (
    <Modal title="Ubah Data Versi" width={723} onClose={onClose}>
      <form onSubmit={submit} className="px-4 pt-6 pb-6 sm:px-9 sm:pt-7 sm:pb-8">
        <fieldset disabled={mengirim} aria-busy={mengirim} className="flex flex-col gap-5.5">
          <div className="grid gap-5.5 sm:grid-cols-2">
            <Field label="Nama Versi">
              <Input name="nama" required maxLength={255} defaultValue={versi.nama} />
            </Field>
            <Field label="Kode Versi">
              <Input name="versi" required maxLength={50} defaultValue={versi.versi} />
            </Field>
            <Field label="Berlaku Mulai">
              <Input type="date" name="berlaku_mulai" required defaultValue={versi.berlaku_mulai} />
            </Field>
            <Field label="Berlaku Sampai" aside={<span className="text-small font-normal text-grey-200">Opsional</span>}>
              <Input type="date" name="berlaku_sampai" defaultValue={versi.berlaku_sampai ?? ''} />
            </Field>
            <Field label="Status">
              <Select name="status" defaultValue={versi.status}>
                {Object.entries(STATUS_VERSI).map(([value, { label }]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </Select>
            </Field>
          </div>
          <FormError>{error}</FormError>
          <ModalActions onCancel={onClose} submitLabel={mengirim ? 'Menyimpan...' : 'Simpan'} />
        </fieldset>
      </form>
    </Modal>
  )
}

// Sunting isi satu indikator. Kalau indikator sudah punya ajuan bukti, jumlah persyaratan per level dikunci
// (centang ajuan disimpan per urutan persyaratan), tetapi teksnya tetap bisa diubah.
function IndikatorForm({ indikator, onSave, onClose }) {
  const terkunci = indikator.punya_ajuan
  const [nama, setNama] = useState(indikator.nama)
  const [deskripsi, setDeskripsi] = useState(indikator.deskripsi ?? '')
  const [level, setLevel] = useState(() => indikator.level.map((l) => ({ level: l.level, kriteria: l.kriteria, persyaratan: [...l.persyaratan] })))
  const [error, setError] = useState('')
  const [mengirim, setMengirim] = useState(false)

  const ubahLevel = (i, fn) => setLevel((semua) => semua.map((l, j) => (j === i ? fn(l) : l)))

  async function submit(event) {
    event.preventDefault()
    setMengirim(true)
    setError('')
    try {
      await onSave({
        nama: nama.trim(),
        deskripsi: deskripsi.trim() || null,
        level: level.map((l) => ({ ...l, kriteria: l.kriteria.trim(), persyaratan: l.persyaratan.map((p) => p.trim()) })),
      })
    } catch (err) {
      setError(pesanError(err))
      setMengirim(false)
    }
  }

  return (
    <Modal title={`Sunting Indikator ${indikator.kode}`} width={900} onClose={onClose}>
      <form onSubmit={submit} className="px-4 pt-6 pb-6 sm:px-9 sm:pt-7 sm:pb-8">
        <fieldset disabled={mengirim} aria-busy={mengirim} className="flex flex-col gap-5.5">
          {terkunci && (
            <Notice tone="yellow" className="flex items-start gap-2 text-small">
              <Lock size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>Indikator ini sudah memiliki ajuan bukti dukung, jadi jumlah persyaratan tiap level tidak bisa ditambah atau dikurangi. Teks kriteria dan persyaratan tetap bisa diubah.</span>
            </Notice>
          )}
          <p className="text-small text-grey-200">Kode ({indikator.kode}) dan bobot ({fmtBobot(indikator.bobot)} dari aspek) tidak diubah di sini. Untuk mengubah struktur atau bobot, impor sebagai versi instrumen baru.</p>
          <Field label="Nama Indikator">
            <Input value={nama} onChange={(e) => setNama(e.target.value)} required maxLength={255} />
          </Field>
          <Field label="Deskripsi" aside={<span className="text-small font-normal text-grey-200">Opsional</span>}>
            <textarea value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} maxLength={5000} rows={3} className={`${fieldClass} resize-y py-3`} />
          </Field>

          {level.map((l, i) => (
            <section key={l.level} className="flex flex-col gap-3 rounded-md border border-grey-75 p-4">
              <h3 className="font-semibold">Level {l.level} · {NAMA_LEVEL[l.level - 1]}</h3>
              <Field label="Kriteria">
                <textarea value={l.kriteria} onChange={(e) => ubahLevel(i, (x) => ({ ...x, kriteria: e.target.value }))} required maxLength={5000} rows={2} className={`${fieldClass} resize-y py-3`} />
              </Field>
              <div className="flex flex-col gap-2">
                <span className="font-semibold">Persyaratan Bukti Dukung</span>
                <ol className="flex flex-col gap-2">
                  {l.persyaratan.map((p, j) => (
                    <li key={j} className="flex items-start gap-2">
                      <span className="mt-3 w-5 shrink-0 text-right text-small text-grey-200">{j + 1}.</span>
                      <textarea
                        aria-label={`Persyaratan ${j + 1} Level ${l.level}`}
                        value={p}
                        onChange={(e) => ubahLevel(i, (x) => ({ ...x, persyaratan: x.persyaratan.map((q, k) => (k === j ? e.target.value : q)) }))}
                        required
                        maxLength={5000}
                        rows={2}
                        className={`${fieldClass} resize-y py-2.5`}
                      />
                      {!terkunci && (
                        <button
                          type="button"
                          onClick={() => ubahLevel(i, (x) => ({ ...x, persyaratan: x.persyaratan.filter((_, k) => k !== j) }))}
                          disabled={l.persyaratan.length === 1}
                          aria-label={`Hapus persyaratan ${j + 1} Level ${l.level}`}
                          title={l.persyaratan.length === 1 ? 'Minimal satu persyaratan' : 'Hapus persyaratan'}
                          className="mt-1.5 grid size-8 shrink-0 place-items-center rounded-sm border border-red-75 text-red-400 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
                {!terkunci && (
                  <button
                    type="button"
                    onClick={() => ubahLevel(i, (x) => ({ ...x, persyaratan: [...x.persyaratan, ''] }))}
                    disabled={l.persyaratan.length >= 30}
                    className={`self-start ${buttonClass('outline', 'sm')}`}
                  >
                    <Plus size={14} aria-hidden="true" />
                    Tambah Persyaratan
                  </button>
                )}
              </div>
            </section>
          ))}

          <FormError>{error}</FormError>
          <ModalActions onCancel={onClose} submitLabel={mengirim ? 'Menyimpan...' : 'Simpan'} />
        </fieldset>
      </form>
    </Modal>
  )
}

function VersiInstrumenDetail() {
  const { id } = useParams()
  const detail = useDetailVersiInstrumen(id)
  const { versi, ubah, ubahIndikator } = detail
  const [mengubahVersi, setMengubahVersi] = useState(false)
  const [menyunting, setMenyunting] = useState(null) // indikator yang sedang disunting

  if (detail.error?.status === 404) return <TidakTersedia apa="Versi instrumen" kembaliKe="/versi-instrumen" kembaliLabel="Kembali ke daftar versi" />
  if (!versi) return <Memuat dari={[detail]} bentuk="detail" />

  const jumlahIndikator = versi.domain.reduce((n, d) => n + d.aspek.reduce((m, a) => m + a.indikator.length, 0), 0)

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={[detail]} bentuk="detail" />
      <PageHeader back="/versi-instrumen" title={versi.nama} subtitle={`Kode versi ${versi.versi} · berlaku ${masaBerlaku(versi)}`}>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => unduhBerkasLokal(`instrumen-${versi.versi}.xlsx`, buatXlsx(instrumenKeBaris(versi.domain), { lebar: LEBAR_KOLOM }))} className={buttonClass('outline')}>
            <Download size={18} aria-hidden="true" />
            Unduh XLSX
          </button>
          <button type="button" onClick={() => setMengubahVersi(true)} className={buttonClass()}>
            <Pencil size={18} aria-hidden="true" />
            Ubah Data Versi
          </button>
        </div>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={STATUS_VERSI[versi.status]?.tone ?? 'grey'} className="text-small">{STATUS_VERSI[versi.status]?.label ?? versi.status}</Badge>
        <span className="text-small text-grey-200">
          {versi.domain.length} domain · {jumlahIndikator} indikator · dipakai {versi.jumlah_periode} periode evaluasi
        </span>
      </div>
      <p className="text-small text-grey-200">
        Unduh XLSX untuk dijadikan dasar versi berikutnya: ubah isinya, lalu impor lewat “Tambah Versi Instrumen”.
      </p>

      {versi.domain.map((d) => (
        <section key={d.id} className="overflow-hidden rounded-lg bg-white">
          <h2 className="bg-grey-500 px-6 py-4 font-semibold text-lime-300">
            Domain {d.kode}: {d.nama} · {fmtBobot(d.bobot)}
          </h2>
          {d.aspek.map((a) => (
            <div key={a.id} className="border-b border-grey-75 last:border-0">
              <h3 className="bg-grey2-75 px-6 py-3 font-semibold">
                Aspek {a.kode}: {a.nama} · {fmtBobot(a.bobot)} dari domain
              </h3>
              <ul>
                {a.indikator.map((ind) => (
                  <li key={ind.id} className="flex flex-col gap-2 border-b border-grey-75/50 px-6 py-4 last:border-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-1">
                        <p className="font-semibold">Indikator {ind.kode}: {ind.nama}</p>
                        <p className="text-small text-grey-200">
                          Bobot {fmtBobot(ind.bobot)} dari aspek ({fmtBobot(ind.bobot_global)} global) · {ind.level.reduce((n, l) => n + l.persyaratan.length, 0)} persyaratan bukti
                          {ind.punya_ajuan && ' · sudah ada ajuan bukti'}
                        </p>
                      </div>
                      <button type="button" onClick={() => setMenyunting(ind)} className={buttonClass('secondary', 'sm')}>
                        <Pencil size={14} aria-hidden="true" />
                        Sunting
                      </button>
                    </div>
                    <details className="text-small">
                      <summary className="cursor-pointer font-medium text-grey-300">Lihat kriteria & persyaratan</summary>
                      <ol className="mt-2 flex flex-col gap-3">
                        {ind.level.map((l) => (
                          <li key={l.level} className="rounded-md bg-grey2-75 px-4 py-3">
                            <p className="font-semibold">Level {l.level} · {l.nama}</p>
                            <p className="mt-1 whitespace-pre-line">{l.kriteria}</p>
                            <ul className="mt-2 list-disc pl-5 text-grey-300">
                              {l.persyaratan.map((p, j) => <li key={j} className="whitespace-pre-line">{p}</li>)}
                            </ul>
                          </li>
                        ))}
                      </ol>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}

      {mengubahVersi && (
        <VersiForm
          versi={versi}
          onClose={() => setMengubahVersi(false)}
          onSave={async (data) => {
            await ubah(data)
            setMengubahVersi(false)
            toast('Data versi disimpan.')
          }}
        />
      )}
      {menyunting && (
        <IndikatorForm
          indikator={menyunting}
          onClose={() => setMenyunting(null)}
          onSave={async (isi) => {
            await ubahIndikator(menyunting.id, isi)
            setMenyunting(null)
            toast(`Indikator ${menyunting.kode} disimpan.`)
          }}
        />
      )}
    </div>
  )
}

export default VersiInstrumenDetail
