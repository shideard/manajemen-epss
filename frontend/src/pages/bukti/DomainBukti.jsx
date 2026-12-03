import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useBukti, useInstrumen, usePeriode, useSemuaKegiatan, useSkor } from '../../lib/store'
import { buktiKey, includesText, levelLabel } from '../../lib/epss'
import { Badge, Collapse, DomainPanel, IkonTema, Memuat, StatusBukti } from '../../components/ui'
import arrowLime from '../../assets/icons/arrow-down-s-line-lime.svg'
import arrowDark from '../../assets/icons/arrow-down-s-line-dark.svg'

// Panah ke bawah = tertutup, ke atas = terbuka (seperti di desain)
function Toggle({ open, onClick, label, icon, tema = false, className = '' }) {
  return (
    <button type="button" onClick={(event) => { event.stopPropagation(); onClick() }} aria-expanded={open} aria-label={label} className={`shrink-0 rounded-xs ${className}`}>
      {/* tema: ikon aksen (lime) yang ikut warna tema; selain itu ikon biasa */}
      {tema ? (
        <IkonTema src={icon} width={24} height={24} className={`text-lime-200 transition-transform duration-300 ease-out-quint ${open ? 'rotate-180' : ''}`} />
      ) : (
        <img src={icon} alt="" width={24} height={24} className={`transition-transform duration-300 ease-out-quint ${open ? 'rotate-180' : ''}`} />
      )}
    </button>
  )
}

