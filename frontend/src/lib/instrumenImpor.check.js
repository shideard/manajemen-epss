// Jalankan: node src/lib/instrumenImpor.check.js
import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'
import { bacaXlsx, barisKeInstrumen, buatXlsx, CONTOH_TEMPLAT, instrumenKeBaris, KOLOM, LEBAR_KOLOM, parseCsv } from './instrumenImpor.js'

// CSV: kutip, koma & baris baru di dalam sel, BOM, pemisah titik koma
assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, y","baris\nbaru"\r\n"kutip ""ok"""\n'), [['a', 'b'], ['x, y', 'baris\nbaru'], ['kutip "ok"']])
assert.deepEqual(parseCsv('a;b;c\n1;2,5;3'), [['a', 'b', 'c'], ['1', '2,5', '3']])

// Templat XLSX bisa dibaca kembali dan isinya valid; bolak-balik tidak mengubah isinya
const templat = buatXlsx(CONTOH_TEMPLAT, { lebar: LEBAR_KOLOM })
const contoh = barisKeInstrumen(await bacaXlsx(templat.buffer))
assert.deepEqual(contoh.errors, [])
assert.deepEqual(contoh.ringkasan, { domain: 1, aspek: 1, indikator: 1, persyaratan: 9 })
assert.deepEqual(instrumenKeBaris(contoh.domain), CONTOH_TEMPLAT)
assert.equal(contoh.domain[0].aspek[0].indikator[0].level[2].persyaratan.length, 2)

// Sel gabungan (kosong di baris berikutnya) diisi dari baris di atasnya; bobot boleh pakai koma desimal
const judul = KOLOM.map((k) => k.key)
const levelRows = (kode, bobot, nama = `Indikator ${kode}`) =>
  [1, 2, 3, 4, 5].flatMap((n) => [
    [n === 1 ? '1' : '', n === 1 ? 'Domain' : '', n === 1 ? '100' : '', n === 1 ? '1' : '', n === 1 ? 'Aspek' : '', n === 1 ? '100' : '', n === 1 ? kode : '', n === 1 ? nama : '', n === 1 ? bobot : '', '', String(n), `Kriteria ${n}`, `Syarat ${n}a`],
    ['', '', '', '', '', '', '', '', '', '', '', '', `Syarat ${n}b`],
  ])
const gabung = barisKeInstrumen([judul, ...levelRows('101', '62,5'), ...levelRows('102', '37.5')])
assert.deepEqual(gabung.errors, [])
assert.equal(gabung.ringkasan.indikator, 2)
assert.equal(gabung.domain[0].aspek[0].indikator[0].bobot, 62.5)
assert.deepEqual(gabung.domain[0].aspek[0].indikator[1].level[4].persyaratan, ['Syarat 5a', 'Syarat 5b'])

// Galat: bobot tidak 100%, level kurang, kolom hilang
const salahBobot = barisKeInstrumen([judul, ...levelRows('101', '60'), ...levelRows('102', '30')])
assert.ok(salahBobot.errors.some((e) => e.includes('aspek 1.1 berjumlah 90%')))
const kurangLevel = barisKeInstrumen([judul, ...levelRows('101', '100').slice(0, 8)])
assert.ok(kurangLevel.errors.includes('Indikator 101: Level 5 belum ada.'))
assert.match(barisKeInstrumen([['domain', 'aspek']]).errors[0], /Kolom wajib tidak ditemukan/)
const kodeHuruf = barisKeInstrumen([judul, ['A', 'D', '100', '1', 'A', '100', '1', 'I', '100', '', '1', 'k', 's']])
assert.match(kodeHuruf.errors[0], /Baris 2: kode/)

// XLSX: zip tanpa kompresi (metode 0) dengan shared string, inline string, angka, dan kolom yang dilompati
function zipStored(files, kompres = false) {
  const enc = new TextEncoder()
  const lokal = []
  const pusat = []
  let offset = 0
  for (const [nama, isi] of Object.entries(files)) {
    const n = enc.encode(nama)
    const d = kompres ? new Uint8Array(deflateRawSync(enc.encode(isi))) : enc.encode(isi)
    const h = new DataView(new ArrayBuffer(30))
    h.setUint32(0, 0x04034b50, true)
    if (kompres) h.setUint16(8, 8, true)
    h.setUint32(18, d.length, true)
    h.setUint32(22, d.length, true)
    h.setUint16(26, n.length, true)
    lokal.push(new Uint8Array(h.buffer), n, d)
    const c = new DataView(new ArrayBuffer(46))
    c.setUint32(0, 0x02014b50, true)
    if (kompres) c.setUint16(10, 8, true)
    c.setUint32(20, d.length, true)
    c.setUint32(24, d.length, true)
    c.setUint16(28, n.length, true)
    c.setUint32(42, offset, true)
    pusat.push(new Uint8Array(c.buffer), n)
    offset += 30 + n.length + d.length
  }
  const ukuranPusat = pusat.reduce((s, b) => s + b.length, 0)
  const e = new DataView(new ArrayBuffer(22))
  e.setUint32(0, 0x06054b50, true)
  e.setUint16(10, Object.keys(files).length, true)
  e.setUint32(12, ukuranPusat, true)
  e.setUint32(16, offset, true)
  const bagian = [...lokal, ...pusat, new Uint8Array(e.buffer)]
  const out = new Uint8Array(bagian.reduce((s, b) => s + b.length, 0))
  let p = 0
  for (const b of bagian) {
    out.set(b, p)
    p += b.length
  }
  return out.buffer
}
const isiXlsx = {
  'xl/workbook.xml': '<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId9"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId9" Type="x" Target="worksheets/data.xml"/></Relationships>',
  'xl/sharedStrings.xml': '<sst><si><t>kode_domain</t></si><si><r><t>Prinsip </t></r><r><t xml:space="preserve">SDI &amp; Data</t></r></si></sst>',
  'xl/worksheets/data.xml':
    '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>domain</t></is></c></row>' +
    '<row r="3"><c r="A3"><v>1</v></c><c r="C3" t="s"><v>1</v></c></row></sheetData></worksheet>',
}
const harapan = [['kode_domain', 'domain'], [], ['1', '', 'Prinsip SDI & Data']]
assert.deepEqual(await bacaXlsx(zipStored(isiXlsx)), harapan)
// Berkas XLSX asli memakai kompresi deflate (metode 8)
assert.deepEqual(await bacaXlsx(zipStored(isiXlsx, true)), harapan)

// Teks dengan karakter khusus XML & baris baru tetap utuh
const khusus = await bacaXlsx(buatXlsx([['a', 'b'], ['<x> & "y"', 'baris\nbaru'], [12.5, '']]).buffer)
assert.deepEqual(khusus, [['a', 'b'], ['<x> & "y"', 'baris\nbaru'], ['12.5']])

console.log('instrumenImpor: semua cek lolos')
