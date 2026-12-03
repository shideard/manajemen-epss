import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { api } from '../lib/api'
import { ROLE_LABELS } from '../config/menu'
import { formatWaktuLog } from '../lib/epss'
import { FormError, Memuat, PageHeader } from '../components/ui'
import { buttonClass } from '../components/classes'


// Nama aktivitas yang mudah dibaca. Kunci = event_type dengan pemisah (. -) disamakan jadi _
const AKTIVITAS = {
  auth_login: 'Masuk',
  auth_logout: 'Keluar',
  auth_login_failed: 'Gagal masuk',
  auth_login_rate_limited: 'Terlalu banyak percobaan masuk',
  auth_login_challenge_failed: 'Verifikasi masuk gagal',
  email_verify: 'Verifikasi email',
  verification_verify: 'Verifikasi email',
  password_reset: 'Atur ulang kata sandi',
  password_email: 'Minta tautan atur ulang kata sandi',
  password_update: 'Atur ulang kata sandi',
  user_password_update: 'Ganti kata sandi',
  user_recovery_email_update: 'Ubah email pemulihan',
  user_notifikasi_update: 'Ubah pengaturan notifikasi',
  users_save: 'Simpan data pengguna',
  users_password_reset: 'Atur ulang kata sandi pengguna',
  users_status_update: 'Ubah status pengguna',
  periode_evaluasi_store: 'Tambah periode',
  periode_evaluasi_update: 'Ubah periode',
  periode_evaluasi_destroy: 'Hapus periode',
  periode_evaluasi_activate: 'Aktifkan periode',
  periode_evaluasi_lock: 'Kunci periode',
  periode_evaluasi_ekspor_bukti: 'Unduh rekap bukti',
  rencana_kegiatan_store: 'Tambah rencana kegiatan',
  rencana_kegiatan_update: 'Ubah rencana kegiatan',
  rencana_kegiatan_destroy: 'Hapus rencana kegiatan',
  rencana_kegiatan_indikator_sync: 'Atur indikator kegiatan',
  rencana_kegiatan_output_sync: 'Atur output kegiatan',
  rencana_kegiatan_output_contoh_store: 'Unggah contoh output',
  rencana_kegiatan_output_contoh_show: 'Lihat contoh output',
  rencana_kegiatan_ajuan_bukti_update: 'Ajukan bukti dukung',
  rencana_kegiatan_dokumen_bukti_store: 'Unggah berkas bukti',
  rencana_kegiatan_dokumen_bukti_revision_store: 'Unggah revisi berkas',
  rencana_kegiatan_dokumen_bukti_destroy: 'Hapus berkas bukti',
  rencana_kegiatan_dokumen_bukti_download: 'Unduh berkas bukti',
  rencana_kegiatan_dokumen_bukti_indikator: 'Ubah indikator berkas',
  rencana_kegiatan_dokumen_bukti_link: 'Kaitkan berkas ke kegiatan lain',
  rencana_kegiatan_dokumen_bukti_unlink: 'Lepas kaitan berkas',
  ajuan_bukti_verify: 'Verifikasi bukti dukung',
  ajuan_bukti_revoke: 'Cabut verifikasi',
  versi_instrumen_store: 'Tambah versi instrumen',
  versi_instrumen_update: 'Ubah data versi instrumen',
  versi_instrumen_indikator_update: 'Ubah isi indikator instrumen',
}

const DATA = {
  RencanaKegiatan: 'Rencana kegiatan',
  RencanaKegiatanOutput: 'Output kegiatan',
  DokumenBukti: 'Berkas bukti',
  AjuanBukti: 'Ajuan bukti',
  PeriodeEvaluasi: 'Periode',
  User: 'Pengguna',
  IndikatorEPSS: 'Indikator',
  VersiInstrumenEPSS: 'Versi instrumen',
  Opd: 'OPD',
}

// Yang belum ada di daftar: pemisah jadi spasi, huruf awal kapital
const rapikan = (teks) => {
  const kata = String(teks).replace(/[._-]+/g, ' ').trim()
  return kata.charAt(0).toUpperCase() + kata.slice(1)
}

