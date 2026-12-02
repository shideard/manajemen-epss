<?php

namespace App\Http\Requests\Instrumen;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

// Sunting isi satu indikator: nama, deskripsi, kriteria tiap level, dan persyaratan bukti.
// Kode & bobot tidak diubah di sini karena memengaruhi struktur dan jumlah bobot; ubah lewat impor versi baru.
class UpdateIndikatorInstrumenRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('versiInstrumen'));
    }

    public function rules(): array
    {
        return [
            'nama' => ['required', 'string', 'max:255'],
            'deskripsi' => ['nullable', 'string', 'max:5000'],
            'level' => ['required', 'array', 'size:5'],
            'level.*.level' => ['required', 'integer', 'between:1,5', 'distinct'],
            'level.*.kriteria' => ['required', 'string', 'max:5000'],
            'level.*.persyaratan' => ['required', 'array', 'min:1', 'max:30'],
            'level.*.persyaratan.*' => ['required', 'string', 'max:5000'],
        ];
    }

    public function messages(): array
    {
        return [
            'level.size' => 'Indikator harus memiliki tepat 5 level.',
            'level.*.level.distinct' => 'Setiap level hanya boleh muncul satu kali.',
            'level.*.kriteria.required' => 'Kriteria setiap level wajib diisi.',
            'level.*.persyaratan.required' => 'Setiap level harus memiliki minimal satu persyaratan bukti.',
            'level.*.persyaratan.*.required' => 'Persyaratan bukti tidak boleh kosong.',
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isEmpty()) {
                    $level = collect($this->input('level'))->pluck('level')->map(fn ($l) => (int) $l)->sort()->values()->all();
                    if ($level !== [1, 2, 3, 4, 5]) {
                        $validator->errors()->add('level', 'Indikator harus memiliki level 1 sampai 5.');
                    }
                }
            },
        ];
    }
}
