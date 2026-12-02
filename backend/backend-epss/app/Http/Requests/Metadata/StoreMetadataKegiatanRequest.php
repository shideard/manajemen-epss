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
            'kode_kegiatan' => ['nullable', 'string', 'max:50'],

            // Diminta operator saat menekan "Ajukan": draft tetap `Draft`, ajukan
            // langsung membuat baris masuk antrean verifikator. Status sendiri
            // ditentukan server, bukan dikirim klien.
            'ajukan' => ['boolean'],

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

    /**
     * Pesan galat berbahasa Indonesia. Frontend mengirim `tahun` sebagai teks
     * (lihat `bangunPayload`), tetapi bila sumber lain mengirim angka, pesan
     * default Laravel berbunyi "The tahun field must be a string."; jadikan
     * pesan ini satu-satunya sumber teks yang tampil ke pengguna.
     */
    public function messages(): array
    {
        return [
            'kode.required' => 'Kode pengajuan wajib ada.',
            'kode.string' => 'Kode pengajuan harus berupa teks.',
            'kode.max' => 'Kode pengajuan maksimal 50 karakter.',

            'periode_id.uuid' => 'Periode evaluasi yang dipilih tidak valid.',
            'periode_id.exists' => 'Periode evaluasi yang dipilih tidak ditemukan.',

            'judul_kegiatan.string' => 'Judul kegiatan harus berupa teks.',
            'judul_kegiatan.max' => 'Judul kegiatan maksimal 255 karakter.',

            'instansi.string' => 'Instansi penyelenggara harus berupa teks.',
            'instansi.max' => 'Instansi penyelenggara maksimal 255 karakter.',

            'tahun.string' => 'Tahun harus berupa teks, misalnya "2026".',
            'tahun.max' => 'Tahun maksimal 4 karakter.',

            'cara_pengumpulan.string' => 'Cara pengumpulan harus berupa teks.',
            'cara_pengumpulan.max' => 'Cara pengumpulan maksimal 150 karakter.',

            'kode_kegiatan.string' => 'Kode kegiatan harus berupa teks.',
            'kode_kegiatan.max' => 'Kode kegiatan maksimal 50 karakter.',

            'ajukan.boolean' => 'Penanda pengajuan verifikasi harus bernilai benar atau salah.',

            'form.required' => 'Isian formulir wajib dikirim.',
            'form.array' => 'Isian formulir tidak terbaca.',

            'variabel.present' => 'Daftar variabel wajib dikirim (boleh kosong).',
            'variabel.array' => 'Daftar variabel tidak terbaca.',
            'variabel.*.array' => 'Setiap baris variabel harus berupa isian.',

            'indikator.present' => 'Daftar indikator wajib dikirim (boleh kosong).',
            'indikator.array' => 'Daftar indikator tidak terbaca.',
            'indikator.kodeKegiatan.string' => 'Kode kegiatan indikator harus berupa teks.',
            'indikator.kodeKegiatan.max' => 'Kode kegiatan indikator maksimal 50 karakter.',
            'indikator.baris.present' => 'Baris indikator wajib dikirim (boleh kosong).',
            'indikator.baris.array' => 'Baris indikator tidak terbaca.',
            'indikator.baris.*.array' => 'Setiap baris indikator harus berupa isian.',

            'created_by.missing' => 'Pemilik pengajuan ditentukan oleh server.',
        ];
    }
}
