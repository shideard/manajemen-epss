// Jalankan: node src/lib/epss.check.js
import assert from 'node:assert/strict'
import { agendaTerdekat, statusOf, geserHari, hitungIps, INDIKATOR, levelIndikator, riwayatIps, notifikasi, paginate, halamanTerlihat, predikat, selisihHari, statusKegiatan, validasiPeriode, lkeCsv, isPic, sinkronPemetaan, petaRelasi, PETA, DOMAINS, terhubung, contohKegiatan, pilihTingkat, arsipBerkas, formatUkuran, SEED_PERIODE, wajibGantiPassword, SYARAT_PASSWORD, kekuatanPassword, formatWaktuLog, kelompokOutput, ajuanBerkas, buktiPerluUnggah } from './epss.js'

const dua = [
  { id: 'a', bobot: 1 },
  { id: 'b', bobot: 3 },
]
assert.equal(hitungIps(dua, {}), 1) // belum diverifikasi = level 1
assert.equal(hitungIps(dua, { a: 5, b: 3 }), 3.5)
assert.equal(hitungIps([], {}), 0)

assert.equal(predikat(1.79), 'Kurang')
assert.equal(predikat(2.42), 'Cukup')
assert.equal(predikat(2.74), 'Baik')
assert.equal(predikat(3.5), 'Sangat Baik')
assert.equal(predikat(4.2), 'Memuaskan')

// Level 1 otomatis; verifikasi berurutan mulai level 2, celah di level 3 menahan di level 2
const ajuan = (indikatorId, level, status = 'terverifikasi') => ({ indikatorId, level, status })
assert.deepEqual(levelIndikator([ajuan('a', 2), ajuan('a', 4)]), { a: 2 })
assert.deepEqual(levelIndikator([ajuan('a', 2), ajuan('a', 4), ajuan('a', 3)]), { a: 4 })
assert.deepEqual(levelIndikator([ajuan('a', 3), ajuan('b', 1), ajuan('c', 2), ajuan('c', 3, 'menunggu')]), { c: 2 })
assert.deepEqual(levelIndikator([]), {})
// Riwayat skor: level 3 baru terhitung setelah level 2; ajuan yang belum terverifikasi tidak masuk
const riwayat = riwayatIps(
  [{ ...ajuan('a', 3), id: 'x3', diverifikasi: '2026-01-02' }, { ...ajuan('a', 2), id: 'x2', diverifikasi: '2026-01-01' }, { ...ajuan('a', 4, 'menunggu'), id: 'x4' }],
  [{ id: 'a', nomor: 7, bobot: 1 }],
)
assert.deepEqual(riwayat.map((r) => [r.perubahan, r.nilai]), [['Indikator 7 Level 3 terverifikasi', 3], ['Indikator 7 Level 2 terverifikasi', 2]])

const k = { id: 'k1', mulai: '2026-09-10', selesai: '2026-09-20' }
assert.equal(statusKegiatan(k, [], 0, '2026-09-01'), 'Belum dilaksanakan')
assert.equal(statusKegiatan(k, [], 0, '2026-09-15'), 'Sedang dilaksanakan')
assert.equal(statusKegiatan(k, [{ status: 'menunggu' }], 2, '2026-09-15'), 'Bukti dukung diunggah')
assert.equal(statusKegiatan(k, [{ status: 'terverifikasi' }], 2, '2026-09-15'), 'Terverifikasi')

assert.equal(geserHari('2026-03-01', -1), '2026-02-28')
assert.equal(selisihHari('2026-09-10', '2026-09-20'), 10)

// Pengingat H-7 & H-1: tanggal 5 baru H-7; tanggal 12 H-1 menggantikan H-7; setelah selesai tidak muncul lagi
assert.deepEqual(notifikasi([k], [1, 7], '2026-09-05').map((n) => n.id), ['k1:7'])
assert.deepEqual(notifikasi([k], [1, 7], '2026-09-12').map((n) => n.id), ['k1:1'])
assert.deepEqual(notifikasi([k, { id: 'k2', mulai: '2026-09-30', selesai: '2026-10-01' }], [1, 30], '2026-09-12').map((n) => n.id), ['k1:1', 'k2:30'])
assert.deepEqual(notifikasi([k], [1, 7], '2026-09-21'), [])

