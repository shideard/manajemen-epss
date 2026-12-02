import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, FileSpreadsheet, Upload } from 'lucide-react'
import { useKelolaVersiInstrumen } from '../../lib/store'
import { bacaXlsx, barisKeInstrumen, buatXlsx, CONTOH_TEMPLAT, LEBAR_KOLOM, parseCsv } from '../../lib/instrumenImpor'
import { Field, FormError, Input, Notice, PageHeader } from '../../components/ui'
import { buttonClass } from '../../components/classes'
import { toast } from '../../lib/toast'
import { daftarPesanError, fmtBobot, unduhBerkasLokal } from './versiBantuan'

function TambahVersiInstrumen() {
  const navigate = useNavigate()
  const { tambah } = useKelolaVersiInstrumen()
  const fileInput = useRef(null)
  const [berkas, setBerkas] = useState(null) // { nama, hasil: barisKeInstrumen() }
  const [membaca, setMembaca] = useState(false)
  const [mengirim, setMengirim] = useState(false)
  const [errors, setErrors] = useState([])

  async function pilihBerkas(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setErrors([])
    setMembaca(true)
    try {
      const xlsx = /\.xlsx$/i.test(file.name)
      if (!xlsx && !/\.csv$/i.test(file.name)) throw new Error('Format berkas harus .csv atau .xlsx.')
      const rows = xlsx ? await bacaXlsx(await file.arrayBuffer()) : parseCsv(await file.text())
      setBerkas({ nama: file.name, hasil: barisKeInstrumen(rows) })
    } catch (err) {
      setBerkas(null)
      setErrors([err.message || 'Berkas tidak dapat dibaca.'])
    } finally {
      setMembaca(false)
    }
  }

  async function simpan(event) {
    event.preventDefault()
    if (!berkas || berkas.hasil.errors.length) return setErrors(['Unggah berkas instrumen yang valid terlebih dahulu.'])
    const form = Object.fromEntries(new FormData(event.currentTarget))
    setMengirim(true)
    setErrors([])
    try {
      const versi = await tambah({ ...form, berlaku_sampai: form.berlaku_sampai || null, domain: berkas.hasil.domain })
      toast(`Versi instrumen ${versi.versi} ditambahkan.`)
      navigate(`/versi-instrumen/${versi.id}`, { replace: true })
    } catch (err) {
      setErrors(daftarPesanError(err))
      setMengirim(false)
    }
  }

  const hasil = berkas?.hasil
  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader back="/versi-instrumen" title="Tambah Versi Instrumen" subtitle="Isi data versi, lalu impor isi instrumen (domain, aspek, indikator, kriteria level, dan persyaratan bukti) dari berkas CSV atau XLSX." />

      <form onSubmit={simpan} className="flex flex-col gap-6">
        <fieldset disabled={mengirim} aria-busy={mengirim} className="flex flex-col gap-5.5 rounded-lg bg-white px-5 py-6 sm:px-8">
          <h2 className="text-h3">1. Data versi</h2>
          <div className="grid gap-5.5 sm:grid-cols-2">
            <Field label="Nama Versi">
              <Input name="nama" required maxLength={255} placeholder="Contoh: Instrumen EPSS 2027" />
            </Field>
            <Field label="Kode Versi">
              <Input name="versi" required maxLength={50} placeholder="Contoh: EPSS-2027" />
            </Field>
            <Field label="Berlaku Mulai">
              <Input type="date" name="berlaku_mulai" required />
            </Field>
            <Field label="Berlaku Sampai" aside={<span className="text-small font-normal text-grey-200">Opsional</span>}>
              <Input type="date" name="berlaku_sampai" />
            </Field>
          </div>
        </fieldset>

        <section className="flex flex-col gap-5 rounded-lg bg-white px-5 py-6 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex max-w-2xl flex-col gap-1">
              <h2 className="text-h3">2. Isi instrumen</h2>
              <p className="text-small text-grey-200">
                Satu baris = satu persyaratan bukti. Kolom domain, aspek, dan indikator boleh dikosongkan pada baris berikutnya (sel gabungan). Bobot ditulis dalam persen terhadap induknya, dan di setiap tingkat harus berjumlah 100.
              </p>
            </div>
            <button type="button" onClick={() => unduhBerkasLokal('templat-instrumen-epss.xlsx', buatXlsx(CONTOH_TEMPLAT, { lebar: LEBAR_KOLOM }))} className={buttonClass('outline')}>
              <Download size={18} aria-hidden="true" />
              Unduh Templat XLSX
            </button>
          </div>

          <div className="flex flex-col items-center gap-3 rounded-md border-2 border-dashed border-grey-75 px-4 py-8 text-center">
            <FileSpreadsheet size={32} aria-hidden="true" className="text-grey-200" />
            <p className="font-medium">{berkas ? berkas.nama : 'Belum ada berkas dipilih'}</p>
            <button type="button" onClick={() => fileInput.current.click()} disabled={membaca || mengirim} className={buttonClass('secondary')}>
              <Upload size={18} aria-hidden="true" />
              {membaca ? 'Membaca…' : berkas ? 'Ganti Berkas' : 'Pilih Berkas CSV/XLSX'}
            </button>
            <input ref={fileInput} type="file" accept=".csv,.xlsx" onChange={pilihBerkas} className="hidden" />
          </div>

          {hasil?.ringkasan && (
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Domain', hasil.ringkasan.domain],
                ['Aspek', hasil.ringkasan.aspek],
                ['Indikator', hasil.ringkasan.indikator],
                ['Persyaratan bukti', hasil.ringkasan.persyaratan],
              ].map(([label, n]) => (
                <div key={label} className="rounded-md bg-grey2-75 px-4 py-3">
                  <dt className="text-small text-grey-200">{label}</dt>
                  <dd className="text-h3">{n}</dd>
                </div>
              ))}
            </dl>
          )}

          {hasil && hasil.errors.length > 0 && (
            <Notice tone="red" role="alert" className="text-small">
              <span className="font-semibold">Berkas belum bisa diimpor ({hasil.errors.length} masalah). Perbaiki lalu pilih ulang berkasnya:</span>
              <ul className="mt-2 list-disc pl-5">
                {hasil.errors.slice(0, 20).map((e) => <li key={e}>{e}</li>)}
                {hasil.errors.length > 20 && <li>…dan {hasil.errors.length - 20} masalah lainnya.</li>}
              </ul>
            </Notice>
          )}
          {hasil && hasil.errors.length === 0 && (
            <Notice tone="green" className="text-small">Berkas valid. Periksa pratinjau di bawah, lalu simpan.</Notice>
          )}

          {hasil?.domain.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="font-semibold">Pratinjau</h3>
              {hasil.domain.map((d) => (
                <details key={d.kode} className="rounded-md border border-grey-75" open={hasil.domain.length === 1}>
                  <summary className="cursor-pointer bg-grey-500 px-5 py-3 font-semibold text-lime-300">
                    Domain {d.kode}: {d.nama} · {fmtBobot(d.bobot)}
                  </summary>
                  <ul className="flex flex-col gap-3 px-5 py-4 text-small">
                    {d.aspek.map((a) => (
                      <li key={a.kode}>
                        <p className="font-semibold">Aspek {a.kode}: {a.nama} · {fmtBobot(a.bobot)}</p>
                        <ul className="mt-1 flex flex-col gap-1 pl-4">
                          {a.indikator.map((i) => (
                            <li key={i.kode} className="flex justify-between gap-4 border-b border-grey-75/50 py-1 last:border-0">
                              <span>Indikator {i.kode}: {i.nama}</span>
                              <span className="shrink-0 text-grey-200">
                                {fmtBobot(i.bobot)} · {i.level.reduce((n, l) => n + l.persyaratan.length, 0)} persyaratan
                              </span>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          )}
        </section>

        {errors.length > 0 && (
          <FormError>
            {errors.length === 1 ? errors[0] : errors.slice(0, 10).join(' ')}
          </FormError>
        )}
        <div className="flex justify-end gap-4">
          <button type="button" onClick={() => navigate('/versi-instrumen')} className={`min-w-30 ${buttonClass('secondary')}`}>
            Batal
          </button>
          <button type="submit" disabled={mengirim || !hasil || hasil.errors.length > 0} className={`min-w-30 ${buttonClass()}`}>
            {mengirim ? 'Menyimpan…' : 'Simpan Versi Instrumen'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default TambahVersiInstrumen
