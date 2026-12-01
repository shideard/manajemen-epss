<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Http\Requests\Metadata\StoreMetadataKegiatanRequest;
use App\Http\Resources\MetadataKegiatanResource;
use App\Models\MetadataKegiatan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * Penyimpanan formulir Metadata Statistik Sektoral di server (pengganti
 * localStorage). Satu pengajuan = satu `metadata_kegiatan` + baris MS-Var
 * (`metadata_variabel`) dan MS-Ind (`metadata_indikator`) yang diganti penuh
 * pada tiap simpan.
 */
class MetadataKegiatanController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', MetadataKegiatan::class);

        $query = MetadataKegiatan::query()
            ->with(['variabel', 'indikator'])
            ->orderBy('created_at', 'desc');

        // Operator hanya melihat miliknya; admin & verifikator melihat semua.
        if ($request->user()->role === UserRole::OPERATOR) {
            $query->where('created_by', $request->user()->id);
        }

        return MetadataKegiatanResource::collection($query->get());
    }

    public function show(MetadataKegiatan $metadataKegiatan): JsonResponse
    {
        Gate::authorize('view', $metadataKegiatan);

        $metadataKegiatan->load(['variabel', 'indikator']);

        return (new MetadataKegiatanResource($metadataKegiatan))->response();
    }

    public function store(StoreMetadataKegiatanRequest $request): JsonResponse
    {
        $validated = $request->validated();

        // Nomor pengajuan dipakai sebagai identitas tampilan, jadi harus unik.
        // Bila kode itu sudah ada dan milik operator yang sama, permintaan
        // dianggap pembaruan (idempoten) supaya klik ganda tidak gagal.
        $ada = MetadataKegiatan::where('kode', $validated['kode'])->first();

        if ($ada !== null) {
            if ($ada->created_by !== $request->user()->id) {
                return response()->json([
                    'message' => 'Kode pengajuan sudah dipakai oleh operator lain.',
                ], 422);
            }

            return $this->update($request, $ada);
        }

        $metadata = DB::transaction(function () use ($request, $validated): MetadataKegiatan {
            $metadata = MetadataKegiatan::create([
                ...$validated,
                'created_by' => $request->user()->id,
                'kode_kegiatan' => $validated['indikator']['kodeKegiatan'] ?? null,
                'status' => $validated['status'] ?? 'Draft',
            ]);

            $this->gantiBaris($metadata, $validated);

            return $metadata;
        });

        $metadata->load(['variabel', 'indikator']);

        return (new MetadataKegiatanResource($metadata))
            ->response()
            ->setStatusCode(201);
    }

    public function update(
        StoreMetadataKegiatanRequest $request,
        MetadataKegiatan $metadataKegiatan
    ): JsonResponse {
        Gate::authorize('update', $metadataKegiatan);

        $validated = $request->validated();

        DB::transaction(function () use ($validated, $metadataKegiatan): void {
            $metadataKegiatan->update([
                ...collect($validated)->except(['kode', 'variabel', 'indikator'])->all(),
                'kode_kegiatan' => $validated['indikator']['kodeKegiatan']
                    ?? $metadataKegiatan->kode_kegiatan,
            ]);

            // Ganti penuh: baris lama dihapus lalu dibuat ulang agar urutan dan
            // isian selalu persis seperti di editor.
            $metadataKegiatan->variabel()->delete();
            $metadataKegiatan->indikator()->delete();
            $this->gantiBaris($metadataKegiatan, $validated);
        });

        $metadataKegiatan->load(['variabel', 'indikator']);

        return (new MetadataKegiatanResource($metadataKegiatan))->response();
    }

    public function destroy(MetadataKegiatan $metadataKegiatan): Response
    {
        Gate::authorize('delete', $metadataKegiatan);

        $metadataKegiatan->delete();

        return response()->noContent();
    }

    /**
     * Tulis ulang baris MS-Var & MS-Ind dari payload yang sudah divalidasi.
     *
     * @param  array<string, mixed>  $validated
     */
    private function gantiBaris(MetadataKegiatan $metadata, array $validated): void
    {
        foreach (array_values($validated['variabel']) as $urutan => $kolom) {
            $metadata->variabel()->create([
                'urutan' => $urutan,
                'kolom' => $kolom,
            ]);
        }

        foreach (array_values($validated['indikator']['baris'] ?? []) as $urutan => $baris) {
            $metadata->indikator()->create([
                'urutan' => $urutan,
                'baris' => $baris,
            ]);
        }
    }
}