assert.deepEqual(paginate([1, 2, 3, 4, 5, 6], 2, 5), { rows: [6], page: 2, pageCount: 2 })
assert.deepEqual(paginate([], 3, 5), { rows: [], page: 1, pageCount: 1 })
// Nomor halaman diringkas: hanya pertama, aktif, terakhir; setiap celah (walau satu nomor) jadi '…'
assert.deepEqual(halamanTerlihat(1, 1), [1])
assert.deepEqual(halamanTerlihat(1, 2), [1, 2])
assert.deepEqual(halamanTerlihat(1, 5), [1, '…', 5])
assert.deepEqual(halamanTerlihat(2, 5), [1, 2, '…', 5])
assert.deepEqual(halamanTerlihat(3, 5), [1, '…', 3, '…', 5])
assert.deepEqual(halamanTerlihat(5, 5), [1, '…', 5])
assert.deepEqual(halamanTerlihat(10, 20), [1, '…', 10, '…', 20])

const form = { nama: ' Siklus 2027 ', tahun1: '2027', versi_instrumen_id: 'v1', target: '3.5' }
assert.deepEqual(validasiPeriode(form).data, { nama_periode: 'Siklus 2027', tahun_mulai: 2027, tahun_selesai: 2028, versi_instrumen_id: 'v1', target_ips: 3.5 })
assert.equal(validasiPeriode({ ...form, salin_kegiatan_dari: '' }).data.salin_kegiatan_dari, undefined)
assert.equal(validasiPeriode({ ...form, salin_kegiatan_dari: 'p1' }).data.salin_kegiatan_dari, 'p1')
assert.ok(validasiPeriode({ ...form, versi_instrumen_id: '' }).error)
assert.equal(validasiPeriode({ ...form, tahun1: '2040' }).data.tahun_selesai, 2041) // tahun kedua diturunkan
assert.ok(validasiPeriode({ ...form, target: '5.5' }).error)
assert.ok(validasiPeriode({ ...form, target: '' }).error)
const lain = [{ nama: 'Siklus 2025', tahun1: '2025', tahun2: '2026' }]
assert.ok(validasiPeriode(form, lain).data) // 2027-2028 bersebelahan, tidak beririsan
assert.ok(validasiPeriode({ ...form, tahun1: '2026' }, lain).error) // 2026 dipakai dua periode
assert.ok(validasiPeriode({ ...form, tahun1: '2025' }, lain).error) // tahun sama

const csv = lkeCsv({ i1: 2 }, { 'k1:i1': { kegiatanId: 'k1', indikatorId: 'i1', catatan: 'Lengkapi "SK"' } }, { k1: [{}, {}] }, { k1: 'Survei; SKM' }).split('\r\n')
assert.equal(csv.length, INDIKATOR.length + 1)
assert.equal(csv[1], '"1";"Domain 1 - Prinsip Satu Data Indonesia (SDI)";"Penerapan Standar Data Statistik";"3.5";"2";"Terkelola";"2";"Survei; SKM";"Lengkapi ""SK"""')

