<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ajuan_bukti', function (Blueprint $table) {
            // Id dokumen bukti yang ditandai verifikator perlu diunggah ulang saat ajuan dikembalikan untuk perbaikan
            $table->json('berkas_perbaikan')->nullable()->after('catatan');
        });
    }

    public function down(): void
    {
        Schema::table('ajuan_bukti', function (Blueprint $table) {
            $table->dropColumn('berkas_perbaikan');
        });
    }
};
