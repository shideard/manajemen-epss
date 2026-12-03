// Kamus istilah wizard Pelaporan Metadata (MS-Keg).
//
// Sumber : referensi/panduan_teknis_pengisian_metadata.pdf (56 halaman).
// Sifat  : DEFINISI istilah, bukan modus historis kegiatan. Karena itu file ini
//          sengaja terpisah dari `tabelSaran.js` (saran statistik) dan tidak
//          boleh dicampur: `SaranPill` hanya untuk data tabel saran.
//
// Aturan penulisan definisi:
// - Definisi disalin/diringkas dari kalimat pembuka PDF pada rincian terkait.
// - Penegasan aturan pengisian TIDAK dimasukkan ke sini; itu masuk ke teks hint
//   di masing-masing step.
// - Istilah yang tidak punya definisi di PDF tidak dibuatkan entri. Kalau sebuah
//   opsi tidak bisa dijelaskan tanpa mengarang, jangan diberi tooltip.
//
// Struktur tiap entri:
//   id      : kunci unik, dipakai sebagai `id` popover
//   istilah : judul yang tampil di popover
//   definisi: teks penjelasan (bahasa awam, setia pada PDF)

export const KAMUS_ISTILAH = [
  // ------------------------------------------------------------------ Umum
  // "Cara Pengumpulan Data" muncul di Halaman Awal, sebelum blok mana pun.
  {
    id: 'cara-survei',
    istilah: 'Survei',
    definisi:
      'Cara pengumpulan data yang dilakukan melalui pencacahan sampel untuk memperkirakan karakteristik suatu populasi pada saat tertentu.',
  },
  {
    id: 'cara-sensus',
    istilah: 'Sensus (Pencacahan Lengkap)',
    definisi:
      'Cara pengumpulan data yang dilakukan melalui pencacahan seluruh unit populasi pada pengambilan sampel tahap terakhir untuk memperkirakan karakteristik suatu populasi pada saat tertentu.',
  },
  {
    id: 'cara-kompilasi',
    istilah: 'Kompilasi Produk Administrasi',
    definisi:
      'Cara pengumpulan, pengolahan, penyajian, dan analisis data yang didasarkan pada catatan administrasi yang ada pada pemerintah, swasta, dan/atau masyarakat.',
  },
  {
    // PDF tidak merumuskan definisi kalimat penuh; hanya memberi contoh.
    id: 'cara-lain-ti',
    istilah: 'Cara Lain Sesuai Perkembangan TI',
    definisi:
      'Cara pengumpulan data di luar survei, sensus, dan kompilasi produk administrasi, yaitu memanfaatkan perkembangan teknologi informasi. Contoh: pemanfaatan big data (data dari Shopee, Tokopedia, tagar Instagram, tagar Twitter, dan lain-lain) serta metode crawling.',
  },

  // ---------------------------------------------------------------- Blok IV
  {
    id: 'tipe-longitudinal-panel',
    istilah: 'Longitudinal Panel',
    definisi:
      'Pengumpulan data beberapa variabel pada periode waktu tertentu terhadap kelompok sampel yang sama, untuk mengetahui perubahan kondisi atau hubungan dalam populasi pada periode waktu berbeda.',
  },
  {
    id: 'tipe-longitudinal-cross-sectional',
    istilah: 'Longitudinal Cross Sectional',
    definisi:
      'Pengumpulan data beberapa variabel pada periode waktu tertentu untuk mengetahui hubungan antar variabel dan perubahannya pada populasi yang diamati di periode waktu berbeda. Sampel antar periode tidak harus sama.',
  },
  {
    id: 'tipe-cross-sectional',
    istilah: 'Cross Sectional',
    definisi:
      'Pengumpulan data beberapa variabel pada satu waktu, untuk mengetahui hubungan satu variabel dengan variabel lain pada waktu tersebut.',
  },
  {
    id: 'papi',
    istilah: 'PAPI (Paper-assisted Personal Interviewing)',
    definisi: 'Wawancara tatap muka langsung dengan media kertas.',
  },
  {
    id: 'capi',
    istilah: 'CAPI (Computer-assisted Personal Interviewing)',
    definisi:
      'Wawancara tatap muka langsung, tetapi pertanyaan dan daftar jawaban ditampilkan pada perangkat multimedia (misalnya aplikasi Android).',
  },
  {
    id: 'cati',
    istilah: 'CATI (Computer-assisted Telephones Interviewing)',
    definisi: 'Wawancara langsung tetapi dilakukan melalui telepon.',
  },
  {
    id: 'cawi',
    istilah: 'CAWI (Computer Aided Web Interviewing)',
    definisi:
      'Pengumpulan data dengan kuesioner online melalui komputer atau perangkat lain yang terhubung ke internet.',
  },
  {
    id: 'mail',
    istilah: 'Mail',
    definisi: 'Pengumpulan data melalui surat, baik dalam bentuk hardcopy maupun softcopy.',
  },
  {
    id: 'unit-pengumpulan',
    istilah: 'Unit Pengumpulan Data',
    definisi: 'Unit pengamatan yang digunakan pada saat pengumpulan data.',
  },

  // ----------------------------------------------------------------- Blok V
  {
    id: 'single-stage',
    istilah: 'Single Stage / Phase',
    definisi:
      'Pengambilan sampel hanya satu tahap, yang dilakukan langsung pada unit populasi.',
  },
  {
    id: 'multi-stage',
    istilah: 'Multi Stage / Phase',
    definisi:
      'Pengambilan sampel melalui dua tahap atau lebih. Metode pemilihan sampel pada masing-masing tahap bisa sama atau berbeda.',
  },
  {
    id: 'sampel-probabilitas',
    istilah: 'Sampel Probabilitas',
    definisi:
      'Metode pemilihan sampel yang memberi peluang sama bagi setiap unit populasi untuk dipilih sebagai sampel.',
  },
  {
    id: 'sampel-nonprobabilitas',
    istilah: 'Sampel Nonprobabilitas',
    definisi:
      'Teknik pemilihan sampel yang tidak memberi peluang sama bagi setiap unit populasi untuk dipilih sebagai sampel.',
  },
  {
    id: 'simple-random-sampling',
    istilah: 'Simple Random Sampling',
    definisi:
      'Pengambilan sampel secara acak tanpa memperhatikan strata dalam populasi. Cocok untuk populasi yang homogen.',
  },
  {
    id: 'systematic-random-sampling',
    istilah: 'Systematic Random Sampling',
    definisi:
      'Pengambilan sampel dengan mengurutkan unit sampel lalu menentukan interval k. Sampel yang diambil adalah unit ke-k, ke-2k, dan seterusnya.',
  },
  {
    id: 'stratified-random-sampling',
    istilah: 'Stratified Random Sampling',
    definisi:
      'Pengambilan sampel yang biasa digunakan pada populasi dengan unit sampel bertingkat atau berkelompok. Cocok untuk populasi yang tidak homogen.',
  },
  {
    id: 'cluster-sampling',
    istilah: 'Cluster Sampling',
    definisi:
      'Pemilihan sampel dari kelompok-kelompok unit yang kecil. Metode ini didasarkan pada gugus atau cluster.',
  },
  {
    id: 'multistage-sampling',
    istilah: 'Multistage Sampling',
    definisi:
      'Pengambilan sampel dengan menggunakan kombinasi dari metode pengambilan sampel yang berbeda dalam beberapa tahap.',
  },
  {
    id: 'quota-sampling',
    istilah: 'Quota Sampling',
    definisi:
      'Penetapan sampel dengan menentukan kuota terlebih dahulu pada masing-masing kelompok, karena besar dan kriteria sampel sudah ditentukan lebih dahulu.',
  },
  {
    id: 'accidental-sampling',
    istilah: 'Accidental Sampling',
    definisi: 'Penentuan sampel berdasarkan kebetulan ditemui.',
  },
  {
    id: 'purposive-sampling',
    istilah: 'Purposive Sampling',
    definisi:
      'Pengambilan sampel dengan kriteria tertentu, disebut juga judgement sampling. Responden dipilih karena dianggap mampu memberi informasi yang benar.',
  },
  {
    id: 'snowball-sampling',
    istilah: 'Snowball Sampling',
    definisi:
      'Pengambilan sampel berantai: informasi mengenai responden berikutnya diperoleh dari responden sebelumnya. Dipakai jika responden sulit diidentifikasi.',
  },
  {
    id: 'saturation-sampling',
    istilah: 'Saturation Sampling',
    definisi:
      'Pengambilan sampel dengan menggunakan semua anggota populasi sebagai sampel. Syaratnya populasi tidak banyak, atau peneliti ingin membuat generalisasi dengan kesalahan sangat kecil.',
  },
  {
    id: 'kerangka-sampel',
    istilah: 'Kerangka Sampel',
    definisi:
      'Daftar semua unit dalam populasi yang akan dijadikan sampel untuk disurvei. Kerangka sampel menjadi dasar penarikan sampel.',
  },
  {
    id: 'list-frame',
    istilah: 'List Frame',
    definisi:
      'Kerangka sampel yang berisi daftar unit-unit sampel, misalnya daftar rumah tangga atau customer list.',
  },
  {
    id: 'area-frame',
    istilah: 'Area Frame',
    definisi:
      'Kerangka sampel berupa peta dengan batas yang jelas, permanen, mudah dikenali, dan tidak terlampau luas. Elemen di dalam area (misalnya tempat tinggal atau rumah tangga usaha) dijadikan unit sampel.',
  },
  {
    id: 'fraksi-sampel',
    istilah: 'Fraksi Sampel',
    definisi:
      'Rasio ukuran sampel (n) terhadap ukuran populasi (N). Untuk pengambilan sampel beberapa tahap, fraksi sampel keseluruhan diperoleh dengan mengalikan fraksi sampel setiap tahap. Fraksi sampel erat hubungannya dengan weighting.',
  },
  {
    id: 'sampling-error',
    istilah: 'Sampling Error',
    definisi:
      'Penyimpangan yang terjadi karena adanya kesalahan dalam pemakaian sampel. Semakin besar sampel yang diambil, semakin kecil sampling error. Pada tingkat kepercayaan 95%, perkiraan sampling error adalah 5%.',
  },
  {
    id: 'unit-sampel',
    istilah: 'Unit Sampel',
    definisi: 'Unit terkecil dari populasi yang akan diambil sebagai sampel.',
  },
  {
    id: 'unit-observasi',
    istilah: 'Unit Observasi',
    definisi: 'Unit pengamatan yang digunakan pada pengumpulan data.',
  },

  // ---------------------------------------------------------------- Blok VI
  {
    id: 'pilot-study',
    istilah: 'Uji Coba (Pilot Study)',
    definisi:
      'Pelaksanaan uji coba instrumen sebelum kegiatan utama. Penjelasannya mencakup lokasi uji coba, jumlah unit observasi, waktu pelaksanaan, dan berapa kali uji coba dilakukan.',
  },
  {
    id: 'kunjungan-kembali',
    istilah: 'Kunjungan Kembali (Revisit)',
    definisi:
      'Pengunjungan ulang untuk melengkapi isian instrumen, atau jika terdapat isian yang dinilai kurang sesuai.',
  },
  {
    id: 'supervisi',
    istilah: 'Supervisi',
    definisi:
      'Pengawasan terhadap pelaksana lapangan, dilakukan untuk perbaikan kualitas pada saat kegiatan berlangsung.',
  },
  {
    id: 'task-force',
    istilah: 'Task Force',
    definisi:
      'Seseorang atau satuan tim khusus yang dibentuk untuk melakukan pencacahan atau pengumpulan data lapangan, umumnya bersamaan dengan pelaksanaan kegiatan.',
  },
  {
    id: 'nonrespon',
    istilah: 'Nonrespon',
    definisi:
      'Kondisi instrumen atau dokumen pengumpulan data tidak dapat terisi, yang umumnya terkait dengan responden.',
  },
  {
    id: 'pendidikan-terendah',
    istilah: 'Pendidikan Terendah Petugas',
    definisi: 'Pendidikan terakhir yang ditamatkan oleh petugas pengumpulan data.',
  },
  {
    id: 'supervisor',
    istilah: 'Supervisor / Pengawas',
    definisi:
      'Petugas yang memberikan pengawasan kepada enumerator, mencakup petugas pengumpul data serta program atau teknologi informasi yang digunakan dalam pengumpulan data.',
  },
  {
    id: 'enumerator',
    istilah: 'Enumerator / Pengumpul Data',
    definisi: 'Petugas yang melakukan pengumpulan data di lapangan secara langsung.',
  },
  {
    id: 'pelatihan-petugas',
    istilah: 'Pelatihan Petugas',
    definisi:
      'Tidak harus berupa pelatihan formal. Setiap bentuk transfer pemahaman kepada petugas mengenai jenis data yang dikumpulkan, tata cara pengumpulan data, dan teknik pengumpulan data termasuk pelatihan petugas.',
  },

  // --------------------------------------------------------------- Blok VII
  {
    id: 'editing',
    istilah: 'Penyuntingan (Editing)',
    definisi:
      'Kegiatan memeriksa kesalahan dan ketidakkonsistenan pengisian rincian pertanyaan.',
  },
  {
    id: 'coding',
    istilah: 'Penyandian (Coding)',
    definisi:
      'Kegiatan memberikan kode pada rincian pertanyaan. Coding dilakukan untuk memudahkan entry data.',
  },
  {
    id: 'data-entry',
    istilah: 'Input Data (Data Entry)',
    definisi:
      'Kegiatan memasukkan data ke dalam form data entry. Bisa dilakukan dengan aplikasi Excel atau aplikasi yang dibuat tersendiri.',
  },
  {
    id: 'validasi',
    istilah: 'Penyahihan (Validasi)',
    definisi: 'Kegiatan pemeriksaan dan perbaikan data hasil entri data.',
  },
  {
    id: 'analisis-deskriptif',
    istilah: 'Analisis Deskriptif',
    definisi:
      'Analisis yang bertujuan menggambarkan karakteristik data menggunakan metode statistik sederhana.',
  },
  {
    id: 'analisis-inferensia',
    istilah: 'Analisis Inferensia',
    definisi:
      'Analisis yang bertujuan menarik kesimpulan pada sampel untuk digeneralisir ke populasi, menggunakan metode statistik yang lebih mendalam seperti anova, korelasi, regresi, chi-square, faktor, cluster, dan diskriminan.',
  },
  {
    id: 'analisis-deskriptif-inferensia',
    istilah: 'Analisis Deskriptif dan Inferensia',
    definisi:
      'Kegiatan memakai kedua metode sekaligus: analisis deskriptif untuk menggambarkan karakteristik data dengan statistik sederhana, lalu analisis inferensia untuk menarik kesimpulan dari sampel dan digeneralisir ke populasi.',
  },
  {
    id: 'unit-analisis',
    istilah: 'Unit Analisis',
    definisi:
      'Unit data yang akan dianalisis. Unit analisis bisa sama dan bisa berbeda dengan unit sampel, unit observasi, dan tingkat penyajian.',
  },
  {
    id: 'tingkat-penyajian',
    istilah: 'Tingkat Penyajian',
    definisi:
      'Kemampuan data hasil kegiatan statistik untuk menyajikan data/informasi karakteristik unit sampel/observasi dalam mewakili tingkat daerah tertentu.',
  },

  // ------------------------------------------------ MS-Var (Metadata Variabel)
  {
    id: 'mv-alias',
    istilah: 'Alias',
    definisi:
      'Sebutan lain yang dapat digunakan untuk menunjukkan nama variabel terkait. Alias dapat berupa kode khusus (mis. kode blok dan rincian pertanyaan di kuesioner seperti B1R12) atau istilah yang lebih singkat dan standar untuk nama variabel yang terlalu panjang.',
  },
  {
    id: 'mv-konsep',
    istilah: 'Konsep',
    definisi:
      'Menurut Perpres SDI, konsep adalah ide yang mendasari data dan tujuan data tersebut diproduksi.',
  },
  {
    id: 'mv-definisi',
    istilah: 'Definisi',
    definisi:
      'Menurut Perpres SDI, definisi adalah penjelasan tentang data yang memberi batas atau membedakan secara jelas arti dan cakupan data tertentu dengan data yang lain.',
  },
  {
    id: 'mv-referensi-pemilihan',
    istilah: 'Referensi Pemilihan',
    definisi:
      'Sumber rujukan yang digunakan sebagai acuan dalam melakukan penentuan dan penggunaan variabel terkait.',
  },
  {
    id: 'mv-referensi-waktu',
    istilah: 'Referensi Waktu',
    definisi:
      'Batasan waktu yang menggambarkan nilai variabel yang dikumpulkan. Dapat berupa saat pengumpulan data, seminggu terakhir, sebulan terakhir, dalam satu tahun terakhir, dan sebagainya.',
  },
  {
    id: 'mv-tipe-data',
    istilah: 'Tipe Data',
    definisi:
      'Jenis nilai yang ditampung variabel. Numerik: angka murni tanpa kode, misalnya suhu 27,5 atau jumlah penduduk 1.200. Numerik/kategori: nilainya berupa angka, tetapi tiap angka mewakili kategori tertentu, misalnya parameter kimia dikode 001 = pH, 002 = BOD, 003 = COD. Kategorik: isian berupa label/kategori, misalnya Laki-laki/Perempuan atau Ya/Tidak. Teks: isian bebas berupa huruf. Dalam istilah pemrograman, numerik setara Integer/Float dan teks setara String/Character.',
  },
  {
    id: 'mv-klasifikasi-isian',
    istilah: 'Klasifikasi Isian',
    definisi:
      'Daftar kode atau domain nilai yang berlaku pada variabel jika nilai yang dimaksud merupakan suatu kategori. Contoh: jenis kelamin laki-laki diberi kode 1 dan perempuan diberi kode 2.',
  },
  {
    id: 'mv-aturan-validasi',
    istilah: 'Aturan Validasi',
    definisi:
      'Aturan syarat isian variabel maupun batasan besaran nilai isian variabel, misalnya variabel hanya diisi jika variabel lain terisi, atau nilai minimal/maksimal dari isian.',
  },
  {
    id: 'mv-kalimat-pertanyaan',
    istilah: 'Kalimat Pertanyaan',
    definisi:
      'Kalimat pertanyaan atau pernyataan dan isian yang digunakan dalam instrumen penelitian untuk mengumpulkan informasi terkait variabel.',
  },
  {
    id: 'mv-akses-umum',
    istilah: 'Akses Umum',
    definisi:
      'Status akses terhadap variabel terkait, apakah dapat dipublikasikan untuk umum atau tidak. Status ini berkaitan dengan kemudahan akses dan prinsip interoperabilitas data.',
  },
  // ---------------------------------------------- MS-Ind (Metadata Indikator)
  {
    id: 'mi-kode-kegiatan',
    istilah: 'Kode Kegiatan',
    definisi:
      'Kode unik yang diberikan oleh BPS berdasarkan kegiatan statistik yang diselenggarakan dan telah dilaporkan kepada BPS. Diketahui setelah kegiatan dilaporkan.',
  },
  {
    id: 'mi-nama-indikator',
    istilah: 'Nama Indikator',
    definisi:
      'Indikator yang dihasilkan dari kegiatan statistik terkait. Setiap indikator diisi pada satu baris; indikator dapat berupa jumlah, rata-rata, persentase, indeks, dan sebagainya.',
  },
  {
    id: 'mi-konsep',
    istilah: 'Konsep',
    definisi:
      'Menurut Perpres SDI, konsep adalah ide yang mendasari data dan tujuan data tersebut diproduksi.',
  },
  {
    id: 'mi-definisi',
    istilah: 'Definisi',
    definisi:
      'Menurut Perpres SDI, definisi adalah penjelasan tentang data yang memberi batas atau membedakan secara jelas arti dan cakupan data tertentu dengan data yang lain.',
  },
  {
    id: 'mi-interpretasi',
    istilah: 'Interpretasi',
    definisi:
      'Interpretasi atau manfaat indikator yang dihasilkan dari kegiatan statistik terkait, dituliskan dengan jelas dan rinci.',
  },
  {
    id: 'mi-metode-rumus',
    istilah: 'Metode/Rumus Penghitungan',
    definisi: 'Metode atau rumus penghitungan indikator, dituliskan dengan jelas.',
  },
  {
    id: 'mi-ukuran',
    istilah: 'Ukuran',
    definisi:
      'Menurut Perpres Satu Data Indonesia, ukuran adalah unit yang digunakan dalam pengukuran jumlah, kadar, atau cakupan.',
  },
  {
    id: 'mi-satuan',
    istilah: 'Satuan',
    definisi:
      'Menurut Perpres No. 39 Tahun 2019 tentang Satu Data Indonesia, satuan adalah besaran tertentu dalam data yang digunakan untuk mengukur atau menakar sebagai sebuah keseluruhan.',
  },
  {
    id: 'mi-klasifikasi',
    istilah: 'Klasifikasi',
    definisi:
      'Klasifikasi penyajian data, misalnya disajikan berdasarkan klasifikasi wilayah, komoditas, lapangan usaha, atau menurut jenis kelamin, kelompok umur, dan lain-lain.',
  },
  {
    id: 'mi-komposit',
    istilah: 'Indikator Komposit',
    definisi:
      'Indikator yang dihitung dari beberapa indikator pembangun sebagai subkomponennya. Tulis kode 1 bila indikator komposit, kode 2 bila bukan.',
  },
  {
    id: 'mi-publikasi-pembangun',
    istilah: 'Publikasi Ketersediaan Indikator Pembangun',
    definisi:
      'Judul publikasi atau URL yang memuat indikator pembangun, dituliskan dengan jelas dan lengkap.',
  },
  {
    id: 'mi-nama-indikator-pembangun',
    istilah: 'Nama Indikator Pembangun',
    definisi:
      'Indikator pembangun merupakan indikator yang menjadi subkomponen dalam penghitungan indikator komposit.',
  },
  {
    id: 'mi-kegiatan-penghasil',
    istilah: 'Kegiatan Penghasil Variabel Pembangun',
    definisi: 'Nama kegiatan statistik yang menghasilkan variabel pembangun.',
  },
  {
    id: 'mi-kode-kegiatan-penghasil',
    istilah: 'Kode Kegiatan Penghasil Variabel Pembangun',
    definisi:
      'Kode kegiatan statistik penghasil variabel pembangun. Kode unik diberikan oleh BPS dan diisi oleh petugas.',
  },
  {
    id: 'mi-nama-variabel-pembangun',
    istilah: 'Nama Variabel Pembangun',
    definisi:
      'Variabel pembangun dari indikator yang dihasilkan, yaitu variabel yang dipakai menyusun indikator komposit.',
  },
  {
    id: 'mi-level-estimasi',
    istilah: 'Level Estimasi',
    definisi:
      'Level estimasi atau level terendah dari penyajian indikator yang dihasilkan. Biasanya disajikan pada tingkat nasional, provinsi, kabupaten/kota, kecamatan, atau desa/kelurahan.',
  },
  {
    id: 'mi-akses-umum',
    istilah: 'Dapat Diakses Umum',
    definisi:
      'Suatu indikator atau kegiatan dapat diakses umum berarti datanya dipublikasikan sehingga informasi indikator ini ditampilkan pada website Metadata Statistik. Kode 1 bila Ya, kode 2 bila Tidak.',
  },
]

// Peta id -> entri, untuk pencarian cepat di komponen.
export const KAMUS_BY_ID = Object.fromEntries(KAMUS_ISTILAH.map((item) => [item.id, item]))

export function ambilIstilah(id) {
  return KAMUS_BY_ID[id] || null
}
