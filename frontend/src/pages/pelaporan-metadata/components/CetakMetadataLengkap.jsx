// Dokumen cetak gabungan untuk tombol "PDF" di daftar pelaporan:
//   MS-Keg lengkap (I-VIII) + Rekapitulasi Statistik Variabel +
//   Rekapitulasi Statistik Indikator, mengikuti tata letak contoh PDF resmi.
//
// Komponen ini dirakit dari data tersimpan (MS-Keg di field `form`, MS-Var di
// `epss_metadata_variabel`, MS-Ind di `epss_metadata_indikator`), jadi dokumen
// bisa dicetak tanpa membuka wizard. Di layar komponen ini selalu tersembunyi
// (lihat CSS `.cetak-dokumen`); hanya muncul saat @media print.

import { OPSI_AKSES_UMUM as AKSES_VARIABEL } from '../data/variabelData'
import {
  OPSI_KOMPOSIT,
  OPSI_AKSES_UMUM as AKSES_INDIKATOR,
  OPSI_LEVEL_ESTIMASI,
} from '../data/indikatorData'
import { JADWAL_GRUP, formatBulanTahun } from '../metadataData'

// Label panjang untuk pilihan yang di form hanya tersimpan kodenya.
const LABEL_PRODUK = {
  tercetak: 'Tercetak (Hardcopy)',
  digital: 'Digital (Softcopy)',
  dataMikro: 'Data Mikro',
}

const TAHAPAN_PENGOLAHAN = [
  ['editing', 'Penyuntingan (Editing)'],
  ['coding', 'Penyandian (Coding)'],
  ['dataEntry', 'Data Entry'],
  ['validasi', 'Penyahihan (Validasi)'],
]

// Isi sel: teks bebas atau tanda hubung bila kosong.
function isi(value) {
  const teks = String(value ?? '').trim()
  return teks || '-'
}

// Nama orang: tanda hubung/long dash di data ("-" sisa isian kosong) bukan nama.
function isiNama(value) {
  const teks = String(value ?? '').trim()
  if (!teks || /^[-–—.\s]+$/.test(teks)) return '............................................'
  return teks
}

// Kolom komposit/akses tersimpan sebagai kode '1'/'2'.
function labelOpsi(daftar, nilai) {
  const ketemu = daftar.find((o) => o.nilai === nilai)
  return ketemu ? ketemu.label : nilai
}

// Daftar pilihan bertanda centang di wizard, agar cetakan menampilkan
// "Ya/Tidak" per opsi seperti contoh PDF resmi.
const OPSI_METODE_PENGUMPULAN = [
  'Wawancara',
  'Mengisi Kuesioner Sendiri',
  'Pengamatan',
  'Pengumpulan Data Sekunder',
  'Lainnya',
]

const OPSI_SARANA_PENGUMPULAN = [
  'Paper-assisted Personal Interviewing (PAPI)',
  'Computer-assisted Personal Interviewing (CAPI)',
  'Computer-assisted Telephones Interviewing (CATI)',
  'Computer Aided Web Interviewing (CAWI)',
  'Mail',
  'Lainnya',
]

const OPSI_UNIT_PENGUMPULAN = ['Individu', 'Rumah Tangga', 'Usaha/Perusahaan', 'Lainnya']

const OPSI_PEMERIKSAAN_KUALITAS = ['Kunjungan Kembali', 'Supervisi', 'Task Force', 'Lainnya']