const KOSONG = '-'
const KOLOM = [
  { id: 'pengguna', label: 'Pengguna', semua: 'Semua pengguna', nilai: (log) => log.actor_name ?? 'Belum masuk' },
  { id: 'aktivitas', label: 'Aktivitas', semua: 'Semua aktivitas', nilai: (log) => {
    const kode = log.event_type ?? log.action ?? ''
    return AKTIVITAS[kode.replace(/[.-]/g, '_')] ?? rapikan(kode)
  } },
  { id: 'data', label: 'Data', semua: 'Semua data', nilai: (log) => (log.object_type ? DATA[log.object_type] ?? rapikan(log.object_type) : KOSONG) },
  { id: 'hasil', label: 'Hasil', semua: 'Semua hasil', nilai: (log) => (log.outcome === 'success' ? 'Berhasil' : 'Gagal') },
]
const [kolomPengguna, kolomAktivitas, kolomData, kolomHasil] = KOLOM
const TANPA_FILTER = Object.fromEntries(KOLOM.map((k) => [k.id, '']))

// Pilihan unik dari log yang dimuat; pilihan aktif tetap ada walau tak muncul di halaman ini
const pilihanKolom = (logs, kolom, aktif) => [...new Set([...logs.map(kolom.nilai), aktif].filter(Boolean))].sort()

