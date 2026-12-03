<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Jejak keputusan verifikator atas pengajuan metadata. `status` sudah
        // ada sejak tabel dibuat; di sini ditambah catatan, waktu pengajuan,
        // serta siapa & kapan memutuskan.
        Schema::table('metadata_kegiatan', function (Blueprint $table) {
            $table->text('catatan_verifikator')->nullable();

            $table->foreignUuid('diverifikasi_oleh')
                ->nullable()
                ->constrained('users')
                ->restrictOnDelete();
            $table->timestamp('diverifikasi_pada')->nullable();

            // Diisi saat operator mengajukan (status berubah ke "Sedang
            // diperiksa"), dipakai untuk menampilkan tanggal pengajuan.
            $table->timestamp('diajukan_pada')->nullable();

            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::table('metadata_kegiatan', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropForeign(['diverifikasi_oleh']);
            $table->dropColumn([
                'catatan_verifikator',
                'diverifikasi_oleh',
                'diverifikasi_pada',
                'diajukan_pada',
            ]);
        });
    }
};