// Peta relasi memakai pemetaan kegiatan, termasuk yang belum memiliki ajuan bukti.
// k1 (indikator 1 & 3) di tengahnya, k2 tidak menumpuk k1, k3 tanpa indikator di bawah tanpa edge.
const peta = petaRelasi([
  { id: 'k1', indikatorIds: ['i1', 'i3'] },
  { id: 'k2', indikatorIds: ['i1'] },
  { id: 'k3', indikatorIds: [] },
])
const y = (id) => peta.nodes.find((n) => n.id === id).position.y
assert.equal(peta.nodes.length, DOMAINS.length + new Set(INDIKATOR.map((i) => i.domain.id + i.aspek)).size + INDIKATOR.length + 3)
assert.equal(y('k:k1'), y('i:i2'))
assert.equal(y('k:k2'), y('k:k1') + PETA.baris)
assert.equal(y('k:k3'), y('k:k2') + PETA.baris)
assert.equal(peta.edges.filter((e) => e.target.startsWith('k:')).length, 3)
assert.equal(y('d:d1'), (y('a:d1:Standar Data Statistik') + y('a:d1:Kode Referensi dan/atau Data Induk')) / 2)
// Hover k1: jalurnya ke kiri saja (i1, i3, aspek, domain), bukan kegiatan lain yang berbagi indikator
const jalur = terhubung(peta.edges, 'k:k1')
assert.ok(['i:i1', 'i:i3', 'a:d1:Standar Data Statistik', 'd:d1'].every((id) => jalur.has(id)))
assert.ok(!jalur.has('k:k2') && !jalur.has('i:i2'))
assert.ok(terhubung(peta.edges, 'i:i1').has('k:k2'))

// 32 indikator dengan id unik; indikator satu aspek berurutan (kalau tidak, garis peta relasi bersilangan)
assert.equal(INDIKATOR.length, 32)
assert.equal(new Set(INDIKATOR.map((i) => i.id)).size, 32)
const urutanAspek = INDIKATOR.map((i) => i.domain.id + i.aspek).filter((a, n, semua) => a !== semua[n - 1])
assert.equal(new Set(urutanAspek).size, urutanAspek.length)

// Data contoh: tiap pemetaan menunjuk kegiatan & indikator yang ada, semua indikator tercakup,
// dan ada kegiatan yang sudah selesai, sedang berjalan, dan belum mulai
const contoh = contohKegiatan('2026-10-17')
const idKegiatan = new Set(contoh.kegiatan.map((k) => k.id))
const pemetaan = Object.values(contoh.bukti)
assert.ok(pemetaan.every((b) => idKegiatan.has(b.kegiatanId) && INDIKATOR.some((i) => i.id === b.indikatorId)))
assert.equal(new Set(pemetaan.map((b) => b.indikatorId)).size, INDIKATOR.length)
assert.deepEqual(new Set(contoh.kegiatan.map((k) => statusOf(k, '2026-10-17'))), new Set(['Selesai', 'Berjalan', 'Belum Mulai']))
assert.ok(contoh.kegiatan.every((k) => k.mulai <= k.selesai && k.tahun === k.mulai.slice(0, 4)))

// Filter bertingkat: pilih indikator → aspek & domain ikut terisi; kosongkan aspek → indikator ikut kosong, domain tetap
const kosong = { domain: '', aspek: '', indikator: '' }
const lengkap = pilihTingkat(peta.edges, kosong, 'indikator', 'i:i2')
assert.deepEqual(lengkap, { domain: 'd:d1', aspek: 'a:d1:Metadata Statistik', indikator: 'i:i2' })
assert.deepEqual(pilihTingkat(peta.edges, lengkap, 'aspek', ''), { domain: 'd:d1', aspek: '', indikator: '' })
assert.deepEqual(pilihTingkat(peta.edges, lengkap, 'domain', ''), kosong)
assert.deepEqual(pilihTingkat(peta.edges, lengkap, 'domain', 'd:d2'), { domain: 'd:d2', aspek: '', indikator: '' })

