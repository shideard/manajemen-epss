# Backup dan pemulihan database EPSS

Aplikasi menggunakan PostgreSQL. Skrip backup membuat dump format custom, mengenkripsinya dengan `age`, mengunggahnya ke bucket S3-compatible, lalu memeriksa objek yang diunggah. Backup ditujukan ke akun dan penyimpanan di luar server aplikasi. MinIO `epss-bukti` pada server yang sama tidak memenuhi pemisahan tersebut.

## Kebijakan yang disarankan

- Jalankan backup setiap hari pukul 02:15 UTC (09:15 WIB).
- Pertahankan 30 backup harian dan 12 salinan bulanan melalui lifecycle policy pada bucket tujuan.
- Aktifkan versioning atau object lock sesuai kemampuan storage. Jangan izinkan akun aplikasi menghapus backup lama.
- Simpan private key `age` secara offline dan terpisah dari server. Skrip hanya membutuhkan public recipient key.
- Target awal pemulihan: kehilangan data maksimal 24 jam (RPO), pemulihan layanan dalam 4 jam (RTO). Uji restore berkala untuk membuktikan target ini.
- Backup ini melindungi PostgreSQL. Berkas bukti di object storage perlu kebijakan replikasi/backup tersendiri.

## Penyiapan pada server Linux

Pasang PostgreSQL client yang versinya sama atau lebih baru dari server PostgreSQL, AWS CLI v2, `age`, dan `util-linux` (untuk `flock`). Buat akun layanan terbatas, lalu pasang skrip dan unit systemd dari repo pada lokasi unit (`/opt/epss/scripts` dan `/etc/systemd/system`).

```sh
sudo useradd --system --home-dir /nonexistent --shell /usr/sbin/nologin epss-backup
```

Buat `/etc/epss/db-backup.env`, dimiliki `root:epss-backup` dan mode `0640`:

```sh
PGHOST=127.0.0.1
PGPORT=5432
PGDATABASE=epss_db
PGUSER=epss_backup
PGPASSWORD='password-yang-kuat'

BACKUP_S3_BUCKET=epss-backups
BACKUP_S3_PREFIX=production/postgresql
BACKUP_S3_ENDPOINT=https://s3.example.net
BACKUP_REGION=us-east-1
AWS_ACCESS_KEY_ID=credential-backup-terbatas
AWS_SECRET_ACCESS_KEY=secret-backup-terbatas
AGE_RECIPIENT=age1publicrecipientkey
```

`BACKUP_S3_ENDPOINT` boleh dikosongkan untuk AWS S3. Berikan akun PostgreSQL hanya hak baca yang diperlukan oleh `pg_dump`, dan akun objek hanya hak menambah serta membaca objek pada prefix backup. Jangan gunakan kredensial root MinIO.

Buat pasangan kunci `age` di mesin admin yang aman, bukan di server aplikasi. Simpan file private key di media offline yang terlindungi, lalu masukkan hanya recipient public key ke `AGE_RECIPIENT` di file konfigurasi server. Jangan masukkan kedua kunci ke Git.

Pasang dan aktifkan jadwal:

```sh
sudo install -d -o epss-backup -g epss-backup /opt/epss/scripts
sudo install -m 0750 -o root -g epss-backup scripts/backup-epss-postgres.sh /opt/epss/scripts/
sudo install -m 0644 deploy/systemd/epss-db-backup.service /etc/systemd/system/
sudo install -m 0644 deploy/systemd/epss-db-backup.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now epss-db-backup.timer
```

Jalankan backup manual sebelum mengandalkan jadwal:

```sh
sudo systemctl start epss-db-backup.service
sudo journalctl -u epss-db-backup.service --since today
```

Backup gagal bila dump, enkripsi, unggah, atau pemeriksaan objek gagal. File sementara terenkripsi dihapus setelah proses berakhir. Unit menulis log hasil ke journal systemd.

## Pemulihan

Lakukan pemulihan lebih dulu ke database staging terisolasi. Unduh objek, dekripsi dengan private key offline, lalu restore. Contoh berikut memakai AWS S3; untuk S3-compatible tambahkan `--endpoint-url https://s3.example.net` pada perintah `aws` dan gunakan kredensial backup:

```sh
aws s3 cp s3://epss-backups/production/postgresql/NAMA-FILE.dump.age ./restore.dump.age
age --decrypt --identity /secure/offline/age-key.txt --output ./restore.dump ./restore.dump.age
createdb --host DB_STAGING --username postgres epss_restore
pg_restore --host DB_STAGING --username postgres --dbname epss_restore \
  --no-owner --no-acl ./restore.dump
```

Periksa tabel, jumlah data penting, login aplikasi, dan akses berkas bukti pada staging. Untuk pemulihan produksi, hentikan penulisan aplikasi, buat snapshot kondisi saat ini bila memungkinkan, pulihkan backup, validasi aplikasi, lalu buka akses kembali. Jangan gunakan `--clean` terhadap database produksi yang masih aktif. Kredensial dan role database perlu dibuat kembali dari pengelolaan secret deployment.

Backup siap dipakai setelah pemulihan staging berhasil dan private key pemulihan terbukti tersedia.