function tanggalIndonesia(tanggal) {
  if (!tanggal) return ''
  const [tahun, bulan, hari] = tanggal.split('-').map(Number)
  if (!tahun || !bulan || !hari) return ''
  return new Date(tahun, bulan - 1, hari).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function rentangJadwal(baris) {
  const mulai = formatBulanTahun(baris.mulaiBulan, baris.mulaiTahun, baris.mulai)
  const selesai = formatBulanTahun(baris.selesaiBulan, baris.selesaiTahun, baris.selesai)
  if (!mulai && !selesai) return '-'
  return `${mulai || '-'} s/d ${selesai || '-'}`
}

// Baris jawaban Ya/Tidak untuk daftar pilihan bertanda centang.
function OpsiCentang({ daftar, dipilih }) {
  return (
    <div className="cetak-opsi">
      {daftar.map((opsi) => (
        <div key={opsi} className="cetak-opsi-baris">
          <span>{opsi}</span>
          <span>{dipilih.includes(opsi) ? 'Ya' : 'Tidak'}</span>
        </div>
      ))}
    </div>
  )
}

function SeksiPerencanaan({ blok3 }) {
  return (
    <section className="cetak-seksi">
      <h2>III. Perencanaan dan Persiapan</h2>
      <div className="cetak-baris">
        <div className="cetak-kode">3.1</div>
        <div className="cetak-label">Latar Belakang Kegiatan</div>
        <div className="cetak-nilai whitespace-pre-wrap">{isi(blok3.latarBelakang)}</div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">3.2</div>
        <div className="cetak-label">Tujuan Kegiatan</div>
        <div className="cetak-nilai whitespace-pre-wrap">{isi(blok3.tujuan)}</div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">3.3</div>
        <div className="cetak-label">Rencana Jadwal Kegiatan</div>
        <div className="cetak-nilai">
          {JADWAL_GRUP.map((grup) => {
            const barisGrup = blok3.jadwal.filter((j) => j.grup === grup.kode)
            if (barisGrup.length === 0) return null
            return (
              <div key={grup.kode} className="cetak-jadwal-grup">
                <p className="cetak-jadwal-judul">
                  {grup.kode}. {grup.nama}
                </p>
                <table className="cetak-tabel">
                  <colgroup>
                    <col style={{ width: '8%' }} />
                    <col style={{ width: '52%' }} />
                    <col style={{ width: '40%' }} />
                  </colgroup>
                  <tbody>
                    {barisGrup.map((j) => (
                      <tr key={j.id}>
                        <td className="cetak-td-sempit">{j.kode}</td>
                        <td>{isi(j.tahapan)}</td>
                        <td>{rentangJadwal(j)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          })}
        </div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">3.4</div>
        <div className="cetak-label">Variabel (Karakteristik) yang Dikumpulkan</div>
        <div className="cetak-nilai">
          <table className="cetak-tabel cetak-tabel-keg">
            <colgroup>
              <col style={{ width: '5%' }} />
              <col style={{ width: '31%' }} />
              <col style={{ width: '19%' }} />
              <col style={{ width: '25%' }} />
              <col style={{ width: '20%' }} />
            </colgroup>
            <thead>
              <tr>
                <th className="cetak-th-no">No</th>
                <th>Nama Variabel (Karakteristik)</th>
                <th>Konsep</th>
                <th>Definisi</th>
                <th>Referensi Waktu (Periode Enumerasi)</th>
              </tr>
            </thead>
            <tbody>
              {blok3.variabel.map((v, idx) => (
                <tr key={v.id ?? idx}>
                  <td className="cetak-th-no">{idx + 1}</td>
                  <td>{isi(v.nama)}</td>
                  <td>{isi(v.konsep)}</td>
                  <td>{isi(v.definisi)}</td>
                  <td>{isi(v.referensiWaktu)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function SeksiDesain({ form, isSurvei }) {
  const { blok4, blok5 } = form
  const isBerulang = blok4.frekuensiKegiatan === 'Berulang'
  return (
    <section className="cetak-seksi">
      <h2>IV. Desain Kegiatan</h2>
      <div className="cetak-baris">
        <div className="cetak-kode">4.1</div>
        <div className="cetak-label">Kegiatan Ini Dilakukan</div>
        <div className="cetak-nilai">{isi(blok4.frekuensiKegiatan)}</div>
      </div>
      {isBerulang && (
        <div className="cetak-baris">
          <div className="cetak-kode">4.2</div>
          <div className="cetak-label">Frekuensi Penyelenggaraan</div>
          <div className="cetak-nilai">{isi(blok4.frekuensiPenyelenggaraan)}</div>
        </div>
      )}
      <div className="cetak-baris">
        <div className="cetak-kode">4.3</div>
        <div className="cetak-label">Tipe Pengumpulan Data</div>
        <div className="cetak-nilai">{isi(blok4.tipePengumpulan)}</div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">4.4</div>
        <div className="cetak-label">Cakupan Wilayah Pengumpulan Data</div>
        <div className="cetak-nilai">{isi(blok4.cakupanWilayah)}</div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">4.5</div>
        <div className="cetak-label">Metode Pengumpulan Data</div>
        <div className="cetak-nilai">
          <OpsiCentang daftar={OPSI_METODE_PENGUMPULAN} dipilih={blok4.metodePengumpulan || []} />
        </div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">4.6</div>
        <div className="cetak-label">Sarana Pengumpulan Data</div>
        <div className="cetak-nilai">
          <OpsiCentang daftar={OPSI_SARANA_PENGUMPULAN} dipilih={blok4.saranaPengumpulan || []} />
        </div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">4.7</div>
        <div className="cetak-label">Unit Pengumpulan Data</div>
        <div className="cetak-nilai">
          <OpsiCentang daftar={OPSI_UNIT_PENGUMPULAN} dipilih={blok4.unitPengumpulan || []} />
        </div>
      </div>
      {isSurvei && (
        <>
          <div className="cetak-baris">
            <div className="cetak-kode">4.8</div>
            <div className="cetak-label">Jenis Rancangan Sampel</div>
            <div className="cetak-nilai">{isi(blok5.rancanganSampel)}</div>
          </div>
          <div className="cetak-baris">
            <div className="cetak-kode">4.9</div>
            <div className="cetak-label">Metode Pemilihan Sampel Tahap Terakhir</div>
            <div className="cetak-nilai">{isi(blok5.metodePemilihanSampel)}</div>
          </div>
          <div className="cetak-baris">
            <div className="cetak-kode">4.10</div>
            <div className="cetak-label">Metode yang Digunakan</div>
            <div className="cetak-nilai">{isi(blok5.metodeSampel)}</div>
          </div>
          {blok5.kerangkaSampel && (
            <div className="cetak-baris">
              <div className="cetak-kode">4.11</div>
              <div className="cetak-label">Kerangka Sampel Tahap Terakhir</div>
              <div className="cetak-nilai">{blok5.kerangkaSampel}</div>
            </div>
          )}
          {blok5.fraksiSampel && (
            <div className="cetak-baris">
              <div className="cetak-kode">4.12</div>
              <div className="cetak-label">Fraksi Sampel Keseluruhan</div>
              <div className="cetak-nilai">{blok5.fraksiSampel}</div>
            </div>
          )}
          {blok5.samplingError && (
            <div className="cetak-baris">
              <div className="cetak-kode">4.13</div>
              <div className="cetak-label">Perkiraan Sampling Error Variabel Utama</div>
              <div className="cetak-nilai">{blok5.samplingError}</div>
            </div>
          )}
          <div className="cetak-baris">
            <div className="cetak-kode">4.14</div>
            <div className="cetak-label">Unit Sampel</div>
            <div className="cetak-nilai">{isi(blok5.unitSampel)}</div>
          </div>
          <div className="cetak-baris">
            <div className="cetak-kode">4.15</div>
            <div className="cetak-label">Unit Observasi</div>
            <div className="cetak-nilai">{isi(blok5.unitObservasi)}</div>
          </div>
        </>
      )}
    </section>
  )
}

function SeksiPengumpulan({ blok6 }) {
  return (
    <section className="cetak-seksi">
      <h2>VI. Pengumpulan Data</h2>
      <div className="cetak-baris">
        <div className="cetak-kode">6.1</div>
        <div className="cetak-label">Apakah Melakukan Uji Coba (Pilot Survey)?</div>
        <div className="cetak-nilai">{isi(blok6.pilotSurvey)}</div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">6.2</div>
        <div className="cetak-label">Metode Pemeriksaan Kualitas Pengumpulan Data</div>
        <div className="cetak-nilai">
          <OpsiCentang daftar={OPSI_PEMERIKSAAN_KUALITAS} dipilih={blok6.metodePemeriksaanKualitas || []} />
        </div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">6.3</div>
        <div className="cetak-label">Apakah Melakukan Penyesuaian Nonrespon?</div>
        <div className="cetak-nilai">{isi(blok6.penyesuaianNonrespon)}</div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">6.4</div>
        <div className="cetak-label">Petugas Pengumpulan Data</div>
        <div className="cetak-nilai">{isi(blok6.petugasPengumpulan)}</div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">6.5</div>
        <div className="cetak-label">Persyaratan Pendidikan Terendah Petugas</div>
        <div className="cetak-nilai">{isi(blok6.persyaratanPendidikan)}</div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">6.6</div>
        <div className="cetak-label">Jumlah Petugas</div>
        <div className="cetak-nilai">
          <div>Supervisor/penyelia/pengawas: {isi(blok6.jumlahSupervisor)}</div>
          <div>Pengumpul data/enumerator: {isi(blok6.jumlahEnumerator)}</div>
        </div>
      </div>
      <div className="cetak-baris">
        <div className="cetak-kode">6.7</div>
        <div className="cetak-label">Apakah Melakukan Pelatihan Petugas?</div>
        <div className="cetak-nilai">{isi(blok6.pelatihanPetugas)}</div>
      </div>
    </section>
  )
}

function SeksiPengolahan({ blok7, blok8 }) {
  const tahapan = blok7.tahapanPengolahan || {}
  return (
    <>
      <section className="cetak-seksi">
        <h2>VII. Pengolahan dan Analisis</h2>
        <div className="cetak-baris">
          <div className="cetak-kode">7.1</div>
          <div className="cetak-label">Tahapan Pengolahan Data</div>
          <div className="cetak-nilai">
            {TAHAPAN_PENGOLAHAN.map(([key, label]) => (
              <div key={key} className="cetak-opsi-baris">
                <span>{label}</span>
                <span>{tahapan[key] ? 'Ya' : 'Tidak'}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="cetak-baris">
          <div className="cetak-kode">7.2</div>
          <div className="cetak-label">Metode Analisis</div>
          <div className="cetak-nilai">{isi(blok7.metodeAnalisis)}</div>
        </div>
        <div className="cetak-baris">
          <div className="cetak-kode">7.3</div>
          <div className="cetak-label">Unit Analisis</div>
          <div className="cetak-nilai">{isi(blok7.unitAnalisis?.join(', '))}</div>
        </div>
        <div className="cetak-baris">
          <div className="cetak-kode">7.4</div>
          <div className="cetak-label">Tingkat Penyajian Hasil Analisis</div>
          <div className="cetak-nilai">{isi(blok7.tingkatPenyajian?.join(', '))}</div>
        </div>
      </section>
      <section className="cetak-seksi">
        <h2>VIII. Diseminasi Hasil</h2>
        <div className="cetak-baris">
          <div className="cetak-kode">8.1</div>
          <div className="cetak-label">Produk Kegiatan yang Tersedia untuk Umum</div>
          <div className="cetak-nilai">
            {Object.entries(LABEL_PRODUK).map(([key, label]) => (
              <div key={key}>
                {label}: {isi(blok8.produkUmum?.[key])}
              </div>
            ))}
          </div>
        </div>
        <div className="cetak-baris">
          <div className="cetak-kode">8.2</div>
          <div className="cetak-label">Rencana Rilis Produk Kegiatan</div>
          <div className="cetak-nilai">
            {Object.entries(LABEL_PRODUK).map(([key, label]) => (
              <div key={key}>
                {label}: {isi(tanggalIndonesia(blok8.penerbitan?.[key]))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

// Lebar kolom rekap dalam persen — dipasang lewat <colgroup> agar header dan
// isi memakai angka yang sama. Header diputar 90° supaya lebarnya milik isi:
// kolom teks bebas (definisi, interpretasi, metode, referensi) mendapat porsi
// terbesar, kolom pendek (no, ukuran, satuan, kode) cukup sempit.
// Angkanya tidak harus berjumlah 100 — `bagiLebar` menormalkan lewat
// pembulatan ke 2 desimal sehingga jumlah persis 100 dan tabel tidak
// meninggalkan sisa lebar di kanan.
const LEBAR_KOLOM_VARIABEL = [3, 8, 8, 13, 7, 9, 6, 7, 4, 5.5, 7, 7.5, 9.5, 5.5]
// Harus berisi tepat 17 angka — satu per kolom rekap indikator. Angka lebih
// membuat <col> tambahan tanpa <th>/<td>: sisa lebar menganggur di kanan dan
// tabel tidak pernah mencapai lebar halaman.
const LEBAR_KOLOM_INDIKATOR = [2.3, 7.3, 6.6, 7, 7.2, 7.1, 5.6, 5.3, 5.2, 4.7, 5.9, 6.2, 5, 6.4, 5, 4.4, 5.4]

// Persen dibulatkan ke 2 desimal; selisih pembulatan dimasukkan ke kolom
// terlebar agar totalnya tepat 100.
function bagiLebar(kolom) {
  const total = kolom.reduce((a, b) => a + b, 0)
  const persen = kolom.map((lebar) => Math.round((lebar / total) * 10000) / 100)
  const selisih = Math.round((100 - persen.reduce((a, b) => a + b, 0)) * 100) / 100
  const terlebar = persen.indexOf(Math.max(...persen))
  persen[terlebar] = Math.round((persen[terlebar] + selisih) * 100) / 100
  return persen
}

function Colgroup({ kolom }) {
  return (
    <colgroup>
      {bagiLebar(kolom).map((lebar, i) => (
        // kolom posisional, indeks memang satu-satunya kunci yang stabil
        <col key={i} style={{ width: `${lebar}%` }} />
      ))}
    </colgroup>
  )
}

// Judul kolom rekap diputar 90 derajat dan ditumpu di dasar sel. Dengan 14-17
// kolom pada halaman landscape A4, header mendatar membuat kolom nama/definisi
// terlalu sempit sehingga header maupun isi terpecah per suku kata.
function HeaderVertikal({ label, rata = 'kiri' }) {
  return (
    <th className={rata === 'tengah' ? 'cetak-th-no' : undefined}>
      <span className="cetak-th-vert">{label}</span>
    </th>
  )
}

// Rekapitulasi Variabel: 14 kolom, halaman sendiri (landscape).
// Baris dasar dari Blok 3 MS-Keg; kolom tambahan di-join per `vId`.
function RekapVariabel({ variabel }) {
  return (
    <section className="cetak-laporan-halaman cetak-laporan-halaman-cetak-landscape">
      <h2 className="cetak-judul-halaman">Rekapitulasi Metadata Statistik Variabel</h2>
      <table className="cetak-tabel cetak-tabel-rekap cetak-tabel-variabel">
        <Colgroup kolom={LEBAR_KOLOM_VARIABEL} />
        <thead>
          <tr>
            <HeaderVertikal label="No" rata="tengah" />
            <HeaderVertikal label="Nama Variabel" />
            <HeaderVertikal label="Alias" />
            <HeaderVertikal label="Definisi" />
            <HeaderVertikal label="Konsep" />
            <HeaderVertikal label="Referensi Pemilihan" />
            <HeaderVertikal label="Referensi Waktu" />
            <HeaderVertikal label="Ukuran" />
            <HeaderVertikal label="Satuan" />
            <HeaderVertikal label="Tipe Data" />
            <HeaderVertikal label="Klasifikasi Isian" />
            <HeaderVertikal label="Aturan Validasi" />
            <HeaderVertikal label="Kalimat Pertanyaan" />
            <HeaderVertikal label="Apakah dapat diakses umum" />
          </tr>
        </thead>
        <tbody>
          {variabel.map(({ variabel: v, kolom }, idx) => (
            <tr key={v.id ?? idx}>
              <td className="cetak-th-no">{idx + 1}</td>
              <td>{isi(v.nama)}</td>
              <td>{isi(kolom.alias)}</td>
              <td>{isi(v.definisi)}</td>
              <td>{isi(v.konsep)}</td>
              <td>{isi(kolom.referensiPemilihan)}</td>
              <td>{isi(v.referensiWaktu)}</td>
              <td>{isi(kolom.ukuran)}</td>
              <td>{isi(kolom.satuan)}</td>
              <td>{isi(kolom.tipeData)}</td>
              <td>{isi(kolom.klasifikasiIsian)}</td>
              <td>{isi(kolom.aturanValidasi)}</td>
              <td>{isi(kolom.kalimatPertanyaan)}</td>
              <td>{isi(labelOpsi(AKSES_VARIABEL, kolom.aksesUmum))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

// Rekapitulasi Indikator: 17 kolom, halaman sendiri (landscape).
function RekapIndikator({ baris }) {
  return (
    <section className="cetak-laporan-halaman cetak-laporan-halaman-cetak-landscape">
      <h2 className="cetak-judul-halaman">Rekapitulasi Metadata Statistik Indikator</h2>
      <table className="cetak-tabel cetak-tabel-rekap cetak-tabel-indikator">
        <Colgroup kolom={LEBAR_KOLOM_INDIKATOR} />
        <thead>
          <tr>
            <th className="cetak-th-no">No</th>
            <HeaderVertikal label="Nama Indikator" />
            <HeaderVertikal label="Konsep" />
            <HeaderVertikal label="Definisi" />
            <HeaderVertikal label="Interpretasi" />
            <HeaderVertikal label="Metode/Rumus Penghitungan" />
            <HeaderVertikal label="Ukuran" />
            <HeaderVertikal label="Satuan" />
            <HeaderVertikal label="Klasifikasi Isian" />
            <HeaderVertikal label="Apakah Indikator Komposit" />
            <HeaderVertikal label="Publikasi Ketersediaan Indikator Pembangun" />
            <HeaderVertikal label="Nama Indikator Pembangun" />
            <HeaderVertikal label="Kegiatan Penghasil Variabel Pembangun" />
            <HeaderVertikal label="Kode Kegiatan Penghasil Variabel Pembangun" />
            <HeaderVertikal label="Nama Variabel Pembangun" />
            <HeaderVertikal label="Level Estimasi" />
            <HeaderVertikal label="Apakah dapat diakses umum" />
          </tr>
        </thead>
        <tbody>
          {baris.map((ind, idx) => {
            const komposit = ind.indikatorKomposit === '1'
            return (
              <tr key={ind.id ?? idx}>
                <td className="cetak-th-no">{idx + 1}</td>
                <td>{isi(ind.nama)}</td>
                <td>{isi(ind.konsep)}</td>
                <td>{isi(ind.definisi)}</td>
                <td>{isi(ind.interpretasi)}</td>
                <td>{isi(ind.metodeRumus)}</td>
                <td>{isi(ind.ukuran)}</td>
                <td>{isi(ind.satuan)}</td>
                <td>{isi(ind.klasifikasi)}</td>
                <td>{isi(labelOpsi(OPSI_KOMPOSIT, ind.indikatorKomposit))}</td>
                <td>{komposit ? isi(ind.publikasiPembangun) : '-'}</td>
                <td>{komposit ? isi(ind.namaIndikatorPembangun) : '-'}</td>
                <td>{komposit ? isi(ind.kegiatanPenghasil) : '-'}</td>
                <td>{komposit ? isi(ind.kodeKegiatanPenghasil) : '-'}</td>
                <td>{komposit ? isi(ind.namaVariabelPembangun) : '-'}</td>
                <td>{isi(labelOpsi(OPSI_LEVEL_ESTIMASI, ind.levelEstimasi))}</td>
                <td>{isi(labelOpsi(AKSES_INDIKATOR, ind.aksesUmum))}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

function CetakMetadataLengkap({ form, variabelWajib, indikator }) {
  // Entri lama bisa tidak punya semua blok; lengkapi agar render tidak pecah.
  const halamanAwal = form.halamanAwal || {}
  const blok1 = form.blok1 || {}
  const blok2 = form.blok2 || {}
  const blok3 = { ...form.blok3, jadwal: form.blok3?.jadwal || [], variabel: form.blok3?.variabel || [] }
  const isSurvei = halamanAwal.caraPengumpulan === 'Survei'

  // Penutup mengikuti contoh: tanda tangan berada di halaman terakhir.
  const penutup = (
    <article className="cetak-laporan-halaman cetak-halaman-penutup">
      <div className="cetak-penutup">
        <div>Mengetahui,</div>
        <div>Kepala {isi(blok1.instansiPenyelenggara)}</div>
        <div className="cetak-penutup-ruang" />
        <div className="cetak-penutup-nama">{isiNama(blok2.teknisNama)}</div>
        <div>NIP. ............................................</div>
      </div>
    </article>
  )

  return (
    <div className="cetak-dokumen">
      {/* Halaman 1 dst: MS-Keg lengkap */}
      <article className="cetak-laporan-halaman">
        <h1 className="cetak-judul-dokumen">Rekapitulasi Metadata Statistik Kegiatan</h1>

        <div className="cetak-ringkas">
          <div>
            <span className="cetak-ringkas-label">Judul Kegiatan</span>
            <strong>{isi(halamanAwal.judulKegiatan)}</strong>
          </div>
          <div>
            <span className="cetak-ringkas-label">Tahun</span>
            <strong>{isi(halamanAwal.tahun)}</strong>
          </div>
          <div>
            <span className="cetak-ringkas-label">Jenis Statistik</span>
            <strong>{halamanAwal.sektorKegiatan ? `Statistik Sektoral - ${halamanAwal.sektorKegiatan}` : 'Statistik Sektoral'}</strong>
          </div>
          <div>
            <span className="cetak-ringkas-label">Cara Pengumpulan Data</span>
            <strong>{isi(halamanAwal.caraPengumpulan)}</strong>
          </div>
          <div>
            <span className="cetak-ringkas-label">Identitas Rekomendasi</span>
            <strong>{isi(halamanAwal.rekomendasiBps)}</strong>
          </div>
        </div>

        <section className="cetak-seksi">
          <h2>I. Penyelenggara</h2>
          <div className="cetak-baris">
            <div className="cetak-kode">1.1</div>
            <div className="cetak-label">Instansi Penyelenggara</div>
            <div className="cetak-nilai">{isi(blok1.instansiPenyelenggara)}</div>
          </div>
          <div className="cetak-baris">
            <div className="cetak-kode">1.2</div>
            <div className="cetak-label">Alamat</div>
            <div className="cetak-nilai">{isi(blok1.alamat)}</div>
          </div>
          <div className="cetak-baris">
            <div className="cetak-kode">1.3</div>
            <div className="cetak-label">Telepon</div>
            <div className="cetak-nilai">{isi(blok1.telepon)}</div>
          </div>
          <div className="cetak-baris">
            <div className="cetak-kode">1.4</div>
            <div className="cetak-label">Faksimile</div>
            <div className="cetak-nilai">{isi(blok1.faksimile)}</div>
          </div>
          <div className="cetak-baris">
            <div className="cetak-kode">1.5</div>
            <div className="cetak-label">Email</div>
            <div className="cetak-nilai">{isi(blok1.email)}</div>
          </div>
        </section>

        <section className="cetak-seksi">
          <h2>II. Penanggung Jawab</h2>
          <div className="cetak-baris">
            <div className="cetak-kode">2.1</div>
            <div className="cetak-label">Unit Eselon Penanggung Jawab</div>
            <div className="cetak-nilai">
              <div>Eselon 1: {isi(blok2.eselon1)}</div>
              <div>Eselon 2: {isi(blok2.eselon2)}</div>
            </div>
          </div>
          <div className="cetak-baris">
            <div className="cetak-kode">2.2</div>
            <div className="cetak-label">Penanggung Jawab Teknis (setingkat Eselon 3)</div>
            <div className="cetak-nilai">
              <div>Nama: {isi(blok2.teknisNama)}</div>
              <div>Jabatan: {isi(blok2.teknisJabatan)}</div>
              <div>Alamat: {isi(blok2.teknisAlamat)}</div>
              <div>Telepon: {isi(blok2.teknisTelepon)}</div>
              <div>Faksimile: {isi(blok2.teknisFaksimile)}</div>
              <div>Email: {isi(blok2.teknisEmail)}</div>
            </div>
          </div>
        </section>

        <SeksiPerencanaan blok3={blok3} />
      </article>

      <article className="cetak-laporan-halaman">
        <SeksiDesain form={{ ...form, blok4: form.blok4 || {}, blok5: form.blok5 || {} }} isSurvei={isSurvei} />
        <SeksiPengumpulan blok6={form.blok6 || {}} />
        <SeksiPengolahan blok7={form.blok7 || {}} blok8={form.blok8 || {}} />
      </article>

      {/* Halaman landscape: rekapitulasi variabel & indikator */}
      {variabelWajib.length > 0 && <RekapVariabel variabel={variabelWajib} />}
      {indikator.length > 0 && <RekapIndikator baris={indikator} />}

      {penutup}
    </div>
  )
}

export default CetakMetadataLengkap
