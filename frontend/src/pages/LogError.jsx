import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { formatWaktuLog } from '../lib/epss'
import { Badge, FormError, Memuat, PageHeader } from '../components/ui'
import { buttonClass } from '../components/classes'

const LABEL = { critical: 'Critical', warning: 'Warning', info: 'Info' }
const TONE = { critical: 'red', warning: 'yellow', info: 'green' }
const SEVERITIES = [
  { value: '', label: 'Semua severity' },
  { value: 'critical', label: 'Critical' },
  { value: 'warning', label: 'Warning' },
  { value: 'info', label: 'Info' },
]

function LogError() {
  const [page, setPage] = useState(1)
  const [severity, setSeverity] = useState('')
  const [state, setState] = useState({ loading: true, error: '', logs: [], meta: null })

  useEffect(() => {
    let active = true
    const query = new URLSearchParams({ page: String(page) })
    if (severity) query.set('severity', severity)
    api(`/api/error-logs?${query}`).then(
      (result) => active && setState({ loading: false, error: '', logs: result.data ?? [], meta: result.meta }),
      (error) => active && setState({ loading: false, error: error.message, logs: [], meta: null }),
    )
    return () => { active = false }
  }, [page, severity])

  function filter(value) {
    setState((current) => ({ ...current, loading: true, error: '' }))
    setPage(1)
    setSeverity(value)
  }

  function pindah(nextPage) {
    setState((current) => ({ ...current, loading: true, error: '' }))
    setPage(nextPage)
  }

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader title="Log Error" subtitle="Error dan exception aplikasi, dikelompokkan berdasarkan tingkat keparahan." />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-small font-semibold text-grey-500">
          Severity
          <select value={severity} onChange={(event) => filter(event.target.value)} className="rounded-sm border border-grey-100 bg-white px-3 py-2">
            {SEVERITIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <span className="text-small text-grey-200">{state.meta?.total ?? 0} catatan</span>
      </div>
      {state.loading && <Memuat dari={[{ loading: true }]} bentuk="tabel" />}
      {state.error && <FormError>{state.error}</FormError>}
      {!state.loading && !state.error && (
        <section className="rounded-lg bg-white p-4 sm:p-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-body text-grey-500">
              <thead><tr className="border-b border-grey-75 text-small font-semibold">
                <th className="px-3 py-3">Waktu (WIB)</th>
                <th className="px-3 py-3">Severity</th>
                <th className="px-3 py-3">Exception</th>
                <th className="px-3 py-3">Pesan</th>
                <th className="px-3 py-3">Permintaan</th>
                <th className="px-3 py-3">Detail</th>
              </tr></thead>
              <tbody>
                {state.logs.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-grey-200">Belum ada error tercatat.</td></tr>}
                {state.logs.map((log) => (
                  <tr key={log.id} className="border-b border-grey-75/60 last:border-0 align-top">
                    <td className="whitespace-nowrap px-3 py-3">{formatWaktuLog(log.created_at)}</td>
                    <td className="px-3 py-3"><Badge tone={TONE[log.severity] ?? 'grey'}>{LABEL[log.severity] ?? log.severity}</Badge></td>
                    <td className="max-w-[220px] break-all px-3 py-3">{log.exception_class}</td>
                    <td className="max-w-[280px] break-words px-3 py-3">{log.message || 'Tidak ada pesan'}</td>
                    <td className="max-w-[200px] break-all px-3 py-3">{log.method && `${log.method} `}{log.path ?? '—'}{log.status_code ? ` · ${log.status_code}` : ''}</td>
                    <td className="px-3 py-3 text-small">
                      <details><summary className="cursor-pointer">Stack trace</summary>
                        <p className="mt-2 break-all">{log.location}</p>
                        <pre className="mt-2 max-h-64 max-w-[420px] overflow-auto whitespace-pre-wrap break-all">{log.stack_trace}</pre>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex items-center justify-between gap-3 text-small text-grey-200">
            <span>Menampilkan hingga 50 catatan per halaman</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => pindah(page - 1)} className={buttonClass('outline', 'sm')}>Sebelumnya</button>
              <span>{page} / {state.meta?.last_page ?? 1}</span>
              <button type="button" disabled={page >= (state.meta?.last_page ?? 1)} onClick={() => pindah(page + 1)} className={buttonClass('outline', 'sm')}>Berikutnya</button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default LogError
