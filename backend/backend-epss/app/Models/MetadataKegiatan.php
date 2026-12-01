<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Satu pengajuan formulir Metadata Statistik Sektoral (MS-Keg/MS-Var/MS-Ind).
 *
 * `form` menyimpan isian wizard apa adanya (JSON), sedangkan kolom ringkas di
 * tabel ini hanya salinan untuk kebutuhan daftar/pencarian.
 */
class MetadataKegiatan extends Model
{
    use HasUuids;

    protected $table = 'metadata_kegiatan';

    protected $fillable = [
        'created_by',
        'periode_id',
        'kode',
        'judul_kegiatan',
        'instansi',
        'tahun',
        'cara_pengumpulan',
        'status',
        'kode_kegiatan',
        'form',
    ];

    protected function casts(): array
    {
        return [
            'form' => 'array',
            'tahun' => 'string',
        ];
    }

    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeEvaluasi::class, 'periode_id');
    }

    public function variabel(): HasMany
    {
        return $this->hasMany(MetadataVariabel::class, 'metadata_kegiatan_id')
            ->orderBy('urutan');
    }

    public function indikator(): HasMany
    {
        return $this->hasMany(MetadataIndikator::class, 'metadata_kegiatan_id')
            ->orderBy('urutan');
    }
}
