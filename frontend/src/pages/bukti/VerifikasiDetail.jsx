import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { TidakTersedia } from '../../components/HalamanGalat'
import { useBukti, useDetailKegiatan, useDokumenBukti, useInstrumen, usePeriode } from '../../lib/store'
import { bolehUbah } from '../../config/menu'
import { buktiKey, LEVELS, metaBerkas } from '../../lib/epss'
import { ChecklistItem, Field, FormError, Memuat, Notice, PageHeader, StatusBukti } from '../../components/ui'
import { buttonClass, fieldClass } from '../../components/classes'
import { useConfirm } from '../../components/useConfirm'
import PedomanModal from '../../components/PedomanModal'
import fileIcon from '../../assets/icons/file-3-fill.svg'
import bookIcon from '../../assets/icons/book-mark-fill.svg'
import fileWhite from '../../assets/icons/file-3-fill-white.svg'
import externalIcon from '../../assets/icons/external-link-line.svg'
import { toast } from '../../lib/toast'

function VerifikasiDetail() {
  const { kegiatanId, indikatorId } = useParams()
  const navigate = useNavigate()
  const { user } = useOutletContext()
  const { aktif } = usePeriode()
  const detail = useDetailKegiatan(kegiatanId)
  const dokumen = useDokumenBukti(kegiatanId)
  const buktiData = useBukti()
  const instrumenData = useInstrumen(aktif?.id)
  const muat = [detail, buktiData, dokumen, instrumenData]
  const { kegiatan: k } = detail
  const { bukti: semuaBukti, verifikasi, cabut } = buktiData
  const [dipilih, setDipilih] = useState(0)
  const [pratinjau, setPratinjau] = useState({ id: null })
  const [catatan, setCatatan] = useState('')
  const [pedoman, setPedoman] = useState(false)
  const [error, setError] = useState('')
  // Centang verifikator hanya disimpan saat Setujui / Kirim Revisi; null = belum diubah
  const [draft, setDraft] = useState(null)
  // Id berkas yang dicentang verifikator sebagai "perlu diunggah ulang"; ikut dikirim saat Kirim Revisi / Cabut
  const [tandai, setTandai] = useState([])
  const [konfirmasi, dialogKonfirmasi] = useConfirm()

  const key = buktiKey(kegiatanId, indikatorId)
  const bukti = semuaBukti[key]
  const indikator = instrumenData.byId[indikatorId]
  // Hanya berkas versi terbaru yang masih tertaut ke indikator ajuan ini (id API indikator dicari dari kode di URL);
  // berkas yang dilepas operator dari indikator ini tidak ikut diajukan. Pengunggah berkas = PIC kegiatan
  const indikatorApiId = k?.indikator.find((i) => String(i.kode) === String(indikatorId))?.id
  // Ajuan ulang setelah keputusan sebelumnya: berkas yang diunggah sesudah keputusan itu ditandai "Baru ditambahkan"
  const keputusanTerakhir = bukti?.status === 'menunggu' ? bukti.diverifikasi : null
  const files = dokumen.dokumen
    .filter((f) => f.isCurrent && f.indikatorIds.includes(indikatorApiId))
    .map((f) => ({
      ...f,
      oleh: k?.pic,
      baru: Boolean(keputusanTerakhir && f.uploadedAt && new Date(f.uploadedAt) > new Date(keputusanTerakhir)),
    }))
  const file = files[dipilih]

  // Isi berkas terpilih diunduh dari API → object URL untuk iframe; dicabut saat ganti berkas / keluar halaman
  useEffect(() => {
    if (!file) return
    let hidup = true
    let url
    dokumen.url(file).then(
      (u) => {
        url = u
        if (hidup) setPratinjau({ id: file.id, url: u })
        else URL.revokeObjectURL(u)
      },
      (error) => hidup && setPratinjau({ id: file.id, error }),
    )
    return () => {
      hidup = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [file?.id]) // eslint-disable-line react-hooks/exhaustive-deps -- dokumen.url baru tiap render; cukup unduh ulang saat berkasnya ganti

  if ((!bukti || !k || !indikator) && muat.some((d) => d.loading || d.error)) return <Memuat dari={muat} bentuk="detail" />
  if (!bukti || !k || !indikator) return <TidakTersedia apa="Ajuan" kembaliKe="/verifikasi-bukti-dukung" kembaliLabel="Kembali ke Verifikasi" />

  // Hanya ajuan berstatus "menunggu" yang bisa diputuskan, dan tidak saat periode dikunci
  const bolehPutuskan = bolehUbah(user, 'verifikasiBukti', aktif) && bukti.status === 'menunggu'
  // Ajuan terverifikasi bisa dicabut (kembali ke perbaikan) selama periode belum dikunci
  const bolehCabut = bolehUbah(user, 'verifikasiBukti', aktif) && bukti.status === 'terverifikasi'
  // Hanya level yang ditargetkan verifikator untuk kegiatan ini yang diperiksa
  const levelAktif = k.levelTarget[indikatorId] ?? 1
  const syarat = indikator.levels[levelAktif - 1]?.syarat ?? []
  const checked = syarat.map((_, i) => Boolean((draft ?? bukti.checked?.[levelAktif])?.[i]))
  const lengkap = checked.length > 0 && checked.every(Boolean)

  const simpan = async (perubahan) => {
    try {
      await verifikasi(bukti, { ...perubahan, checked: { [levelAktif]: checked } })
      toast(perubahan.keputusan === 'terverifikasi' ? 'Bukti dukung terverifikasi.' : 'Bukti dukung dikembalikan ke operator untuk diperbaiki.')
      navigate('/verifikasi-bukti-dukung')
    } catch (err) {
      setError(err.message)
    }
  }

  const centang = (index, value) => setDraft(checked.map((v, i) => (i === index ? value : v)))
  // Hanya berkas yang masih tampil yang dikirim (berkas bisa berubah selama halaman terbuka)
  const berkasDitandai = tandai.filter((id) => files.some((f) => f.id === id))
  const ubahTanda = (id, value) => {
    setTandai((t) => (value ? [...t, id] : t.filter((x) => x !== id)))
    setError('')
  }
  const ringkasanTanda = berkasDitandai.length
    ? ` ${berkasDitandai.length} berkas ditandai perlu diunggah ulang.`
    : ' Tidak ada berkas yang ditandai perlu diunggah ulang.'

  function kirimRevisi() {
    if (!catatan.trim()) return setError('Isi catatan perbaikan untuk operator terlebih dahulu.')
    konfirmasi({
      title: 'Kirim Revisi',
      message: `Kembalikan ajuan "${k.nama}" ke operator dengan status Perlu Perbaikan?${ringkasanTanda}`,
      confirmLabel: 'Kirim Revisi',
      onConfirm: () => simpan({ keputusan: 'perbaikan', catatan: catatan.trim(), berkasPerbaikan: berkasDitandai }),
    })
  }

  function setujui() {
    if (!lengkap) return setError(`Seluruh persyaratan Level ${levelAktif} harus terpenuhi untuk menyetujui. Jika belum, kirim revisi ke operator.`)
    konfirmasi({
      title: 'Setujui Level',
      message: `Nyatakan "${k.nama}" memenuhi Indikator ${indikator.nomor} Level ${levelAktif} (${LEVELS[levelAktif - 1]})? Ajuan akan berstatus Terverifikasi.`,
      confirmLabel: 'Setujui',
      onConfirm: () => simpan({ keputusan: 'terverifikasi' }),
    })
  }

  function cabutVerifikasi() {
    if (!catatan.trim()) return setError('Isi alasan pencabutan untuk operator terlebih dahulu.')
    konfirmasi({
      title: 'Cabut Verifikasi',
      message: `Cabut status terverifikasi "${k.nama}" pada Indikator ${indikator.nomor} Level ${levelAktif}? Ajuan kembali ke operator dengan status Perlu Perbaikan.${ringkasanTanda}`,
      confirmLabel: 'Cabut',
      danger: true,
      onConfirm: async () => {
        await cabut(bukti, catatan.trim(), berkasDitandai)
        toast('Verifikasi dicabut. Ajuan kembali ke operator dengan status Perlu Perbaikan.')
        navigate('/verifikasi-bukti-dukung')
      },
    })
  }

  const url = pratinjau.id === file?.id ? pratinjau.url : null

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={muat} bentuk="detail" />
      <PageHeader back="/verifikasi-bukti-dukung" title="Verifikasi Bukti Dukung Kegiatan" />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(440px,2fr)_3fr]">
        <div className="flex flex-col gap-6 rounded-lg bg-white p-4 sm:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <h2 className="text-h3">{k.nama}</h2>
              <p>
                Indikator {indikator.nomor}: {indikator.nama}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 max-sm:gap-y-3">
              <StatusBukti status={bukti.status} label={bukti.status === 'menunggu' ? 'Belum diverifikasi' : undefined} className="text-small" />
              <p className="font-light text-grey-200">Pengaju: <span className="font-semibold">{bukti.pengaju ?? '-'}</span></p>
            </div>
          </div>
          <hr className="border-grey-75" />

          <section className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">Bukti dukung untuk indikator ini</h3>
              {(bolehPutuskan || bolehCabut) && files.length > 0 && (
                <p className="text-small text-grey-200">Centang berkas yang perlu diunggah ulang operator. Berkas yang tidak dicentang dianggap sudah sesuai.</p>
              )}
            </div>
            {files.length === 0 && <p className="text-small text-grey-200">Belum ada berkas yang tertaut ke indikator ini.</p>}
            {files.map((f, i) => {
              // Ajuan yang sedang dikembalikan: tampilkan berkas yang ditandai verifikator sebelumnya
              const ditandaiSebelumnya = bukti.status === 'perbaikan' && bukti.berkasPerbaikan.includes(f.id)
              return (
                <div
                  key={f.id}
                  className={`flex flex-col gap-3 rounded-md p-4 sm:p-5 ${i === dipilih ? 'border-2 border-grey-500 bg-lime-300' : 'border border-grey-75 bg-white'}`}
                >
                  <button type="button" onClick={() => setDipilih(i)} aria-pressed={i === dipilih} className="text-left">
                    <span className="flex items-center gap-2">
                      <img src={fileIcon} alt="" width={24} height={24} className="shrink-0" />
                      <span className="flex min-w-0 flex-col gap-2">
                        {(f.baru || ditandaiSebelumnya) && (
                          <span className="flex flex-wrap gap-1.5">
                            {f.baru && (
                              <span className="w-fit rounded-full bg-grey-500 px-3 py-0.5 text-caption font-semibold text-lime-300">
                                Baru ditambahkan
                              </span>
                            )}
                            {ditandaiSebelumnya && (
                              <span className="w-fit rounded-full bg-grey-500 px-3 py-0.5 text-caption font-semibold text-lime-300">
                                Perlu diunggah ulang
                              </span>
                            )}
                          </span>
                        )}
                        <span className="truncate text-small font-semibold">{f.nama}</span>
                        <span className="text-caption whitespace-pre-wrap text-grey-200">{metaBerkas(f)}</span>
                      </span>
                    </span>
                  </button>
                  {(bolehPutuskan || bolehCabut) && (
                    <ChecklistItem checked={tandai.includes(f.id)} onChange={(value) => ubahTanda(f.id, value)}>
                      Perlu diunggah ulang
                    </ChecklistItem>
                  )}
                </div>
              )
            })}
          </section>
          <hr className="border-grey-75" />

          <section className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">Daftar Periksa per Level</h3>
              <p className="text-small text-grey-200">Kegiatan ini diajukan untuk Level {levelAktif}. Level lain tidak dapat dipilih.</p>
            </div>
            {/* Di mobile hanya level yang diajukan yang menampilkan nama, karena lima nama tidak muat sebaris */}
            <div className="flex gap-2 sm:grid sm:grid-cols-5">
              {LEVELS.map((nama, i) => {
                const n = i + 1
                const aktif = n === levelAktif
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={!aktif}
                    aria-pressed={aktif}
                    className={`flex h-[65px] min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 text-center disabled:opacity-40 ${
                      aktif ? 'border-2 border-grey-500 bg-lime-300 text-grey-500 max-sm:px-3' : 'bg-grey-500 text-lime-300 max-sm:flex-1'
                    }`}
                  >
                    <span className="font-semibold">{n}</span>
                    {/* min-w-0 + break-words: nama panjang (Terstandarisasi) turun baris di dalam kotak, tidak meluap */}
                    <span className={`w-full break-words text-caption ${aktif ? '' : 'max-sm:sr-only'}`}>{nama}</span>
                    {aktif && <span className="text-caption font-semibold">Diajukan</span>}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="flex flex-col gap-2.5">
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">Daftar Periksa Persyaratan Bukti Dukung:</h3>
              <p className="text-small text-grey-200">Setujui jika seluruh persyaratan Level {levelAktif} terpenuhi; jika belum, kirim revisi ke operator.</p>
            </div>
            {syarat.map((item, i) => (
              <ChecklistItem key={item} checked={checked[i]} onChange={(value) => centang(i, value)} disabled={!bolehPutuskan}>
                {item}
              </ChecklistItem>
            ))}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold">
              Persyaratan Level {levelAktif} : {checked.filter(Boolean).length} dari {checked.length} terpenuhi
            </p>
            <button type="button" onClick={() => setPedoman(true)} className={`${buttonClass('secondary', 'sm')} max-sm:h-10 max-sm:w-full`}>
              <img src={bookIcon} alt="" width={19} height={19} />
              Lihat Pedoman Indikator
            </button>
          </div>

          {!bolehPutuskan && !bolehCabut && (
            <Notice tone="yellow" className="text-small">
              {aktif.terkunci ? 'Periode aktif sudah dikunci. Ajuan hanya dapat dilihat.' : 'Ajuan ini tidak sedang menunggu verifikasi, sehingga tidak dapat diputuskan.'}
            </Notice>
          )}

          {(bolehPutuskan || bolehCabut) && (
            <Field label={bolehCabut ? 'Alasan pencabutan untuk operator' : 'Catatan perbaikan untuk operator'}>
              <textarea
                value={catatan}
                onChange={(e) => {
                  setCatatan(e.target.value)
                  setError('')
                }}
                className={`${fieldClass} min-h-[66px] resize-y py-3`}
              />
            </Field>
          )}

          <FormError>{error}</FormError>

          {bolehPutuskan && (
            // Menempel di bawah layar selama kolom ini digulir, jadi keputusan selalu terjangkau tanpa menggulir ke akhir
            <div className="sticky bottom-0 z-10 -mx-4 -mb-4 flex flex-col gap-2 rounded-b-lg border-t border-grey-75 bg-white px-4 py-4 sm:-mx-6 sm:-mb-6 sm:px-6">
              <button type="button" onClick={kirimRevisi} className={buttonClass('outline')}>
                Kirim Revisi ke Operator
              </button>
              <button type="button" onClick={setujui} className={buttonClass()}>
                Setujui Level {levelAktif}
              </button>
            </div>
          )}

          {bolehCabut && (
            <button type="button" onClick={cabutVerifikasi} className={buttonClass('danger')}>
              Cabut Verifikasi Level {levelAktif}
            </button>
          )}
        </div>

        <section className="sticky top-6 flex min-h-[480px] flex-col overflow-hidden rounded-lg bg-grey-500 sm:min-h-[600px] xl:h-[909px]">
          <header className="flex items-center justify-between gap-4 px-4 py-4 sm:px-8 sm:py-6">
            <p className="flex min-w-0 items-center gap-4 text-white">
              <img src={fileWhite} alt="" width={24} height={24} className="shrink-0" />
              <span className="truncate">{file?.nama ?? 'Tidak ada berkas'}</span>
            </p>
            {url && (
              <a href={url} target="_blank" rel="noreferrer" aria-label="Buka berkas di tab baru" className="shrink-0">
                <img src={externalIcon} alt="" width={24} height={24} />
              </a>
            )}
          </header>
          <div className="grid flex-1 place-items-center rounded-b-lg bg-grey-50">
            {url ? (
              <iframe src={url} title={file.nama} className="size-full" />
            ) : (
              <p className="px-6 text-center text-grey-200">
                {!file ? 'Belum ada berkas.' : pratinjau.id === file.id ? (pratinjau.error?.message ?? 'Gagal memuat berkas.') : 'Memuat berkas…'}
              </p>
            )}
          </div>
        </section>
      </div>

      {pedoman && <PedomanModal indikator={indikator} level={levelAktif} onClose={() => setPedoman(false)} />}
      {dialogKonfirmasi}
    </div>
  )
}

export default VerifikasiDetail