// Repositori: berkas yang ditautkan ke dua kegiatan = satu baris, masuk folder kedua periodenya;
// entri tanpa periodeId ikut tahun unggah; berkas kegiatan yang sudah dihapus tidak ikut
const lamaF = { id: 'f1', nama: 'SK.pdf', ukuran: 1, tanggal: '2024-03-01', oleh: 'ani' }
const arsip = arsipBerkas(
  { k1: [lamaF], k2: [{ ...lamaF, periodeId: 'p2025' }, { id: 'f2', nama: 'b', ukuran: 1, tanggal: '2026-01-01', oleh: 'ani', periodeId: 'p2025' }], hilang: [{ id: 'f3', tanggal: '2026-02-01' }] },
  [{ id: 'k1' }, { id: 'k2' }],
  { 'k1:i2': { kegiatanId: 'k1', indikatorId: 'i2' }, 'k1:i1': { kegiatanId: 'k1', indikatorId: 'i1' }, 'k2:i1': { kegiatanId: 'k2', indikatorId: 'i1' }, 'k2:i3': { kegiatanId: 'k2', indikatorId: 'i3' } },
  SEED_PERIODE,
)
assert.deepEqual(arsip.map((f) => f.id), ['f2', 'f1'])
assert.deepEqual(arsip[1].kegiatan.map((k) => k.id), ['k1', 'k2'])
assert.deepEqual(arsip[1].indikator.map((i) => i.id), ['i1', 'i2', 'i3']) // gabungan k1 + k2, tanpa dobel
assert.deepEqual(arsip[0].indikator.map((i) => i.id), ['i1', 'i3'])
assert.deepEqual(arsip[1].periode, ['p2023', 'p2025'])
assert.equal(formatUkuran(1572864), '1.5 MB')

console.log('epss.check: OK')

// Hak akses PIC: cocok dengan nama atau username, tidak peka huruf besar/spasi
assert.ok(isPic({ pic: ' Ani ' }, { name: 'ani', username: 'ani1234' }))
assert.ok(isPic({ pic: 'ani1234' }, { name: 'Ani', username: 'ani1234' }))
assert.ok(!isPic({ pic: 'Budi' }, { name: 'Ani', username: 'ani1234' }))
assert.ok(!isPic({ pic: '' }, { name: '', username: undefined }))

// Pemetaan: tambah i2, lepas i1 (draft → hapus) dan i3 (menunggu → tetap), kegiatan lain tidak tersentuh
const awal = {
  'k1:i1': { kegiatanId: 'k1', indikatorId: 'i1', status: 'draft' },
  'k1:i3': { kegiatanId: 'k1', indikatorId: 'i3', status: 'menunggu' },
  'k2:i1': { kegiatanId: 'k2', indikatorId: 'i1', status: 'draft' },
}
const hasil = sinkronPemetaan(awal, 'k1', ['i2'])
assert.deepEqual(Object.keys(hasil).sort(), ['k1:i2', 'k1:i3', 'k2:i1'])
assert.equal(hasil['k1:i2'].status, 'draft')
assert.equal(sinkronPemetaan(awal, 'k1', ['i1', 'i3'])['k1:i1'], awal['k1:i1']) // yang sudah ada tidak di-reset

assert.equal(statusOf(k, '2026-09-09'), 'Belum Mulai')
assert.equal(statusOf(k, '2026-09-10'), 'Berjalan')
assert.equal(statusOf(k, '2026-09-20'), 'Berjalan')
assert.equal(statusOf(k, '2026-09-21'), 'Selesai')

const lama = { ...k, mulai: '2026-01-01', selesai: '2026-01-31' }
const nanti = { ...k, mulai: '2026-12-01', selesai: '2026-12-05' }
assert.deepEqual(agendaTerdekat([nanti, lama, k], '2026-09-15'), [k, nanti])

// Ganti password: akun baru, belum pernah ganti, atau sudah 1 tahun
const gantiSaat = (user, now) => wajibGantiPassword(user, new Date(now))
assert.equal(gantiSaat({ must_change_password: true, password_changed_at: '2026-10-01T00:00:00Z' }, '2026-10-02T00:00:00Z'), true)
assert.equal(gantiSaat({ must_change_password: false, password_changed_at: null }, '2026-10-02T00:00:00Z'), true)
assert.equal(gantiSaat({ must_change_password: false, password_changed_at: '2026-10-01T00:00:00Z' }, '2027-09-30T23:59:59Z'), false)
assert.equal(gantiSaat({ must_change_password: false, password_changed_at: '2026-10-01T00:00:00Z' }, '2027-10-01T00:00:00Z'), true)

console.log('epss.check (akses): OK')

