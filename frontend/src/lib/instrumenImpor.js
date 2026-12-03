// Impor versi instrumen dari CSV/XLSX (logika murni, dicek oleh instrumenImpor.check.js).
// Format: satu baris = satu persyaratan bukti. Kolom domain/aspek/indikator boleh dikosongkan di baris
// berikutnya (diisi dari baris di atasnya), jadi sel yang digabung (merge) di Excel tetap terbaca.

export const KOLOM = [
  { key: 'kode_domain', label: 'kode_domain' },
  { key: 'domain', label: 'domain' },
  { key: 'bobot_domain', label: 'bobot_domain' },
  { key: 'kode_aspek', label: 'kode_aspek' },
  { key: 'aspek', label: 'aspek' },
  { key: 'bobot_aspek', label: 'bobot_aspek' },
  { key: 'kode_indikator', label: 'kode_indikator' },
  { key: 'indikator', label: 'indikator' },
  { key: 'bobot_indikator', label: 'bobot_indikator' },
  { key: 'deskripsi_indikator', label: 'deskripsi_indikator' },
  { key: 'level', label: 'level' },
  { key: 'kriteria', label: 'kriteria' },
  { key: 'persyaratan_bukti', label: 'persyaratan_bukti' },
]
const WAJIB = KOLOM.map((k) => k.key).filter((k) => k !== 'deskripsi_indikator')
// Kolom yang diisi dari baris sebelumnya bila kosong (sel gabungan)
const ISI_KE_BAWAH = ['kode_domain', 'domain', 'bobot_domain', 'kode_aspek', 'aspek', 'bobot_aspek', 'kode_indikator', 'indikator', 'bobot_indikator', 'deskripsi_indikator', 'level']
const TOLERANSI_BOBOT = 0.01

// ---------- CSV ----------

// RFC 4180: kutip ganda, "" di dalam kutip, baris baru di dalam sel. Pemisah dideteksi dari baris pertama (, ; atau tab)
export function parseCsv(text) {
  const isi = text.replace(/^\uFEFF/, '')
  const barisPertama = isi.slice(0, isi.search(/\r?\n|$/))
  const pemisah = [';', '\t', ','].reduce((a, b) => (barisPertama.split(b).length > barisPertama.split(a).length ? b : a), ',')
  const rows = []
  let row = []
  let sel = ''
  let kutip = false
  for (let i = 0; i < isi.length; i++) {
    const c = isi[i]
    if (kutip) {
      if (c === '"' && isi[i + 1] === '"') {
        sel += '"'
        i++
      } else if (c === '"') kutip = false
      else sel += c
    } else if (c === '"') kutip = true
    else if (c === pemisah) {
      row.push(sel)
      sel = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && isi[i + 1] === '\n') i++
      row.push(sel)
      rows.push(row)
      row = []
      sel = ''
    } else sel += c
  }
  if (sel !== '' || row.length) {
    row.push(sel)
    rows.push(row)
  }
  return rows
}

// ---------- XLSX (zip berisi XML), tanpa pustaka tambahan ----------

const escXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const TABEL_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (data) => {
  let c = 0xffffffff
  for (const b of data) c = TABEL_CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

// Zip tanpa kompresi (metode 0): cukup untuk templat kecil dan dibaca Excel/LibreOffice/Google Sheets
function buatZip(files) {
  const enc = new TextEncoder()
  const bagian = []
  const pusat = []
  let offset = 0
  for (const [nama, isi] of Object.entries(files)) {
    const n = enc.encode(nama)
    const d = enc.encode(isi)
    const crc = crc32(d)
    const lokal = new DataView(new ArrayBuffer(30))
    lokal.setUint32(0, 0x04034b50, true)
    lokal.setUint16(4, 20, true)
    lokal.setUint16(6, 0x0800, true) // nama berkas UTF-8
    lokal.setUint32(14, crc, true)
    lokal.setUint32(18, d.length, true)
    lokal.setUint32(22, d.length, true)
    lokal.setUint16(26, n.length, true)
    bagian.push(new Uint8Array(lokal.buffer), n, d)
    const c = new DataView(new ArrayBuffer(46))
    c.setUint32(0, 0x02014b50, true)
    c.setUint16(4, 20, true)
    c.setUint16(6, 20, true)
    c.setUint16(8, 0x0800, true)
    c.setUint32(16, crc, true)
    c.setUint32(20, d.length, true)
    c.setUint32(24, d.length, true)
    c.setUint16(28, n.length, true)
    c.setUint32(42, offset, true)
    pusat.push(new Uint8Array(c.buffer), n)
    offset += 30 + n.length + d.length
  }
  const ukuranPusat = pusat.reduce((s, b) => s + b.length, 0)
  const akhir = new DataView(new ArrayBuffer(22))
  akhir.setUint32(0, 0x06054b50, true)
  akhir.setUint16(8, Object.keys(files).length, true)
  akhir.setUint16(10, Object.keys(files).length, true)
  akhir.setUint32(12, ukuranPusat, true)
  akhir.setUint32(16, offset, true)
  const semua = [...bagian, ...pusat, new Uint8Array(akhir.buffer)]
  const out = new Uint8Array(semua.reduce((s, b) => s + b.length, 0))
  let p = 0
  for (const b of semua) {
    out.set(b, p)
    p += b.length
  }
  return out
}

const hurufKolom = (i) => (i < 26 ? String.fromCharCode(65 + i) : hurufKolom(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)))

/**
 * rows → berkas .xlsx (Uint8Array) dengan satu lembar kerja. Baris pertama = judul kolom (tebal, dibekukan).
 * lebar = lebar tiap kolom (satuan karakter Excel). Angka disimpan sebagai angka, selain itu teks.
 */
export function buatXlsx(rows, { namaLembar = 'Instrumen', lebar = [] } = {}) {
  const sel = (v, r, c) => {
    const ref = `${hurufKolom(c)}${r + 1}`
    const gaya = r === 0 ? ' s="1"' : ' s="2"'
    if (v == null || v === '') return r === 0 ? `<c r="${ref}"${gaya}/>` : ''
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${gaya}><v>${v}</v></c>`
    return `<c r="${ref}"${gaya} t="inlineStr"><is><t xml:space="preserve">${escXml(v)}</t></is></c>`
  }
  const kolom = lebar.length ? `<cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''
  const sheet =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    kolom +
    `<sheetData>${rows.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => sel(v, r, c)).join('')}</row>`).join('')}</sheetData>` +
    '</worksheet>'
  return buatZip({
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      `<sheets><sheet name="${escXml(namaLembar)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml': sheet,
    // Gaya 1 = judul (tebal, latar abu-abu); gaya 2 = isi (rata atas, teks terbungkus)
    'xl/styles.xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFE8E8E8"/><bgColor indexed="64"/></patternFill></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  })
}

// Lebar kolom templat (urutan sama dengan KOLOM)
export const LEBAR_KOLOM = [12, 28, 13, 11, 28, 12, 15, 40, 15, 30, 7, 45, 55]

const teksXml = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)))
    .replace(/&amp;/g, '&')

// Isi teks sebuah <si>/<is>: gabungan semua <t>, termasuk potongan rich text <r><t>
const gabungT = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => teksXml(m[1])).join('')

