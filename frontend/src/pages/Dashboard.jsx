import { useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { useBukti, useInstrumen, usePeriode, useSemuaKegiatan, useSkor } from '../lib/store'
import { ROLES } from '../config/menu'
import { agendaTerdekat, buktiPerluUnggah, formatTanggal, hitungIps, levelLabel, LEVELS, predikat, PREDIKAT_BATAS, PREDIKAT_TONE, selisihHari, statusOf, toISODate } from '../lib/epss'
import { ArrowLink, Badge, Collapse, CountUp, Dropdown, IkonTema, Memuat, PageHeader, PeringatanMulai, StatusKegiatan } from '../components/ui'
import { buttonClass } from '../components/classes'
import arrowDark from '../assets/icons/arrow-long-dark.svg'
import arrowBlack from '../assets/icons/arrow-long-black.svg'
import addIcon from '../assets/rencana/add-circle-fill.svg'
import closeCircle from '../assets/icons/close-circle-line.svg'
import timeIcon from '../assets/icons/time-line.svg'
import checkCircleIcon from '../assets/icons/checkbox-circle-line.svg'

const GRADIENT = 'bg-linear-to-b from-green-600 to-grey-500 bg-clip-text font-bold text-transparent'

const angka = (n) => (n == null ? '-' : n.toFixed(2))
const bertanda = (n) => (n > 0 ? `+${angka(n)}` : angka(n))
const bulat = (n) => String(Math.round(n))

// footer = baris tambahan di bawah angka (progress bar, tanggal)
function StatCard({ to, title, subtitle, value, unit, highlight, footer }) {
  return (
    <Link
      to={to}
      className={`group flex min-h-[130px] flex-col justify-between gap-4 rounded-lg px-5 py-5 transition duration-300 ease-out-quint hover:-translate-y-1 hover:shadow-md sm:px-7 ${highlight ? 'bg-lime-200' : 'bg-white'}`}
    >
      <span>
        <span className="block text-h3 text-grey-500">{title}</span>
        <span className="block text-small text-grey-200">{subtitle}</span>
      </span>
      <span className="flex flex-col gap-3">
        <span className="flex items-end justify-between">
          <span className="flex items-baseline gap-2">
            {value}
            <span className="text-body text-grey-500">{unit}</span>
          </span>
          <img src={highlight ? arrowBlack : arrowDark} alt="" width={29} height={15} className="mb-3 transition-transform duration-300 ease-out-quint group-hover:translate-x-1" />
        </span>
        {footer}
      </span>
    </Link>
  )
}

// Posisi nilai IPS (skala 1–5) di sepanjang garis skala, dalam persen
const skala = (v) => `${Math.min(100, Math.max(0, ((v - 1) / 4) * 100))}%`
// Rentang tiap predikat [bawah, atas, nama], dari Kurang sampai Memuaskan
const RENTANG = PREDIKAT_BATAS.map(([bawah, nama], i) => [bawah, i === 0 ? 5 : PREDIKAT_BATAS[i - 1][0], nama]).reverse()

// Selisih di kartu IPS: hijau kalau naik/di atas, merah kalau turun/di bawah
function Selisih({ label, value, keterangan }) {
  return (
    <div className="flex flex-col gap-1 rounded-md bg-white px-3 py-3 sm:px-4">
      <p className="text-small text-grey-200">{label}</p>
      <p className={`text-h2 ${value == null ? 'text-grey-200' : value >= 0 ? 'text-green-600' : 'text-red-400'}`}>
        <CountUp value={value} format={bertanda} />
      </p>
      {keterangan && <p className="text-caption text-grey-200">{keterangan}</p>}
    </div>
  )
}

// Kartu ringkasan memakai warna & ikon yang sama dengan badge StatusKegiatan di tabel (TONES di ui.jsx)
const KARTU_STATUS = {
  'Belum Mulai': { warna: 'border-red-500 bg-red-50 text-red-500', ikon: closeCircle },
  Berjalan: { warna: 'border-yellow-500 bg-yellow-50 text-yellow-500', ikon: timeIcon },
  Selesai: { warna: 'border-green-500 bg-green-50 text-green-600', ikon: checkCircleIcon },
}

function Dashboard() {
  const { user } = useOutletContext()
  const verifikator = user.role === ROLES.VERIFIKATOR
  const { periode, aktif } = usePeriode()
  const buktiData = useBukti()
  const kegiatanData = useSemuaKegiatan(aktif?.id)
  const instrumenData = useInstrumen(aktif?.id)
  const skorData = useSkor(instrumenData.indikator, kegiatanData.kegiatan, buktiData.bukti)
  const muat = [buktiData, kegiatanData, instrumenData, skorData]
  const { levels } = skorData
  const { bukti } = buktiData
  const { kegiatan } = kegiatanData
  const { domains, indikator: indikatorList } = instrumenData
  const [simulasi, setSimulasi] = useState([{ indikatorId: '', level: 1 }])
  const [infoSimulasi, setInfoSimulasi] = useState(false)
  const today = toISODate(new Date())
  const navigate = useNavigate()

  if (!aktif) {
  return (
    <div className="flex w-full flex-col gap-4">
      <PageHeader
        title="Belum Ada Periode Evaluasi"
        subtitle="Belum tersedia periode evaluasi aktif yang dapat digunakan."
      />
    </div>
    )
  } 

  const ips = hitungIps(indikatorList, levels)
  const terdekat = agendaTerdekat(kegiatan, today)
  const jumlahStatus = { 'Belum Mulai': 0, Berjalan: 0, Selesai: 0 }
  for (const k of kegiatan) jumlahStatus[statusOf(k, today)]++
  const pesanKosong = kegiatan.length === 0 ? 'Belum ada rencana kegiatan.' : 'Tidak ada kegiatan terdekat.'
  const sebelumnya = periode.filter((p) => p.actual != null && p.tahun2 < aktif.tahun1).sort((a, b) => b.tahun2.localeCompare(a.tahun2))[0]
  const terverifikasi = indikatorList.filter((i) => levels[i.id]).length
  const daftarBukti = Object.values(bukti)
  const ajuan = new Set(daftarBukti.filter((b) => b.status === 'menunggu').map((b) => b.indikatorId)).size
  const perluUnggah = buktiPerluUnggah(kegiatan, bukti, user.id)

  const sisaHari = aktif.batas
    ? Math.max(0, selisihHari(today, aktif.batas))
    : null
  
  const buktiLink = verifikator ? '/verifikasi-bukti-dukung' : '/repositori-bukti-dukung'
  const levelSimulasi = { ...levels }
  for (const s of simulasi) if (s.indikatorId) levelSimulasi[s.indikatorId] = s.level
  const hasilSimulasi = hitungIps(indikatorList, levelSimulasi)

  function ubahSimulasi(index, perubahan) {
    setSimulasi((rows) => rows.map((row, i) => (i === index ? { ...row, ...perubahan } : row)))
  }

  return (
    <div className="flex w-full flex-col gap-8">
      <Memuat dari={muat} />
      <PageHeader title={`Selamat datang, ${user.name}!`} subtitle={`Pantau skor IPS dan kelengkapan bukti dukung periode ini${sisaHari == null ? '' : `, ${sisaHari} hari lagi menuju batas unggah bukti dukung`}.`} />
      <hr className="border-grey-75" />

      <section className="@container flex flex-col gap-6">
        {/* Kartu utama gelap: skor besar di kiri, posisinya di skala predikat + selisih di kanan.
            Disusun berdasarkan lebar area konten (container query), jadi aman saat sidebar ringkas/lebar */}
        <div className="rounded-lg bg-grey-500 px-5 py-6 text-white sm:px-8 sm:py-7">
          <div className="flex flex-col gap-8 @min-[820px]:flex-row @min-[820px]:items-center @min-[820px]:gap-12">
            <div className="flex shrink-0 flex-col gap-2">
              <h2 className="text-h3">Indeks Pembangunan Statistik (IPS) Bayangan</h2>
              <p className="max-w-[360px] text-small font-light text-grey-75">
                Skor dihitung otomatis berdasarkan {indikatorList.length} indikator dan bobot pada versi instrumen aktif.
              </p>
              <div className="mt-3 flex items-center gap-5">
                <p className="text-display-1 font-bold text-lime-300">
                  <CountUp value={ips} format={angka} />
                </p>
                <Badge tone={PREDIKAT_TONE[predikat(ips)]} className="font-medium">
                  {predikat(ips)}
                </Badge>
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-6">
              {/* Skala 1–5: isian lime = IPS Bayangan, pin putih = target, garis pemisah = batas predikat */}
              <div role="img" aria-label={`IPS Bayangan ${angka(ips)} dari skala 1 sampai 5, target ${angka(aktif.target)}`}>
                <div className="relative pt-9">
                  <span className="absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1" style={{ left: skala(aktif.target) }}>
                    <span className="rounded-sm bg-white px-2 py-0.5 text-small font-semibold whitespace-nowrap text-grey-500">Target {angka(aktif.target)}</span>
                    <span className="h-3 w-0.5 bg-white" />
                  </span>
                  <div className="relative h-3 overflow-hidden rounded-full bg-grey-200">
                    <span
                      className="absolute inset-y-0 left-0 rounded-full bg-lime-300 transition-[width] duration-700 ease-out-quint motion-safe:animate-reveal-x"
                      style={{ width: skala(ips) }}
                    />
                    {RENTANG.slice(1).map(([bawah]) => (
                      <span key={bawah} className="absolute inset-y-0 w-0.5 bg-grey-500" style={{ left: skala(bawah) }} />
                    ))}
                  </div>
                </div>
                {/* Tiap label selebar rentangnya. Kartu sempit (<480px): rentang terlalu kecil untuk namanya, jadi hanya predikat saat ini yang tampil */}
                <div className="mt-2 flex">
                  {RENTANG.map(([bawah, atas, nama]) => (
                    <span
                      key={nama}
                      className={`flex shrink-0 justify-center text-center text-small ${nama === predikat(ips) ? 'font-semibold text-lime-300' : 'text-grey-75 @max-[480px]:invisible'}`}
                      style={{ width: `${((atas - bawah) / 4) * 100}%` }}
                    >
                      {nama}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Selisih label="Kesenjangan ke target" value={ips - aktif.target} keterangan={`Target ${angka(aktif.target)}`} />
                <Selisih
                  label="Dibanding periode lalu"
                  value={sebelumnya ? ips - sebelumnya.actual : null}
                  keterangan={sebelumnya ? `IPS ${sebelumnya.tahun1}–${sebelumnya.tahun2}: ${angka(sebelumnya.actual)}` : 'Belum ada periode sebelumnya'}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Tablet: 2 kolom, kartu ketiga selebar baris; desktop: 3 kolom */}
        <div className="grid grid-cols-1 gap-4 @min-[560px]:grid-cols-2 @min-[560px]:@max-[819px]:*:last:col-span-2 @min-[820px]:grid-cols-3 @min-[820px]:gap-5.5">
          <StatCard
            to={buktiLink}
            highlight
            title="Kelengkapan Bukti Dukung"
            subtitle="Indikator yang telah terpenuhi dan terverifikasi."
            value={
              <>
                <span className={`text-display-2 ${GRADIENT}`}>
                  <CountUp value={terverifikasi} format={bulat} />
                </span>
                <span className="text-display-3 font-light text-grey-500">/ {indikatorList.length}</span>
              </>
            }
            unit="indikator"
            footer={
              <span className="flex items-center gap-3">
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-white">
                  <span
                    className="block h-full rounded-full bg-grey-500 transition-[width] duration-700 ease-out-quint motion-safe:animate-reveal-x"
                    style={{ width: `${indikatorList.length ? (terverifikasi / indikatorList.length) * 100 : 0}%` }}
                  />
                </span>
                <span className="text-small font-semibold text-grey-500">{Math.round(indikatorList.length ? (terverifikasi / indikatorList.length) * 100 : 0)}%</span>
              </span>
            }
          />
          {verifikator ? (
            <StatCard
              to={buktiLink}
              title="Ajuan Verifikasi Indikator"
              subtitle="Indikator yang perlu Anda cek dan verifikasi."
              value={<span className="text-display-2 font-semibold text-grey-500">
                  <CountUp value={ajuan} format={bulat} />
                </span>}
              unit="indikator"
            />
          ) : (
            <StatCard
              to={buktiLink}
              title="Bukti Dukung Perlu Diunggah"
              subtitle="Belum diunggah atau perlu perbaikan, dari kegiatan yang Anda tangani."
              value={<span className="text-display-2 font-semibold text-grey-500">
                  <CountUp value={perluUnggah.total} format={bulat} />
                </span>}
              unit="bukti dukung"
              footer={
                perluUnggah.perbaikan > 0 && (
                  <Badge tone="red" className="self-start text-small">
                    {perluUnggah.perbaikan} perlu perbaikan
                  </Badge>
                )
              }
            />
          )}
          <StatCard
            to="/rencana-kegiatan"
            title="Sisa Waktu Periode"
            subtitle="Sisa waktu sampai batas unggah bukti dukung."
            value={<span className="text-display-2 font-semibold text-grey-500">
                <CountUp value={sisaHari} format={bulat} />
              </span>}
            unit="hari"
            // Warna tanggal mengikuti urgensi: merah ≤ 30 hari (atau lewat), kuning ≤ 90 hari
            footer={
              aktif.batas && (
                <Badge tone={sisaHari <= 30 ? 'red' : sisaHari <= 90 ? 'yellow' : 'green'} className="self-start text-small">
                  {aktif.batas < today ? 'Batas lewat' : 'Batas'}: {formatTanggal(aktif.batas)}
                </Badge>
              )
            }
          />
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <PageHeader as="h2" title="Kegiatan Terdekat">
          <ArrowLink to="/rencana-kegiatan" className="w-full sm:w-[211px]">Lihat Kegiatan</ArrowLink>
        </PageHeader>
        {/* Ringkasan status seluruh kegiatan periode ini, bukan hanya yang tampil di tabel */}
        <ul aria-label="Ringkasan kegiatan" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          {[
            { label: 'Total Kegiatan', jumlah: kegiatan.length, to: '/rencana-kegiatan', warna: 'border-transparent bg-white text-grey-500' },
            ...['Belum Mulai', 'Berjalan', 'Selesai'].map((s) => ({
              label: s,
              jumlah: jumlahStatus[s],
              to: `/rencana-kegiatan?status=${encodeURIComponent(s)}`,
              ...KARTU_STATUS[s],
            })),
          ].map(({ label, jumlah, to, warna, ikon }) => (
            <li key={label}>
              <Link
                to={to}
                aria-label={`Lihat ${jumlah} kegiatan${label === 'Total Kegiatan' ? '' : ` berstatus ${label}`}`}
                className={`group flex h-full items-center justify-between gap-3 rounded-lg border px-5 py-4 transition duration-300 ease-out-quint hover:-translate-y-1 hover:shadow-md sm:px-6 ${warna}`}
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex items-center gap-2 text-body font-medium">
                    {ikon && <img src={ikon} alt="" width={16} height={16} className="shrink-0" />}
                    {label}
                  </span>
                  <span className="text-h2">
                    {jumlah} <span className="text-small font-normal opacity-80">kegiatan</span>
                  </span>
                </span>
                <img src={arrowDark} alt="" width={29} height={15} className="shrink-0 transition-transform duration-300 ease-out-quint group-hover:translate-x-1 max-sm:hidden" />
              </Link>
            </li>
          ))}
        </ul>
        {/* Di bawah md tabel diganti daftar, jadi nama dan status terbaca tanpa digeser ke samping */}
        <div className="rounded-lg bg-grey-500 p-2 md:hidden">
          <ul className="rounded-md bg-white text-grey-500">
            {terdekat.map((k) => {
              const status = statusOf(k, today)
              return (
                <li key={k.id} className="border-b border-grey-75 last:border-0">
                  <Link to={`/rencana-kegiatan/${k.id}`} className="flex flex-col items-start gap-2.5 p-4 transition-colors hover:bg-grey2-200">
                    <p className="font-semibold">{k.nama}</p>
                    <p className="flex flex-col gap-1 text-small text-grey-200">
                      <span>Jadwal: {formatTanggal(k.mulai)}</span>
                      <span>{k.indikatorIds.length} indikator tertaut</span>
                      <span>{k.jumlahBerkas} berkas diunggah</span>
                    </p>
                    <PeringatanMulai kegiatan={k} today={today} />
                    <StatusKegiatan status={status} />
                  </Link>
                </li>
              )
            })}
            {terdekat.length === 0 && <li className="px-5 py-10 text-center text-grey-200">{pesanKosong}</li>}
          </ul>
        </div>
        <div className="hidden overflow-x-auto rounded-lg bg-grey-500 p-2 md:block">
          <table className="w-full min-w-[900px] text-left text-body">
            <thead className="text-lime-300">
              <tr>
                <th className="px-5 py-4 font-medium">Nama Kegiatan</th>
                <th className="w-[220px] px-5 py-4 font-medium">Jadwal Kegiatan</th>
                <th className="w-[190px] px-5 py-4 font-medium whitespace-nowrap">Indikator Terkait</th>
                <th className="w-[200px] px-5 py-4 font-medium whitespace-nowrap">Kelengkapan Bukti</th>
                <th className="w-[220px] px-5 py-4 text-center font-medium">Status</th>
              </tr>
            </thead>
            {/* Baris putih membulat seperti kartu di desain */}
            <tbody className="bg-white text-grey-500 [&>tr:first-child>td:first-child]:rounded-tl-md [&>tr:first-child>td:last-child]:rounded-tr-md [&>tr:last-child>td:first-child]:rounded-bl-md [&>tr:last-child>td:last-child]:rounded-br-md">
              {terdekat.map((k) => {
                const status = statusOf(k, today)
                const href = `/rencana-kegiatan/${k.id}`
                return (
                  <tr key={k.id} onClick={() => navigate(href)} className="cursor-pointer border-b border-grey-75 transition-colors last:border-0 hover:bg-grey2-200">
                    <td className="px-5 py-4">
                      <Link to={href} onClick={(e) => e.stopPropagation()} className="font-semibold focus-visible:underline">
                        {k.nama}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      {formatTanggal(k.mulai)}
                      <PeringatanMulai kegiatan={k} today={today} className="mt-1" />
                    </td>
                    <td className="px-5 py-4">{k.indikatorIds.length} indikator tertaut</td>
                    <td className="px-5 py-4">{k.jumlahBerkas} berkas diunggah</td>
                    <td className="px-5 py-3 text-center">
                      <StatusKegiatan status={status} />
                    </td>
                  </tr>
                )
              })}
              {terdekat.length === 0 && (
                <tr>
                  <td colSpan={5} className="rounded-md px-5 py-10 text-center text-grey-200">
                    {pesanKosong}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* grid-cols-1 = minmax(0,1fr): nama indikator yang panjang dipotong, tidak melebarkan halaman */}
      <div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-2">
        <section className="flex flex-col gap-6">
          <PageHeader as="h2" title="Capaian Skor 5 Domain EPSS">
            <ArrowLink to="/pedoman-indikator" className="w-full sm:w-[211px]">Lihat Pedoman</ArrowLink>
          </PageHeader>
          <div className="flex flex-col gap-4">
            {domains.map((domain, i) => {
              const skor = hitungIps(domain.indikator, levels)
              return (
                <div key={domain.id} className="flex flex-col gap-2.5">
                  <p className="text-body font-medium text-grey-500">
                    Domain {i + 1}: {domain.nama}
                  </p>
                  <div
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={5}
                    aria-valuenow={skor}
                    aria-label={`Skor domain ${i + 1}`}
                    className="flex h-[47px] items-center gap-4 rounded-lg bg-grey-300 pr-4.5 pl-3"
                  >
                    {/* overflow-hidden + translate: bar meluncur dari kiri tanpa repaint (hanya compositor) */}
                    <span className="flex-1 overflow-hidden rounded-md">
                      <span
                        className="block h-6 rounded-md bg-lime-300 transition-[width] duration-700 ease-out-quint motion-safe:animate-reveal-x"
                        style={{ width: `${(skor / 5) * 100}%`, animationDelay: `${400 + i * 90}ms` }}
                      />
                    </span>
                    <span className="text-body font-medium text-lime-300">{angka(skor)}/5.00</span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="flex flex-col gap-6">
          <div className="relative">
            {/* Di mobile tombol penjelasan tetap di kanan atas; judulnya saja yang turun baris */}
            <PageHeader as="h2" title={<span className="block max-sm:pr-14">Simulasi Perubahan Level & Analisis Kesenjangan</span>}>
              <button
                type="button"
                onClick={() => setInfoSimulasi((buka) => !buka)}
                aria-expanded={infoSimulasi}
                aria-controls="info-simulasi"
                aria-label="Penjelasan simulasi dan gap analysis"
                title="Penjelasan"
                className={`grid size-8 place-items-center rounded-full border text-body font-bold transition-colors max-sm:absolute max-sm:top-0 max-sm:right-0 max-sm:size-10 ${
                  infoSimulasi ? 'border-grey-500 bg-grey-500 text-lime-300' : 'border-grey-200 text-grey-500 hover:bg-white'
                }`}
              >
                i
              </button>
            </PageHeader>
            <Collapse open={infoSimulasi}>
              <div id="info-simulasi" className="mt-4 flex flex-col gap-5 rounded-md border border-blue-500 bg-blue-50 px-4 py-5 text-body sm:px-6 leading-relaxed text-blue-500">
                <div className="flex flex-col gap-2">
                  <h3 className="text-h3">Simulasi perubahan level</h3>
                  <p>Lihat berapa IPS Bayangan jika indikator tertentu naik ke level yang Anda pilih.</p>
                  <ol className="flex list-decimal flex-col gap-1 pl-6">
                    <li>Klik <strong>Tambah indikator</strong>, lalu pilih indikatornya.</li>
                    <li>Klik level tujuan (L1–L5). Level di bawah level saat ini tidak bisa dipilih, karena simulasi hanya untuk peningkatan.</li>
                    <li>Angka hijau di tiap baris = kenaikan IPS dari indikator itu saja. <strong>Hasil simulasi</strong> = gabungan semua baris.</li>
                  </ol>
                  <p>Indikator berbobot besar menaikkan skor lebih banyak, jadi dahulukan yang dampaknya paling besar.</p>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-h3">Gap analysis</h3>
                  <p>Membandingkan hasil simulasi dengan target periode:</p>
                  <ul className="flex list-disc flex-col gap-1 pl-6">
                    <li><strong>Kurang x ke target</strong>: skor masih perlu naik sebanyak x.</li>
                    <li><strong>Target tercapai</strong>: peningkatan yang disimulasikan sudah cukup.</li>
                  </ul>
                </div>
                <div className="flex flex-col gap-2 border-t border-blue-500/30 pt-4">
                  <p><strong>Rumus IPS</strong> = jumlah (bobot × level) semua indikator ÷ jumlah bobot. Indikator yang belum terverifikasi dihitung level 1.</p>
                  <p>Simulasi hanya perkiraan. Skor yang sebenarnya tidak disimpan atau diubah. Klik <strong>Atur Ulang</strong> untuk mengulang.</p>
                </div>
              </div>
            </Collapse>
          </div>
          <div className="flex flex-1 flex-col gap-5 rounded-lg bg-white p-4 sm:p-6">
            {/* Hasil di atas, jadi langsung terlihat setiap kali level diubah */}
            <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-end gap-3 rounded-md bg-grey-500 px-4 py-4 text-white sm:flex sm:flex-wrap sm:gap-x-6 sm:px-5">
              <p className="flex flex-col gap-1">
                <span className="text-small text-grey-75">Skor saat ini</span>
                <span className="text-h2">{angka(ips)}</span>
              </p>
              <span aria-hidden className="pb-1 text-h2 text-grey-75">
                →
              </span>
              <p className="flex flex-col gap-1">
                <span className="text-small text-grey-75">Hasil simulasi</span>
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-h1 font-bold text-lime-300 sm:text-display-3">
                    <CountUp value={hasilSimulasi} format={angka} />
                  </span>
                  {hasilSimulasi > ips && <span className="text-body font-semibold text-green-200">{bertanda(hasilSimulasi - ips)}</span>}
                </span>
              </p>
              <p className="col-span-3 flex items-center justify-between gap-3 border-t border-grey-200 pt-3 sm:ml-auto sm:flex-col sm:items-end sm:gap-2 sm:border-0 sm:pt-0">
                <Badge tone={PREDIKAT_TONE[predikat(hasilSimulasi)]} className="text-small font-medium">
                  {predikat(hasilSimulasi)}
                </Badge>
                <span className="text-right text-small text-grey-75">
                  {hasilSimulasi >= aktif.target ? 'Target tercapai' : `Kurang ${angka(aktif.target - hasilSimulasi)} ke target ${angka(aktif.target)}`}
                </span>
              </p>
            </div>

            <p className="text-small text-grey-200">Pilih indikator lalu tentukan level tujuannya untuk melihat dampaknya pada skor IPS.</p>

            {/* Tombol di atas daftar, dan baris baru masuk paling atas, jadi tidak perlu scroll ke bawah */}
            <div className="flex flex-wrap justify-end gap-2 sm:gap-3">
              {simulasi.some((r) => r.indikatorId) && (
                <button type="button" onClick={() => setSimulasi([{ indikatorId: '', level: 1 }])} className={`${buttonClass('outline')} max-sm:grow max-sm:px-3`}>
                  Atur Ulang
                </button>
              )}
              <button type="button" onClick={() => setSimulasi((rows) => [{ indikatorId: '', level: 1 }, ...rows])} className={`${buttonClass()} max-sm:grow max-sm:px-3`}>
                <IkonTema src={addIcon} width={19} height={19} />
                Tambah indikator
              </button>
            </div>

            <ul className="flex flex-col gap-3">
              {simulasi.map((row, index) => {
                const levelSaatIni = levels[row.indikatorId] ?? 1
                const dampak = row.indikatorId ? hitungIps(indikatorList, { ...levels, [row.indikatorId]: row.level }) - ips : 0
                // Indikator yang sudah dipakai baris lain tidak muncul lagi
                const dipakai = new Set(simulasi.filter((_, i) => i !== index).map((r) => r.indikatorId))
                return (
                  <li key={index} className="flex flex-col gap-3 rounded-md border border-grey-75/50 p-3 sm:p-4">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <Dropdown
                        label="Indikator simulasi"
                        value={row.indikatorId}
                        // Langsung naik satu level dari level saat ini, jadi dampaknya langsung terlihat
                        onChange={(id) => ubahSimulasi(index, { indikatorId: id, level: id ? Math.min((levels[id] ?? 1) + 1, 5) : 1 })}
                        options={[
                          { value: '', label: 'Pilih indikator' },
                          ...indikatorList.filter((i) => !dipakai.has(i.id)).map((i) => ({ value: i.id, label: `Indikator ${i.kode} – ${i.nama}` })),
                        ]}
                        className="min-w-0 flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setSimulasi((rows) => rows.filter((_, i) => i !== index))}
                        aria-label="Hapus simulasi"
                        className="grid size-9 shrink-0 place-items-center rounded-sm hover:bg-grey2-100"
                      >
                        <img src={closeCircle} alt="" width={20} height={20} className="grayscale" />
                      </button>
                    </div>
                    {/* Di mobile nama di dropdown terpotong, jadi nama lengkapnya ditulis di bawahnya */}
                    {row.indikatorId && <p className="text-small font-medium text-grey-500 sm:hidden">{indikatorList.find((i) => i.id === row.indikatorId)?.nama}</p>}
                    {/* Sebelum indikator dipilih, tombol level belum berarti apa-apa: tampilkan petunjuk saja */}
                    {!row.indikatorId && <p className="text-small text-grey-200">Pilih indikator dulu untuk memilih level tujuannya.</p>}
                    {/* Di mobile pilihan level selebar baris; keterangan dan dampaknya di bawah */}
                    {row.indikatorId && (
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                      {/* Level di bawah level saat ini dinonaktifkan: simulasinya untuk peningkatan */}
                      <div role="group" aria-label="Level tujuan" className="col-span-2 flex gap-1 rounded-md bg-grey2-75 p-1 sm:col-span-1">
                        {LEVELS.map((nama, i) => {
                          const level = i + 1
                          const dipilih = row.indikatorId && row.level === level
                          return (
                            <button
                              key={nama}
                              type="button"
                              onClick={() => ubahSimulasi(index, { level })}
                              disabled={!row.indikatorId || level < levelSaatIni}
                              aria-pressed={!!dipilih}
                              title={`Level ${level} (${nama})`}
                              className={`h-9 flex-1 rounded-sm text-small max-sm:h-10 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                dipilih ? 'bg-grey-500 text-lime-300' : 'text-grey-500 enabled:hover:bg-white'
                              }`}
                            >
                              L{level}
                            </button>
                          )
                        })}
                      </div>
                      <span
                        className={`col-start-2 row-start-2 w-14 text-right text-body font-semibold sm:row-start-1 ${row.indikatorId ? '' : 'max-sm:hidden'} ${
                          dampak > 0 ? 'text-green-600' : 'text-grey-200'
                        }`}
                      >
                        {bertanda(dampak)}
                      </span>
                      {row.indikatorId && (
                        <p className="col-start-1 row-start-2 text-small text-grey-200 sm:col-span-2 sm:text-caption">
                          Saat ini {levelLabel(levelSaatIni)} → tujuan {levelLabel(row.level)}
                        </p>
                      )}
                    </div>
                    )}
                  </li>
                )
              })}
              {simulasi.length === 0 && <li className="py-4 text-center text-small text-grey-200">Belum ada indikator yang disimulasikan.</li>}
            </ul>
          </div>
        </section>
      </div>
    </div>
  )
}

export default Dashboard
