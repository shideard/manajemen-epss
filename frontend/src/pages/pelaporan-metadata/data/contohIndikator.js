// Contoh isian kolom Definisi dan Interpretasi formulir MS-Indikator lama
// yang berstatus "Layak" pada kurasi korpus historis (14 sheet KB).
//
// Prinsip sama dengan contohNarasi.js: ini pengalaman OPD lain, bukan
// definisi resmi dan bukan jawaban baku. Catatan penting: contoh "Definisi"
// pada formulir lama umumnya hanya berupa nama indikator (satu frasa),
// bukan kalimat utuh — tampilkan apa adanya agar pengguna meniru gaya
// isian formulir lama, dengan catatan di antarmuka.
//
// Sumber: Metadata_Copilot_KB_Representation_v1.xlsx, sheet CORPUS_984_INDEX,
// filter form_type='MS-Ind' dan status_kurasi_lama='Layak'. Contoh Metode/
// Rumus belum ada yang Layak sehingga belum disertakan.

export const CONTOH_INDIKATOR = {
  definisi: [
    {
      id: 'PRI-0002',
      opd: 'BKPSDM Kota Bogor (+10 OPD)',
      jumlahOpd: 11,
      frekuensi: 11,
      teks: 'Indeks Reformasi Birokrasi di Lingkungan Perangkat Daerah',
    },
    {
      id: 'PRI-0007',
      opd: 'Dinas Komunikasi dan Informatika Kota Bogor',
      jumlahOpd: 2,
      frekuensi: 2,
      teks: 'Indeks Keamanan Informasi',
    },
    {
      id: 'PRI-0011',
      opd: 'BKPSDM Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Indeks Sistem Merit',
    },
    {
      id: 'PRI-0012',
      opd: 'DP5A Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Indeks Kualitas Keluarga',
    },
    {
      id: 'PRI-0094',
      opd: 'Disnaker Kota Bogor',
      jumlahOpd: 2,
      frekuensi: 2,
      teks: 'Tingkat Kesempatan Kerja',
    },
    {
      id: 'PRI-0097',
      opd: 'DKPP Kota Bogor',
      jumlahOpd: 2,
      frekuensi: 2,
      teks: 'Indeks Pemanfaatan Pangan',
    },
    {
      id: 'PRI-0099',
      opd: 'DKPP Kota Bogor',
      jumlahOpd: 2,
      frekuensi: 2,
      teks: 'Indeks Keterjangkauan Pangan',
    },
    {
      id: 'PRI-0100',
      opd: 'Badan Kesatuan Bangsa dan Politik Kota Bogor',
      jumlahOpd: 2,
      frekuensi: 2,
      teks: 'Indeks Kesetaraan',
    },
    {
      id: 'PRI-0107',
      opd: 'SETDA (Bag. Organisasi) Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Indeks Kepuasan Masyarakat (IKM) Layanan Pengaduan Masyarakat',
    },
  ],
  interpretasi: [
    {
      id: 'PRI-0014',
      opd: 'BKPSDM Kota Bogor (+6 OPD)',
      jumlahOpd: 7,
      frekuensi: 7,
      teks: 'Indeks Reformasi Birokrasi di Lingkungan Perangkat Daerah',
    },
    {
      id: 'PRI-0021',
      opd: 'DKPP Kota Bogor',
      jumlahOpd: 2,
      frekuensi: 2,
      teks: 'PDRB sektor pertanian/kehutanan dan perikanan Atas Dasar Harga Konstan',
    },
    {
      id: 'PRI-0025',
      opd: 'Dinas Pekerjaan Umum dan Penataan Ruang Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase Kesesuaian Implementasi Tata Ruang Terhadap Indikasi Program Rencana Tata Ruang',
    },
    {
      id: 'PRI-0028',
      opd: 'Dinas Komunikasi dan Informatika Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Level Kematangan Smart City',
    },
    {
      id: 'PRI-0030',
      opd: 'Dinas Tenaga Kerja Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Presentase Kasus Ketenagakerjaan yang terselesaikan',
    },
    {
      id: 'PRI-0032',
      opd: 'Badan Keuangan dan Aset Daerah Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase Pemanfaatan Barang Milik Daerah',
    },
    {
      id: 'PRI-0034',
      opd: 'Bappeda Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase rekomendasi hasil Litbang yang ditindaklanjuti menjadi kebijakan',
    },
    {
      id: 'PRI-0036',
      opd: 'Dinas Komunikasi dan Informatika Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Indeks Kepuasan Masyarakat (IKM) Layanan Pengaduan Masyarakat',
    },
    {
      id: 'PRI-0038',
      opd: 'Dinas Kesehatan Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Indeks Keluarga Sehat',
    },
    {
      id: 'PRI-0039',
      opd: 'DPMPTSP Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Nilai Realisasi Investasi',
    },
    {
      id: 'PRI-0042',
      opd: 'Badan Pendapatan Daerah Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Prosentase Tindak Lanjut Pengaduan Wajib Pajak Terhadap Pelayanan Pajak',
    },
    {
      id: 'PRI-0047',
      opd: 'Dinas Pekerjaan Umum dan Penataan Ruang Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase rumah tangga yang mendapatkan akses air minum yang aman',
    },
    {
      id: 'PRI-0053',
      opd: 'Badan Pendapatan Daerah Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Kenaikan Nilai IKM',
    },
    {
      id: 'PRI-0054',
      opd: 'Dinas Lingkungan Hidup Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Indeks Kualitas Air',
    },
    {
      id: 'PRI-0120',
      opd: 'SETDA (Bag. Organisasi) Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Nilai rata-rata aspek pelaporan kinerja perangkat daerah',
    },
    {
      id: 'PRI-0126',
      opd: 'SETDA (Bag. PBJ) Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase pemenuhan Kebutuhan JF PPBJ',
    },
    {
      id: 'PRI-0131',
      opd: 'DPUPR Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase drainase yang berkondisi baik',
    },
    {
      id: 'PRI-0132',
      opd: 'Sekretariat DPRD Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase Agenda DPRD yang terselesaikan tepat waktu',
    },
    {
      id: 'PRI-0133',
      opd: 'SETDA (Bag. Perekonomian) Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase rekomendasi sektor UMKM yang diimplementasikan',
    },
    {
      id: 'PRI-0134',
      opd: 'Dukcapil Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase Penduduk yang memiliki Akta Kelahiran 0-18 tahun',
    },
    {
      id: 'PRI-0135',
      opd: 'Dukcapil Kota Bogor',
      jumlahOpd: 1,
      frekuensi: 1,
      teks: 'Persentase pemanfaatan data agregat kependudukan dan pencatatan sipil',
    },
  ],
}
