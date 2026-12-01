<?php

namespace App\Http\Requests\Metadata;

use App\Models\MetadataKegiatan;
use Illuminate\Foundation\Http\FormRequest;

class StoreMetadataKegiatanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', MetadataKegiatan::class) ?? false;
    }

    public function rules(): array
    {
        return [
            // Kode tampilan pengajuan (mis. MSB-2026-001); unik, ditangani
            // konfliknya di controller lewat cek milik operator yang sama.
            'kode' => ['required', 'string', 'max:50'],

            'periode_id' => ['nullable', 'uuid', 'exists:periode_evaluasi,id'],

            'judul_kegiatan' => ['nullable', 'string', 'max:255'],
            'instansi' => ['nullable', 'string', 'max:255'],
            'tahun' => ['nullable', 'string', 'max:4'],
            'cara_pengumpulan' => ['nullable', 'string', 'max:150'],
            'status' => ['nullable', 'string', 'max:30'],
            'kode_kegiatan' => ['nullable', 'string', 'max:50'],

            // Isian lengkap wizard disimpan apa adanya sebagai JSON.
            'form' => ['required', 'array'],

            // Kolom tambahan MS-Var: daftar objek bebas (di-join per `vId`).
            'variabel' => ['present', 'array'],
            'variabel.*' => ['array'],

            // MS-Ind: { kodeKegiatan, baris: [...] }.
            'indikator' => ['present', 'array'],
            'indikator.kodeKegiatan' => ['nullable', 'string', 'max:50'],
            'indikator.baris' => ['present', 'array'],
            'indikator.baris.*' => ['array'],

            // Nilai berikut ditentukan server.
            'created_by' => ['missing'],
        ];
    }

    public function messages(): array
    {
        return [
            'kode.required' => 'Kode pengajuan wajib ada.',
            'form.required' => 'Isian formulir wajib dikirim.',
        ];
    }
}