// Judul kolom yang bisa diklik: panah di kanan, pilihannya muncul di bawah judul.
// Daftar memakai posisi fixed supaya tidak terpotong wadah tabel yang bisa digeser.
function JudulFilter({ label, pilihan, semua, value, onChange }) {
  const [posisi, setPosisi] = useState(null)
  const ref = useRef(null)
  const pemicuRef = useRef(null)

  useEffect(() => {
    if (!posisi) return
    const tutup = () => setPosisi(null)
    // Gulir di dalam daftar pilihan sendiri tidak menutupnya
    const tutupLuar = (e) => !ref.current.contains(e.target) && tutup()
    const tutupEsc = (e) => {
      if (e.key !== 'Escape') return
      tutup()
      pemicuRef.current.focus()
    }
    document.addEventListener('pointerdown', tutupLuar)
    document.addEventListener('keydown', tutupEsc)
    window.addEventListener('scroll', tutupLuar, true)
    window.addEventListener('resize', tutup)
    return () => {
      document.removeEventListener('pointerdown', tutupLuar)
      document.removeEventListener('keydown', tutupEsc)
      window.removeEventListener('scroll', tutupLuar, true)
      window.removeEventListener('resize', tutup)
    }
  }, [posisi])

  function buka() {
    if (posisi) return setPosisi(null)
    const { left, bottom } = pemicuRef.current.getBoundingClientRect()
    setPosisi({ left, top: bottom + 8 })
  }

  function pilih(v) {
    onChange(v)
    setPosisi(null)
    pemicuRef.current.focus()
  }

  return (
    <div ref={ref}>
      <button
        type="button"
        ref={pemicuRef}
        onClick={buka}
        data-popup
        aria-expanded={Boolean(posisi)}
        className={`inline-flex items-center gap-1 rounded-xs hover:text-grey-300 focus-visible:outline-2 focus-visible:outline-grey-300 ${value ? 'text-grey-300 underline underline-offset-4' : ''}`}
      >
        {label}
        <ChevronDown aria-hidden size={16} className={`transition-transform duration-300 ease-out-quint ${posisi ? 'rotate-180' : ''}`} />
      </button>
      {posisi && (
        <ul style={posisi} className="fixed z-30 flex max-h-80 w-[240px] flex-col gap-1 overflow-y-auto rounded-lg bg-white p-2 font-normal shadow-lg">
          {[['', semua], ...pilihan.map((v) => [v, v])].map(([v, teks]) => (
            <li key={v}>
              <button
                type="button"
                onClick={() => pilih(v)}
                aria-current={v === value}
                className={`w-full rounded-sm px-3 py-2 text-left text-small text-grey-500 ${v === value ? 'bg-lime-300 font-semibold' : 'hover:bg-grey2-100'}`}
              >
                {teks}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function LogAktivitas() {
  const [page, setPage] = useState(1)
  const [state, setState] = useState({ loading: true, error: '', logs: [], meta: null })
  const [filter, setFilter] = useState(TANPA_FILTER)

  useEffect(() => {
    let hidup = true
    api(`/api/audit-logs?page=${page}`).then(
      (result) => hidup && setState({ loading: false, error: '', logs: result.data ?? [], meta: result.meta }),
      (error) => hidup && setState({ loading: false, error: error.message, logs: [], meta: null }),
    )
    return () => { hidup = false }
  }, [page])

  // Status memuat diset saat pindah halaman, bukan di dalam effect
  function pindah(halaman) {
    setState((current) => ({ ...current, loading: true, error: '' }))
    setPage(halaman)
  }

  // ponytail: filter hanya pada halaman yang dimuat (50 log); backend /api/audit-logs belum menerima parameter filter
  const difilter = KOLOM.some((k) => filter[k.id])
  const logs = state.logs.filter((log) => KOLOM.every((k) => !filter[k.id] || k.nilai(log) === filter[k.id]))

  // Judul kolom; kolom yang bisa difilter jadi tombol dengan panah
  const judul = (label, kolom) => (
    <th className="px-3 py-3">
      {kolom ? (
        <JudulFilter
          label={label}
          semua={kolom.semua}
          pilihan={pilihanKolom(state.logs, kolom, filter[kolom.id])}
          value={filter[kolom.id]}
          onChange={(v) => setFilter((f) => ({ ...f, [kolom.id]: v }))}
        />
      ) : label}
    </th>
  )

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader title="Log Aktivitas" subtitle="Riwayat aktivitas pengguna pada aplikasi." />
      {state.loading && <Memuat dari={[{ loading: true }]} bentuk="tabel" />}
      {state.error && <FormError>{state.error}</FormError>}
      {!state.loading && !state.error && (
        <section className="rounded-lg bg-white p-4 sm:p-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-body text-grey-500">
              <thead><tr className="border-b border-grey-75 text-small font-semibold">
                {judul('Waktu (WIB)')}
                {judul('Pengguna', kolomPengguna)}
                {judul('Aktivitas', kolomAktivitas)}
                {judul('Data', kolomData)}
                {judul('Hasil', kolomHasil)}
                {judul('Alamat IP')}
                {judul('Keterangan')}
              </tr></thead>
              <tbody>
                {logs.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-grey-200">{state.logs.length ? 'Tidak ada aktivitas yang cocok dengan filter.' : 'Belum ada aktivitas tercatat.'}</td></tr>}
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-grey-75/60 last:border-0">
                    <td className="whitespace-nowrap px-3 py-3">{formatWaktuLog(log.created_at)}</td>
                    <td className="px-3 py-3">{kolomPengguna.nilai(log)}<span className="block text-small text-grey-200">{log.actor_username ?? log.context?.login_username ?? KOSONG}{log.actor_role ? ` · ${ROLE_LABELS[log.actor_role] ?? log.actor_role}` : ''}</span></td>
                    <td className="px-3 py-3">{kolomAktivitas.nilai(log)}</td>
                    <td className="max-w-[200px] truncate px-3 py-3">{kolomData.nilai(log)}{log.object_id && <span className="text-grey-200"> #{log.object_id}</span>}</td>
                    <td className={`px-3 py-3 font-medium ${log.outcome === 'success' ? 'text-green-600' : 'text-red-400'}`}>{kolomHasil.nilai(log)}</td>
                    <td className="px-3 py-3">{log.ip_address ?? KOSONG}</td>
                    <td className="px-3 py-3 text-small">
                      {Object.keys(log.context ?? {}).length === 0 ? KOSONG : (
                        <details><summary className="cursor-pointer">Lihat</summary>
                          <dl className="mt-2 max-w-[300px] break-all">
                            {Object.entries(log.context).map(([k, v]) => (
                              <div key={k}><dt className="inline font-semibold">{rapikan(k)}: </dt><dd className="inline">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</dd></div>
                            ))}
                          </dl>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-3 text-small text-grey-200">
              {difilter ? `${logs.length} cocok dari ${state.logs.length} di halaman ini · ` : ''}Total {state.meta?.total ?? 0} aktivitas
              {difilter && <button type="button" onClick={() => setFilter(TANPA_FILTER)} className={buttonClass('outline', 'sm')}>Hapus filter</button>}
            </span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => pindah(page - 1)} className={buttonClass('outline', 'sm')}>Sebelumnya</button>
              <span className="self-center text-small">{page} / {state.meta?.last_page ?? 1}</span>
              <button type="button" disabled={page >= (state.meta?.last_page ?? 1)} onClick={() => pindah(page + 1)} className={buttonClass('outline', 'sm')}>Berikutnya</button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default LogAktivitas
