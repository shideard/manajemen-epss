import { useState } from 'react'
import { useNotifikasi } from '../lib/store'
import { formatTanggal, SEED_PENGINGAT } from '../lib/epss'
import { toast } from '../lib/toast'
import { BellOff, CheckCheck } from 'lucide-react'
import { KeadaanKosong, Memuat, Modal, ModalActions, PageHeader } from '../components/ui'
import { buttonClass } from '../components/classes'
import settingsIcon from '../assets/icons/settings-3-line.svg'
import checkDouble from '../assets/icons/check-double-fill.svg'

const LABEL_PENGINGAT = { 1: '1 hari', 7: '7 hari', 14: '14 hari', 30: 'satu bulan' }

function PengaturanNotifikasi({ hariPengingat, onSave, onClose }) {
  function handleSubmit(event) {
    event.preventDefault()
    onSave(new FormData(event.currentTarget).getAll('hari').map(Number))
  }

  return (
    <Modal title="Pengaturan Notifikasi" width={623} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 px-4 pt-6 pb-6 max-sm:gap-4 sm:px-7.5 sm:pt-9.5 sm:pb-7.5">
        {SEED_PENGINGAT.map((hari) => (
          <label key={hari} className="flex items-center gap-3">
            <input type="checkbox" name="hari" value={hari} defaultChecked={hariPengingat.includes(hari)} className="size-[18px] shrink-0 accent-grey-500" />
            Kirim notifikasi pengingat {LABEL_PENGINGAT[hari]} sebelum kegiatan dimulai
          </label>
        ))}
        <ModalActions onCancel={onClose} />
      </form>
    </Modal>
  )
}

function Notifikasi() {
  const notifikasi = useNotifikasi()
  const { list, dibaca, tandaiDibaca, tandaiSemuaDibaca, belumDibaca, hariPengingat, setHariPengingat, loading } = notifikasi
  const [pengaturan, setPengaturan] = useState(false)
  // Filter tampilan saja: daftar dan status dibacanya tidak berubah
  const [hanyaBelum, setHanyaBelum] = useState(false)
  const tampil = hanyaBelum ? list.filter((n) => !dibaca.includes(n.id)) : list
  const perTanggal = Object.groupBy(tampil, (n) => n.tanggal)

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={[notifikasi]} bentuk="daftar" />
      <PageHeader title="Semua Notifikasi" subtitle={belumDibaca > 0 ? `${belumDibaca} pengingat kegiatan belum dibaca.` : 'Semua pengingat kegiatan sudah dibaca.'}>
        <div className="flex flex-wrap gap-3">
          {belumDibaca > 0 && (
            <button
              type="button"
              onClick={() => {
                tandaiSemuaDibaca()
                toast('Semua notifikasi ditandai sudah dibaca.')
              }}
              className={buttonClass('outline')}
            >
              <img src={checkDouble} alt="" width={20} height={20} />
              Tandai semua dibaca
            </button>
          )}
          <button type="button" onClick={() => setPengaturan(true)} className={buttonClass('outline')}>
            <img src={settingsIcon} alt="" width={24} height={24} />
            Pengaturan Notifikasi
          </button>
        </div>
      </PageHeader>
      <hr className="border-grey-75" />

      {list.length > 0 && (
        <div role="group" aria-label="Tampilkan" className="flex w-fit gap-1 rounded-md bg-grey2-75 p-1">
          {[
            [false, 'Semua'],
            [true, `Belum dibaca (${belumDibaca})`],
          ].map(([nilai, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={hanyaBelum === nilai}
              onClick={() => setHanyaBelum(nilai)}
              className={`rounded-sm px-4 py-2 text-small font-medium ${hanyaBelum === nilai ? 'bg-grey-500 text-lime-300' : 'text-grey-500 hover:bg-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {!loading && list.length === 0 && <KeadaanKosong Ikon={BellOff} judul="Belum ada notifikasi" pesan="Pengingat muncul menjelang tanggal mulai rencana kegiatan." />}
      {list.length > 0 && tampil.length === 0 && (
        <KeadaanKosong Ikon={CheckCheck} judul="Semua sudah dibaca" pesan="Tidak ada pengingat yang belum dibaca." aksi={{ label: 'Tampilkan semua', onClick: () => setHanyaBelum(false) }} />
      )}

      {Object.entries(perTanggal).map(([tanggal, items]) => (
        <section key={tanggal} className="flex flex-col gap-5">
          <h2 className="font-semibold text-grey-200">{formatTanggal(tanggal)}</h2>
          <div className="flex flex-col gap-3">
            {items.map((n) => {
              const sudahDibaca = dibaca.includes(n.id)
              return (
                // Belum dibaca = kartu putih bertitik merah; sudah dibaca diredam (transparan, judul tidak tebal)
                <article key={n.id} className={`flex flex-col gap-3 rounded-lg px-6 py-5 ${sudahDibaca ? 'bg-white/50' : 'bg-white shadow-sm'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {!sudahDibaca && <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-red-300" />}
                      <h3 className={`text-h3 ${sudahDibaca ? 'font-normal text-grey-200' : ''}`}>
                        {!sudahDibaca && <span className="sr-only">Belum dibaca: </span>}
                        {n.kegiatan.nama}
                      </h3>
                    </div>
                    {sudahDibaca ? (
                      <span className="inline-flex items-center gap-2 text-small text-grey-200">
                        <img src={checkDouble} alt="" width={18} height={18} />
                        Dibaca
                      </span>
                    ) : (
                      <button type="button" onClick={() => tandaiDibaca(n.id)} className={buttonClass('outline', 'sm')}>
                        Tandai sudah dibaca
                      </button>
                    )}
                  </div>
                  <p className="leading-snug text-grey-200">
                    Pengingat pelaksanaan: kegiatan ini dijadwalkan pada {formatTanggal(n.kegiatan.mulai)} sampai {formatTanggal(n.kegiatan.selesai)}.
                    Harap pastikan kegiatan dilaksanakan sesuai jadwal.
                  </p>
                </article>
              )
            })}
          </div>
        </section>
      ))}

      {pengaturan && (
        <PengaturanNotifikasi
          hariPengingat={hariPengingat}
          onSave={(hari) => {
            setHariPengingat(hari)
            setPengaturan(false)
          }}
          onClose={() => setPengaturan(false)}
        />
      )}
    </div>
  )
}

export default Notifikasi
