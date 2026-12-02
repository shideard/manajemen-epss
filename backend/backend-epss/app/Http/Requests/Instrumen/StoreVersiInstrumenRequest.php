<?php

namespace App\Http\Requests\Instrumen;

use App\Enums\StatusVersiInstrumen;
use App\Models\VersiInstrumenEPSS;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Versi instrumen baru beserta seluruh isinya (hasil impor CSV/XLSX yang sudah diurai di frontend).
 * Bobot dikirim sebagai bobot lokal (% terhadap induknya): domain terhadap total, aspek terhadap domain,
 * indikator terhadap aspek. Bobot global yang disimpan dihitung di controller.
 */
class StoreVersiInstrumenRequest extends FormRequest
{
    // Toleransi pembulatan saat memeriksa jumlah bobot = 100%
    private const TOLERANSI_BOBOT = 0.01;

    public function authorize(): bool
    {
        return $this->user()->can('create', VersiInstrumenEPSS::class);
    }

    public function rules(): array
    {
        // Kode berupa angka: frontend memakai kode indikator sebagai id dan backend mengurutkannya sebagai angka
        $kode = ['required', 'string', 'max:9', 'regex:/^\d+$/'];
        $teks = ['required', 'string', 'max:5000'];

        return [
            'nama' => ['required', 'string', 'max:255'],
            'versi' => ['required', 'string', 'max:50', Rule::unique('versi_instrumen_epss', 'versi')],
            'berlaku_mulai' => ['required', 'date'],
            'berlaku_sampai' => ['nullable', 'date', 'after_or_equal:berlaku_mulai'],
            'status' => ['sometimes', Rule::enum(StatusVersiInstrumen::class)],

            'domain' => ['required', 'array', 'min:1', 'max:20'],
            'domain.*.kode' => [...$kode, 'distinct'],
            'domain.*.nama' => ['required', 'string', 'max:255'],
            'domain.*.bobot' => ['required', 'numeric', 'between:0,100'],

            'domain.*.aspek' => ['required', 'array', 'min:1', 'max:50'],
            'domain.*.aspek.*.kode' => $kode,
            'domain.*.aspek.*.nama' => ['required', 'string', 'max:255'],
            'domain.*.aspek.*.bobot' => ['required', 'numeric', 'between:0,100'],

            'domain.*.aspek.*.indikator' => ['required', 'array', 'min:1', 'max:100'],
            'domain.*.aspek.*.indikator.*.kode' => $kode,
            'domain.*.aspek.*.indikator.*.nama' => ['required', 'string', 'max:255'],
            'domain.*.aspek.*.indikator.*.deskripsi' => ['nullable', 'string', 'max:5000'],
            'domain.*.aspek.*.indikator.*.bobot' => ['required', 'numeric', 'between:0,100'],

            'domain.*.aspek.*.indikator.*.level' => ['required', 'array', 'size:5'],
            'domain.*.aspek.*.indikator.*.level.*.level' => ['required', 'integer', 'between:1,5'],
            'domain.*.aspek.*.indikator.*.level.*.kriteria' => $teks,
            'domain.*.aspek.*.indikator.*.level.*.persyaratan' => ['required', 'array', 'min:1', 'max:30'],
            'domain.*.aspek.*.indikator.*.level.*.persyaratan.*' => $teks,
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
        return [
            'versi.unique' => 'Kode versi sudah dipakai versi instrumen lain.',
            'domain.required' => 'Berkas impor belum berisi domain, aspek, dan indikator.',
            'domain.*.kode.distinct' => 'Kode domain :input muncul lebih dari sekali.',
            '*.regex' => 'Kode harus berupa angka.',
            'domain.*.aspek.*.indikator.*.level.size' => 'Setiap indikator harus memiliki tepat 5 level.',
            'domain.*.aspek.*.indikator.*.level.*.persyaratan.required' => 'Setiap level harus memiliki minimal satu persyaratan bukti.',
        ];
    }

    // Aturan lintas baris: jumlah bobot, kode unik di induknya, dan level 1–5 lengkap
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $domain = $this->input('domain', []);
                $this->cekBobot($validator, 'domain', 'Bobot seluruh domain', $domain);
                $kodeIndikator = [];

                foreach ($domain as $d => $itemDomain) {
                    $aspek = $itemDomain['aspek'];
                    $this->cekBobot($validator, "domain.$d.aspek", "Bobot aspek pada domain {$itemDomain['kode']}", $aspek);
                    $this->cekUnik($validator, "domain.$d.aspek", "Kode aspek pada domain {$itemDomain['kode']}", $aspek);

                    foreach ($aspek as $a => $itemAspek) {
                        $indikator = $itemAspek['indikator'];
                        $this->cekBobot($validator, "domain.$d.aspek.$a.indikator", "Bobot indikator pada aspek {$itemDomain['kode']}.{$itemAspek['kode']}", $indikator);

                        foreach ($indikator as $i => $itemIndikator) {
                            $kunci = (string) (int) $itemIndikator['kode'];
                            if (isset($kodeIndikator[$kunci])) {
                                $validator->errors()->add(
                                    "domain.$d.aspek.$a.indikator.$i.kode",
                                    "Kode indikator {$itemIndikator['kode']} muncul lebih dari sekali dalam versi ini."
                                );
                            }
                            $kodeIndikator[$kunci] = true;

                            $level = collect($itemIndikator['level'])->pluck('level')->map(fn ($l) => (int) $l)->sort()->values()->all();
                            if ($level !== [1, 2, 3, 4, 5]) {
                                $validator->errors()->add(
                                    "domain.$d.aspek.$a.indikator.$i.level",
                                    "Indikator {$itemIndikator['kode']} harus memiliki level 1 sampai 5, masing-masing tepat satu kali."
                                );
                            }
                        }
                    }
                }
            },
        ];
    }

    private function cekBobot(Validator $validator, string $kunci, string $label, array $items): void
    {
        $jumlah = array_sum(array_map(fn ($item) => (float) $item['bobot'], $items));
        if (abs($jumlah - 100) > self::TOLERANSI_BOBOT) {
            $validator->errors()->add($kunci, "$label harus berjumlah 100% (saat ini ".round($jumlah, 4).'%).');
        }
    }

    private function cekUnik(Validator $validator, string $kunci, string $label, array $items): void
    {
        $kode = array_map(fn ($item) => (string) (int) $item['kode'], $items);
        if (count($kode) !== count(array_unique($kode))) {
            $validator->errors()->add($kunci, "$label harus unik.");
        }
    }
}
