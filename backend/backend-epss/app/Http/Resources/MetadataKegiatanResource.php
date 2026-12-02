<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MetadataKegiatanResource extends JsonResource
{
    /**
     * Bentuk data Metadata Statistik Sektoral. `form` (isian wizard lengkap)
     * selalu ikut dikirim karena daftar membutuhkannya untuk membuka ulang
     * formulir dan mencetak dokumen gabungan tanpa permintaan tambahan.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'kode' => $this->kode,
            'created_by' => $this->created_by,
            'periode_id' => $this->periode_id,
            'judul_kegiatan' => $this->judul_kegiatan,
            'instansi' => $this->instansi,
            'tahun' => $this->tahun,
            'cara_pengumpulan' => $this->cara_pengumpulan,
            'status' => $this->status,
            'kode_kegiatan' => $this->kode_kegiatan,
            'catatan_verifikator' => $this->catatan_verifikator,
            'diajukan_pada' => $this->diajukan_pada?->toISOString(),
            'diverifikasi_pada' => $this->diverifikasi_pada?->toISOString(),
            'pembuat' => $this->pembuat?->name,
            'verifikator' => $this->verifikator?->name,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),

            // Bentuk ringkas yang dipakai tabel daftar di frontend.
            'judulKegiatan' => $this->judul_kegiatan,
            'tanggalPengajuan' => $this->created_at
                ? $this->created_at->locale('id')->translatedFormat('d M Y')
                : null,

            'form' => $this->form,

            'variabel' => $this->whenLoaded('variabel', fn () => $this->variabel
                ->map(fn ($v) => $v->kolom)
                ->values()
                ->all()),

            'indikator' => $this->whenLoaded('indikator', fn () => [
                'kodeKegiatan' => $this->kode_kegiatan ?? '',
                'baris' => $this->indikator
                    ->map(fn ($i) => $i->baris)
                    ->values()
                    ->all(),
            ]),
        ];
    }
}
