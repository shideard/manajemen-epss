<?php

namespace App\Http\Requests\Periode;

use App\Models\PeriodeEvaluasi;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePeriodeEvaluasiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', PeriodeEvaluasi::class);
    }

    public function rules(): array
    {
        return [
            'versi_instrumen_id' => [
                'bail',
                'required',
                'uuid',
                Rule::exists('versi_instrumen_epss', 'id'),
            ],
            'nama_periode' => [
                'required',
                'string',
                'max:255',
            ],
            'tahun_mulai' => [
                'required',
                'integer',
                'between:1000,9999',
            ],
            'tahun_selesai' => [
                'required',
                'integer',
                'between:1000,9999',
                'gte:tahun_mulai',
            ],
            'target_ips' => [
                'required',
                'numeric',
                'between:0,5',
                'decimal:0,2',
            ],
            // Opsional: rencana kegiatan periode ini disalin dari periode lain
            'salin_kegiatan_dari' => [
                'nullable',
                'uuid',
                Rule::exists('periode_evaluasi', 'id'),
            ],
            'status' => ['missing'],
            'closed_by' => ['missing'],
            'closed_at' => ['missing'],
        ];
    }
}
