<?php

namespace App\Http\Requests\Metadata;

use App\Enums\StatusMetadata;
use App\Models\MetadataKegiatan;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PutuskanMetadataKegiatanRequest extends FormRequest
{
    public function authorize(): bool
    {
        $metadata = $this->route('metadataKegiatan');

        return $metadata instanceof MetadataKegiatan
            && ($this->user()?->can('putuskan', $metadata) ?? false);
    }

    public function rules(): array
    {
        return [
            'keputusan' => [
                'required',
                Rule::in([
                    StatusMetadata::DITERIMA->value,
                    StatusMetadata::PERLU_PERBAIKAN->value,
                    StatusMetadata::DITOLAK->value,
                ]),
            ],
            'catatan' => [
                'required_if:keputusan,'.StatusMetadata::PERLU_PERBAIKAN->value.','.StatusMetadata::DITOLAK->value,
                'nullable',
                'string',
                'max:2000',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'keputusan.required' => 'Keputusan verifikasi wajib dipilih.',
            'keputusan.in' => 'Keputusan verifikasi harus berupa Diterima, Perlu perbaikan, atau Ditolak.',

            'catatan.required_if' => 'Catatan verifikator wajib diisi untuk keputusan Perlu perbaikan atau Ditolak.',
            'catatan.string' => 'Catatan verifikator harus berupa teks.',
            'catatan.max' => 'Catatan verifikator maksimal 2000 karakter.',
        ];
    }
}