async function bukaZip(buffer) {
  const data = new Uint8Array(buffer)
  const view = new DataView(buffer)
  // End of central directory: cari dari belakang
  let eocd = -1
  for (let i = data.length - 22; i >= Math.max(0, data.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('Berkas XLSX tidak valid atau rusak.')
  const jumlah = view.getUint16(eocd + 10, true)
  let p = view.getUint32(eocd + 16, true)
  const berkas = new Map()
  for (let n = 0; n < jumlah; n++) {
    const metode = view.getUint16(p + 10, true)
    const ukuran = view.getUint32(p + 20, true)
    const panjangNama = view.getUint16(p + 28, true)
    const panjangExtra = view.getUint16(p + 30, true)
    const panjangKomentar = view.getUint16(p + 32, true)
    const offsetLokal = view.getUint32(p + 42, true)
    const nama = new TextDecoder().decode(data.subarray(p + 46, p + 46 + panjangNama))
    berkas.set(nama, { metode, ukuran, offsetLokal })
    p += 46 + panjangNama + panjangExtra + panjangKomentar
  }
  return async (nama) => {
    const f = berkas.get(nama)
    if (!f) return null
    const awal = f.offsetLokal + 30 + view.getUint16(f.offsetLokal + 26, true) + view.getUint16(f.offsetLokal + 28, true)
    const mentah = data.subarray(awal, awal + f.ukuran)
    if (f.metode === 0) return new TextDecoder().decode(mentah)
    if (f.metode !== 8) throw new Error('Format kompresi XLSX tidak didukung.')
    const stream = new Blob([mentah]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    return new Response(stream).text()
  }
}

// Kolom "AB" → indeks 27 (berbasis 0)
const indeksKolom = (huruf) => [...huruf].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1

// Lembar kerja pertama sebagai array baris (array string)
export async function bacaXlsx(buffer) {
  const baca = await bukaZip(buffer)
  const shared = await baca('xl/sharedStrings.xml')
  const strings = shared ? [...shared.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => gabungT(m[1])) : []

  // Lembar pertama menurut urutan di workbook (bukan selalu sheet1.xml)
  let pathSheet = 'xl/worksheets/sheet1.xml'
  const workbook = await baca('xl/workbook.xml')
  const rels = await baca('xl/_rels/workbook.xml.rels')
  const rid = workbook?.match(/<sheet\b[^>]*\br:id="([^"]+)"/)?.[1]
  // Atribut Id & Target bisa berurutan mana saja
  const relasi = rid ? [...(rels ?? '').matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((tag) => tag.includes(`Id="${rid}"`)) : null
  const target = relasi?.match(/\bTarget="([^"]+)"/)?.[1]
  if (target) pathSheet = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`
  const sheet = await baca(pathSheet)
  if (!sheet) throw new Error('Lembar kerja tidak ditemukan di berkas XLSX.')

  const rows = []
  for (const [, atributBaris, isiBaris] of sheet.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
    const nomor = Number(atributBaris.match(/\br="(\d+)"/)?.[1] ?? rows.length + 1)
    const row = []
    for (const [, atribut, isi = ''] of isiBaris.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = atribut.match(/\br="([A-Z]+)\d+"/)?.[1]
      const tipe = atribut.match(/\bt="([^"]+)"/)?.[1]
      const v = isi.match(/<v>([\s\S]*?)<\/v>/)?.[1]
      let nilai = ''
      if (tipe === 's') nilai = strings[Number(v)] ?? ''
      else if (tipe === 'inlineStr') nilai = gabungT(isi)
      else if (v != null) nilai = teksXml(v)
      row[ref ? indeksKolom(ref) : row.length] = nilai
    }
    rows[nomor - 1] = Array.from(row, (x) => x ?? '')
  }
  return Array.from(rows, (r) => r ?? [])
}

// ---------- Baris → struktur instrumen ----------

const angka = (v) => {
  const s = String(v ?? '').trim().replace('%', '').replace(',', '.')
  return s === '' || Number.isNaN(Number(s)) ? null : Number(s)
}
const kodeAngka = (v) => {
  const s = String(v ?? '').trim().replace(/\.0+$/, '')
  return /^\d{1,9}$/.test(s) ? String(Number(s)) : null
}
const bulat = (n) => Math.round(n * 10000) / 10000

/**
 * rows = array baris (baris pertama = judul kolom). Hasil:
 *   { domain: [...] siap dikirim ke POST /api/versi-instrumen, errors: [string], ringkasan }
 */
export function barisKeInstrumen(rows) {
  const errors = []
  const judul = (rows[0] ?? []).map((h) => String(h).trim().toLowerCase().replace(/\s+/g, '_'))
  const posisi = Object.fromEntries(KOLOM.map((k) => [k.key, judul.indexOf(k.key)]))
  const hilang = WAJIB.filter((k) => posisi[k] < 0)
  if (hilang.length) return { domain: [], errors: [`Kolom wajib tidak ditemukan: ${hilang.join(', ')}. Gunakan templat yang disediakan.`], ringkasan: null }

  const domainMap = new Map()
  const sebelumnya = {}
  rows.slice(1).forEach((mentah, i) => {
    const nomorBaris = i + 2
    const sel = Object.fromEntries(KOLOM.map((k) => [k.key, posisi[k.key] >= 0 ? String(mentah[posisi[k.key]] ?? '').trim() : '']))
    if (Object.values(sel).every((v) => v === '')) return
    // Ganti indikator → kolom indikator yang kosong tidak diwarisi lagi
    if (sel.kode_indikator && sel.kode_indikator !== sebelumnya.kode_indikator) {
      delete sebelumnya.deskripsi_indikator
      delete sebelumnya.level
    }
    for (const k of ISI_KE_BAWAH) {
      if (sel[k] === '' && sebelumnya[k] != null) sel[k] = sebelumnya[k]
      else if (sel[k] !== '') sebelumnya[k] = sel[k]
    }
    const salah = (pesan) => errors.push(`Baris ${nomorBaris}: ${pesan}`)

    const kd = kodeAngka(sel.kode_domain)
    const ka = kodeAngka(sel.kode_aspek)
    const ki = kodeAngka(sel.kode_indikator)
    const bd = angka(sel.bobot_domain)
    const ba = angka(sel.bobot_aspek)
    const bi = angka(sel.bobot_indikator)
    const level = Number(sel.level)
    if (!kd || !ka || !ki) return salah('kode domain, aspek, dan indikator harus berupa angka.')
    if ([bd, ba, bi].some((b) => b == null || b < 0 || b > 100)) return salah('bobot harus angka 0–100.')
    if (!Number.isInteger(level) || level < 1 || level > 5) return salah('level harus angka 1–5.')
    if (!sel.domain || !sel.aspek || !sel.indikator) return salah('nama domain, aspek, dan indikator wajib diisi.')

    // Domain/aspek/indikator yang sama harus konsisten di semua barisnya
    const cek = (obj, label, nama, bobot) => {
      if (obj.nama !== nama || obj.bobot !== bobot) salah(`${label} punya nama/bobot berbeda dengan baris sebelumnya.`)
    }
    let d = domainMap.get(kd)
    if (!d) domainMap.set(kd, (d = { kode: kd, nama: sel.domain, bobot: bd, aspekMap: new Map() }))
    else cek(d, `Domain ${kd}`, sel.domain, bd)
    let a = d.aspekMap.get(ka)
    if (!a) d.aspekMap.set(ka, (a = { kode: ka, nama: sel.aspek, bobot: ba, indikatorMap: new Map() }))
    else cek(a, `Aspek ${kd}.${ka}`, sel.aspek, ba)
    let ind = a.indikatorMap.get(ki)
    if (!ind) a.indikatorMap.set(ki, (ind = { kode: ki, nama: sel.indikator, deskripsi: sel.deskripsi_indikator || null, bobot: bi, levelMap: new Map() }))
    else cek(ind, `Indikator ${ki}`, sel.indikator, bi)

    let lv = ind.levelMap.get(level)
    if (!lv) ind.levelMap.set(level, (lv = { level, kriteria: '', persyaratan: [] }))
    if (sel.kriteria && !lv.kriteria) lv.kriteria = sel.kriteria
    if (sel.persyaratan_bukti) lv.persyaratan.push(sel.persyaratan_bukti)
  })

  // Susun ke bentuk API + periksa kelengkapan & bobot
  const kodeIndikator = new Map()
  const domain = [...domainMap.values()].map((d) => ({
    kode: d.kode,
    nama: d.nama,
    bobot: d.bobot,
    aspek: [...d.aspekMap.values()].map((a) => ({
      kode: a.kode,
      nama: a.nama,
      bobot: a.bobot,
      indikator: [...a.indikatorMap.values()].map((ind) => {
        if (kodeIndikator.has(ind.kode)) errors.push(`Kode indikator ${ind.kode} dipakai di lebih dari satu aspek (${kodeIndikator.get(ind.kode)} dan ${d.kode}.${a.kode}).`)
        kodeIndikator.set(ind.kode, `${d.kode}.${a.kode}`)
        const level = [1, 2, 3, 4, 5].map((n) => ind.levelMap.get(n) ?? { level: n, kriteria: '', persyaratan: [] })
        for (const lv of level) {
          if (!ind.levelMap.has(lv.level)) errors.push(`Indikator ${ind.kode}: Level ${lv.level} belum ada.`)
          else if (!lv.kriteria) errors.push(`Indikator ${ind.kode} Level ${lv.level}: kriteria belum diisi.`)
          if (ind.levelMap.has(lv.level) && lv.persyaratan.length === 0) errors.push(`Indikator ${ind.kode} Level ${lv.level}: minimal satu persyaratan bukti.`)
        }
        return { kode: ind.kode, nama: ind.nama, deskripsi: ind.deskripsi, bobot: ind.bobot, level }
      }),
    })),
  }))

  const cekJumlah = (items, label) => {
    const total = bulat(items.reduce((n, x) => n + x.bobot, 0))
    if (items.length && Math.abs(total - 100) > TOLERANSI_BOBOT) errors.push(`${label} berjumlah ${total}%, seharusnya 100%.`)
  }
  cekJumlah(domain, 'Bobot seluruh domain')
  for (const d of domain) {
    cekJumlah(d.aspek, `Bobot aspek pada domain ${d.kode}`)
    for (const a of d.aspek) cekJumlah(a.indikator, `Bobot indikator pada aspek ${d.kode}.${a.kode}`)
  }
  if (!domain.length && !errors.length) errors.push('Berkas tidak berisi data instrumen.')

  const semuaIndikator = domain.flatMap((d) => d.aspek.flatMap((a) => a.indikator))
  return {
    domain,
    errors,
    ringkasan: {
      domain: domain.length,
      aspek: domain.reduce((n, d) => n + d.aspek.length, 0),
      indikator: semuaIndikator.length,
      persyaratan: semuaIndikator.reduce((n, i) => n + i.level.reduce((m, l) => m + l.persyaratan.length, 0), 0),
    },
  }
}

// Kebalikan barisKeInstrumen: detail versi (GET /api/versi-instrumen/{id}) → baris tabel, untuk diunduh sebagai XLSX & diubah
export function instrumenKeBaris(domain) {
  const rows = [KOLOM.map((k) => k.label)]
  for (const d of domain)
    for (const a of d.aspek)
      for (const ind of a.indikator)
        for (const lv of ind.level)
          lv.persyaratan.forEach((p, i) =>
            rows.push([d.kode, d.nama, d.bobot, a.kode, a.nama, a.bobot, ind.kode, ind.nama, ind.bobot, ind.deskripsi ?? '', lv.level, i === 0 ? lv.kriteria : '', p]),
          )
  return rows
}

// Contoh isi templat: satu domain, satu aspek, satu indikator lengkap 5 level
export const CONTOH_TEMPLAT = instrumenKeBaris([
  {
    kode: '1', nama: 'Prinsip SDI', bobot: 100,
    aspek: [{
      kode: '1', nama: 'Standar Data Statistik', bobot: 100,
      indikator: [{
        kode: '10101', nama: 'Tingkat Kematangan Penerapan SDS', deskripsi: '', bobot: 100,
        level: [1, 2, 3, 4, 5].map((n) => ({
          level: n,
          kriteria: `Kriteria tingkat kematangan level ${n}`,
          persyaratan: n === 1 ? ['Tidak ada bukti dukung'] : [`Terpenuhinya bukti dukung Level ${n - 1}`, `Dokumen pendukung level ${n}`],
        })),
      }],
    }],
  },
])
