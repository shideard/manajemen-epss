<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Satu baris MS-Ind. Kode kegiatan BPS disimpan sekali di
 * `metadata_kegiatan.kode_kegiatan`, tidak diulang di sini.
 */
class MetadataIndikator extends Model
{
    use HasUuids;

    protected $table = 'metadata_indikator';

    protected $fillable = [
        'metadata_kegiatan_id',
        'urutan',
        'baris',
    ];

    protected function casts(): array
    {
        return [
            'urutan' => 'integer',
            'baris' => 'array',
        ];
    }

    public function kegiatan(): BelongsTo
    {
        return $this->belongsTo(MetadataKegiatan::class, 'metadata_kegiatan_id');
    }
}