const toggleSet = (set, id) => {
  const next = new Set(set)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

// Domain → indikator → kegiatan yang dipetakan beserta status buktinya.
// verifikator = link ke detail verifikasi. Level indikator naik sendiri saat ajuan level berikutnya diverifikasi (lihat levelIndikator)
function DomainBukti({ query = '', filterIndikator = 'semua', verifikator = false }) {
  const { aktif } = usePeriode()
  const kegiatanData = useSemuaKegiatan(aktif?.id)
  const buktiData = useBukti()
  const instrumenData = useInstrumen(aktif?.id)
  const skorData = useSkor(instrumenData.indikator, kegiatanData.kegiatan, buktiData.bukti)
  const muat = [kegiatanData, buktiData, instrumenData, skorData]
  const { kegiatan } = kegiatanData
  const { bukti } = buktiData
  const { levels } = skorData
  const { domains, indikator: indikatorList } = instrumenData
  const [domainTerbuka, setDomainTerbuka] = useState(null)
  const [indikatorTerbuka, setIndikatorTerbuka] = useState(() => new Set())
  const domainAwal = domains.slice(0, 1).map((domain) => domain.id)
  const domainTerbukaSet = domainTerbuka ?? new Set(domainAwal)
  const namaKegiatan = Object.fromEntries(kegiatan.map((k) => [k.id, k.nama]))
  // Pemetaan dari API; status per pasangan masih dari browser (belum ada record = draft)
  const buktiIndikator = (indikatorId) =>
    kegiatan
      .filter((k) => k.indikatorIds.includes(indikatorId))
      .map((k) => bukti[buktiKey(k.id, indikatorId)] ?? { kegiatanId: k.id, indikatorId, status: 'draft' })
  const levelTarget = (kegiatanId, indikatorId) => kegiatan.find((k) => k.id === kegiatanId)?.levelTarget[indikatorId] ?? 1
  const jumlahBerkas = (indikatorId) => kegiatan.filter((k) => k.indikatorIds.includes(indikatorId)).reduce((n, k) => n + k.jumlahBerkas, 0)

  function cocokFilter(i) {
    if (filterIndikator === 'semua') return true
    if (filterIndikator === 'terverifikasi') return Boolean(levels[i.id])
    const menunggu = buktiIndikator(i.id).some((b) => b.status === 'menunggu')
    if (filterIndikator === 'menunggu') return menunggu
    return !levels[i.id] && !menunggu
  }
  const adaHasil = indikatorList.some(cocokFilter)

  return (
    <>
      <Memuat dari={muat} bentuk="daftar" />
      {!adaHasil && <p className="rounded-lg bg-white py-10 text-center text-grey-200">Tidak ada indikator pada kategori ini.</p>}
      {domains.map((domain, d) => {
        const indikator = indikatorList.filter((i) => i.domain === domain && includesText([i.nama, `indikator ${i.kode}`], query) && cocokFilter(i))
        if ((query || filterIndikator !== 'semua') && indikator.length === 0) return null
        const open = domainTerbukaSet.has(domain.id) || Boolean(query)
        const toggleDomain = () => setDomainTerbuka((s) => toggleSet(s ?? new Set(domainAwal), domain.id))
        return (
          <DomainPanel
            key={domain.id}
            title={`Domain ${d + 1} - ${domain.nama}`}
            aside={
              <p className="flex items-center gap-2.5 font-light text-lime-300">
                Indikator Terverifikasi : {indikator.filter((i) => levels[i.id]).length} Indikator
                <Toggle open={open} onClick={toggleDomain} label={`Domain ${d + 1}`} icon={arrowLime} tema className="bg-grey-300" />
              </p>
            }
            onHeaderClick={toggleDomain}
          >
            <div className="rounded-lg bg-white">
              {/* Saat diminimize, bagian putih jadi ajakan membuka; ikut beranimasi supaya tidak melompat */}
              <Collapse open={!open}>
                <button
                  type="button"
                  onClick={toggleDomain}
                  className="w-full py-1.5 text-small font-medium text-grey-200 transition-colors hover:text-grey-500"
                >
                  Lihat {indikator.length} indikator
                </button>
              </Collapse>
              <Collapse open={open}>
                <ul className="py-2">
                  {indikator.map((i) => {
                    const daftar = buktiIndikator(i.id)
                    const valid = daftar.filter((b) => b.status === 'terverifikasi')
                    const semuaValid = daftar.length > 0 && valid.length === daftar.length
                    // Level naik berjenjang: ajuan level di atas celah sudah disetujui tapi belum dihitung
                    const tertahan = Math.max(0, ...valid.map((b) => b.level ?? 0)) > (levels[i.id] ?? 1)
                    const terbuka = indikatorTerbuka.has(i.id)
                    return (
                      <li key={i.id} className="border-b border-grey-75/50 py-2 last:border-0">
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setIndikatorTerbuka((s) => toggleSet(s, i.id))}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              setIndikatorTerbuka((s) => toggleSet(s, i.id))
                            }
                          }}
                          aria-expanded={terbuka}
                          className="flex cursor-pointer flex-col gap-3 px-4 py-4 transition-colors hover:bg-grey2-75 focus-visible:outline-2 focus-visible:outline-grey-300 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-7"
                        >
                          <div className="flex flex-col gap-2">
                            <p className="font-semibold">
                              Indikator {i.nomor}: {i.nama}
                            </p>
                            <p className="flex flex-col gap-x-4 text-small font-light text-grey-200 sm:flex-row sm:flex-wrap">
                              <span>
                                Level Terverifikasi: {levelLabel(levels[i.id])}
                                {tertahan && <span className="text-yellow-500"> · menunggu Level {(levels[i.id] ?? 1) + 1} terverifikasi</span>}
                              </span>
                              <span aria-hidden className="hidden text-grey-75 sm:inline">
                                |
                              </span>
                              <span>Tersedia : {jumlahBerkas(i.id)} Bukti dukung</span>
                            </p>
                          </div>
                          {/* Badge rata kanan tepat sebelum tombol buka, jadi sejajar di semua indikator.
                              Di mobile keduanya turun ke bawah teks: badge di kiri, tombol buka tetap di kanan */}
                          <div className="flex shrink-0 items-center justify-between gap-4">
                            <Badge tone={daftar.length === 0 ? 'grey' : semuaValid ? 'green' : 'blue'} className="text-small">
                              {valid.length} dari {daftar.length} Kegiatan Terverifikasi
                            </Badge>
                            <Toggle open={terbuka} onClick={() => setIndikatorTerbuka((s) => toggleSet(s, i.id))} label={`Indikator ${i.nomor}`} icon={arrowDark} />
                          </div>
                        </div>

                        <Collapse open={terbuka}>
                          <div className="flex flex-col items-end gap-5 pt-4">
                            <ul className="flex w-full flex-col gap-1.5">
                              {daftar.length === 0 && <li className="px-4 text-small text-grey-200 sm:px-7">Belum ada kegiatan yang dipetakan ke indikator ini.</li>}
                              {daftar.map((b) => (
                                <li key={b.kegiatanId}>
                                  <Link
                                    to={verifikator ? `/verifikasi-bukti-dukung/${b.kegiatanId}/${i.id}` : `/repositori-bukti-dukung/${b.kegiatanId}`}
                                    className={`flex flex-col items-start gap-2 px-4 py-2 text-small font-medium text-grey-200 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-7 hover:underline transform transition duration-300 ease-out-quint ${b.status === 'terverifikasi' ? 'bg-green-50 text-green-600' : 'bg-grey2-75 text-grey-500 hover:bg-grey2-100'}`}
                                  >
                                    <span>
                                      {namaKegiatan[b.kegiatanId]} <span className="font-light">(Level {levelTarget(b.kegiatanId, i.id)})</span>
                                    </span>
                                    <StatusBukti status={b.status} label={verifikator && b.status === 'draft' ? 'Belum diajukan' : undefined} className="text-small" />
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </Collapse>
                      </li>
                    )
                  })}
                </ul>
              </Collapse>
            </div>
          </DomainPanel>
        )
      })}
    </>
  )
}

export default DomainBukti
