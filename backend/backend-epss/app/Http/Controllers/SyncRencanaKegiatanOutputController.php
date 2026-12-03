<?php

namespace App\Http\Controllers;

use App\Enums\StatusAjuanBukti;
use App\Http\Requests\Planning\SyncRencanaKegiatanOutputRequest;
use App\Models\DokumenBukti;
use App\Models\RencanaKegiatan;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class SyncRencanaKegiatanOutputController extends Controller
{
    public function __invoke(
        SyncRencanaKegiatanOutputRequest $request,
        RencanaKegiatan $rencanaKegiatan
    ): JsonResponse {
        $outputs = $request->validated('output');

        // Output yang membawa id dipertahankan (berikut berkas contohnya); sisanya dibuat baru atau dihapus
        [$berkasDihapus, $outputIds] = DB::transaction(function () use (
            $rencanaKegiatan,
            $outputs
        ): array {
            $tersimpan = $rencanaKegiatan
                ->outputDiharapkan()
                ->lockForUpdate()
                ->get()
                ->keyBy('id');
            $dipertahankan = [];
            $berkasDihapus = [];

            foreach ($outputs as $urutan => $output) {
                $baris = $tersimpan->get($output['id'] ?? '')
                    ?? $rencanaKegiatan->outputDiharapkan()->make();
                $contohNama = $output['contoh']['nama'] ?? null;

                // Contoh dilepas atau diganti nama: berkas lamanya tidak berlaku lagi
                if ($baris->contoh_storage_key && $contohNama !== $baris->contoh_nama) {
                    $berkasDihapus[] = $baris->contoh_storage_key;
                    $baris->contoh_storage_key = null;
                    $baris->contoh_mime_type = null;
                    $baris->contoh_size_bytes = null;
                }

                $baris->fill([
                    'judul' => $output['judul'],
                    'jenis' => $output['jenis'] ?? null,
                    'contoh_nama' => $contohNama,
                    'urutan' => $urutan,
                ])->save();
                $indikatorIds = array_values(array_unique($output['indikator_ids'] ?? []));
                $saatIni = $baris->indikator()->pluck('indikator_epss.id')->all();
                $dilepas = array_values(array_diff($saatIni, $indikatorIds));
                $ditambah = array_values(array_diff($indikatorIds, $saatIni));
                $dokumenIds = DokumenBukti::query()->where('output_id', $baris->id)->pluck('id');

                // Berkas output ikut indikatornya, jadi tautan berkas untuk ajuan yang sedang/sudah diverifikasi tidak boleh berubah
                // (aturan yang sama dengan DokumenBuktiController::aturIndikator)
                if ($dokumenIds->isNotEmpty()) {
                    $berubah = array_merge($dilepas, $ditambah);
                    abort_if(
                        $berubah !== [] && $rencanaKegiatan->ajuanBukti()
                            ->whereIn('indikator_id', $berubah)
                            ->whereIn('status', [StatusAjuanBukti::MENUNGGU->value, StatusAjuanBukti::TERVERIFIKASI->value])
                            ->exists(),
                        409,
                        "Output \"{$baris->judul}\" sudah punya berkas untuk indikator dengan ajuan yang menunggu verifikasi atau sudah terverifikasi, indikatornya tidak dapat ditambah atau dilepas."
                    );
                }

                $baris->indikator()->sync($indikatorIds);
                // Berkas output (semua versi) hanya diubah untuk indikator yang ditambah/dilepas dari output.
                // Tautan per berkas yang lain dibiarkan: berkas bisa saja sengaja tidak ditautkan ke sebagian
                // indikator output (diunggah saat indikator itu terkunci, atau dilepas karena ditolak di indikator itu).
                if ($dokumenIds->isNotEmpty() && $dilepas !== []) {
                    DB::table('dokumen_bukti_indikator')
                        ->whereIn('dokumen_id', $dokumenIds)
                        ->whereIn('indikator_id', $dilepas)
                        ->delete();
                }
                if ($dokumenIds->isNotEmpty() && $ditambah !== []) {
                    DB::table('dokumen_bukti_indikator')->insertOrIgnore(
                        $dokumenIds->crossJoin($ditambah)
                            ->map(fn (array $pasangan): array => ['dokumen_id' => $pasangan[0], 'indikator_id' => $pasangan[1]])
                            ->all()
                    );
                }
                // Dikunci per index kiriman: validated() bisa mengubah urutan iterasi (baris tanpa id dipindah ke belakang)
                $dipertahankan[$urutan] = $baris->id;
            }

            foreach ($tersimpan->except($dipertahankan) as $baris) {
                if ($baris->contoh_storage_key) {
                    $berkasDihapus[] = $baris->contoh_storage_key;
                }
                $baris->delete();
            }

            ksort($dipertahankan);

            return [$berkasDihapus, array_values($dipertahankan)];
        });

        Storage::disk()->delete($berkasDihapus);

        // Id output tersimpan sesuai urutan kiriman, supaya frontend mengunggah berkas contoh ke baris yang tepat
        return response()->json(['data' => ['output_ids' => $outputIds]]);
    }
}
