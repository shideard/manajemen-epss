<?php

namespace App\Http\Requests\Instrumen;

use App\Enums\StatusVersiInstrumen;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// Ubah data umum versi instrumen; isi indikator diubah per indikator lewat UpdateIndikatorInstrumenRequest
class UpdateVersiInstrumenRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('versiInstrumen'));
    }

    public function rules(): array
    {
        return [
            'nama' => ['sometimes', 'required', 'string', 'max:255'],
            'versi' => [
                'sometimes', 'required', 'string', 'max:50',
                Rule::unique('versi_instrumen_epss', 'versi')->ignore($this->route('versiInstrumen')),
            ],
            'berlaku_mulai' => ['sometimes', 'required', 'date'],
            'berlaku_sampai' => ['sometimes', 'nullable', 'date'],
            'status' => ['sometimes', 'required', Rule::enum(StatusVersiInstrumen::class)],
        ];
    }

    public function attributes(): array
    {
        return [
            'versi' => 'kode versi',
            'berlaku_mulai' => 'tanggal berlaku mulai',
            'berlaku_sampai' => 'tanggal berlaku sampai',
        ];
    }

    public function messages(): array
    {
        return ['versi.unique' => 'Kode versi sudah dipakai versi instrumen lain.'];
    }

    // berlaku_sampai dibandingkan dengan nilai akhir berlaku_mulai (bisa yang lama kalau tidak ikut diubah)
    public function after(): array
    {
        return [
            function ($validator): void {
                $versi = $this->route('versiInstrumen');
                $mulai = $this->input('berlaku_mulai', $versi->berlaku_mulai?->toDateString());
                $sampai = $this->has('berlaku_sampai') ? $this->input('berlaku_sampai') : $versi->berlaku_sampai?->toDateString();
                if ($validator->errors()->isEmpty() && $mulai && $sampai && strtotime($sampai) < strtotime($mulai)) {
                    $validator->errors()->add('berlaku_sampai', 'Tanggal berlaku sampai tidak boleh sebelum tanggal berlaku mulai.');
                }
            },
        ];
    }
}
