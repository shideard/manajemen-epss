import { useState } from 'react'
import { useBukti, useInstrumen, usePeriode, useSemuaKegiatan, useSkor } from '../lib/store'
import { bobotDomain, hitungIps, includesText, jumlahBukti, levelLabel } from '../lib/epss'
import { DomainPanel, Memuat, PageHeader, SearchBox } from '../components/ui'
import { buttonClass } from '../components/classes'
import PedomanModal from '../components/PedomanModal'
import bookIcon from '../assets/icons/book-mark-fill-sm.svg'

function PedomanIndikator() {
  const { aktif } = usePeriode()
  const kegiatanData = useSemuaKegiatan(aktif?.id)
  const buktiData = useBukti()
  const instrumenData = useInstrumen(aktif?.id)
  const skorData = useSkor(instrumenData.indikator, kegiatanData.kegiatan, buktiData.bukti)
  const muat = [skorData, buktiData, kegiatanData, instrumenData]
  const { levels } = skorData
  const { bukti } = buktiData
  const { kegiatan } = kegiatanData
  const { domains, indikator: indikatorList } = instrumenData
  const berkas = Object.fromEntries(kegiatan.map((k) => [k.id, k.dokumenBukti ?? []]))
  const [query, setQuery] = useState('')
  const [dibuka, setDibuka] = useState(null)

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={muat} bentuk="daftar" />
      <PageHeader title="Daftar Indikator dan Pedoman Bukti Dukung EPSS" subtitle="Struktur indikator beserta pedoman dan syarat pemenuhannya.">
        <SearchBox value={query} onChange={setQuery} placeholder="Cari domain atau indikator..." />
      </PageHeader>

      {domains.map((domain, d) => {
        const indikator = indikatorList.filter(
          (i) =>
            i.domain === domain &&
            includesText([i.nama, `indikator ${i.nomor}`, domain.nama, `domain ${d + 1}`], query),
        )
        if (indikator.length === 0) return null
        return (
          <DomainPanel
            key={domain.id}
            title={
              <>
                Domain {d + 1} - {domain.nama}
                <span className="flex h-6 items-center rounded-full border border-grey-500 bg-lime-75 px-3 text-small font-normal text-grey-500">
                  Bobot domain: {Math.round(bobotDomain(domain))}%
                </span>
              </>
            }
            aside={<p className="text-body font-medium text-lime-300">Skor: {hitungIps(domain.indikator, levels).toFixed(2)}</p>}
          >
            <ul className="rounded-lg bg-white py-4">
              {indikator.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-4 border-b border-grey-75/50 px-4 py-4 last:border-0 sm:px-7">
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <p className="flex flex-wrap items-center gap-x-8 gap-y-2">
                      <span className="font-semibold">
                        Indikator {i.nomor}: {i.nama}
                      </span>
                      <span className="flex h-6 items-center rounded-full border border-grey-500 bg-green-50 px-3 text-small">Bobot: {Math.round(i.bobot)}%</span>
                    </p>
                    <p className="flex flex-col gap-x-4 font-light text-grey-200 sm:flex-row sm:flex-wrap">
                      <span>Level Terverifikasi: {levelLabel(levels[i.id])}</span>
                      <span aria-hidden className="hidden text-grey-75 sm:inline">
                        |
                      </span>
                      <span>Tersedia: {jumlahBukti(bukti, berkas, i.id)} Bukti dukung</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDibuka(i)}
                    title="Pedoman & Syarat"
                    className={`${buttonClass('secondary', 'sm')} max-sm:size-10 max-sm:px-0`}
                  >
                    <img src={bookIcon} alt="" width={15} height={15} />
                    {/* Di mobile hanya ikon yang tampil; teks tetap terbaca screen reader */}
                    <span className="max-sm:sr-only">Pedoman &amp; Syarat</span>
                  </button>
                </li>
              ))}
            </ul>
          </DomainPanel>
        )
      })}

      {dibuka && <PedomanModal indikator={dibuka} level={levels[dibuka.id] ?? 1} onClose={() => setDibuka(null)} />}
    </div>
  )
}

export default PedomanIndikator
