<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Satu baris = satu pengajuan formulir Metadata Statistik Sektoral
        // (MS-Keg). `form` menyimpan isian lengkap wizard (Halaman Awal s.d.
        // Blok VIII) sebagai JSON, supaya bentuk formulir bisa berubah tanpa
        // migrasi. Kolom ringkas di bawahnya didenormalisasi dari `form` agar
        // daftar kegiatan bisa ditampilkan dan difilter tanpa membongkar JSON.
        Schema::create('metadata_kegiatan', function (Blueprint $table) {
            $table->uuid('id')->primary();

            // Pemilik formulir: hanya operator pembuat yang boleh mengubah.
            $table->foreignUuid('created_by')
                ->constrained('users')
                ->restrictOnDelete();

            // Opsional: metadata belum tentu terikat periode evaluasi.
            // Nullable + periode dihapus → ikatan dilepas, data tetap ada.
            $table->foreignUuid('periode_id')
                ->nullable()
                ->constrained('periode_evaluasi')
                ->nullOnDelete();

            // Nomor pengajuan yang ditampilkan di daftar (mis. MSB-2026-001).
            $table->string('kode', 50)->unique();

            $table->string('judul_kegiatan')->nullable();
            $table->string('instansi')->nullable();
            $table->string('tahun', 4)->nullable();
            $table->string('cara_pengumpulan', 150)->nullable();
            $table->string('status', 30)->default('Draft');

            // Kode kegiatan BPS untuk MS-Ind (satu kode per kegiatan).
            $table->string('kode_kegiatan', 50)->nullable();

            $table->json('form');

            $table->timestamps();

            $table->index(['created_by', 'updated_at']);
        });

        // Kolom tambahan MS-Var, satu baris per variabel yang diisi. Baris dasar
        // variabel tetap hidup di `metadata_kegiatan.form.blok3.variabel`; tabel
        // ini hanya menyimpan kolom khas MS-Var yang di-join lewat `kolom.vId`.
        Schema::create('metadata_variabel', function (Blueprint $table) {
            $table->uuid('id')->primary();

            $table->foreignUuid('metadata_kegiatan_id')
                ->constrained('metadata_kegiatan')
                ->cascadeOnDelete();

            $table->unsignedInteger('urutan');

            $table->json('kolom');

            $table->timestamps();

            $table->unique(['metadata_kegiatan_id', 'urutan']);
        });

        // Baris MS-Ind beserta urutannya. `metadata_kegiatan.kode_kegiatan`
        // menyimpan kode BPS untuk kegiatan, bukan diulang di setiap baris.
        Schema::create('metadata_indikator', function (Blueprint $table) {
            $table->uuid('id')->primary();

            $table->foreignUuid('metadata_kegiatan_id')
                ->constrained('metadata_kegiatan')
                ->cascadeOnDelete();

            $table->unsignedInteger('urutan');

            $table->json('baris');

            $table->timestamps();

            $table->unique(['metadata_kegiatan_id', 'urutan']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('metadata_indikator');
        Schema::dropIfExists('metadata_variabel');
        Schema::dropIfExists('metadata_kegiatan');
    }
};
