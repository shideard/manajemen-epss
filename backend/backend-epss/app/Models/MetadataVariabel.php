<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Kolom tambahan MS-Var (lihat variabelData.js) untuk satu variabel.
 * Baris dasar variabel tetap berada di `metadata_kegiatan.form`.
 */
class MetadataVariabel extends Model
{
    use HasUuids;

    protected $table = 'metadata_variabel';

    protected $fillable = [
        'metadata_kegiatan_id',
        'urutan',
        'kolom',
    ];

    protected function casts(): array
    {
        return [
            'urutan' => 'integer',
            'kolom' => 'array',
        ];
    }

    public function kegiatan(): BelongsTo
    {
        return $this->belongsTo(MetadataKegiatan::class, 'metadata_kegiatan_id');
    }
}