// Syarat password: urutan panjang, besar, kecil, angka, simbol
// Waktu log selalu WIB, format dd/mm/yyyy hh:mm:ss (tengah malam = 00, bukan 24)
assert.equal(formatWaktuLog('2026-11-30T03:05:09Z'), '30/11/2026 10:05:09')
assert.equal(formatWaktuLog('2026-11-30T17:00:00Z'), '01/12/2026 00:00:00')
// Meter kekuatan: kosong, lemah, sedang, kuat (semua syarat), sangat kuat (+ panjang 12)
assert.deepEqual(['', 'abc', 'abcDEF12', 'Abcdef1!', 'Abcdefgh123!'].map(kekuatanPassword), [0, 1, 2, 3, 4])
const lolos = (p) => SYARAT_PASSWORD.map(([, cek]) => cek(p))
assert.deepEqual(lolos(''), [false, false, false, false, false])
assert.deepEqual(lolos('abcdefgh'), [true, false, true, false, false])
assert.deepEqual(lolos('Abcdef1!'), [true, true, true, true, true])
assert.deepEqual(lolos('Abc1+'), [false, true, true, true, true]) // + = simbol (\p{S})

// Output per indikator: satu output bisa di beberapa grup; output tanpa indikator tertaut masuk grup null di akhir
const indA = { id: 'A' }
const indB = { id: 'B' }
const grupOutput = kelompokOutput(
  [
    { judul: 'a1', indikatorIds: ['A'] },
    { judul: 'lama', indikatorIds: [] },
    { judul: 'bersama', indikatorIds: ['A', 'B'] },
    { judul: 'dilepas', indikatorIds: ['X'] },
    { judul: 'sebagian', indikatorIds: ['X', 'B'] },
  ],
  [indA, indB],
)
assert.deepEqual(grupOutput.map((g) => [g.indikator?.id ?? null, g.output.map((o) => `${o.judul}@${o.index}`)]), [
  ['A', ['a1@0', 'bersama@2']],
  ['B', ['bersama@2', 'sebagian@4']],
  [null, ['lama@1', 'dilepas@3']],
])
assert.deepEqual(kelompokOutput([], [indA]), [{ indikator: indA, output: [] }]) // indikator tanpa output tetap tampil, tanpa grup null
assert.deepEqual(kelompokOutput([], []), [])
console.log('epss.check (output): OK')

// Berkas hanya terkait ajuan indikator yang ditautkannya
{
  const k = { id: 'k1', indikator: [{ id: 'uA', kode: 1 }, { id: 'uB', kode: 2 }] }
  const bukti = { 'k1:1': { status: 'terverifikasi' }, 'k1:2': { status: 'menunggu' } }
  assert.deepEqual(ajuanBerkas({ indikatorIds: ['uA'] }, k, bukti), [{ status: 'terverifikasi' }])
  assert.deepEqual(ajuanBerkas({ indikatorIds: ['uB', 'lepas'] }, k, bukti), [{ status: 'menunggu' }])
  assert.deepEqual(ajuanBerkas({ indikatorIds: [] }, k, bukti), []) // berkas umum
  console.log('epss.check (ajuanBerkas): OK')
}

{
  const kegiatan = [
    { id: 1, pic_user_id: 7, indikatorIds: ['a', 'b', 'c', 'd'] },
    { id: 2, pic_user_id: 9, indikatorIds: ['a'] }, // bukan PIC → tidak dihitung
    { id: 3, pic_user_id: 7, indikatorIds: [] }, // belum dipetakan → tidak ada yang diunggah
  ]
  const bukti = {
    '1:b': { status: 'menunggu' },
    '1:c': { status: 'perbaikan' },
    '1:d': { status: 'terverifikasi' },
    '2:a': { status: 'perbaikan' },
  }
  // 1:a belum punya ajuan = Belum Unggah
  assert.deepEqual(buktiPerluUnggah(kegiatan, bukti, 7), { belum: 1, perbaikan: 1, total: 2 })
  assert.deepEqual(buktiPerluUnggah([], {}, 7), { belum: 0, perbaikan: 0, total: 0 })
  console.log('epss.check (buktiPerluUnggah): OK')
}
